import { beforeEach, describe, expect, it } from "vitest";
import { readRecipeAiReview, saveRecipeAiReview } from "./aiReviewStorage";

describe("AI review storage", () => {
  beforeEach(() => window.localStorage.clear());

  it("persists substitution decisions and feedback by recipe", () => {
    const review = {
      suggestions: {
        "lemony-chickpea-bowl-greek-yogurt": {
          status: "approved" as const,
          selectedIngredient: "unsweetened coconut yogurt",
        },
      },
      feedback: "This swap worked well.",
    };

    saveRecipeAiReview("lemony-chickpea-bowl", review);

    expect(readRecipeAiReview("lemony-chickpea-bowl")).toEqual(review);
    expect(readRecipeAiReview("another-recipe")).toEqual({
      suggestions: {},
      feedback: "",
    });
  });
});
