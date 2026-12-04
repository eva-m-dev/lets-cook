import { describe, expect, it } from "vitest";
import { DemoRecipeApi } from "./DemoRecipeApi";
import { demoIngredients, demoRecipes } from "./recipes";

describe("DemoRecipeApi", () => {
  it("provides 50 unique recipes with instructions and searchable ingredients", () => {
    const recipeIds = demoRecipes.map(({ id }) => id);
    const ingredientNames = new Set(
      demoRecipes.flatMap(({ ingredients }) =>
        ingredients.map(({ name }) => name),
      ),
    );

    expect(demoRecipes).toHaveLength(50);
    expect(new Set(recipeIds).size).toBe(recipeIds.length);
    expect(
      demoRecipes.every(
        (recipe) =>
          recipe.ingredients.length >= 5 && recipe.instructions.length >= 3,
      ),
    ).toBe(true);
    expect(
      [...ingredientNames].every((ingredient) =>
        demoIngredients.includes(ingredient),
      ),
    ).toBe(true);
  });

  it("ranks recipes by pantry overlap and returns matched and missing ingredients", async () => {
    const { retrievedRecipes } = await new DemoRecipeApi().searchRecipes({
      ingredients: ["Chickpeas", "spinach", "lemon", "Greek yogurt"],
      dietaryPreferences: [],
    });

    expect(retrievedRecipes.length).toBeGreaterThan(3);
    expect(retrievedRecipes[0].title).toBe("Lemony chickpea bowls");
    expect(retrievedRecipes[0].availableIngredients).toEqual([
      "chickpeas",
      "spinach",
      "lemon",
      "Greek yogurt",
    ]);
    expect(retrievedRecipes[0].matchPercent).toBe(67);
    expect(retrievedRecipes[0].missingIngredients).toContain("garlic");
  });

  it("honors every selected dietary preference", async () => {
    const { retrievedRecipes } = await new DemoRecipeApi().searchRecipes({
      ingredients: ["potatoes", "chickpeas"],
      dietaryPreferences: ["Vegan", "Gluten-free"],
    });

    expect(
      retrievedRecipes.every(
        (recipe) =>
          recipe.dietaryTags.includes("Vegan") &&
          recipe.dietaryTags.includes("Gluten-free"),
      ),
    ).toBe(true);
  });

  it("looks up full recipe details by id and returns null for an unknown id", async () => {
    const api = new DemoRecipeApi();
    const recipe = await api.getRecipeById("lemony-chickpea-bowl");
    const missingRecipe = await api.getRecipeById("not-a-recipe");

    expect(recipe?.ingredients[0]).toEqual({
      name: "chickpeas",
      quantity: "1 can, drained",
    });
    expect(recipe?.instructions).toHaveLength(4);
    expect(missingRecipe).toBeNull();
  });

  it("can deterministically simulate search, lookup, and autocomplete failures", async () => {
    const api = new DemoRecipeApi({ simulateErrors: true });

    await expect(api.getIngredientOptions()).rejects.toThrow(
      "Simulated DemoAPI failure",
    );
    await expect(api.getRecipeById("lemony-chickpea-bowl")).rejects.toThrow(
      "Simulated DemoAPI failure",
    );
    await expect(
      api.searchRecipes({ ingredients: ["chickpeas"], dietaryPreferences: [] }),
    ).rejects.toThrow("Simulated DemoAPI failure");
  });
});
