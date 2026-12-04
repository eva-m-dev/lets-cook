import type {
  Recipe,
  RecipeSearchRequest,
  RecipeRetrievalResult,
} from "../../types/recipe";

export interface RecipeApi {
  getIngredientOptions(query?: string): Promise<string[]>;
  getRecipeById(recipeId: string): Promise<Recipe | null>;
  searchRecipes(request: RecipeSearchRequest): Promise<RecipeRetrievalResult>;
}
