import type {
  DietaryPreference,
  Recipe,
  RecipeMatch,
} from "../../types/recipe";

export interface SubstitutionRequest {
  recipe: Recipe;
  dietaryPreferences: DietaryPreference[];
}

export interface IngredientSubstitution {
  id: string;
  originalIngredient: string;
  suggestedIngredient: string;
  rationale: string;
}

export interface SubstitutionResponse {
  providerName: string;
  simulated: boolean;
  suggestions: IngredientSubstitution[];
}

export interface RecipeSuggestionRequest {
  ingredients: string[];
  dietaryPreferences: DietaryPreference[];
  retrievedRecipes: RecipeMatch[];
  excludedRecipeIds?: string[];
  excludedRecipeTitles?: string[];
}

export interface GeneratedRecipeRecommendation {
  recipe: RecipeMatch;
  explanation: string;
}

export interface RecipeSuggestionResponse {
  providerName: string;
  simulated: boolean;
  promptContext: string;
  recommendations: GeneratedRecipeRecommendation[];
  retrievedCount?: number;
}

export interface RecommendationExplanationRequest {
  recipe: RecipeMatch;
  pantryIngredients: string[];
}

export interface AiProvider {
  generateRecipeSuggestions(
    request: RecipeSuggestionRequest,
  ): Promise<RecipeSuggestionResponse>;
  suggestIngredientSubstitutions(
    request: SubstitutionRequest,
  ): Promise<SubstitutionResponse>;
  explainRecipeRecommendation(
    request: RecommendationExplanationRequest,
  ): Promise<string>;
}
