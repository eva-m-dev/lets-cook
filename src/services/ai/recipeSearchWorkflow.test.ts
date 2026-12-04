import { describe, expect, it } from "vitest";
import { executeRecipeSearchWorkflow } from "./recipeSearchWorkflow";

describe("recipe search workflow", () => {
  it("retrieves relevant context, invokes simulated tools, and creates three recommendations", async () => {
    const result = await executeRecipeSearchWorkflow({
      ingredients: ["chickpeas", "spinach", "lemon", "Greek yogurt"],
      dietaryPreferences: [],
    });

    expect(result.activity.ragStatus).toBe("Simulated");
    expect(result.activity.retrievedCount).toBeGreaterThan(
      result.recommendations.length,
    );
    expect(result.recommendations).toHaveLength(3);
    expect(result.recommendations[0].id).toBe("lemony-chickpea-bowl");
    expect(result.explanations["lemony-chickpea-bowl"]).toContain(
      "67% pantry match",
    );
    expect(result.activity.toolExecutions.map(({ name }) => name)).toEqual([
      "search_recipes",
      "find_substitutions",
    ]);
    expect(
      result.activity.steps[result.activity.steps.length - 1]?.status,
    ).toBe("waiting");
    expect(result.activity.promptContext).toContain("Retrieved recipe context");
  });

  it("returns an empty shortlist without invoking substitutions when nothing is retrieved", async () => {
    const result = await executeRecipeSearchWorkflow({
      ingredients: ["not-in-the-demo-pantry"],
      dietaryPreferences: [],
    });

    expect(result.recommendations).toEqual([]);
    expect(result.activity.retrievedCount).toBe(0);
    expect(result.activity.toolExecutions.map(({ name }) => name)).toEqual([
      "search_recipes",
    ]);
  });

  it("returns the next ranked batch without repeating shown recipes", async () => {
    const request = {
      ingredients: ["chickpeas", "spinach", "lemon", "Greek yogurt"],
      dietaryPreferences: [],
    };
    const firstBatch = await executeRecipeSearchWorkflow(request);
    const nextBatch = await executeRecipeSearchWorkflow(
      request,
      firstBatch.recommendations.map((recipe) => recipe.id),
    );
    const firstBatchIds = new Set(
      firstBatch.recommendations.map(({ id }) => id),
    );

    expect(nextBatch.recommendations).toHaveLength(3);
    expect(
      nextBatch.recommendations.every(({ id }) => !firstBatchIds.has(id)),
    ).toBe(true);
    expect(nextBatch.recommendations[0].id).not.toBe(
      firstBatch.recommendations[0].id,
    );
    expect(nextBatch.hasMoreRecommendations).toBe(true);
  });
});
