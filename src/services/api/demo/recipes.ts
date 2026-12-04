import type { Recipe } from "../../../types/recipe";
import { additionalRecipes } from "./additionalRecipes";

const starterRecipes: Recipe[] = [
  {
    id: "lemony-chickpea-bowl",
    title: "Lemony chickpea bowls",
    description:
      "Crispy chickpeas, cool herby yogurt and a bright squeeze of lemon.",
    imageUrl:
      "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=960&q=85",
    prepTimeMinutes: 12,
    cookTimeMinutes: 18,
    difficulty: "Easy",
    ingredients: [
      { name: "chickpeas", quantity: "1 can, drained" },
      { name: "spinach", quantity: "2 handfuls" },
      { name: "lemon", quantity: "1, zested and juiced" },
      { name: "Greek yogurt", quantity: "1/2 cup" },
      { name: "garlic", quantity: "1 clove" },
      { name: "cumin", quantity: "1 tsp" },
    ],
    instructions: [
      "Heat the oven to 220 C. Pat the chickpeas dry, toss with olive oil, cumin, salt and pepper, then roast until crisp, about 20 minutes.",
      "Stir the yogurt with the lemon zest, half the juice, grated garlic and a pinch of salt.",
      "Toss the spinach with the remaining lemon juice and a little olive oil until just glossy.",
      "Spoon the lemon yogurt into bowls, add the warm chickpeas and spinach, and finish with extra lemon zest.",
    ],
    dietaryTags: ["Vegetarian", "Gluten-free"],
  },
  {
    id: "tomato-spinach-orzo",
    title: "One-pan tomato orzo",
    description: "Jammy tomatoes and tender orzo finished with wilted greens.",
    imageUrl:
      "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=960&q=85",
    prepTimeMinutes: 8,
    cookTimeMinutes: 22,
    difficulty: "Easy",
    ingredients: [
      { name: "cherry tomatoes", quantity: "2 cups" },
      { name: "spinach", quantity: "2 handfuls" },
      { name: "orzo", quantity: "1 cup" },
      { name: "garlic", quantity: "2 cloves" },
      { name: "vegetable stock", quantity: "2 cups" },
      { name: "parmesan", quantity: "1/3 cup, grated" },
    ],
    instructions: [
      "Warm olive oil in a deep skillet. Add the tomatoes with a pinch of salt and cook until they begin to burst, 5 to 6 minutes.",
      "Stir in the garlic and orzo. Pour in the stock and bring to a gentle simmer.",
      "Cover and cook, stirring once or twice, until the orzo is tender and most of the stock is absorbed, about 10 minutes.",
      "Fold in the spinach until wilted, then finish with parmesan and black pepper.",
    ],
    dietaryTags: ["Vegetarian"],
  },
  {
    id: "crispy-potato-tacos",
    title: "Crispy potato tacos",
    description:
      "Golden spiced potatoes with avocado, lime and crunchy cabbage.",
    imageUrl:
      "https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?auto=format&fit=crop&w=960&q=85",
    prepTimeMinutes: 15,
    cookTimeMinutes: 25,
    difficulty: "Easy",
    ingredients: [
      { name: "potatoes", quantity: "3 medium" },
      { name: "tortillas", quantity: "6 small corn" },
      { name: "avocado", quantity: "1 ripe" },
      { name: "lime", quantity: "1" },
      { name: "red cabbage", quantity: "2 cups, shredded" },
      { name: "smoked paprika", quantity: "1 tsp" },
    ],
    instructions: [
      "Heat the oven to 220 C. Toss the diced potatoes with olive oil, smoked paprika and salt, then roast until browned and tender, 25 minutes.",
      "Toss the shredded cabbage with half the lime juice and a pinch of salt. Mash the avocado with the remaining juice.",
      "Warm the corn tortillas in a dry skillet until soft and lightly charred at the edges.",
      "Fill each tortilla with crispy potatoes, cabbage and avocado. Serve while the potatoes are hot.",
    ],
    dietaryTags: ["Vegan", "Gluten-free"],
  },
  {
    id: "green-goddess-pasta",
    title: "Green goddess pasta",
    description:
      "A quick, lemony herb sauce coats pasta and any greens on hand.",
    imageUrl:
      "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=960&q=85",
    prepTimeMinutes: 10,
    cookTimeMinutes: 15,
    difficulty: "Easy",
    ingredients: [
      { name: "pasta", quantity: "300g" },
      { name: "spinach", quantity: "2 cups" },
      { name: "lemon", quantity: "1" },
      { name: "Greek yogurt", quantity: "1/2 cup" },
      { name: "parsley", quantity: "1 bunch" },
      { name: "peas", quantity: "1 cup" },
    ],
    instructions: [
      "Bring salted water to a boil and cook the pasta until just shy of al dente. Reserve a mug of pasta water before draining.",
      "Add the peas and spinach to the pot for the final minute of cooking, then drain with the pasta.",
      "Blend the yogurt, parsley, lemon zest and juice with a splash of pasta water until smooth and vivid green.",
      "Toss the pasta with the sauce, loosening with more pasta water as needed. Season and serve with extra lemon.",
    ],
    dietaryTags: ["Vegetarian"],
  },
  {
    id: "tomato-white-bean-skillet",
    title: "Tomato & white bean skillet",
    description:
      "A cozy skillet of creamy beans, sweet tomatoes and crusty toast.",
    imageUrl:
      "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=960&q=85",
    prepTimeMinutes: 8,
    cookTimeMinutes: 20,
    difficulty: "Easy",
    ingredients: [
      { name: "cherry tomatoes", quantity: "2 cups" },
      { name: "white beans", quantity: "2 cans" },
      { name: "garlic", quantity: "3 cloves" },
      { name: "spinach", quantity: "2 handfuls" },
      { name: "bread", quantity: "4 slices" },
      { name: "basil", quantity: "1 small bunch" },
    ],
    instructions: [
      "Toast the bread until crisp and set aside. Warm olive oil in a wide skillet over medium heat.",
      "Add the garlic and tomatoes with a pinch of salt. Cook until the tomatoes soften and their juices make a light sauce.",
      "Stir in the drained beans with a splash of water and simmer gently for 5 minutes.",
      "Fold in the spinach until wilted. Tear in the basil and serve with the toast for scooping.",
    ],
    dietaryTags: ["Vegan"],
  },
  {
    id: "carrot-lentil-soup",
    title: "Carrot & red lentil soup",
    description: "A silky, warming soup with ginger, toasted seeds and lemon.",
    imageUrl:
      "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=960&q=85",
    prepTimeMinutes: 12,
    cookTimeMinutes: 28,
    difficulty: "Easy",
    ingredients: [
      { name: "carrots", quantity: "5 medium" },
      { name: "red lentils", quantity: "1 cup" },
      { name: "onion", quantity: "1" },
      { name: "ginger", quantity: "1 thumb" },
      { name: "vegetable stock", quantity: "4 cups" },
      { name: "lemon", quantity: "1/2" },
    ],
    instructions: [
      "Warm olive oil in a saucepan. Add the chopped onion and carrots and cook until softened, about 8 minutes.",
      "Stir in the grated ginger and lentils, then pour in the stock. Bring to a boil.",
      "Lower the heat and simmer until the lentils collapse and carrots are tender, 20 to 25 minutes.",
      "Blend until smooth, loosen with water if needed, and season with lemon juice, salt and pepper.",
    ],
    dietaryTags: ["Vegan", "Gluten-free", "Dairy-free"],
  },
  {
    id: "roasted-veg-grain-bowl",
    title: "Roasted veg grain bowl",
    description:
      "Caramelized seasonal vegetables over grains with a tahini drizzle.",
    imageUrl:
      "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=960&q=85",
    prepTimeMinutes: 15,
    cookTimeMinutes: 30,
    difficulty: "Easy",
    ingredients: [
      { name: "sweet potato", quantity: "1 large" },
      { name: "quinoa", quantity: "1 cup" },
      { name: "chickpeas", quantity: "1 can" },
      { name: "tahini", quantity: "2 tbsp" },
      { name: "lemon", quantity: "1" },
      { name: "kale", quantity: "2 cups" },
    ],
    instructions: [
      "Heat the oven to 220 C. Toss diced sweet potato and chickpeas with oil, salt and pepper; roast until golden, about 25 minutes.",
      "Rinse the quinoa and cook in salted water according to the package directions. Fluff with a fork.",
      "Whisk tahini with lemon juice, a pinch of salt and enough warm water to make a pourable dressing.",
      "Massage the kale with a little dressing, then add quinoa and roasted vegetables. Finish with the remaining dressing.",
    ],
    dietaryTags: ["Vegan", "Gluten-free", "Dairy-free"],
  },
  {
    id: "spinach-feta-frittata",
    title: "Spinach & feta frittata",
    description: "Soft, savory eggs with greens and a salty, golden feta top.",
    imageUrl:
      "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=960&q=85",
    prepTimeMinutes: 10,
    cookTimeMinutes: 16,
    difficulty: "Easy",
    ingredients: [
      { name: "eggs", quantity: "6" },
      { name: "spinach", quantity: "3 handfuls" },
      { name: "feta", quantity: "1/2 cup" },
      { name: "onion", quantity: "1/2" },
      { name: "milk", quantity: "2 tbsp" },
      { name: "dill", quantity: "2 tbsp" },
    ],
    instructions: [
      "Heat the oven grill to high. Whisk the eggs with milk, salt and black pepper.",
      "Soften the onion in an oven-safe skillet with a little oil. Add the spinach and stir until wilted.",
      "Pour in the eggs and cook over low heat until the edges are set and the center is still soft, about 6 minutes.",
      "Scatter over feta and dill, then place under the grill until puffed and just set, 2 to 3 minutes.",
    ],
    dietaryTags: ["Vegetarian", "Gluten-free"],
  },
  {
    id: "ginger-peanut-noodles",
    title: "Ginger peanut noodles",
    description:
      "Slurpable noodles with a savory peanut-lime sauce and fresh crunch.",
    imageUrl:
      "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=960&q=85",
    prepTimeMinutes: 12,
    cookTimeMinutes: 10,
    difficulty: "Easy",
    ingredients: [
      { name: "noodles", quantity: "250g" },
      { name: "peanut butter", quantity: "3 tbsp" },
      { name: "lime", quantity: "1" },
      { name: "ginger", quantity: "1 thumb" },
      { name: "soy sauce", quantity: "2 tbsp" },
      { name: "cucumber", quantity: "1/2" },
    ],
    instructions: [
      "Whisk the peanut butter, soy sauce, lime juice and finely grated ginger with a few tablespoons of hot water until smooth.",
      "Cook the noodles in salted water according to the package directions. Reserve a little cooking water, then drain.",
      "Toss the warm noodles with the sauce, adding cooking water a spoonful at a time until glossy.",
      "Top with thinly sliced cucumber and serve with extra lime. Add chili oil if you like a little heat.",
    ],
    dietaryTags: ["Vegan", "Dairy-free"],
  },
];

export const demoRecipes: Recipe[] = [...starterRecipes, ...additionalRecipes];

const pantryStaples = [
  "avocado",
  "basil",
  "bread",
  "carrots",
  "cherry tomatoes",
  "chickpeas",
  "cucumber",
  "dill",
  "eggs",
  "feta",
  "garlic",
  "ginger",
  "Greek yogurt",
  "kale",
  "lemon",
  "lime",
  "milk",
  "noodles",
  "onion",
  "orzo",
  "parmesan",
  "parsley",
  "pasta",
  "peas",
  "potatoes",
  "quinoa",
  "red cabbage",
  "red lentils",
  "smoked paprika",
  "spinach",
  "sweet potato",
  "tahini",
  "tortillas",
  "vegetable stock",
  "white beans",
];

export const demoIngredients = [
  ...new Set([
    ...pantryStaples,
    ...demoRecipes.flatMap((recipe) =>
      recipe.ingredients.map(({ name }) => name),
    ),
  ]),
].sort((first, second) => first.localeCompare(second));
