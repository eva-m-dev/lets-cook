import { DemoRecipeApi } from "./demo/DemoRecipeApi";
import { AwsRecipeApi } from "./aws/AwsRecipeApi";
import type { RecipeApi } from "./recipeApi";

const apiMode = import.meta.env.VITE_API_MODE ?? "demo";

function createRecipeApi(): RecipeApi {
  if (apiMode === "demo") {
    return new DemoRecipeApi({
      simulateErrors: import.meta.env.VITE_DEMO_API_SIMULATE_ERRORS === "true",
    });
  }
  if (apiMode === "aws") {
    return new AwsRecipeApi(import.meta.env.VITE_API_BASE_URL ?? "/");
  }
  throw new Error(
    `The ${apiMode} recipe provider is not available in this demo build.`,
  );
}

export const recipeApi = createRecipeApi();
