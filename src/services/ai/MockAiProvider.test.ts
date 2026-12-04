import { describe, expect, it } from "vitest";
import { demoRecipes } from "../api/demo/recipes";
import { MockAiProvider } from "./MockAiProvider";

describe("MockAiProvider", () => {
  it("returns simulated, typed swaps that respect dietary preferences", async () => {
    const response = await new MockAiProvider().suggestIngredientSubstitutions({
      recipe: demoRecipes[0],
      dietaryPreferences: ["Vegan", "Dairy-free"],
    });

    expect(response.providerName).toBe("Demo AI");
    expect(response.simulated).toBe(true);
    expect(response.suggestions.length).toBeGreaterThan(0);
    expect(
      response.suggestions.find(
        ({ originalIngredient }) => originalIngredient === "Greek yogurt",
      )?.suggestedIngredient,
    ).toBe("unsweetened coconut yogurt");
  });
});
