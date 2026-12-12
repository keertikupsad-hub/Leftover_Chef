export const foodKey = (name: string) =>
  name.trim().toLowerCase().replace(/\s+/g, " ");

const curatedFoodPhotos: Record<string, string> = {
  apple: "https://images.unsplash.com/photo-1630563451961-ac2ff27616ab?auto=format&fit=crop&w=800&q=85",
  "red apple": "https://images.unsplash.com/photo-1630563451961-ac2ff27616ab?auto=format&fit=crop&w=800&q=85",
  apples: "https://images.unsplash.com/photo-1630563451961-ac2ff27616ab?auto=format&fit=crop&w=800&q=85",
  milk: "https://images.unsplash.com/photo-1634141510639-d691d86f47be?auto=format&fit=crop&w=800&q=85",
  "fresh milk": "https://images.unsplash.com/photo-1634141510639-d691d86f47be?auto=format&fit=crop&w=800&q=85",
  "whole milk": "https://images.unsplash.com/photo-1634141510639-d691d86f47be?auto=format&fit=crop&w=800&q=85",
  rice: "https://images.unsplash.com/photo-1723475158232-819e29803f4d?auto=format&fit=crop&w=800&q=85",
  "raw rice": "https://images.unsplash.com/photo-1723475158232-819e29803f4d?auto=format&fit=crop&w=800&q=85",
  "uncooked rice": "https://images.unsplash.com/photo-1723475158232-819e29803f4d?auto=format&fit=crop&w=800&q=85",
  "white rice": "https://images.unsplash.com/photo-1723475158232-819e29803f4d?auto=format&fit=crop&w=800&q=85",
  "basmati rice": "https://images.unsplash.com/photo-1723475158232-819e29803f4d?auto=format&fit=crop&w=800&q=85",
  fish: "https://images.unsplash.com/photo-1510130387422-82bed34b37e9?auto=format&fit=crop&w=800&h=400&q=85",
  "fresh fish": "https://images.unsplash.com/photo-1510130387422-82bed34b37e9?auto=format&fit=crop&w=800&h=400&q=85",
  "raw fish": "https://images.unsplash.com/photo-1510130387422-82bed34b37e9?auto=format&fit=crop&w=800&h=400&q=85",
};

/**
 * Returns verified photos for common staples and searches Unsplash for other foods.
 */
export async function foodImage(name: string): Promise<string | null> {
  const normalizedName = foodKey(name);
  const curatedPhoto = curatedFoodPhotos[normalizedName];
  if (curatedPhoto) return curatedPhoto;

  const accessKey = process.env.UNSPLASH_ACCESS_KEY;

  if (!accessKey) {
    console.error("[Unsplash] Missing UNSPLASH_ACCESS_KEY in the root .env file.");
    return null;
  }

  try {
    const params = new URLSearchParams({
      query: `${name} food ingredient`,
      per_page: "1",
      orientation: "squarish",
      content_filter: "high",
    });

    const response = await fetch(`https://api.unsplash.com/search/photos?${params.toString()}`, {
      headers: {
        Authorization: `Client-ID ${accessKey}`,
        "Accept-Version": "v1",
      },
    });

    if (!response.ok) {
      const details = await response.text().catch(() => "");
      console.error(`[Unsplash] Image search failed (${response.status}): ${details}`);
      return null;
    }

    const result = (await response.json()) as {
      results?: Array<{ urls?: { small?: string; regular?: string } }>;
    };

    return result.results?.[0]?.urls?.small ?? result.results?.[0]?.urls?.regular ?? null;
  } catch (error) {
    console.error("[Unsplash] Could not retrieve food image:", error);
    return null;
  }
}
