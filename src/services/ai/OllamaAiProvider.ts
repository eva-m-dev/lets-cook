import type { DietaryPreference, Difficulty, Recipe, RecipeIngredient } from "../../types/recipe";
import type {
  AiProvider,
  IngredientSubstitution,
  RecommendationExplanationRequest,
  RecipeSuggestionRequest,
  RecipeSuggestionResponse,
  SubstitutionRequest,
  SubstitutionResponse,
} from "./aiProvider";

interface OllamaChatResponse {
  message?: { content?: string };
}

const normalize = (value: string) => value.trim().toLocaleLowerCase();

const substitutionInstructions =
  'You suggest ingredient swaps for a recipe. Respond only with JSON in this shape: {"suggestions":[{"originalIngredient":"","suggestedIngredient":"","rationale":""}]}. Give at most three swaps. Only use ingredients listed in the recipe, and make every swap satisfy all dietary preferences.';

const recipeInstructions = `Create exactly one practical, complete recipe using at least one of the pantry ingredients. Respect every dietary preference. Include quantities, clear safe cooking instructions, and realistic prep and cook times in minutes. Do not repeat a previously shown recipe.
For a vegan recipe, do not use animal products, including meat, fish, dairy, milk, eggs, or honey. For a gluten-free recipe, do not use wheat, barley, rye, or ordinary bread, pasta, and soy sauce. Use alternatives when needed and list them as missing unless they are actually in the pantry. Never label an incompatible recipe as suitable for a preference. If some pantry ingredients are incompatible, use at least one of the compatible ones; for example, use Rice when it is in the pantry and the other items do not fit the preferences.
For each ingredient, set pantryIngredient to the exact name from the pantry list if it is the same ingredient, or null if it is not in the pantry. At least one ingredient must have a pantryIngredient. Do not claim that a pantry ingredient is a different ingredient.
Include at least one ingredient using exactly the name from the pantry, and actually use it in the instructions.
Return only a JSON object with these fields: {"title":"...","description":"...","prepTimeMinutes":10,"cookTimeMinutes":20,"difficulty":"Easy","ingredients":[{"name":"...","quantity":"...","pantryIngredient":null}],"instructions":["..."],"dietaryTags":["Vegan"],"explanation":"..."}.
Difficulty must be "Easy", "Medium", or "Confident cook". Dietary tags may only be "Vegetarian", "Vegan", "Gluten-free", or "Dairy-free", and must include all requested preferences. Use an empty dietaryTags array if none apply.`;

const recipeSchema = {
  type: "object",
  properties: {
    title: { type: "string", minLength: 1 },
    description: { type: "string", minLength: 1 },
    prepTimeMinutes: { type: "integer", minimum: 0 },
    cookTimeMinutes: { type: "integer", minimum: 0 },
    difficulty: { type: "string", enum: ["Easy", "Medium", "Confident cook"] },
    ingredients: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        properties: {
          name: { type: "string", minLength: 1 },
          quantity: { type: "string", minLength: 1 },
          pantryIngredient: { type: ["string", "null"] },
        },
        required: ["name", "quantity", "pantryIngredient"],
        additionalProperties: false,
      },
    },
    instructions: {
      type: "array",
      minItems: 1,
      items: { type: "string", minLength: 1 },
    },
    dietaryTags: {
      type: "array",
      items: { type: "string", enum: ["Vegetarian", "Vegan", "Gluten-free", "Dairy-free"] },
    },
    explanation: { type: "string", minLength: 1 },
  },
  required: [
    "title", "description", "prepTimeMinutes", "cookTimeMinutes", "difficulty",
    "ingredients", "instructions", "dietaryTags", "explanation",
  ],
  additionalProperties: false,
};

class RecipeValidationError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

type GeneratedIngredient = RecipeIngredient & { pantryIngredient?: string | null };

function isIngredient(value: unknown): value is GeneratedIngredient {
  return isRecord(value) && isNonEmptyString(value.name) &&
    isNonEmptyString(value.quantity) &&
    (value.pantryIngredient === undefined || value.pantryIngredient === null ||
      typeof value.pantryIngredient === "string");
}

function isDifficulty(value: unknown): value is Difficulty {
  return value === "Easy" || value === "Medium" || value === "Confident cook";
}

function isDietaryPreference(value: unknown): value is DietaryPreference {
  return value === "Vegetarian" || value === "Vegan" ||
    value === "Gluten-free" || value === "Dairy-free";
}

function parseGeneratedRecipe(content: string, request: RecipeSuggestionRequest) {
  let value: unknown;
  try {
    value = JSON.parse(content);
  } catch {
    throw new RecipeValidationError("Ollama returned a recipe in an unexpected format.");
  }
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.title) ||
    !isNonEmptyString(value.description) ||
    !isNonEmptyString(value.explanation) ||
    !Number.isInteger(value.prepTimeMinutes) ||
    typeof value.prepTimeMinutes !== "number" ||
    value.prepTimeMinutes < 0 ||
    !Number.isInteger(value.cookTimeMinutes) ||
    typeof value.cookTimeMinutes !== "number" ||
    value.cookTimeMinutes < 0 ||
    !isDifficulty(value.difficulty) ||
    !Array.isArray(value.ingredients) ||
    !value.ingredients.length ||
    !value.ingredients.every(isIngredient) ||
    !Array.isArray(value.instructions) ||
    !value.instructions.length ||
    !value.instructions.every(isNonEmptyString) ||
    !Array.isArray(value.dietaryTags) ||
    !value.dietaryTags.every(isDietaryPreference)
  ) {
    throw new RecipeValidationError("Ollama returned an incomplete or invalid recipe.");
  }
  const title = value.title;
  if (
    request.excludedRecipeTitles?.some(
      (excludedTitle) => normalize(excludedTitle) === normalize(title),
    )
  ) {
    throw new RecipeValidationError("Ollama repeated a recipe.");
  }
  const dietaryTags = value.dietaryTags;
  const missingPreferences = request.dietaryPreferences.filter(
    (preference) => !dietaryTags.includes(preference),
  );
  if (missingPreferences.length) {
    throw new RecipeValidationError(
      `Ollama returned a recipe without the requested dietary preferences: ${missingPreferences.join(", ")}.`,
    );
  }

  const pantry = new Set(request.ingredients.map(normalize));
  const pantryMatches = value.ingredients.map(({ name, pantryIngredient }) => {
    if (pantry.has(normalize(name))) return true;
    return isNonEmptyString(pantryIngredient) && pantry.has(normalize(pantryIngredient));
  });
  const ingredients = value.ingredients.map(({ name, quantity }) => ({
    name: name.trim(),
    quantity: quantity.trim(),
  }));
  const availableIngredients = ingredients
    .map(({ name }) => name)
    .filter((_, index) => pantryMatches[index]);
  if (!availableIngredients.length) {
    throw new RecipeValidationError("Ollama returned a recipe without any matching pantry ingredients.");
  }
  const missingIngredients = ingredients
    .map(({ name }) => name)
    .filter((_, index) => !pantryMatches[index]);

  return {
    recipe: {
      id: `generated-${crypto.randomUUID()}`,
      title: value.title.trim(),
      description: value.description.trim(),
      imageUrl: `${import.meta.env.BASE_URL}generated-recipe.svg`,
      prepTimeMinutes: value.prepTimeMinutes,
      cookTimeMinutes: value.cookTimeMinutes,
      difficulty: value.difficulty,
      ingredients,
      instructions: value.instructions.map((instruction) => instruction.trim()),
      dietaryTags,
      availableIngredients,
      missingIngredients,
      matchPercent: Math.round((availableIngredients.length / ingredients.length) * 100),
    },
    explanation: value.explanation.trim(),
  };
}

function parseSubstitutions(
  content: string,
  recipe: Recipe,
): IngredientSubstitution[] {
  let items: unknown;
  try {
    items = (JSON.parse(content) as { suggestions?: unknown }).suggestions;
  } catch {
    items = undefined;
  }
  if (!Array.isArray(items)) {
    throw new Error("Ollama returned swaps in an unexpected format.");
  }

  const recipeIngredients = new Map(
    recipe.ingredients.map(({ name }) => [normalize(name), name]),
  );
  const seenIds = new Set<string>();
  return items.flatMap((item): IngredientSubstitution[] => {
    const { originalIngredient, suggestedIngredient, rationale } = (item ??
      {}) as Record<string, unknown>;
    if (
      typeof originalIngredient !== "string" ||
      typeof suggestedIngredient !== "string" ||
      typeof rationale !== "string" ||
      !suggestedIngredient.trim()
    ) {
      return [];
    }
    const original = recipeIngredients.get(normalize(originalIngredient));
    if (!original) return [];
    const id = `${recipe.id}-${normalize(original).replace(/\s+/g, "-")}`;
    if (seenIds.has(id)) return [];
    seenIds.add(id);
    return [
      {
        id,
        originalIngredient: original,
        suggestedIngredient: suggestedIngredient.trim(),
        rationale: rationale.trim(),
      },
    ];
  });
}

export class OllamaAiProvider implements AiProvider {
  constructor(
    private readonly baseUrl: string,
    private readonly model: string,
  ) {}

  private async chat(
    system: string,
    user: string,
    format?: "json" | typeof recipeSchema,
  ): Promise<string> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: this.model,
          stream: false,
          format,
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        }),
      });
    } catch {
      throw new Error(
        `Ollama is not reachable at ${this.baseUrl}. Start it with "ollama serve".`,
      );
    }
    if (!response.ok) {
      throw new Error(
        `Ollama returned ${response.status}. Check that the model "${this.model}" is installed with "ollama pull ${this.model}".`,
      );
    }
    const data = (await response.json()) as OllamaChatResponse;
    return data.message?.content?.trim() ?? "";
  }

  async explainRecipeRecommendation(
    request: RecommendationExplanationRequest,
  ): Promise<string> {
    const { recipe, pantryIngredients } = request;
    return this.chat(
      "You explain in one or two short, friendly sentences why a recipe suits the cook's pantry. Plain text only.",
      [
        `Pantry ingredients: ${pantryIngredients.join(", ") || "none"}`,
        `Recipe: ${recipe.title}`,
        `Available from pantry: ${recipe.availableIngredients.join(", ") || "none"}`,
        `Still needed: ${recipe.missingIngredients.join(", ") || "nothing"}`,
      ].join("\n"),
    );
  }

  async generateRecipeSuggestions(
    request: RecipeSuggestionRequest,
  ): Promise<RecipeSuggestionResponse> {
    const userPrompt = [
      `Pantry ingredients: ${request.ingredients.join(", ")}`,
      `Dietary preferences: ${request.dietaryPreferences.join(", ") || "None"}`,
      `Recipes already shown; do not repeat: ${request.excludedRecipeTitles?.join(", ") || "None"}`,
    ].join("\n");
    let prompt = userPrompt;
    let recommendation: ReturnType<typeof parseGeneratedRecipe>;
    try {
      recommendation = parseGeneratedRecipe(
        await this.chat(recipeInstructions, prompt, recipeSchema),
        request,
      );
    } catch (error) {
      if (!(error instanceof RecipeValidationError)) throw error;
      prompt = `${userPrompt}\nThe previous response was rejected: ${error.message} Create a different complete recipe that follows every requirement.`;
      try {
        recommendation = parseGeneratedRecipe(
          await this.chat(recipeInstructions, prompt, recipeSchema),
          request,
        );
      } catch (retryError) {
        if (!(retryError instanceof RecipeValidationError)) throw retryError;
        throw new Error(`${retryError.message} Please try again.`);
      }
    }

    return {
      providerName: "Ollama",
      simulated: false,
      promptContext: `${recipeInstructions}\n\n${prompt}`,
      recommendations: [recommendation],
    };
  }

  async suggestIngredientSubstitutions(
    request: SubstitutionRequest,
  ): Promise<SubstitutionResponse> {
    const { recipe, dietaryPreferences } = request;
    const content = await this.chat(
      substitutionInstructions,
      [
        `Recipe: ${recipe.title}`,
        `Ingredients: ${recipe.ingredients.map(({ name }) => name).join(", ")}`,
        `Dietary preferences: ${dietaryPreferences.join(", ") || "None"}`,
      ].join("\n"),
      "json",
    );

    return {
      providerName: "Ollama",
      simulated: false,
      suggestions: parseSubstitutions(content, recipe),
    };
  }
}
