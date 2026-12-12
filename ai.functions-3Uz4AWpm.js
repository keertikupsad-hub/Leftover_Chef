import { t as createServerFn } from "./createServerFn-2udDiHDd.js";
import { t as createServerRpc } from "./createServerRpc-Dc-bjmrg.js";
import { t as requireSupabaseAuth } from "./auth-middleware-4rHPtlDg.js";
import { z } from "zod";
import { streamResponse } from "@lovable.dev/ai-gateway";
//#region src/lib/ai.server.ts
/** Run a structured-output request on the default text model and parse the JSON. */
async function runJson(name, schema, prompt, image) {
	const content = [{
		type: "input_text",
		text: prompt
	}];
	if (image) content.push({
		type: "input_image",
		image_url: image,
		detail: "high"
	});
	const stream = await streamResponse({
		model: "openai/gpt-6-astra",
		input: [{
			role: "user",
			content
		}],
		text: { format: {
			type: "json_schema",
			name,
			schema,
			strict: true
		} }
	});
	let text = "";
	for await (const ev of stream) if (ev.type === "response.output_text.delta") text += ev.delta;
	return JSON.parse(text);
}
//#endregion
//#region src/lib/recipe-diets.ts
var animalFoodPattern = /\b(beef|pork|lamb|mutton|chicken|turkey|duck|fish|salmon|tuna|cod|sardines?|mackerel|anchov(?:y|ies)|trout|tilapia|herring|halibut|bass|snapper|pomfret|seafood|prawns?|shrimps?|crab|lobster)\b/i;
var eggPattern = /\beggs?\b/i;
var dairyPattern = /\b(dairy|milk|curd|yogh?urt|butter|ghee|paneer|cheese|cream|whey|casein)\b/i;
var honeyPattern = /\bhoney\b/i;
var fishPattern = /\b(fish|salmon|tuna|cod|sardines?|mackerel|anchov(?:y|ies)|trout|tilapia|herring|halibut|bass|snapper|pomfret)\b/i;
var eggFoodPattern = /\beggs?\b/i;
function isRecipeDietCompatible(recipes, diet) {
	if (diet === "Non-vegetarian") return true;
	const recipeText = recipes.flatMap((recipe) => [
		recipe.title,
		recipe.cuisine,
		...recipe.uses,
		...recipe.ingredients,
		...recipe.steps,
		recipe.tip,
		recipe.video_search
	]).join(" ");
	if (animalFoodPattern.test(recipeText)) return false;
	if (diet === "Vegetarian" && eggPattern.test(recipeText)) return false;
	if (diet === "Vegan" && (eggPattern.test(recipeText) || dairyPattern.test(recipeText) || honeyPattern.test(recipeText))) return false;
	return true;
}
function findFishFood(items) {
	return items.find((item) => fishPattern.test(item));
}
function recipesIncludeFish(recipes) {
	return recipes.some((recipe) => fishPattern.test([
		recipe.title,
		...recipe.uses,
		...recipe.ingredients
	].join(" ")));
}
function isAllowedFallbackIngredient(item, diet) {
	if (diet === "Non-vegetarian") return true;
	if (animalFoodPattern.test(item)) return false;
	if (diet === "Vegetarian" && eggPattern.test(item)) return false;
	if (diet === "Vegan" && (eggPattern.test(item) || dairyPattern.test(item) || honeyPattern.test(item))) return false;
	return true;
}
function makeFishRecipe(fish) {
	return {
		title: `Easy ${fish} Curry`,
		cuisine: "Indian",
		time_minutes: 30,
		difficulty: "Easy",
		uses: [fish],
		ingredients: [
			fish,
			"onion",
			"tomato",
			"oil",
			"water",
			"salt",
			"basic spices",
			"rice or roti"
		],
		steps: [
			"Rinse the fish and cut it into serving-sized pieces.",
			"Heat a little oil in a pan and soften the chopped onion.",
			"Add tomato, salt and basic spices; cook until the tomato breaks down.",
			"Stir in a little water to make a light curry sauce.",
			"Add the fish pieces and gently coat them in the sauce.",
			"Cover and simmer until the fish is opaque and flakes easily.",
			"Taste the sauce and serve hot with rice or roti."
		],
		tip: "Handle raw fish separately and cook it thoroughly.",
		video_search: `easy ${fish} curry recipe`
	};
}
function makeProteinRecipe(protein) {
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
			"rice or roti"
		],
		steps: [
			`Cut the ${protein} into small, even-sized pieces.`,
			"Heat a little oil in a pan and soften the chopped onion.",
			"Add tomato, salt and basic spices; cook until the tomato breaks down.",
			`Add the ${protein} and stir until the pieces are coated in the spices.`,
			"Add a little water, cover and simmer until thoroughly cooked.",
			"Check the largest piece is fully cooked before turning off the heat.",
			"Taste the sauce and serve hot with rice or roti."
		],
		tip: "Handle raw meat separately and cook it thoroughly.",
		video_search: `easy ${protein} curry recipe`
	};
}
function makeEggRecipe(eggs) {
	return {
		title: "Quick Egg Bhurji",
		cuisine: "Indian",
		time_minutes: 15,
		difficulty: "Easy",
		uses: [eggs],
		ingredients: [
			eggs,
			"onion",
			"tomato",
			"oil",
			"salt",
			"basic spices",
			"roti or bread"
		],
		steps: [
			"Crack the eggs into a bowl, season lightly and beat them.",
			"Heat a little oil in a pan and soften the chopped onion.",
			"Add tomato and basic spices; cook until soft.",
			"Pour in the beaten eggs.",
			"Stir gently over medium heat until the eggs are fully set.",
			"Taste and adjust the seasoning.",
			"Serve hot with roti or bread."
		],
		tip: "Cook the eggs fully and serve immediately.",
		video_search: "easy egg bhurji recipe"
	};
}
function recipeIndexForFood(expiring, food, recipeCount) {
	const index = expiring.indexOf(food);
	return index < 0 ? recipeCount - 1 : Math.min(index, recipeCount - 1);
}
function makeFallbackRecipes(expiring, others, diet) {
	const available = [...expiring, ...others];
	const fish = diet === "Non-vegetarian" ? findFishFood(available) : void 0;
	const protein = diet === "Non-vegetarian" ? available.find((item) => animalFoodPattern.test(item) && !fishPattern.test(item)) : void 0;
	const eggs = diet === "Eggetarian" ? available.find((item) => eggFoodPattern.test(item)) : void 0;
	const isGenericFood = (item) => isAllowedFallbackIngredient(item, diet) && !animalFoodPattern.test(item) && !eggFoodPattern.test(item) && !dairyPattern.test(item);
	const allowedExpiring = expiring.filter(isGenericFood);
	const allowedOthers = others.filter(isGenericFood);
	const used = allowedExpiring.slice(0, 3);
	const main = allowedExpiring[0] || allowedOthers[0] || "vegetables";
	const pantry = (items) => [.../* @__PURE__ */ new Set([...items, ...used])].filter(Boolean);
	const isVegan = diet === "Vegan";
	const dairy = isVegan ? [] : ["curd or yogurt (optional)"];
	const common = [
		"salt",
		"oil",
		"basic spices"
	];
	const recipes = [
		{
			title: `Quick ${main} Vegetable Pulao`,
			cuisine: "Indian",
			time_minutes: 25,
			difficulty: "Easy",
			uses: used,
			ingredients: pantry([
				"1 cup rice",
				main,
				"onion",
				"mixed vegetables",
				...common
			]),
			steps: [
				"Wash the rice and keep it aside.",
				"Chop the available vegetables and the expiring ingredient into small pieces.",
				"Heat a little oil in a pot and sauté onion with basic spices.",
				"Add the vegetables and stir for 2–3 minutes.",
				"Add the rice, water and salt; mix gently.",
				"Cover and cook until the rice is soft and the water is absorbed.",
				"Rest for 5 minutes, fluff gently and serve warm."
			],
			tip: "Use only vegetables that are still fresh and safe to eat. Adjust the water according to the rice.",
			video_search: "easy Indian vegetable pulao recipe"
		},
		{
			title: `Simple ${main} Pan Stir-Fry`,
			cuisine: "Everyday",
			time_minutes: 15,
			difficulty: "Easy",
			uses: used,
			ingredients: pantry([
				main,
				"onion",
				"any available vegetables",
				...common
			]),
			steps: [
				"Wash and chop the ingredients into bite-sized pieces.",
				"Heat oil in a pan over medium heat.",
				"Add onion and cook until it softens.",
				"Add the expiring ingredient and other vegetables.",
				"Season with salt and basic spices.",
				"Stir-fry until the vegetables are cooked but not mushy.",
				"Serve hot with rice, roti or bread."
			],
			tip: "Add softer ingredients near the end so they do not overcook.",
			video_search: "easy Indian vegetable stir fry recipe"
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
				...common
			]),
			steps: [
				"Place the flour in a bowl and add salt.",
				"Add water gradually and mix into a pourable batter.",
				"Finely chop the expiring ingredient and onion.",
				"Fold the chopped ingredients into the batter.",
				"Heat a lightly oiled pan over medium heat.",
				"Pour in a small ladle of batter and spread it gently.",
				"Cook both sides until golden and serve hot."
			],
			tip: "If the ingredient is already soft, mash or chop it finely before adding it to the batter.",
			video_search: "easy savory vegetable pancake recipe"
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
				...dairy
			]),
			steps: [
				"Wash and chop the vegetables.",
				"Heat oil in a pan and sauté chopped onion.",
				"Add tomato and basic spices; cook until soft.",
				"Add the expiring ingredient and other vegetables.",
				"Add a little water, cover and simmer until cooked.",
				isVegan ? "Simmer until all the vegetables are tender." : "If suitable for your diet, stir in a little curd at low heat or leave it out.",
				"Taste, adjust seasoning and serve with rice or roti."
			],
			tip: isVegan ? "Do not use ingredients that smell, look or feel spoiled." : "For a vegan version, skip the curd. Do not use ingredients that smell, look or feel spoiled.",
			video_search: "easy Indian mixed vegetable curry recipe"
		}
	];
	if (fish) recipes[recipeIndexForFood(expiring, fish, recipes.length)] = makeFishRecipe(fish);
	else if (protein) recipes[recipeIndexForFood(expiring, protein, recipes.length)] = makeProteinRecipe(protein);
	else if (eggs) recipes[recipeIndexForFood(expiring, eggs, recipes.length)] = makeEggRecipe(eggs);
	return recipes;
}
//#endregion
//#region src/lib/ai.functions.ts?tss-serverfn-split
var scanSchema = {
	type: "object",
	additionalProperties: false,
	required: ["items"],
	properties: { items: {
		type: "array",
		items: {
			type: "object",
			additionalProperties: false,
			required: [
				"name",
				"printed_date",
				"expiry",
				"price",
				"quantity",
				"unit"
			],
			properties: {
				name: { type: "string" },
				printed_date: {
					type: "string",
					description: "Date exactly as printed"
				},
				expiry: {
					type: "string",
					description: "Expiry as dd-mm-yyyy, or empty if none"
				},
				price: { type: ["number", "null"] },
				quantity: { type: ["number", "null"] },
				unit: {
					type: "string",
					enum: [
						"pcs",
						"g",
						"kg",
						"ml",
						"l",
						"pack",
						"dozen"
					]
				}
			}
		}
	} }
};
var scanLabel_createServerFn_handler = createServerRpc({
	id: "0670db204b253f748c2f5c6bfa285dbd720f44ae22dcffd16cdb989fbaf7be53",
	name: "scanLabel",
	filename: "src/lib/ai.functions.ts"
}, (opts) => scanLabel.__executeServer(opts));
var scanLabel = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).validator((d) => z.object({
	image: z.string().startsWith("data:image/").max(8e6),
	today: z.string()
}).parse(d)).handler(scanLabel_createServerFn_handler, async ({ data }) => {
	try {
		return {
			items: (await runJson("scan_result", scanSchema, `Today is ${data.today}. Read this food packet, label or receipt photo. For each food item, find the expiry date (labels such as EXP, Best Before, BB, Use By, Consume Before; formats like 12/05/26, 12.05.2026, MAY 2026, 2026-05-12, 12MAY26). If only a manufacture date and a shelf life ("best before 6 months from mfg") are printed, compute the expiry. Month+year only means the last day of that month. Numeric dates are day-first (Indian format). Return expiry as dd-mm-yyyy. Give a short plain product name. Price in rupees if printed (MRP), else null.`, data.image)).items,
			error: null
		};
	} catch (e) {
		console.error("scanLabel failed", e);
		return {
			items: [],
			error: "Could not read the photo right now. Please try again or add it manually."
		};
	}
});
var recipeSchema = {
	type: "object",
	additionalProperties: false,
	required: ["recipes"],
	properties: { recipes: {
		type: "array",
		items: {
			type: "object",
			additionalProperties: false,
			required: [
				"title",
				"cuisine",
				"time_minutes",
				"difficulty",
				"uses",
				"ingredients",
				"steps",
				"tip",
				"video_search"
			],
			properties: {
				title: { type: "string" },
				cuisine: { type: "string" },
				time_minutes: { type: "number" },
				difficulty: {
					type: "string",
					enum: [
						"Easy",
						"Medium",
						"Hard"
					]
				},
				uses: {
					type: "array",
					items: { type: "string" }
				},
				ingredients: {
					type: "array",
					items: { type: "string" }
				},
				steps: {
					type: "array",
					items: { type: "string" }
				},
				tip: { type: "string" },
				video_search: {
					type: "string",
					description: "YouTube search phrase to find a cooking video of this exact recipe"
				}
			}
		}
	} }
};
var suggestRecipes_createServerFn_handler = createServerRpc({
	id: "61729d138221c9c90c54c3a0c1c326fb7d064fdec16cf28cf0279c4f9350af5d",
	name: "suggestRecipes",
	filename: "src/lib/ai.functions.ts"
}, (opts) => suggestRecipes.__executeServer(opts));
var suggestRecipes = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).validator((d) => z.object({
	expiring: z.array(z.string().max(80)).max(15),
	others: z.array(z.string().max(80)).max(30),
	diet: z.enum([
		"Vegetarian",
		"Vegan",
		"Eggetarian",
		"Non-vegetarian"
	])
}).parse(d)).handler(suggestRecipes_createServerFn_handler, async ({ data }) => {
	try {
		const out = await runJson("recipes", recipeSchema, `You help beginners avoid food waste. Suggest exactly 4 simple home recipes with popular YouTube cooking videos. Respect the selected diet strictly in every recipe title, ingredient, step, tip, and video search phrase:
- Vegetarian: no meat, poultry, fish, seafood, or eggs; dairy is allowed.
- Vegan: no meat, poultry, fish, seafood, eggs, dairy, or honey.
- Eggetarian: eggs and dairy are allowed; no meat, poultry, fish, or seafood.
- Non-vegetarian: meat, poultry, fish, and seafood are allowed.
Selected diet: ${data.diet}.
If fish or seafood is in the pantry and the diet is Non-vegetarian, include it in at least one recipe; prioritize it if it is expiring. Do not silently replace available fish with vegetables.
The first recipe should use the most urgent compatible expiring item. Expiring first (most urgent first): ${data.expiring.join(", ") || "none"}. Other pantry items: ${data.others.join(", ") || "none"}. Assume basic staples (salt, oil, spices, onion, rice, flour). Write beginner-friendly steps (6-9 steps), with times and heat levels. "uses" lists pantry items used.`);
		const fish = data.diet === "Non-vegetarian" ? findFishFood([...data.expiring, ...data.others]) : void 0;
		if (!isRecipeDietCompatible(out.recipes, data.diet) || fish && !recipesIncludeFish(out.recipes)) return {
			recipes: makeFallbackRecipes(data.expiring, data.others, data.diet),
			error: null
		};
		return {
			recipes: out.recipes,
			error: null
		};
	} catch (e) {
		console.error("suggestRecipes failed; using local recipe suggestions", e);
		return {
			recipes: makeFallbackRecipes(data.expiring, data.others, data.diet),
			error: null
		};
	}
});
var getFoodImage_createServerFn_handler = createServerRpc({
	id: "1d45c6bdff90ceb989c79210e98cb31d1d506f05cd69d5f3f23db9c86ddae734",
	name: "getFoodImage",
	filename: "src/lib/ai.functions.ts"
}, (opts) => getFoodImage.__executeServer(opts));
var getFoodImage = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).validator((d) => z.object({ name: z.string().trim().min(1).max(80) }).parse(d)).handler(getFoodImage_createServerFn_handler, async ({ data }) => {
	const { foodImage } = await import("./food-image.server-t82Xh-XF.js");
	return { image: await foodImage(data.name) };
});
//#endregion
export { getFoodImage_createServerFn_handler, scanLabel_createServerFn_handler, suggestRecipes_createServerFn_handler };
