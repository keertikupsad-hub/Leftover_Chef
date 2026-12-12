import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { Loader2, UtensilsCrossed } from "lucide-react";
import { getFoodImage } from "@/lib/ai.functions";
import { foodNamePhotoKey, getLocalFoodPhoto, saveLocalFoodPhoto } from "@/lib/local-food-photos";

/** Shows the saved scan photo when available, otherwise loads and caches a matching food photo. */
export function FoodIcon({ name, className = "size-11 rounded-full ring-2 ring-background", photoKey }: { name: string; className?: string; photoKey?: string }) {
  const fetchImage = useServerFn(getFoodImage);
  const [imageError, setImageError] = useState(false);
  const key = name.trim().toLowerCase().replace(/\s+/g, " ");
  const cacheKey = foodNamePhotoKey(key);
  const savedPhoto = useQuery({
    queryKey: ["food-photo", photoKey],
    queryFn: () => getLocalFoodPhoto(photoKey!),
    enabled: Boolean(photoKey),
    staleTime: Infinity,
    gcTime: Infinity,
  });
  const generatedPhoto = useQuery({
    queryKey: ["food-image", cacheKey],
    queryFn: async () => {
      try {
        const cached = await getLocalFoodPhoto(cacheKey);
        if (cached) return { image: cached };
      } catch (error) {
        console.error("Could not read the generated food-photo cache", error);
      }

      const generated = await fetchImage({ data: { name } });
      if (generated.image) {
        try {
          await saveLocalFoodPhoto(cacheKey, generated.image);
        } catch (error) {
          console.error("Could not cache the generated food photo", error);
        }
      }
      return generated;
    },
    enabled: !photoKey || savedPhoto.data === null || savedPhoto.isError,
    staleTime: Infinity,
    retry: false,
  });
  useEffect(() => {
    if (savedPhoto.error) console.error("Could not load the saved food photo", savedPhoto.error);
  }, [savedPhoto.error]);
  useEffect(() => {
    if (generatedPhoto.error) console.error("Could not generate a food photo", generatedPhoto.error);
  }, [generatedPhoto.error]);

  const box = `${className} shrink-0 overflow-hidden bg-muted shadow-sm`;
  const image = savedPhoto.data || generatedPhoto.data?.image;
  useEffect(() => setImageError(false), [image]);
  const waiting = !image && (savedPhoto.isFetching || generatedPhoto.isFetching || (!generatedPhoto.isError && generatedPhoto.data === undefined));
  if (waiting)
    return (
      <div className={`${box} grid place-items-center animate-pulse text-muted-foreground`} aria-label={`Creating photo of ${name}`}>
        <Loader2 className="size-6 animate-spin" />
      </div>
    );
  if (!image || imageError) return <div className={`${box} grid place-items-center text-muted-foreground`} aria-hidden><UtensilsCrossed className="size-1/2" /></div>;
  return <img src={image} alt={name} width={44} height={44} decoding="async" className={`${box} object-cover`} onError={() => setImageError(true)} />;
}
