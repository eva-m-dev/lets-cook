import type {
  DietaryPreference,
  Recipe,
  RecipeMatch,
  RecipeRetrievalResult,
  RecipeSearchRequest,
} from "../../../src/types/recipe.ts";
import {
  demoIngredients,
  demoRecipes,
} from "../../../src/services/api/demo/recipes.ts";

const normalize = (value: string) => value.trim().toLocaleLowerCase();

export function getIngredientOptions(query = ""): string[] {
  const search = normalize(query);
  return demoIngredients.filter((ingredient) =>
    normalize(ingredient).includes(search),
  );
}

export function getRecipe(recipeId: string): Recipe | null {
  return demoRecipes.find((recipe) => recipe.id === recipeId) ?? null;
}

export function createRecipeMatch(
  recipe: Recipe,
  ingredients: string[],
): RecipeMatch {
  const pantry = new Set(ingredients.map(normalize));
  const availableIngredients = recipe.ingredients
    .map(({ name }) => name)
    .filter((name) => pantry.has(normalize(name)));
  const missingIngredients = recipe.ingredients
    .map(({ name }) => name)
    .filter((name) => !pantry.has(normalize(name)));

  return {
    ...recipe,
    availableIngredients,
    missingIngredients,
    matchPercent: Math.round(
      (availableIngredients.length / recipe.ingredients.length) * 100,
    ),
  };
}

export function searchRecipes(
  request: RecipeSearchRequest,
): RecipeRetrievalResult {
  const preferences = new Set<DietaryPreference>(request.dietaryPreferences);
  const retrievedRecipes = demoRecipes
    .filter((recipe) =>
      [...preferences].every((preference) =>
        recipe.dietaryTags.includes(preference),
      ),
    )
    .map((recipe) => createRecipeMatch(recipe, request.ingredients))
    .filter((recipe) => recipe.availableIngredients.length > 0)
    .sort(
      (first, second) =>
        second.matchPercent - first.matchPercent ||
        first.cookTimeMinutes - second.cookTimeMinutes,
    );

  return { retrievedRecipes };
}
