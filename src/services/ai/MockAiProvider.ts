import type { DietaryPreference } from "../../types/recipe";
import type {
  AiProvider,
  RecommendationExplanationRequest,
  RecipeSuggestionRequest,
  RecipeSuggestionResponse,
  SubstitutionRequest,
  SubstitutionResponse,
} from "./aiProvider";
import { buildRecipeSuggestionPrompt } from "./prompts/recipeSuggestionPrompt";

interface SwapOption {
  ingredient: string;
  rationale: string;
  dietaryTags: DietaryPreference[];
  addressesPreferences?: DietaryPreference[];
}

const allPlantBased: DietaryPreference[] = [
  "Vegan",
  "Dairy-free",
  "Gluten-free",
];
const swapOptions: Record<string, SwapOption> = {
  "greek yogurt": {
    ingredient: "unsweetened coconut yogurt",
    rationale:
      "Keeps the cool, creamy contrast while making the dish dairy-free.",
    dietaryTags: allPlantBased,
    addressesPreferences: ["Vegan", "Dairy-free"],
  },
  chickpeas: {
    ingredient: "white beans",
    rationale:
      "A similarly creamy bean that works well with the same seasoning.",
    dietaryTags: allPlantBased,
  },
  spinach: {
    ingredient: "kale",
    rationale: "A sturdier green that holds its texture in warm dishes.",
    dietaryTags: allPlantBased,
  },
  lemon: {
    ingredient: "lime",
    rationale: "Brings the same bright acidity with a slightly floral edge.",
    dietaryTags: allPlantBased,
  },
  garlic: {
    ingredient: "shallot",
    rationale: "Adds a mellow allium note without the sharp garlic bite.",
    dietaryTags: allPlantBased,
  },
  cumin: {
    ingredient: "smoked paprika",
    rationale: "Adds gentle warmth and a little smoky depth.",
    dietaryTags: allPlantBased,
  },
  "cherry tomatoes": {
    ingredient: "diced red bell pepper",
    rationale: "Adds sweetness and color; cook until just tender.",
    dietaryTags: allPlantBased,
  },
  orzo: {
    ingredient: "short-grain rice",
    rationale: "A gluten-free pantry staple with a similar spoonable texture.",
    dietaryTags: allPlantBased,
    addressesPreferences: ["Gluten-free"],
  },
  parmesan: {
    ingredient: "nutritional yeast",
    rationale: "Brings a savory, cheesy finish without dairy.",
    dietaryTags: allPlantBased,
  },
  potatoes: {
    ingredient: "cauliflower florets",
    rationale: "Roast them the same way for a lighter, crisp-edged filling.",
    dietaryTags: allPlantBased,
  },
  tortillas: {
    ingredient: "lettuce cups",
    rationale:
      "A fresh, gluten-free wrap that keeps the filling front and center.",
    dietaryTags: allPlantBased,
    addressesPreferences: ["Gluten-free"],
  },
  avocado: {
    ingredient: "hummus",
    rationale: "Adds creamy richness and a little extra protein.",
    dietaryTags: allPlantBased,
  },
  "red cabbage": {
    ingredient: "carrot ribbons",
    rationale: "Keeps the fresh crunch and adds a naturally sweet note.",
    dietaryTags: allPlantBased,
  },
  pasta: {
    ingredient: "chickpea pasta",
    rationale: "A higher-protein option that is also gluten-free.",
    dietaryTags: allPlantBased,
  },
  parsley: {
    ingredient: "cilantro",
    rationale: "Gives the sauce a fresh, citrusy herbal note.",
    dietaryTags: allPlantBased,
  },
  peas: {
    ingredient: "edamame",
    rationale: "Keeps the pop of green and adds a little more bite.",
    dietaryTags: allPlantBased,
  },
  "white beans": {
    ingredient: "butter beans",
    rationale: "Their soft, buttery texture is a natural fit for this skillet.",
    dietaryTags: allPlantBased,
  },
  bread: {
    ingredient: "roasted polenta rounds",
    rationale: "A crisp, naturally gluten-free base for scooping up the beans.",
    dietaryTags: allPlantBased,
    addressesPreferences: ["Gluten-free"],
  },
  carrots: {
    ingredient: "butternut squash",
    rationale: "Brings a similar sweetness and becomes silky when simmered.",
    dietaryTags: allPlantBased,
  },
  "red lentils": {
    ingredient: "yellow split peas",
    rationale: "A hearty legume that thickens into a satisfying soup.",
    dietaryTags: allPlantBased,
  },
  onion: {
    ingredient: "leek",
    rationale: "A softer, sweeter allium that gently seasons the base.",
    dietaryTags: allPlantBased,
  },
  ginger: {
    ingredient: "ground ginger",
    rationale: "Use about one quarter as much and adjust to taste.",
    dietaryTags: allPlantBased,
  },
  "vegetable stock": {
    ingredient: "water with a spoonful of miso",
    rationale: "Adds savory depth; reduce extra salt until you taste it.",
    dietaryTags: allPlantBased,
  },
  "sweet potato": {
    ingredient: "pumpkin",
    rationale: "Roasts to tender, caramelized cubes with a similar sweetness.",
    dietaryTags: allPlantBased,
  },
  quinoa: {
    ingredient: "brown rice",
    rationale: "A hearty whole-grain base with a pleasantly chewy texture.",
    dietaryTags: allPlantBased,
  },
  tahini: {
    ingredient: "sunflower seed butter",
    rationale: "Makes a creamy, nut-free sauce with a mild toasted flavor.",
    dietaryTags: allPlantBased,
  },
  kale: {
    ingredient: "spinach",
    rationale: "Wilts quickly and keeps the bowl fresh and green.",
    dietaryTags: allPlantBased,
  },
  eggs: {
    ingredient: "chickpea flour batter",
    rationale:
      "Whisk with water and a pinch of kala namak for a plant-based set.",
    dietaryTags: allPlantBased,
    addressesPreferences: ["Vegan"],
  },
  feta: {
    ingredient: "seasoned tofu crumble",
    rationale: "Adds a salty, crumbly finish without dairy.",
    dietaryTags: allPlantBased,
    addressesPreferences: ["Vegan", "Dairy-free"],
  },
  milk: {
    ingredient: "oat milk",
    rationale: "Keeps the frittata mixture soft and dairy-free.",
    dietaryTags: ["Vegan", "Dairy-free"],
    addressesPreferences: ["Vegan", "Dairy-free"],
  },
  dill: {
    ingredient: "flat-leaf parsley",
    rationale: "Adds a clean herbal finish with a milder flavor.",
    dietaryTags: allPlantBased,
  },
  noodles: {
    ingredient: "rice noodles",
    rationale: "A gluten-free option that soaks up the sauce beautifully.",
    dietaryTags: allPlantBased,
  },
  "peanut butter": {
    ingredient: "sunflower seed butter",
    rationale: "Keeps the sauce creamy and makes it peanut-free.",
    dietaryTags: allPlantBased,
  },
  "soy sauce": {
    ingredient: "tamari",
    rationale: "Offers the same savory depth in a gluten-free form.",
    dietaryTags: allPlantBased,
    addressesPreferences: ["Gluten-free"],
  },
  cucumber: {
    ingredient: "crunchy celery",
    rationale: "Keeps the cool crunch with a little extra savoriness.",
    dietaryTags: allPlantBased,
  },
};

const normalize = (value: string) => value.trim().toLocaleLowerCase();
const wait = (milliseconds: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, milliseconds));

export class MockAiProvider implements AiProvider {
  async generateRecipeSuggestions(
    request: RecipeSuggestionRequest,
  ): Promise<RecipeSuggestionResponse> {
    await wait(520);
    const excludedRecipeIds = new Set(request.excludedRecipeIds ?? []);
    const availableRecipes = request.retrievedRecipes.filter(
      (recipe) => !excludedRecipeIds.has(recipe.id),
    );
    const recommendations = await Promise.all(
      availableRecipes.slice(0, 3).map(async (recipe) => ({
        recipe,
        explanation: await this.explainRecipeRecommendation({
          recipe,
          pantryIngredients: request.ingredients,
        }),
      })),
    );

    return {
      providerName: "Demo AI",
      simulated: true,
      promptContext: buildRecipeSuggestionPrompt(request),
      recommendations,
    };
  }

  async explainRecipeRecommendation(
    request: RecommendationExplanationRequest,
  ): Promise<string> {
    const { recipe } = request;
    const available = recipe.availableIngredients.join(", ");
    const missing = recipe.missingIngredients.length
      ? `${recipe.missingIngredients.length} ingredients are still needed.`
      : "You already have everything listed.";
    return `You have ${available}, giving this recipe a ${recipe.matchPercent}% pantry match. ${missing}`;
  }

  async suggestIngredientSubstitutions(
    request: SubstitutionRequest,
  ): Promise<SubstitutionResponse> {
    await wait(600);
    const preferences = new Set(request.dietaryPreferences);
    const suggestions = request.recipe.ingredients
      .flatMap(({ name }) => {
        const option = swapOptions[normalize(name)];
        if (
          !option ||
          ![...preferences].every((preference) =>
            option.dietaryTags.includes(preference),
          )
        )
          return [];
        return [
          {
            suggestion: {
              id: `${request.recipe.id}-${normalize(name).replace(/\s+/g, "-")}`,
              originalIngredient: name,
              suggestedIngredient: option.ingredient,
              rationale: option.rationale,
            },
            priority: [...preferences].filter((preference) =>
              option.addressesPreferences?.includes(preference),
            ).length,
          },
        ];
      })
      .sort((first, second) => second.priority - first.priority)
      .slice(0, 3)
      .map(({ suggestion }) => suggestion);

    return { providerName: "Demo AI", simulated: true, suggestions };
  }
}
