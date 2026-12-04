import type { Recipe } from "../../../types/recipe";
import { requestBackend } from "./backendClient";

const baseUrl = import.meta.env.VITE_API_BASE_URL ?? "/";

export const cloudSavedRecipes = {
  list(): Promise<Recipe[]> {
    return requestBackend(baseUrl, "/api/saved-recipes");
  },
  save(recipe: Recipe): Promise<Recipe> {
    return requestBackend(baseUrl, `/api/saved-recipes/${encodeURIComponent(recipe.id)}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(recipe),
    });
  },
  remove(id: string): Promise<{ deleted: boolean }> {
    return requestBackend(baseUrl, `/api/saved-recipes/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};
