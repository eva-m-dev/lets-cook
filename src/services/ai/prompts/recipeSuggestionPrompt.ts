import type { RecipeSuggestionRequest } from "../aiProvider";

export function buildRecipeSuggestionPrompt(
  request: RecipeSuggestionRequest,
): string {
  const pantry = request.ingredients.length
    ? request.ingredients.join(", ")
    : "No ingredients provided";
  const preferences = request.dietaryPreferences.length
    ? request.dietaryPreferences.join(", ")
    : "None";
  const excludedRecipes = request.excludedRecipeTitles?.length
    ? request.excludedRecipeTitles.join(", ")
    : request.excludedRecipeIds?.join(", ") || "None";
  const retrievedContext = request.retrievedRecipes.length
    ? request.retrievedRecipes
        .map(
          (recipe) =>
            `- ${recipe.title}: ${recipe.matchPercent}% pantry match; available: ${recipe.availableIngredients.join(", ") || "none"}; missing: ${recipe.missingIngredients.join(", ") || "none"}`,
        )
        .join("\n")
    : "No recipes were retrieved.";

  return [
    "Use the pantry ingredients, dietary preferences, and retrieved recipe context to prepare up to three relevant recommendations. Retrieved recipe context is reference material; avoid returning a recipe the user has already seen.",
    `Pantry ingredients: ${pantry}`,
    `Dietary preferences: ${preferences}`,
    `Recipes already shown; do not repeat or closely paraphrase them: ${excludedRecipes}`,
    `Retrieved recipe context:\n${retrievedContext}`,
  ].join("\n\n");
}
