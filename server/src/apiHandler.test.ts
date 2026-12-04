import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  AiProvider,
  RecipeSuggestionRequest,
} from "../../src/services/ai/aiProvider.ts";
import { createApiHandler } from "./apiHandler";
import type { SavedRecipeRepository } from "./recipes/savedRecipeRepository";
import type { Recipe } from "../../src/types/recipe";
import { demoRecipes } from "../../src/services/api/demo/recipes";
import { Client } from "@modelcontextprotocol/client";

function makeEvent(
  method: string,
  rawPath: string,
  body?: unknown,
  queryStringParameters?: Record<string, string>,
): APIGatewayProxyEventV2 {
  return {
    version: "2.0",
    routeKey: `${method} ${rawPath}`,
    rawPath,
    rawQueryString: "",
    headers: {},
    requestContext: {
      accountId: "test-account",
      apiId: "test-api",
      domainName: "test.execute-api.test.amazonaws.com",
      domainPrefix: "test",
      http: {
        method,
        path: rawPath,
        protocol: "HTTP/1.1",
        sourceIp: "127.0.0.1",
        userAgent: "vitest",
      },
      requestId: "test-request",
      routeKey: `${method} ${rawPath}`,
      stage: "$default",
      time: "20/Nov/2026:00:00:00 +0000",
      timeEpoch: 0,
    },
    isBase64Encoded: false,
    body: body === undefined ? undefined : JSON.stringify(body),
    queryStringParameters,
  } as APIGatewayProxyEventV2;
}

describe("AWS Lambda API handler", () => {
  const provider: AiProvider = {
    generateRecipeSuggestions: vi.fn(
      async (request: RecipeSuggestionRequest) => ({
        providerName: "Amazon Bedrock",
        simulated: false,
        promptContext: "retrieved context",
        recommendations: request.retrievedRecipes.slice(0, 3).map((recipe) => ({
          recipe,
          explanation: "Good pantry match",
        })),
      }),
    ),
    suggestIngredientSubstitutions: vi.fn(async () => ({
      providerName: "Amazon Bedrock",
      simulated: false,
      suggestions: [],
    })),
    explainRecipeRecommendation: vi.fn(async () => "Good pantry match"),
  };

  beforeEach(() => vi.clearAllMocks());

  it("returns recipe details and 404 for an unknown recipe", async () => {
    const handler = createApiHandler(provider);

    const found = await handler(
      makeEvent("GET", "/api/recipes/lemony-chickpea-bowl"),
    );
    const missing = await handler(makeEvent("GET", "/api/recipes/missing"));

    expect(found.statusCode).toBe(200);
    expect(JSON.parse(found.body ?? "{}").title).toBe("Lemony chickpea bowls");
    expect(missing.statusCode).toBe(404);
  });

  it("ranks the bundled recipe catalog using the requested pantry", async () => {
    const handler = createApiHandler(provider);
    const response = await handler(
      makeEvent("POST", "/api/recipes/search", {
        ingredients: ["chickpeas", "spinach", "lemon", "Greek yogurt"],
        dietaryPreferences: [],
      }),
    );
    const result = JSON.parse(response.body ?? "{}");

    expect(response.statusCode).toBe(200);
    expect(result.retrievedRecipes[0].id).toBe("lemony-chickpea-bowl");
    expect(result.retrievedRecipes[0].matchPercent).toBe(67);
  });

  it("builds Bedrock recommendation context from server-side recipe data", async () => {
    const calls = vi.spyOn(Client.prototype, "callTool");
    const handler = createApiHandler(provider);
    try {
      const response = await handler(
        makeEvent("POST", "/api/ai/recipe-suggestions", {
          ingredients: ["chickpeas", "spinach", "lemon"],
          dietaryPreferences: [],
          retrievedRecipes: [{ id: "client-controlled-recipe" }],
        }),
      );
      expect(response.statusCode).toBe(200);
      expect(calls).not.toHaveBeenCalled();
      expect(provider.generateRecipeSuggestions).toHaveBeenCalledWith(
        expect.objectContaining({
          ingredients: ["chickpeas", "spinach", "lemon"],
          retrievedRecipes: expect.arrayContaining([
            expect.objectContaining({ id: "lemony-chickpea-bowl" }),
          ]),
        }),
      );
      expect(JSON.parse(response.body ?? "{}")).toMatchObject({
        simulated: false,
        retrievedCount: expect.any(Number),
      });
      expect(JSON.parse(response.body ?? "{}")).not.toHaveProperty("mcpActivity");
    } finally {
      calls.mockRestore();
    }
  });

  it("rejects malformed requests and unknown routes", async () => {
    const handler = createApiHandler(provider);
    const invalid = await handler(
      makeEvent("POST", "/api/recipes/search", { ingredients: "not-an-array" }),
    );
    const unknown = await handler(makeEvent("GET", "/api/not-a-route"));

    expect(invalid.statusCode).toBe(400);
    expect(unknown.statusCode).toBe(404);
  });

  it("isolates saved recipes using the verified JWT subject", async () => {
    const records = new Map<string, Map<string, Recipe>>();
    const repository: SavedRecipeRepository = {
      async list(userId) { return [...(records.get(userId)?.values() ?? [])]; },
      async save(userId, recipe) {
        const userRecipes = records.get(userId) ?? new Map<string, Recipe>();
        userRecipes.set(recipe.id, recipe);
        records.set(userId, userRecipes);
      },
      async remove(userId, id) { records.get(userId)?.delete(id); },
    };
    const handler = createApiHandler(provider, repository);
    const asUser = (event: APIGatewayProxyEventV2, sub: string) => ({
      ...event,
      requestContext: { ...event.requestContext, authorizer: { jwt: { claims: { sub } } } },
    });
    const recipe = { ...demoRecipes[0], id: "generated-example", title: "Generated recipe" };
    const path = `/api/saved-recipes/${recipe.id}`;

    expect((await handler(makeEvent("GET", "/api/saved-recipes"))).statusCode).toBe(401);
    expect((await handler(asUser(makeEvent("PUT", path, { ...recipe, userId: "bob" }), "alice"))).statusCode).toBe(200);
    expect(JSON.parse((await handler(asUser(makeEvent("GET", "/api/saved-recipes"), "bob"))).body ?? "[]")).toEqual([]);
    await handler(asUser(makeEvent("DELETE", path), "bob"));
    expect(JSON.parse((await handler(asUser(makeEvent("GET", "/api/saved-recipes"), "alice"))).body ?? "[]"))
      .toEqual([recipe]);
    expect((await handler(asUser(makeEvent("PUT", "/api/saved-recipes/other", recipe), "alice"))).statusCode).toBe(400);
    expect((await handler(asUser(makeEvent("DELETE", path), "alice"))).statusCode).toBe(200);
    expect(JSON.parse((await handler(asUser(makeEvent("GET", "/api/saved-recipes"), "alice"))).body ?? "[]")).toEqual([]);
  });

  it("accepts a complete generated recipe for Bedrock substitutions", async () => {
    const calls = vi.spyOn(Client.prototype, "callTool");
    const handler = createApiHandler(provider);
    const recipe = { ...demoRecipes[0], id: "generated-example" };
    try {
      const response = await handler(makeEvent("POST", "/api/ai/substitutions", {
        recipeId: recipe.id,
        recipe,
        dietaryPreferences: [],
      }));
      expect(response.statusCode).toBe(200);
      expect(calls).not.toHaveBeenCalled();
      expect(provider.suggestIngredientSubstitutions).toHaveBeenCalledWith({
        recipe,
        dietaryPreferences: [],
      });
    } finally {
      calls.mockRestore();
    }
  });

  it("keeps concurrent substitution requests isolated", async () => {
    const handler = createApiHandler(provider);
    const first = { ...demoRecipes[0], id: "generated-first" };
    const second = { ...demoRecipes[1], id: "generated-second" };
    const responses = await Promise.all([first, second].map((recipe) =>
      handler(makeEvent("POST", "/api/ai/substitutions", {
        recipeId: recipe.id,
        recipe,
        dietaryPreferences: [],
      })),
    ));
    expect(responses.map((response) => response.statusCode)).toEqual([200, 200]);
    expect(provider.suggestIngredientSubstitutions).toHaveBeenCalledWith({ recipe: first, dietaryPreferences: [] });
    expect(provider.suggestIngredientSubstitutions).toHaveBeenCalledWith({ recipe: second, dietaryPreferences: [] });
  });

  it("reports Bedrock failures rather than returning a successful response", async () => {
    vi.mocked(provider.suggestIngredientSubstitutions).mockRejectedValueOnce(new Error("Bedrock unavailable"));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const response = await createApiHandler(provider)(makeEvent("POST", "/api/ai/substitutions", {
        recipeId: demoRecipes[0].id,
        dietaryPreferences: [],
      }));
      expect(response.statusCode).toBe(502);
      expect(log).toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });
});
