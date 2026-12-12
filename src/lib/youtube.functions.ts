import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { mapYouTubeSearchItems, type RecipeVideo } from "./youtube-search";

export const findRecipeVideos = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data) =>
    z
      .object({
        videoSearch: z.string().trim().min(1).max(120),
        title: z.string().trim().min(1).max(100),
        uses: z.array(z.string().trim().min(1).max(80)).max(15),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const apiKey = process.env.YOUTUBE_API_KEY;
    if (!apiKey) {
      return {
        videos: [] as RecipeVideo[],
        error:
          "Recipe video search is unavailable because YOUTUBE_API_KEY is not configured in the server environment.",
      };
    }

    const url = new URL("https://www.googleapis.com/youtube/v3/search");
    url.search = new URLSearchParams({
      key: apiKey,
      part: "snippet",
      type: "video",
      q: `${[data.videoSearch, data.title, ...data.uses.slice(0, 2)].join(" ").slice(0, 450)} -shorts`,
      maxResults: "5",
      videoEmbeddable: "true",
    }).toString();

    const response = await fetch(url);
    if (!response.ok) {
      console.error("YouTube video search failed", response.status);
      return {
        videos: [] as RecipeVideo[],
        error:
          response.status === 403
            ? "YouTube denied the API request. Check that YouTube Data API v3 is enabled, the key is valid, and quota is available."
            : `YouTube video search failed (${response.status}). Please try again.`,
      };
    }

    const result = (await response.json()) as {
      items?: Parameters<typeof mapYouTubeSearchItems>[0];
    };
    const videos = mapYouTubeSearchItems(result.items);

    return {
      videos,
      error:
        videos.length === 0
          ? "No embeddable videos matched this recipe. Try another recipe or use Search YouTube in Edge."
          : null,
    };
  });
