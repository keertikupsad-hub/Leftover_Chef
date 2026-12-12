import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { runJson } from "./ai.server";
import {
  findFishFood,
  isRecipeDietCompatible,
  makeFallbackRecipes,
  recipesIncludeFish,
  type Recipe,
  type RecipeDiet,
} from "./recipe-diets";

export type { Recipe, RecipeDiet } from "./recipe-diets";

const scanSchema = {
  type: "object",
  additionalProperties: false,
  required: ["items"],
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "printed_date", "expiry", "price", "quantity", "unit"],
        properties: {
          name: { type: "string" },
          printed_date: { type: "string", description: "Date exactly as printed" },
          expiry: { type: "string", description: "Expiry as dd-mm-yyyy, or empty if none" },
          price: { type: ["number", "null"] },
          quantity: { type: ["number", "null"] },
          unit: { type: "string", enum: ["pcs", "g", "kg", "ml", "l", "pack", "dozen"] },
        },
      },
    },
  },
} as const;

export type ScannedItem = { name: string; printed_date: string; expiry: string; price: number | null; quantity: number | null; unit: string };

export const scanLabel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ image: z.string().startsWith("data:image/").max(8_000_000), today: z.string() }).parse(d))
  .handler(async ({ data }) => {
    try {
      const out = await runJson<{ items: ScannedItem[] }>(
        "scan_result",
        scanSchema,
        `Today is ${data.today}. Read this food packet, label or receipt photo. For each food item, find the expiry date (labels such as EXP, Best Before, BB, Use By, Consume Before; formats like 12/05/26, 12.05.2026, MAY 2026, 2026-05-12, 12MAY26). If only a manufacture date and a shelf life ("best before 6 months from mfg") are printed, compute the expiry. Month+year only means the last day of that month. Numeric dates are day-first (Indian format). Return expiry as dd-mm-yyyy. Give a short plain product name. Price in rupees if printed (MRP), else null.`,
        data.image,
      );
      return { items: out.items, error: null as string | null };
    } catch (e) {
      console.error("scanLabel failed", e);
      return { items: [] as ScannedItem[], error: "Could not read the photo right now. Please try again or add it manually." };
    }
  });

const recipeSchema = {
  type: "object",
  additionalProperties: false,
  required: ["recipes"],
  properties: {
    recipes: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "cuisine", "time_minutes", "difficulty", "uses", "ingredients", "steps", "tip", "video_search"],
        properties: {
          title: { type: "string" },
          cuisine: { type: "string" },
          time_minutes: { type: "number" },
          difficulty: { type: "string", enum: ["Easy", "Medium", "Hard"] },
          uses: { type: "array", items: { type: "string" } },
          ingredients: { type: "array", items: { type: "string" } },
          steps: { type: "array", items: { type: "string" } },
          tip: { type: "string" },
          video_search: { type: "string", description: "YouTube search phrase to find a cooking video of this exact recipe" },
        },
      },
    },
  },
} as const;

export const suggestRecipes = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z.object({
      expiring: z.array(z.string().max(80)).max(15),
      others: z.array(z.string().max(80)).max(30),
      diet: z.enum(["Vegetarian", "Vegan", "Eggetarian", "Non-vegetarian"]),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    try {
      const out = await runJson<{ recipes: Recipe[] }>(
        "recipes",
        recipeSchema,
        `You help beginners avoid food waste. Suggest exactly 4 simple home recipes with popular YouTube cooking videos. Respect the selected diet strictly in every recipe title, ingredient, step, tip, and video search phrase:
- Vegetarian: no meat, poultry, fish, seafood, or eggs; dairy is allowed.
- Vegan: no meat, poultry, fish, seafood, eggs, dairy, or honey.
- Eggetarian: eggs and dairy are allowed; no meat, poultry, fish, or seafood.
- Non-vegetarian: meat, poultry, fish, and seafood are allowed.
Selected diet: ${data.diet}.
If fish or seafood is in the pantry and the diet is Non-vegetarian, include it in at least one recipe; prioritize it if it is expiring. Do not silently replace available fish with vegetables.
The first recipe should use the most urgent compatible expiring item. Expiring first (most urgent first): ${data.expiring.join(", ") || "none"}. Other pantry items: ${data.others.join(", ") || "none"}. Assume basic staples (salt, oil, spices, onion, rice, flour). Write beginner-friendly steps (6-9 steps), with times and heat levels. "uses" lists pantry items used.`,
      );
      const fish = data.diet === "Non-vegetarian"
        ? findFishFood([...data.expiring, ...data.others])
        : undefined;
      if (
        !isRecipeDietCompatible(out.recipes, data.diet) ||
        (fish && !recipesIncludeFish(out.recipes))
      ) {
        return {
          recipes: makeFallbackRecipes(data.expiring, data.others, data.diet),
          error: null as string | null,
        };
      }
      return { recipes: out.recipes, error: null as string | null };
    } catch (e) {
      console.error("suggestRecipes failed; using local recipe suggestions", e);
      return {
        recipes: makeFallbackRecipes(data.expiring, data.others, data.diet),
        error: null as string | null,
      };
    }
  });

/** Return a realistic photo (data URL) for a food name; generated once per name and shared. */
export const getFoodImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ name: z.string().trim().min(1).max(80) }).parse(d))
  .handler(async ({ data }) => {
    const { foodImage } = await import("./food-image.server");
    return { image: await foodImage(data.name) };
  });
