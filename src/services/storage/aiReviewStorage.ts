import { readStoredValue, writeStoredValue } from "./localStorage";

export type ReviewStatus = "pending" | "approved" | "rejected";

export interface SuggestionReview {
  status: ReviewStatus;
  selectedIngredient: string;
  originalIngredient?: string;
}

export interface RecipeAiReview {
  suggestions: Record<string, SuggestionReview>;
  feedback: string;
}

const storageKey = "pantrypilot.ai-reviews.v1";

export function readRecipeAiReview(recipeId: string): RecipeAiReview {
  const reviews = readStoredValue<Record<string, RecipeAiReview>>(
    storageKey,
    {},
  );
  return reviews[recipeId] ?? { suggestions: {}, feedback: "" };
}

export function saveRecipeAiReview(
  recipeId: string,
  review: RecipeAiReview,
): void {
  const reviews = readStoredValue<Record<string, RecipeAiReview>>(
    storageKey,
    {},
  );
  writeStoredValue(storageKey, { ...reviews, [recipeId]: review });
}
