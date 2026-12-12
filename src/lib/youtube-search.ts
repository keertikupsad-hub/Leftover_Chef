export type RecipeVideo = {
  id: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string | null;
};

type YouTubeSearchItem = {
  id?: { videoId?: string };
  snippet?: {
    title?: string;
    channelTitle?: string;
    thumbnails?: {
      medium?: { url?: string };
      default?: { url?: string };
    };
  };
};

export function mapYouTubeSearchItems(items: YouTubeSearchItem[] = []): RecipeVideo[] {
  return items.flatMap((item) => {
    const id = item.id?.videoId;
    const title = item.snippet?.title;
    if (!id || !title) return [];
    return [
      {
        id,
        title,
        channelTitle: item.snippet?.channelTitle ?? "",
        thumbnailUrl:
          item.snippet.thumbnails?.medium?.url ?? item.snippet.thumbnails?.default?.url ?? null,
      },
    ];
  });
}

export function youtubeWatchUrl(videoId: string): string {
  const url = new URL("https://www.youtube.com/watch");
  url.searchParams.set("v", videoId);
  return url.toString();
}
