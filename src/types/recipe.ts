export type DietaryPreference =
  | "Vegetarian"
  | "Vegan"
  | "Gluten-free"
  | "Dairy-free";
export type Difficulty = "Easy" | "Medium" | "Confident cook";

export interface RecipeIngredient {
  name: string;
  quantity: string;
}

export interface Recipe {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  difficulty: Difficulty;
  ingredients: RecipeIngredient[];
  instructions: string[];
  dietaryTags: DietaryPreference[];
}

export interface RecipeSearchRequest {
  ingredients: string[];
  dietaryPreferences: DietaryPreference[];
}

export interface RecipeRetrievalResult {
  retrievedRecipes: RecipeMatch[];
}

export interface RecipeMatch extends Recipe {
  matchPercent: number;
  availableIngredients: string[];
  missingIngredients: string[];
}
