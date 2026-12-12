import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AddFoodDialog, Empty, ExpiryBadge, PageHeader, Panel } from "@/components/app-ui";
import { FoodIcon } from "@/components/food-icon";
import { inr, useDeleteFood, useFoods } from "@/lib/data";
import { toDMY } from "@/lib/dates";
import { deleteLocalFoodPhoto, foodPhotoKey } from "@/lib/local-food-photos";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/_app/pantry")({
  head: pageHead("Pantry", "Every food item you have, sorted by what expires first."),
  component: Pantry,
});

function Pantry() {
  const { data: foods = [], isLoading } = useFoods();
  const del = useDeleteFood();
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const list = foods.filter((f) => f.name.toLowerCase().includes(q.toLowerCase()));
  const total = foods.reduce((s, f) => s + Number(f.price ?? 0), 0);

  async function deleteFood(food: (typeof foods)[number]) {
    try {
      await del.mutateAsync(food.id);
    } catch (error) {
      console.error("Could not delete pantry item", error);
      toast.error("Could not remove this item from your pantry.");
      return;
    }

    const key = foodPhotoKey(food.user_id, food.id);
    try {
      await deleteLocalFoodPhoto(key);
      queryClient.removeQueries({ queryKey: ["food-photo", key] });
    } catch (error) {
      console.error("Pantry item was removed, but its local photo could not be cleared", error);
      toast.error("Item removed, but its saved photo could not be cleared from this browser.");
    }
  }

  return (
    <>
      <PageHeader eyebrow="Pantry" title="Your food inventory" description={`${foods.length} items worth ${inr(total)}, sorted by expiry date (dd-mm-yyyy).`}
        actions={<AddFoodDialog trigger={<Button><Plus /> Add item</Button>} />} />
      <Panel title="All items" action={<div className="relative w-full sm:w-56"><Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" /><Input aria-label="Search items" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="pl-8" /></div>}>
        {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : list.length === 0 ? <Empty>No items yet. Add one manually or scan a packet.</Empty> : (
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((f) => (
              <article key={f.id} className="overflow-hidden rounded-2xl border bg-card shadow-card">
                <FoodIcon name={f.name} photoKey={foodPhotoKey(f.user_id, f.id)} className="h-36 w-full" />
                <div className="space-y-2 p-4">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold">{f.name}</h3>
                      <p className="text-xs text-muted-foreground">{f.category ?? "Uncategorised"}</p>
                    </div>
                    <Button variant="ghost" size="icon" className="shrink-0" aria-label={`Remove ${f.name}`} onClick={() => deleteFood(f)}><Trash2 className="size-4" /></Button>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span>{f.quantity != null ? `${f.quantity} ${f.unit}` : "—"} · {f.price != null ? inr(Number(f.price)) : "—"}</span>
                    <ExpiryBadge expiry={f.expiry} />
                  </div>
                  <p className="text-xs text-muted-foreground tabular-nums">Expires {toDMY(f.expiry)}</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </Panel>
    </>
  );
}
