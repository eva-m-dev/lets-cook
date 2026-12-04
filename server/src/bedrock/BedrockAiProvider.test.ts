import { describe, expect, it, vi } from "vitest";
import type { BedrockRuntimeClient } from "@aws-sdk/client-bedrock-runtime";
import { createRecipeMatch } from "../recipes/recipeService";
import { BedrockAiProvider } from "./BedrockAiProvider";

const generatedRecipe = {
  title: "Lemony chickpea and spinach cakes",
  description: "Crisp-edged chickpea cakes with lemon and wilted greens.",
  prepTimeMinutes: 15,
  cookTimeMinutes: 20,
  difficulty: "Easy",
  ingredients: [
    { name: "chickpeas", quantity: "1 can, drained" },
    { name: "spinach", quantity: "2 handfuls" },
    { name: "lemon", quantity: "1/2, zested" },
    { name: "olive oil", quantity: "1 tbsp" },
  ],
  instructions: [
    "Mash half the chickpeas with lemon zest and a pinch of salt.",
    "Fold in spinach and the remaining chickpeas, then shape into small cakes.",
    "Pan-fry in olive oil until golden on both sides and serve with lemon.",
  ],
  dietaryTags: ["Vegan"],
  imageSourceRecipeId: "lemony-chickpea-bowl",
  explanation: "It uses chickpeas, spinach, and lemon already in your pantry.",
};

function createProvider() {
  const client = {
    send: vi.fn().mockResolvedValue({
      output: {
        message: {
          content: [
            {
              text: JSON.stringify({ recipes: [generatedRecipe] }),
            },
          ],
        },
      },
    }),
  } as unknown as BedrockRuntimeClient;
  return new BedrockAiProvider({ modelId: "test-model", client });
}

describe("BedrockAiProvider recipe generation", () => {
  it("returns a complete new recipe grounded in pantry ingredients", async () => {
    const provider = createProvider();
    const retrievedRecipe = createRecipeMatch(
      {
        id: "lemony-chickpea-bowl",
        title: "Lemony chickpea bowls",
        description: "Crispy chickpeas with herbed yogurt.",
        imageUrl: "https://example.test/chickpeas.jpg",
        prepTimeMinutes: 12,
        cookTimeMinutes: 18,
        difficulty: "Easy",
        ingredients: [
          { name: "chickpeas", quantity: "1 can" },
          { name: "spinach", quantity: "2 handfuls" },
        ],
        instructions: ["Roast the chickpeas and serve with spinach."],
        dietaryTags: ["Vegetarian"],
      },
      ["chickpeas", "spinach", "lemon"],
    );

    const response = await provider.generateRecipeSuggestions({
      ingredients: ["chickpeas", "spinach", "lemon"],
      dietaryPreferences: ["Vegan"],
      retrievedRecipes: [retrievedRecipe],
    });

    expect(response.providerName).toBe("Amazon Bedrock");
    expect(response.simulated).toBe(false);
    expect(response.recommendations).toHaveLength(1);
    expect(response.recommendations[0].recipe.id).toMatch(/^generated-/);
    expect(response.recommendations[0].recipe.id).not.toBe(retrievedRecipe.id);
    expect(response.recommendations[0].recipe.instructions).toHaveLength(3);
    expect(response.recommendations[0].recipe.matchPercent).toBe(75);
    expect(response.recommendations[0].recipe.dietaryTags).toContain("Vegan");
    expect(response.promptContext).toContain("Create up to three original");
  });

  it("does not return an already-shown generated title", async () => {
    const response = await createProvider().generateRecipeSuggestions({
      ingredients: ["chickpeas", "spinach", "lemon"],
      dietaryPreferences: [],
      retrievedRecipes: [],
      excludedRecipeTitles: [generatedRecipe.title],
    });

    expect(response.recommendations).toEqual([]);
  });
});
