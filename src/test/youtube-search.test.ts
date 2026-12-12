import { describe, expect, it } from "vitest";
import { mapYouTubeSearchItems, youtubeWatchUrl } from "@/lib/youtube-search";

describe("YouTube recipe search results", () => {
  it("maps playable video results and ignores entries without a video ID or title", () => {
    expect(
      mapYouTubeSearchItems([
        {
          id: { videoId: "video-123" },
          snippet: {
            title: "Easy rice recipe",
            channelTitle: "Home Cooking",
            thumbnails: { medium: { url: "https://i.ytimg.com/vi/video-123/mqdefault.jpg" } },
          },
        },
        { id: { channelId: "channel-456" }, snippet: { title: "Not a video" } },
        { id: { videoId: "video-789" }, snippet: {} },
      ]),
    ).toEqual([
      {
        id: "video-123",
        title: "Easy rice recipe",
        channelTitle: "Home Cooking",
        thumbnailUrl: "https://i.ytimg.com/vi/video-123/mqdefault.jpg",
      },
    ]);
  });

  it("builds a direct watch URL for the selected video", () => {
    const url = new URL(youtubeWatchUrl("video-123"));

    expect(url.origin).toBe("https://www.youtube.com");
    expect(url.pathname).toBe("/watch");
    expect(url.searchParams.get("v")).toBe("video-123");
  });
});
