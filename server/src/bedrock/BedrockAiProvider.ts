import {
  BedrockRuntimeClient,
  ConverseCommand,
} from "@aws-sdk/client-bedrock-runtime";
import { createHash } from "node:crypto";
import { z } from "zod/v4";
import type {
  AiProvider,
  RecommendationExplanationRequest,
  RecipeSuggestionRequest,
  RecipeSuggestionResponse,
  SubstitutionRequest,
  SubstitutionResponse,
} from "../../../src/services/ai/aiProvider.ts";
import type { Recipe } from "../../../src/types/recipe.ts";
import { buildRecipeSuggestionPrompt } from "../../../src/services/ai/prompts/recipeSuggestionPrompt.ts";
import { createRecipeMatch } from "../recipes/recipeService";
import { demoRecipes } from "../../../src/services/api/demo/recipes.ts";

const generatedRecipeSchema = z.object({
  recipes: z
    .array(
      z.object({
        title: z.string().min(3).max(100),
        description: z.string().min(12).max(300),
        prepTimeMinutes: z.number().int().min(1).max(240),
        cookTimeMinutes: z.number().int().min(0).max(360),
        difficulty: z.enum(["Easy", "Medium", "Confident cook"]),
        ingredients: z
          .array(
            z.object({
              name: z.string().min(1).max(80),
              quantity: z.string().min(1).max(80),
            }),
          )
          .min(3)
          .max(25),
        instructions: z.array(z.string().min(10).max(500)).min(3).max(12),
        dietaryTags: z
          .array(z.enum(["Vegetarian", "Vegan", "Gluten-free", "Dairy-free"]))
          .max(4),
        imageSourceRecipeId: z.string().optional(),
        explanation: z.string().min(8).max(300),
      }),
    )
    .max(3),
});

const substitutionSchema = z.object({
  suggestions: z
    .array(
      z.object({
        originalIngredient: z.string(),
        suggestedIngredient: z.string(),
        rationale: z.string(),
      }),
    )
    .max(3),
});

const explanationSchema = z.object({ explanation: z.string() });

export class BedrockAiProvider implements AiProvider {
  private readonly client: BedrockRuntimeClient;
  private readonly modelId: string;

  constructor(
    options: {
      region?: string;
      modelId?: string;
      client?: BedrockRuntimeClient;
    } = {},
  ) {
    this.client =
      options.client ??
      new BedrockRuntimeClient({
        region: options.region ?? process.env.AWS_REGION,
      });
    this.modelId = options.modelId ?? process.env.BEDROCK_MODEL_ID ?? "";
  }

  async generateRecipeSuggestions(
    request: RecipeSuggestionRequest,
  ): Promise<RecipeSuggestionResponse> {
    const excludedIds = new Set(request.excludedRecipeIds ?? []);
    const excludedTitles = new Set(
      (request.excludedRecipeTitles ?? []).map(normalizeRecipeTitle),
    );
    const retrievedContext = request.retrievedRecipes.filter(
      (recipe) => !excludedIds.has(recipe.id),
    );
    const prompt = [
      buildRecipeSuggestionPrompt({
        ...request,
        retrievedRecipes: retrievedContext,
      }),
      'Create up to three original complete recipe ideas. Return JSON only using {"recipes":[{"title":string,"description":string,"prepTimeMinutes":number,"cookTimeMinutes":number,"difficulty":"Easy"|"Medium"|"Confident cook","ingredients":[{"name":string,"quantity":string}],"instructions":string[],"dietaryTags":string[],"imageSourceRecipeId":string,"explanation":string}]}. Use at least one pantry ingredient per recipe. imageSourceRecipeId must be an ID from the retrieved context, or omit it.',
    ].join("\n\n");
    const generated = await this.generateJson(
      "You are a careful cooking assistant. Create practical new recipes from the user's available ingredients. Respect every dietary preference, never claim medical suitability, and do not copy retrieved recipes verbatim.",
      prompt,
      generatedRecipeSchema,
    );
    const retrievedById = new Map(
      retrievedContext.map((recipe) => [recipe.id, recipe]),
    );
    const seenTitles = new Set([
      ...excludedTitles,
      ...retrievedContext.map((recipe) => normalizeRecipeTitle(recipe.title)),
    ]);
    const retrievedIngredientSignatures = new Set(
      retrievedContext.map((recipe) => ingredientSignature(recipe.ingredients)),
    );

    return {
      providerName: "Amazon Bedrock",
      simulated: false,
      promptContext: prompt,
      recommendations: generated.recipes.flatMap((candidate) => {
        const titleKey = normalizeRecipeTitle(candidate.title);
        if (
          seenTitles.has(titleKey) ||
          retrievedIngredientSignatures.has(
            ingredientSignature(candidate.ingredients),
          ) ||
          !request.dietaryPreferences.every((preference) =>
            candidate.dietaryTags.includes(preference),
          )
        )
          return [];

        const sourceRecipe = candidate.imageSourceRecipeId
          ? retrievedById.get(candidate.imageSourceRecipeId)
          : undefined;
        const recipe: Recipe = {
          id: createGeneratedRecipeId(candidate),
          title: candidate.title,
          description: candidate.description,
          imageUrl:
            sourceRecipe?.imageUrl ??
            retrievedContext[0]?.imageUrl ??
            demoRecipes[0].imageUrl,
          prepTimeMinutes: candidate.prepTimeMinutes,
          cookTimeMinutes: candidate.cookTimeMinutes,
          difficulty: candidate.difficulty,
          ingredients: candidate.ingredients,
          instructions: candidate.instructions,
          dietaryTags: candidate.dietaryTags,
        };
        const recipeMatch = createRecipeMatch(recipe, request.ingredients);
        if (recipeMatch.availableIngredients.length === 0) return [];
        seenTitles.add(titleKey);
        return [{ recipe: recipeMatch, explanation: candidate.explanation }];
      }),
    };
  }

  async suggestIngredientSubstitutions(
    request: SubstitutionRequest,
  ): Promise<SubstitutionResponse> {
    const prompt = [
      `Recipe: ${request.recipe.title}`,
      `Ingredients: ${request.recipe.ingredients.map(({ name, quantity }) => `${name} (${quantity})`).join(", ")}`,
      `Dietary preferences: ${request.dietaryPreferences.join(", ") || "None"}`,
      'Return JSON only, in the form {"suggestions":[{"originalIngredient":"...","suggestedIngredient":"...","rationale":"..."}]}. Only suggest ingredients present in the recipe.',
    ].join("\n");
    const generated = await this.generateJson(
      "Suggest practical food substitutions. Respect every dietary preference and avoid medical claims.",
      prompt,
      substitutionSchema,
    );
    const recipeIngredients = new Set(
      request.recipe.ingredients.map(({ name }) => name.toLocaleLowerCase()),
    );

    return {
      providerName: "Amazon Bedrock",
      simulated: false,
      suggestions: generated.suggestions
        .filter(({ originalIngredient }) =>
          recipeIngredients.has(originalIngredient.toLocaleLowerCase()),
        )
        .map((suggestion, index) => ({
          ...suggestion,
          id: `${request.recipe.id}-bedrock-${index + 1}`,
        })),
    };
  }

  async explainRecipeRecommendation(
    request: RecommendationExplanationRequest,
  ): Promise<string> {
    const prompt = [
      `Recipe: ${request.recipe.title}`,
      `Available ingredients: ${request.recipe.availableIngredients.join(", ") || "none"}`,
      `Missing ingredients: ${request.recipe.missingIngredients.join(", ") || "none"}`,
      `Pantry: ${request.pantryIngredients.join(", ")}`,
      'Return JSON only, in the form {"explanation":"..."}. Use only the supplied information.',
    ].join("\n");
    const result = await this.generateJson(
      "Explain recipe matches briefly and accurately. Do not claim to know anything beyond the provided data.",
      prompt,
      explanationSchema,
    );
    return result.explanation;
  }

  private async generateJson<Schema extends z.ZodType>(
    systemPrompt: string,
    prompt: string,
    schema: Schema,
  ): Promise<z.infer<Schema>> {
    if (!this.modelId) {
      throw new Error("BEDROCK_MODEL_ID must be configured on the server.");
    }

    const response = await this.client.send(
      new ConverseCommand({
        modelId: this.modelId,
        system: [{ text: systemPrompt }],
        messages: [{ role: "user", content: [{ text: prompt }] }],
        inferenceConfig: { maxTokens: 900, temperature: 0.2 },
      }),
    );
    const text = response.output?.message?.content
      ?.flatMap((block) => ("text" in block && block.text ? [block.text] : []))
      .join("");
    if (!text) throw new Error("Bedrock returned no text content.");

    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error(
        "Bedrock returned invalid JSON for a structured response.",
      );
    }
    return schema.parse(parsed);
  }
}

function normalizeRecipeTitle(title: string): string {
  return title.trim().toLocaleLowerCase().replace(/\s+/g, " ");
}

function ingredientSignature(ingredients: Array<{ name: string }>): string {
  return ingredients
    .map(({ name }) => name.trim().toLocaleLowerCase())
    .sort()
    .join("|");
}

function createGeneratedRecipeId(recipe: {
  title: string;
  ingredients: Array<{ name: string; quantity: string }>;
}): string {
  const identity = JSON.stringify({
    title: normalizeRecipeTitle(recipe.title),
    ingredients: recipe.ingredients
      .map(({ name, quantity }) => `${name.toLocaleLowerCase()}:${quantity}`)
      .sort(),
  });
  const slug = normalizeRecipeTitle(recipe.title)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  const digest = createHash("sha256")
    .update(identity)
    .digest("hex")
    .slice(0, 12);
  return `generated-${slug}-${digest}`;
}
