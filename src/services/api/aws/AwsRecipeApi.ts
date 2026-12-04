import type {
  Recipe,
  RecipeRetrievalResult,
  RecipeSearchRequest,
} from "../../../types/recipe";
import type { RecipeApi } from "../recipeApi";
import { BackendRequestError, requestBackend } from "./backendClient";

export class AwsRecipeApi implements RecipeApi {
  constructor(private readonly baseUrl: string) {}

  getIngredientOptions(query = ""): Promise<string[]> {
    const search = query ? `?query=${encodeURIComponent(query)}` : "";
    return requestBackend(this.baseUrl, `/api/ingredients${search}`);
  }

  async getRecipeById(recipeId: string): Promise<Recipe | null> {
    try {
      return await requestBackend(
        this.baseUrl,
        `/api/recipes/${encodeURIComponent(recipeId)}`,
      );
    } catch (error) {
      if (error instanceof BackendRequestError && error.status === 404) {
        return null;
      }
      throw error;
    }
  }

  searchRecipes(request: RecipeSearchRequest): Promise<RecipeRetrievalResult> {
    return requestBackend(this.baseUrl, "/api/recipes/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });
  }
}
