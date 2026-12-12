export type RecipeDiet = "Vegetarian" | "Vegan" | "Eggetarian" | "Non-vegetarian";

export type Recipe = {
  title: string;
  cuisine: string;
  time_minutes: number;
  difficulty: string;
  uses: string[];
  ingredients: string[];
  steps: string[];
  tip: string;
  video_search: string;
};

const animalFoodPattern =
  /\b(beef|pork|lamb|mutton|chicken|turkey|duck|fish|salmon|tuna|cod|sardines?|mackerel|anchov(?:y|ies)|trout|tilapia|herring|halibut|bass|snapper|pomfret|seafood|prawns?|shrimps?|crab|lobster)\b/i;
const eggPattern = /\beggs?\b/i;
const dairyPattern = /\b(dairy|milk|curd|yogh?urt|butter|ghee|paneer|cheese|cream|whey|casein)\b/i;
const honeyPattern = /\bhoney\b/i;
const fishPattern =
  /\b(fish|salmon|tuna|cod|sardines?|mackerel|anchov(?:y|ies)|trout|tilapia|herring|halibut|bass|snapper|pomfret)\b/i;
const eggFoodPattern = /\beggs?\b/i;

export function isRecipeDietCompatible(recipes: Recipe[], diet: RecipeDiet): boolean {
  if (diet === "Non-vegetarian") return true;

  const recipeText = recipes
    .flatMap((recipe) => [
      recipe.title,
      recipe.cuisine,
      ...recipe.uses,
      ...recipe.ingredients,
      ...recipe.steps,
      recipe.tip,
      recipe.video_search,
    ])
    .join(" ");

  if (animalFoodPattern.test(recipeText)) return false;
  if (diet === "Vegetarian" && eggPattern.test(recipeText)) return false;
  if (
    diet === "Vegan" &&
    (eggPattern.test(recipeText) || dairyPattern.test(recipeText) || honeyPattern.test(recipeText))
  ) {
    return false;
  }
  return true;
}

export function findFishFood(items: string[]): string | undefined {
  return items.find((item) => fishPattern.test(item));
}

export function recipesIncludeFish(recipes: Recipe[]): boolean {
  return recipes.some((recipe) =>
    fishPattern.test([recipe.title, ...recipe.uses, ...recipe.ingredients].join(" ")),
  );
}

function isAllowedFallbackIngredient(item: string, diet: RecipeDiet): boolean {
  if (diet === "Non-vegetarian") return true;
  if (animalFoodPattern.test(item)) return false;
  if (diet === "Vegetarian" && eggPattern.test(item)) return false;
  if (
    diet === "Vegan" &&
    (eggPattern.test(item) || dairyPattern.test(item) || honeyPattern.test(item))
  ) {
    return false;
  }
  return true;
}

function makeFishRecipe(fish: string): Recipe {
  return {
    title: `Easy ${fish} Curry`,
    cuisine: "Indian",
    time_minutes: 30,
    difficulty: "Easy",
    uses: [fish],
    ingredients: [fish, "onion", "tomato", "oil", "water", "salt", "basic spices", "rice or roti"],
    steps: [
      "Rinse the fish and cut it into serving-sized pieces.",
      "Heat a little oil in a pan and soften the chopped onion.",
      "Add tomato, salt and basic spices; cook until the tomato breaks down.",
      "Stir in a little water to make a light curry sauce.",
      "Add the fish pieces and gently coat them in the sauce.",
      "Cover and simmer until the fish is opaque and flakes easily.",
      "Taste the sauce and serve hot with rice or roti.",
    ],
    tip: "Handle raw fish separately and cook it thoroughly.",
    video_search: `easy ${fish} curry recipe`,
  };
}

function makeProteinRecipe(protein: string): Recipe {
  return {
    title: `Easy ${protein} Curry`,
    cuisine: "Indian",
    time_minutes: 35,
    difficulty: "Easy",
    uses: [protein],
    ingredients: [
      protein,
      "onion",
      "tomato",
      "oil",
      "water",
      "salt",
      "basic spices",
      "rice or roti",
    ],
    steps: [
      `Cut the ${protein} into small, even-sized pieces.`,
      "Heat a little oil in a pan and soften the chopped onion.",
      "Add tomato, salt and basic spices; cook until the tomato breaks down.",
      `Add the ${protein} and stir until the pieces are coated in the spices.`,
      "Add a little water, cover and simmer until thoroughly cooked.",
      "Check the largest piece is fully cooked before turning off the heat.",
      "Taste the sauce and serve hot with rice or roti.",
    ],
    tip: "Handle raw meat separately and cook it thoroughly.",
    video_search: `easy ${protein} curry recipe`,
  };
}

function makeEggRecipe(eggs: string): Recipe {
  return {
    title: "Quick Egg Bhurji",
    cuisine: "Indian",
    time_minutes: 15,
    difficulty: "Easy",
    uses: [eggs],
    ingredients: [eggs, "onion", "tomato", "oil", "salt", "basic spices", "roti or bread"],
    steps: [
      "Crack the eggs into a bowl, season lightly and beat them.",
      "Heat a little oil in a pan and soften the chopped onion.",
      "Add tomato and basic spices; cook until soft.",
      "Pour in the beaten eggs.",
      "Stir gently over medium heat until the eggs are fully set.",
      "Taste and adjust the seasoning.",
      "Serve hot with roti or bread.",
    ],
    tip: "Cook the eggs fully and serve immediately.",
    video_search: "easy egg bhurji recipe",
  };
}

function recipeIndexForFood(expiring: string[], food: string, recipeCount: number): number {
  const index = expiring.indexOf(food);
  return index < 0 ? recipeCount - 1 : Math.min(index, recipeCount - 1);
}

export function makeFallbackRecipes(
  expiring: string[],
  others: string[],
  diet: RecipeDiet,
): Recipe[] {
  const available = [...expiring, ...others];
  const fish = diet === "Non-vegetarian" ? findFishFood(available) : undefined;
  const protein =
    diet === "Non-vegetarian"
      ? available.find((item) => animalFoodPattern.test(item) && !fishPattern.test(item))
      : undefined;
  const eggs =
    diet === "Eggetarian" ? available.find((item) => eggFoodPattern.test(item)) : undefined;
  const isGenericFood = (item: string) =>
    isAllowedFallbackIngredient(item, diet) &&
    !animalFoodPattern.test(item) &&
    !eggFoodPattern.test(item) &&
    !dairyPattern.test(item);
  const allowedExpiring = expiring.filter(isGenericFood);
  const allowedOthers = others.filter(isGenericFood);
  const used = allowedExpiring.slice(0, 3);
  const main = allowedExpiring[0] || allowedOthers[0] || "vegetables";
  const pantry = (items: string[]) => [...new Set([...items, ...used])].filter(Boolean);

  const isVegan = diet === "Vegan";
  const dairy = isVegan ? [] : ["curd or yogurt (optional)"];
  const common = ["salt", "oil", "basic spices"];

  const recipes: Recipe[] = [
    {
      title: `Quick ${main} Vegetable Pulao`,
      cuisine: "Indian",
      time_minutes: 25,
      difficulty: "Easy",
      uses: used,
      ingredients: pantry(["1 cup rice", main, "onion", "mixed vegetables", ...common]),
      steps: [
        "Wash the rice and keep it aside.",
        "Chop the available vegetables and the expiring ingredient into small pieces.",
        "Heat a little oil in a pot and sauté onion with basic spices.",
        "Add the vegetables and stir for 2–3 minutes.",
        "Add the rice, water and salt; mix gently.",
        "Cover and cook until the rice is soft and the water is absorbed.",
        "Rest for 5 minutes, fluff gently and serve warm.",
      ],
      tip: "Use only vegetables that are still fresh and safe to eat. Adjust the water according to the rice.",
      video_search: "easy Indian vegetable pulao recipe",
    },
    {
      title: `Simple ${main} Pan Stir-Fry`,
      cuisine: "Everyday",
      time_minutes: 15,
      difficulty: "Easy",
      uses: used,
      ingredients: pantry([main, "onion", "any available vegetables", ...common]),
      steps: [
        "Wash and chop the ingredients into bite-sized pieces.",
        "Heat oil in a pan over medium heat.",
        "Add onion and cook until it softens.",
        "Add the expiring ingredient and other vegetables.",
        "Season with salt and basic spices.",
        "Stir-fry until the vegetables are cooked but not mushy.",
        "Serve hot with rice, roti or bread.",
      ],
      tip: "Add softer ingredients near the end so they do not overcook.",
      video_search: "easy Indian vegetable stir fry recipe",
    },
    {
      title: "Easy Savory Pantry Pancakes",
      cuisine: "Fusion",
      time_minutes: 20,
      difficulty: "Easy",
      uses: used,
      ingredients: pantry([
        "1 cup wheat flour or gram flour",
        main,
        "water",
        "onion",
        "salt",
        ...common,
      ]),
      steps: [
        "Place the flour in a bowl and add salt.",
        "Add water gradually and mix into a pourable batter.",
        "Finely chop the expiring ingredient and onion.",
        "Fold the chopped ingredients into the batter.",
        "Heat a lightly oiled pan over medium heat.",
        "Pour in a small ladle of batter and spread it gently.",
        "Cook both sides until golden and serve hot.",
      ],
      tip: "If the ingredient is already soft, mash or chop it finely before adding it to the batter.",
      video_search: "easy savory vegetable pancake recipe",
    },
    {
      title: "Quick Mixed Vegetable Curry",
      cuisine: "Indian",
      time_minutes: 25,
      difficulty: "Easy",
      uses: used,
      ingredients: pantry([
        main,
        "other available vegetables",
        "onion",
        "tomato",
        ...common,
        ...dairy,
      ]),
      steps: [
        "Wash and chop the vegetables.",
        "Heat oil in a pan and sauté chopped onion.",
        "Add tomato and basic spices; cook until soft.",
        "Add the expiring ingredient and other vegetables.",
        "Add a little water, cover and simmer until cooked.",
        isVegan
          ? "Simmer until all the vegetables are tender."
          : "If suitable for your diet, stir in a little curd at low heat or leave it out.",
        "Taste, adjust seasoning and serve with rice or roti.",
      ],
      tip: isVegan
        ? "Do not use ingredients that smell, look or feel spoiled."
        : "For a vegan version, skip the curd. Do not use ingredients that smell, look or feel spoiled.",
      video_search: "easy Indian mixed vegetable curry recipe",
    },
  ];

  if (fish) {
    recipes[recipeIndexForFood(expiring, fish, recipes.length)] = makeFishRecipe(fish);
  } else if (protein) {
    recipes[recipeIndexForFood(expiring, protein, recipes.length)] = makeProteinRecipe(protein);
  } else if (eggs) {
    recipes[recipeIndexForFood(expiring, eggs, recipes.length)] = makeEggRecipe(eggs);
  }

  return recipes;
}
