import { afterEach, describe, expect, it, vi } from "vitest";
import { demoRecipes } from "../api/demo/recipes";
import { OllamaAiProvider } from "./OllamaAiProvider";

const recipe = demoRecipes[0];
const [first] = recipe.ingredients;

const ollamaReply = (content: string) =>
  new Response(JSON.stringify({ message: { content } }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

const generatedRecipe = {
  title: "Lemon chickpea skillet",
  description: "A quick pantry meal.",
  prepTimeMinutes: 10,
  cookTimeMinutes: 15,
  difficulty: "Easy",
  ingredients: [
    { name: "chickpeas", quantity: "1 can" },
    { name: "lemon", quantity: "1" },
  ],
  instructions: ["Warm the chickpeas.", "Add lemon and serve."],
  dietaryTags: ["Vegan"],
  explanation: "Uses your chickpeas.",
};

describe("OllamaAiProvider", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("keeps only swaps for ingredients in the recipe and reports a non-simulated provider", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      ollamaReply(
        JSON.stringify({
          suggestions: [
            {
              originalIngredient: first.name,
              suggestedIngredient: "tofu",
              rationale: "Plant protein.",
            },
            {
              originalIngredient: "Not in this recipe",
              suggestedIngredient: "tempeh",
              rationale: "Ignored.",
            },
          ],
        }),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const response = await new OllamaAiProvider(
      "http://localhost:11434",
      "llama3.1:8b",
    ).suggestIngredientSubstitutions({
      recipe,
      dietaryPreferences: [],
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://localhost:11434/api/chat");
    expect(JSON.parse(init.body)).toMatchObject({
      model: "llama3.1:8b",
      stream: false,
      format: "json",
    });
    expect(response.providerName).toBe("Ollama");
    expect(response.simulated).toBe(false);
    expect(response.suggestions).toEqual([
      expect.objectContaining({
        originalIngredient: first.name,
        suggestedIngredient: "tofu",
      }),
    ]);
  });

  it("explains an unreachable Ollama server instead of returning demo output", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));

    await expect(
      new OllamaAiProvider("http://localhost:11434", "llama3.1:8b")
        .suggestIngredientSubstitutions({ recipe, dietaryPreferences: [] }),
    ).rejects.toThrow(/not reachable/);
  });

  it("rejects replies that are not the expected JSON shape", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(ollamaReply("Sure!")));

    await expect(
      new OllamaAiProvider("http://localhost:11434", "llama3.1:8b")
        .suggestIngredientSubstitutions({ recipe, dietaryPreferences: [] }),
    ).rejects.toThrow(/unexpected format/);
  });

  it("generates a complete recipe from the pantry without retrieved recipes", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      ollamaReply(JSON.stringify(generatedRecipe)),
    );
    vi.stubGlobal("fetch", fetchMock);
    const response = await new OllamaAiProvider(
      "http://localhost:11434",
      "llama3.1:8b",
    ).generateRecipeSuggestions({
      ingredients: ["chickpeas"],
      dietaryPreferences: ["Vegan"],
      retrievedRecipes: [],
      excludedRecipeTitles: ["An earlier recipe"],
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).format).toMatchObject({
      type: "object",
      required: expect.arrayContaining(["title", "ingredients", "instructions"]),
    });
    expect(response.promptContext).toContain("An earlier recipe");
    expect(response.recommendations).toHaveLength(1);
    expect(response.recommendations[0]).toMatchObject({
      recipe: {
        id: expect.stringMatching(/^generated-/),
        title: "Lemon chickpea skillet",
        instructions: generatedRecipe.instructions,
        availableIngredients: ["chickpeas"],
        missingIngredients: ["lemon"],
        matchPercent: 50,
      },
      explanation: "Uses your chickpeas.",
    });
  });

  it("retries once when Ollama returns an invalid recipe", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(ollamaReply(JSON.stringify({
        ...generatedRecipe,
        instructions: [],
      })))
      .mockResolvedValueOnce(ollamaReply(JSON.stringify(generatedRecipe)));
    vi.stubGlobal("fetch", fetchMock);
    const result = await new OllamaAiProvider("http://localhost:11434", "llama3.1:8b")
      .generateRecipeSuggestions({
        ingredients: ["chickpeas"],
        dietaryPreferences: ["Vegan"],
        retrievedRecipes: [],
      });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).messages[1].content)
      .toContain("previous response was rejected");
    expect(result.recommendations[0].recipe.title).toBe("Lemon chickpea skillet");
  });

  it("does not retry a connection failure", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("offline"));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      new OllamaAiProvider("http://localhost:11434", "llama3.1:8b")
        .generateRecipeSuggestions({
          ingredients: ["chickpeas"],
          dietaryPreferences: [],
          retrievedRecipes: [],
        }),
    ).rejects.toThrow("not reachable");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("uses the model's pantry mapping for differently named ingredients", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(ollamaReply(JSON.stringify({
      ...generatedRecipe,
      ingredients: [
        { name: "canned chickpeas", quantity: "1 can", pantryIngredient: "chickpeas" },
        { name: "rice", quantity: "1 cup", pantryIngredient: "not in pantry" },
      ],
    }))));
    const result = await new OllamaAiProvider("http://localhost:11434", "llama3.1:8b")
      .generateRecipeSuggestions({
        ingredients: ["chickpeas"],
        dietaryPreferences: ["Vegan"],
        retrievedRecipes: [],
      });
    expect(result.recommendations[0].recipe.availableIngredients).toEqual(["canned chickpeas"]);
    expect(result.recommendations[0].recipe.missingIngredients).toEqual(["rice"]);
  });

  it.each([
    [{ ...generatedRecipe, instructions: [] }, "invalid recipe"],
    [{ ...generatedRecipe, dietaryTags: [] }, "dietary preferences"],
    [{ ...generatedRecipe, ingredients: [{ name: "rice", quantity: "1 cup" }] }, "matching pantry"],
    [{ ...generatedRecipe, title: "An earlier recipe" }, "repeated a recipe"],
  ])("rejects unusable generated recipes", async (result, message) => {
    const fetchMock = vi.fn().mockImplementation(
      async () => ollamaReply(JSON.stringify(result)),
    );
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      new OllamaAiProvider("http://localhost:11434", "llama3.1:8b")
        .generateRecipeSuggestions({
          ingredients: ["chickpeas"],
          dietaryPreferences: ["Vegan"],
          retrievedRecipes: [],
          excludedRecipeTitles: ["An earlier recipe"],
        }),
    ).rejects.toThrow(message);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
