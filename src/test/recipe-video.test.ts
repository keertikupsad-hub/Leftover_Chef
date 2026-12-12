import { describe, expect, it } from "vitest";
import { recipeVideoSearchUrl } from "@/lib/recipe-video";

describe("recipe video links", () => {
  it("includes the recipe and pantry items in a standard YouTube search URL", () => {
    const url = recipeVideoSearchUrl({
      video_search: "easy rice bowl recipe",
      title: "Quick Rice Bowl",
      uses: ["rice", "tomato"],
    });

    const youtubeUrl = new URL(url);
    const query = youtubeUrl.searchParams.get("search_query");

    expect(youtubeUrl.origin).toBe("https://www.youtube.com");
    expect(query).toContain("Quick Rice Bowl");
    expect(query).toContain("rice");
    expect(query).toContain("tomato");
    expect(query).toContain("-shorts");
  });
});
