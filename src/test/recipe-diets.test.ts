import { describe, expect, it } from "vitest";
import {
  isRecipeDietCompatible,
  makeFallbackRecipes,
  recipesIncludeFish,
  type RecipeDiet,
} from "@/lib/recipe-diets";

describe("recipe dietary preferences", () => {
  it.each<RecipeDiet>(["Vegetarian", "Vegan", "Eggetarian"])(
    "keeps %s fallback recipes free of prohibited meat and fish",
    (diet) => {
      const recipes = makeFallbackRecipes(["fish", "chicken", "tomato"], ["egg", "milk"], diet);

      expect(isRecipeDietCompatible(recipes, diet)).toBe(true);
    },
  );

  it("adds a fish recipe for a non-vegetarian pantry that contains fish", () => {
    const recipes = makeFallbackRecipes(["tomato", "fish"], ["rice"], "Non-vegetarian");

    expect(recipesIncludeFish(recipes)).toBe(true);
    expect(recipes[1].title).toMatch(/fish curry/i);
    expect(isRecipeDietCompatible(recipes, "Non-vegetarian")).toBe(true);
  });

  it("uses available eggs in eggetarian fallback recipes", () => {
    const recipes = makeFallbackRecipes(["eggs"], [], "Eggetarian");

    expect(recipes.some((recipe) => recipe.uses.includes("eggs"))).toBe(true);
    expect(isRecipeDietCompatible(recipes, "Eggetarian")).toBe(true);
  });

  it("uses available meat in non-vegetarian fallback recipes", () => {
    const recipes = makeFallbackRecipes(["chicken"], [], "Non-vegetarian");

    expect(recipes[0].title).toMatch(/chicken curry/i);
  });

  it("detects AI suggestions that violate the selected diet", () => {
    const recipes = makeFallbackRecipes(["tomato"], [], "Vegetarian");
    recipes[0].ingredients.push("chicken");

    expect(isRecipeDietCompatible(recipes, "Vegetarian")).toBe(false);
  });
});
