import type { RecipeApi } from "../recipeApi";
import type {
  DietaryPreference,
  RecipeSearchRequest,
  RecipeRetrievalResult,
} from "../../../types/recipe";
import { demoIngredients, demoRecipes } from "./recipes";

const normalize = (value: string) => value.trim().toLocaleLowerCase();
const wait = (milliseconds: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, milliseconds));

export interface DemoRecipeApiOptions {
  simulateErrors?: boolean;
}

export class DemoRecipeApi implements RecipeApi {
  constructor(private readonly options: DemoRecipeApiOptions = {}) {}

  private throwSimulatedError() {
    const shouldFail =
      this.options.simulateErrors ??
      import.meta.env.VITE_DEMO_API_SIMULATE_ERRORS === "true";
    if (shouldFail) throw new Error("Simulated DemoAPI failure");
  }

  async getIngredientOptions(query = ""): Promise<string[]> {
    await wait(120);
    this.throwSimulatedError();
    const normalizedQuery = normalize(query);
    return demoIngredients.filter((ingredient) =>
      normalize(ingredient).includes(normalizedQuery),
    );
  }

  async getRecipeById(recipeId: string) {
    await wait(260);
    this.throwSimulatedError();
    return demoRecipes.find((recipe) => recipe.id === recipeId) ?? null;
  }

  async searchRecipes(
    request: RecipeSearchRequest,
  ): Promise<RecipeRetrievalResult> {
    await wait(450);
    this.throwSimulatedError();
    const pantry = new Set(request.ingredients.map(normalize));
    const preferences = new Set<DietaryPreference>(request.dietaryPreferences);

    const retrievedRecipes = demoRecipes
      .filter((recipe) =>
        [...preferences].every((preference) =>
          recipe.dietaryTags.includes(preference),
        ),
      )
      .map((recipe) => {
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
      })
      .filter((recipe) => recipe.availableIngredients.length > 0)
      .sort(
        (first, second) =>
          second.matchPercent - first.matchPercent ||
          first.cookTimeMinutes - second.cookTimeMinutes,
      );

    return { retrievedRecipes };
  }
}
