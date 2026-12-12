import type { Recipe } from "./ai.functions";

export function recipeVideoSearchUrl(recipe: Pick<Recipe, "video_search" | "title" | "uses">) {
  const query = [
    recipe.video_search || `${recipe.title} recipe`,
    recipe.title,
    ...recipe.uses,
    "-shorts",
  ]
    .filter(Boolean)
    .join(" ");
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}
