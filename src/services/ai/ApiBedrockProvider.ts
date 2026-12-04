import type {
  AiProvider,
  RecommendationExplanationRequest,
  RecipeSuggestionRequest,
  RecipeSuggestionResponse,
  SubstitutionRequest,
  SubstitutionResponse,
} from "./aiProvider";
import { requestBackend } from "../api/aws/backendClient";

export class ApiBedrockProvider implements AiProvider {
  constructor(private readonly baseUrl: string) {}

  generateRecipeSuggestions(
    request: RecipeSuggestionRequest,
  ): Promise<RecipeSuggestionResponse> {
    return requestBackend(this.baseUrl, "/api/ai/recipe-suggestions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });
  }

  suggestIngredientSubstitutions(
    request: SubstitutionRequest,
  ): Promise<SubstitutionResponse> {
    return requestBackend(this.baseUrl, "/api/ai/substitutions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipeId: request.recipe.id,
        ...(request.recipe.id.startsWith("generated-") && { recipe: request.recipe }),
        dietaryPreferences: request.dietaryPreferences,
      }),
    });
  }

  explainRecipeRecommendation(
    request: RecommendationExplanationRequest,
  ): Promise<string> {
    return requestBackend(this.baseUrl, "/api/ai/explanation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipeId: request.recipe.id,
        pantryIngredients: request.pantryIngredients,
      }),
    });
  }
}
