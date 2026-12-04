import type {
  APIGatewayProxyEventV2,
  APIGatewayProxyStructuredResultV2,
} from "aws-lambda";
import { z } from "zod/v4";
import type { RecipeSearchRequest } from "../../src/types/recipe.ts";
import type { AiProvider } from "../../src/services/ai/aiProvider.ts";
import { BedrockAiProvider } from "./bedrock/BedrockAiProvider";
import {
  createRecipeMatch,
  getIngredientOptions,
  getRecipe,
  searchRecipes,
} from "./recipes/recipeService";
import {
  DynamoSavedRecipeRepository,
  type SavedRecipeRepository,
} from "./recipes/savedRecipeRepository";
const dietaryPreferenceSchema = z.enum([
  "Vegetarian",
  "Vegan",
  "Gluten-free",
  "Dairy-free",
]);

const recipeSearchSchema = z.object({
  ingredients: z.array(z.string().trim().min(1).max(100)).max(100),
  dietaryPreferences: z.array(dietaryPreferenceSchema).max(4),
});

const recipeSuggestionSchema = recipeSearchSchema.extend({
  excludedRecipeIds: z.array(z.string().min(1).max(120)).max(100).optional(),
  excludedRecipeTitles: z.array(z.string().min(1).max(200)).max(100).optional(),
  retrievedRecipes: z.array(z.unknown()).optional(),
});

const explanationSchema = z.object({
  recipeId: z.string().min(1).max(120),
  pantryIngredients: z.array(z.string().trim().min(1).max(100)).max(100),
});

const savedRecipeSchema = z.object({
  id: z.string().min(1).max(120),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(2000),
  imageUrl: z.string().min(1).max(2000),
  prepTimeMinutes: z.number().int().min(0).max(10080),
  cookTimeMinutes: z.number().int().min(0).max(10080),
  difficulty: z.enum(["Easy", "Medium", "Confident cook"]),
  ingredients: z.array(z.object({
    name: z.string().trim().min(1).max(200),
    quantity: z.string().trim().min(1).max(200),
  })).min(1).max(100),
  instructions: z.array(z.string().trim().min(1).max(3000)).min(1).max(100),
  dietaryTags: z.array(dietaryPreferenceSchema).max(4),
});
const substitutionSchema = z.object({
  recipeId: z.string().min(1).max(120),
  dietaryPreferences: z.array(dietaryPreferenceSchema).max(4),
  recipe: savedRecipeSchema.optional(),
});

type RequestContextWithJwt = APIGatewayProxyEventV2["requestContext"] & {
  authorizer?: { jwt?: { claims?: { sub?: unknown } } };
};

function authenticatedUserId(event: APIGatewayProxyEventV2): string | null {
  const context: RequestContextWithJwt = event.requestContext;
  const sub = context.authorizer?.jwt?.claims?.sub;
  return typeof sub === "string" && sub.length > 0 ? sub : null;
}

function jsonResponse(
  statusCode: number,
  payload: unknown,
): APIGatewayProxyStructuredResultV2 {
  return {
    statusCode,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
    body: JSON.stringify(payload),
  };
}

function parseBody(event: APIGatewayProxyEventV2): unknown {
  const body = event.body ?? "{}";
  const decoded = event.isBase64Encoded
    ? Buffer.from(body, "base64").toString("utf8")
    : body;
  if (Buffer.byteLength(decoded, "utf8") > 100_000) {
    throw new RangeError("Request body is too large.");
  }
  return JSON.parse(decoded) as unknown;
}

export function createApiHandler(aiProvider: AiProvider, savedRecipes?: SavedRecipeRepository) {
  return async function handleApiRequest(
    event: APIGatewayProxyEventV2,
  ): Promise<APIGatewayProxyStructuredResultV2> {
    const method = event.requestContext.http.method.toUpperCase();
    const path = event.rawPath.replace(/\/+$/, "") || "/";

    try {
      if (method === "GET" && path === "/api/health") {
        return jsonResponse(200, { status: "ok" });
      }

      if (path === "/api/saved-recipes" || path.startsWith("/api/saved-recipes/")) {
        const userId = authenticatedUserId(event);
        if (!userId) return jsonResponse(401, { error: "Authentication required." });
        const repository = savedRecipes ?? new DynamoSavedRecipeRepository(
          process.env.SAVED_RECIPES_TABLE ?? "",
        );
        if (method === "GET" && path === "/api/saved-recipes") {
          return jsonResponse(200, await repository.list(userId));
        }
        if (path === "/api/saved-recipes") {
          return jsonResponse(405, { error: "Method not allowed." });
        }
        const encodedId = path.slice("/api/saved-recipes/".length);
        const recipeId = z.string().min(1).max(120).parse(decodeURIComponent(encodedId));
        if (method === "PUT") {
          const recipe = savedRecipeSchema.parse(parseBody(event));
          if (recipe.id !== recipeId) return jsonResponse(400, { error: "Recipe ID does not match the URL." });
          await repository.save(userId, recipe);
          return jsonResponse(200, recipe);
        }
        if (method === "DELETE") {
          await repository.remove(userId, recipeId);
          return jsonResponse(200, { deleted: true });
        }
        return jsonResponse(405, { error: "Method not allowed." });
      }

      if (method === "GET" && path === "/api/ingredients") {
        return jsonResponse(
          200,
          getIngredientOptions(event.queryStringParameters?.query ?? ""),
        );
      }

      if (method === "GET" && path.startsWith("/api/recipes/")) {
        const recipeId = decodeURIComponent(path.slice("/api/recipes/".length));
        if (recipeId === "search") {
          return jsonResponse(405, { error: "Use POST /api/recipes/search." });
        }
        const recipe = getRecipe(recipeId);
        return recipe
          ? jsonResponse(200, recipe)
          : jsonResponse(404, { error: "Recipe not found." });
      }

      if (method === "POST" && path === "/api/recipes/search") {
        const request = recipeSearchSchema.parse(parseBody(event));
        return jsonResponse(200, searchRecipes(request satisfies RecipeSearchRequest));
      }

      if (method === "POST" && path === "/api/ai/recipe-suggestions") {
        const request = recipeSuggestionSchema.parse(parseBody(event));
        const retrieved = searchRecipes(request);
        const result = await aiProvider.generateRecipeSuggestions({
          ingredients: request.ingredients,
          dietaryPreferences: request.dietaryPreferences,
          retrievedRecipes: retrieved.retrievedRecipes,
          excludedRecipeIds: request.excludedRecipeIds,
          excludedRecipeTitles: request.excludedRecipeTitles,
        });
        return jsonResponse(200, {
          ...result,
          retrievedCount: retrieved.retrievedRecipes.length,
        });
      }

      if (method === "POST" && path === "/api/ai/substitutions") {
        const request = substitutionSchema.parse(parseBody(event));
        const recipe = request.recipeId.startsWith("generated-")
          ? request.recipe?.id === request.recipeId ? request.recipe : null
          : getRecipe(request.recipeId);
        if (!recipe) return jsonResponse(404, { error: "Recipe not found." });
        return jsonResponse(
          200,
          await aiProvider.suggestIngredientSubstitutions({
            recipe,
            dietaryPreferences: request.dietaryPreferences,
          }),
        );
      }

      if (method === "POST" && path === "/api/ai/explanation") {
        const request = explanationSchema.parse(parseBody(event));
        const recipe = getRecipe(request.recipeId);
        if (!recipe) return jsonResponse(404, { error: "Recipe not found." });
        const recipeMatch = createRecipeMatch(
          recipe,
          request.pantryIngredients,
        );
        const explanation = await aiProvider.explainRecipeRecommendation({
          recipe: recipeMatch,
          pantryIngredients: request.pantryIngredients,
        });
        return jsonResponse(200, explanation);
      }

      return jsonResponse(404, { error: "Route not found." });
    } catch (error) {
      if (error instanceof RangeError) {
        return jsonResponse(413, { error: error.message });
      }
      if (error instanceof SyntaxError || error instanceof z.ZodError) {
        return jsonResponse(400, { error: "Invalid request body." });
      }
      console.error("PantryPilot API request failed", error);
      return jsonResponse(502, {
        error: "The request could not be completed.",
      });
    }
  };
}

export const handler = createApiHandler(new BedrockAiProvider());
