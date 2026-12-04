import { aiProvider } from "../ai";
import type {
  SubstitutionRequest,
  SubstitutionResponse,
} from "../ai/aiProvider";
import { recipeApi } from "../api";
import type {
  RecipeRetrievalResult,
  RecipeSearchRequest,
} from "../../types/recipe";

export interface SimulatedMcpTool<Input, Output> {
  name: string;
  description: string;
  execute(input: Input): Promise<Output>;
}

export const searchRecipesTool: SimulatedMcpTool<
  RecipeSearchRequest,
  RecipeRetrievalResult
> = {
  name: "search_recipes",
  description:
    "Search and rank local recipes using the ingredients and dietary preferences provided.",
  execute(input) {
    return recipeApi.searchRecipes(input);
  },
};

export const findSubstitutionsTool: SimulatedMcpTool<
  SubstitutionRequest,
  SubstitutionResponse
> = {
  name: "find_substitutions",
  description:
    "Suggest ingredient alternatives for a retrieved recipe while respecting dietary preferences.",
  execute(input) {
    return aiProvider.suggestIngredientSubstitutions(input);
  },
};
