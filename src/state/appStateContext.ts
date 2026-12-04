import { createContext, useContext } from "react";
import type { DietaryPreference, Recipe, RecipeMatch } from "../types/recipe";
import type { RecipeSearchActivity } from "../types/workflow";
import type { RecipeApprovalStatus } from "../types/workflow";

export interface AppState {
  ingredients: string[];
  dietaryPreferences: DietaryPreference[];
  savedRecipeIds: string[];
  savedRecipesLoading: boolean;
  savedRecipesError: string | null;
  savedRecipesLoadFailed: boolean;
  isUpdatingSavedRecipes: boolean;
  retrySavedRecipes: () => void;
  recipeApprovalStatuses: Record<string, RecipeApprovalStatus>;
  generatedRecipeCache: Record<string, Recipe>;
  matches: RecipeMatch[];
  hasMoreRecipes: boolean;
  isLoadingMoreRecipes: boolean;
  moreRecipesError: string | null;
  recommendationExplanations: Record<string, string>;
  searchActivity: RecipeSearchActivity | null;
  isSearching: boolean;
  error: string | null;
  addIngredients: (ingredients: string[]) => void;
  removeIngredient: (ingredient: string) => void;
  togglePreference: (preference: DietaryPreference) => void;
  saveRecipe: (recipeId: string) => void;
  removeSavedRecipe: (recipeId: string) => void | Promise<void>;
  setRecipeApproval: (
    recipeId: string,
    status: Exclude<RecipeApprovalStatus, "pending">,
    recipe?: Recipe,
  ) => void | Promise<void>;
  findRecipes: () => Promise<void>;
  loadMoreRecipes: () => Promise<void>;
}

export const AppStateContext = createContext<AppState | null>(null);

export function useAppState(): AppState {
  const context = useContext(AppStateContext);
  if (!context)
    throw new Error("useAppState must be used within AppStateProvider");
  return context;
}
