import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Clock, ExternalLink, Loader2, Play, Sparkles, Youtube } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { FoodIcon } from "@/components/food-icon";
import { Button } from "@/components/ui/button";
import { Empty, ExpiryBadge, PageHeader, Panel, selectCls } from "@/components/app-ui";
import { type Recipe, type RecipeDiet, suggestRecipes } from "@/lib/ai.functions";
import { useFoods } from "@/lib/data";
import { daysLeft } from "@/lib/dates";
import { pageHead } from "@/lib/meta";
import { recipeVideoSearchUrl } from "@/lib/recipe-video";
import { findRecipeVideos } from "@/lib/youtube.functions";
import { type RecipeVideo, youtubeWatchUrl } from "@/lib/youtube-search";

export const Route = createFileRoute("/_app/recipes")({
  head: pageHead("Recipes", "Beginner-friendly recipes using the food that expires first."),
  component: Recipes,
});

function isRecipeDiet(value: string): value is RecipeDiet {
  return (
    value === "Vegetarian" ||
    value === "Vegan" ||
    value === "Eggetarian" ||
    value === "Non-vegetarian"
  );
}

function Recipes() {
  const foods = (useFoods().data ?? []).filter((f) => daysLeft(f.expiry) >= 0);
  const suggest = useServerFn(suggestRecipes);
  const searchVideos = useServerFn(findRecipeVideos);
  const [diet, setDiet] = useState<RecipeDiet | "">("");
  const [busy, setBusy] = useState(false);
  const [recipes, setRecipes] = useState<Recipe[] | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [activeVideo, setActiveVideo] = useState<{
    recipeTitle: string;
    video: RecipeVideo;
  } | null>(null);
  const [videoLoading, setVideoLoading] = useState<string | null>(null);
  const expiring = foods.slice(0, 5);

  async function playRecipeVideo(recipe: Recipe) {
    setVideoLoading(recipe.title);
    try {
      const result = await searchVideos({
        data: {
          videoSearch: recipe.video_search || `${recipe.title} recipe`,
          title: recipe.title,
          uses: recipe.uses,
        },
      });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      const video = result.videos[0];
      if (!video) {
        toast.error("No playable video was found for this recipe.");
        return;
      }
      setActiveVideo({ recipeTitle: recipe.title, video });
    } catch {
      toast.error("Could not search YouTube right now. Check your connection and try again.");
    } finally {
      setVideoLoading(null);
    }
  }

  async function run() {
    if (!diet) return;
    setBusy(true);
    try {
      const r = await suggest({
        data: {
          expiring: expiring.map((f) => f.name),
          others: foods.slice(5, 30).map((f) => f.name),
          diet,
        },
      });
      if (r.error) toast.error(r.error);
      setRecipes(r.recipes);
      setOpen(null);
    } catch {
      toast.error("Could not get recipes. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Recipe suggestions"
        title="What should I cook?"
        description="Choose a recipe to search YouTube for a step-by-step cooking video."
        actions={
          <>
            <select
              aria-label="Diet"
              value={diet}
              onChange={(e) =>
                setDiet(isRecipeDiet(e.currentTarget.value) ? e.currentTarget.value : "")
              }
              className={selectCls + " w-40"}
            >
              <option value="" disabled>
                Choose your dietary habits
              </option>
              {["Vegetarian", "Vegan", "Eggetarian", "Non-vegetarian"].map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
            <Button onClick={run} disabled={busy || foods.length === 0 || !diet}>
              {busy ? <Loader2 className="animate-spin" /> : <Sparkles />} Suggest recipes
            </Button>
          </>
        }
      />
      <p className="mb-4 rounded-xl border bg-card px-4 py-3 text-sm text-muted-foreground">
        Click Watch now to open the selected video in a new tab. To play it reliably, open this app
        in Chrome or Edge instead of the VS Code preview.
      </p>
      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Expiring first">
          {expiring.length === 0 ? (
            <Empty>Add items to your pantry to get suggestions.</Empty>
          ) : (
            <ul className="space-y-2">
              {expiring.map((f) => (
                <li key={f.id} className="flex items-center justify-between gap-2">
                  <span className="truncate">{f.name}</span>
                  <ExpiryBadge expiry={f.expiry} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <div className="space-y-4 lg:col-span-2">
          {busy && (
            <div className="flex items-center gap-2 rounded-xl border bg-card p-6 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> Our chef is thinking…
            </div>
          )}
          {!busy && recipes === null && (
            <Empty>Press “Suggest recipes” to get recipe videos for your expiring food.</Empty>
          )}
          {!busy &&
            recipes?.map((r, i) => {
              const youtubeSearchUrl = recipeVideoSearchUrl(r);
              const isPlaying = activeVideo?.recipeTitle === r.title;
              return (
                <article
                  key={r.title}
                  className="overflow-hidden rounded-2xl border bg-card shadow-card"
                >
                  {isPlaying && activeVideo ? (
                    <div className="relative aspect-video bg-hero">
                      {activeVideo.video.thumbnailUrl ? (
                        <img
                          src={activeVideo.video.thumbnailUrl}
                          alt={`Video thumbnail: ${activeVideo.video.title}`}
                          className="absolute inset-0 size-full object-cover"
                        />
                      ) : (
                        <FoodIcon
                          name={r.title}
                          className="absolute inset-0 h-full w-full rounded-none"
                        />
                      )}
                      <div className="absolute inset-0 grid place-items-center bg-black/35">
                        <a
                          href={youtubeWatchUrl(activeVideo.video.id)}
                          target="_blank"
                          rel="noopener"
                          referrerPolicy="origin"
                          aria-label={`Watch ${activeVideo.video.title} on YouTube`}
                          className="inline-flex items-center gap-2 rounded-full bg-destructive px-6 py-3 font-semibold text-destructive-foreground shadow-card transition-transform hover:scale-105"
                        >
                          <Play className="size-5 fill-current" />
                          Watch now
                        </a>
                      </div>
                      <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-foreground/90 to-transparent p-4 text-primary-foreground">
                        <p className="font-semibold">{activeVideo.video.title}</p>
                        <p className="mt-1 text-sm opacity-90">{activeVideo.video.channelTitle}</p>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => playRecipeVideo(r)}
                      disabled={videoLoading !== null}
                      aria-label={`Find and play a video for ${r.title}`}
                      className="group relative block aspect-video w-full cursor-pointer bg-hero text-left disabled:cursor-wait"
                    >
                      <FoodIcon
                        name={r.title}
                        className="absolute inset-0 h-full w-full rounded-none"
                      />
                      <div className="absolute inset-0 grid place-items-center">
                        <span className="grid size-20 place-items-center rounded-full bg-destructive text-destructive-foreground shadow-card transition-transform group-hover:scale-110">
                          {videoLoading === r.title ? (
                            <Loader2 className="size-9 animate-spin" />
                          ) : (
                            <Play className="size-9 fill-current" />
                          )}
                        </span>
                      </div>
                      <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-foreground/80 to-transparent p-5 text-primary-foreground">
                        {i === 0 && (
                          <Badge className="mb-2 border-0 bg-accent text-accent-foreground">
                            Best pick · uses what expires first
                          </Badge>
                        )}
                        <h3 className="font-display text-2xl font-semibold">{r.title}</h3>
                        <p className="mt-1 flex items-center gap-1 text-sm opacity-90">
                          <Youtube className="size-4" />
                          {videoLoading === r.title
                            ? "Finding a playable video…"
                            : "Find & play video"}
                        </p>
                      </div>
                    </button>
                  )}
                  <div className="flex flex-wrap items-center gap-2 p-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="size-3" />
                      {r.time_minutes} min
                    </span>
                    <Badge variant="secondary">{r.difficulty}</Badge>
                    <Badge variant="secondary">{r.cuisine}</Badge>
                    {r.uses.map((u) => (
                      <Badge key={u} className="border-0 bg-warning/25 text-warning-foreground">
                        uses {u}
                      </Badge>
                    ))}
                    <button
                      type="button"
                      className="ml-auto text-sm text-primary hover:underline"
                      onClick={() => setOpen(open === i ? null : i)}
                    >
                      {open === i ? "Hide" : "Show"} ingredients
                    </button>
                    <a
                      href={
                        isPlaying && activeVideo
                          ? youtubeWatchUrl(activeVideo.video.id)
                          : youtubeSearchUrl
                      }
                      target="_blank"
                      rel="noopener"
                      referrerPolicy="origin"
                      className="text-sm text-primary hover:underline"
                    >
                      <span className="inline-flex items-center gap-1">
                        <ExternalLink className="size-3" />
                        {isPlaying ? "Open video on YouTube" : "Search YouTube"}
                      </span>
                    </a>
                  </div>
                  {open === i && (
                    <div className="border-t p-5 text-sm">
                      <ul className="list-disc space-y-1 pl-5">
                        {r.ingredients.map((x) => (
                          <li key={x}>{x}</li>
                        ))}
                      </ul>
                      <p className="mt-4 rounded-lg bg-secondary p-3">
                        <strong>Tip:</strong> {r.tip}
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
        </div>
      </div>
    </>
  );
}
