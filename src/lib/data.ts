import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { toKg, todayISO } from "./dates";

export type Food = Database["public"]["Tables"]["foods"]["Row"];
export type Waste = Database["public"]["Tables"]["waste_entries"]["Row"];
export type Saving = Database["public"]["Tables"]["savings_entries"]["Row"];
export type Donation = Database["public"]["Tables"]["donations"]["Row"];
export type NewFood = { name: string; expiry: string; price: number | null; quantity: number | null; unit: string; category?: string | null };

export const UNITS = ["pcs", "g", "kg", "ml", "l", "pack", "dozen"] as const;
export const CATEGORIES = ["Dairy", "Vegetables", "Fruits", "Grains", "Meat & Fish", "Bakery", "Snacks", "Beverages", "Other"] as const;

async function must<T>(p: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data as T;
}

export function useFoods() {
  return useQuery({ queryKey: ["foods"], queryFn: () => must<Food[]>(supabase.from("foods").select("*").gte("expiry", todayISO()).order("expiry")) });
}
export function useWaste() {
  return useQuery({ queryKey: ["waste"], queryFn: () => must<Waste[]>(supabase.from("waste_entries").select("*").order("wasted_on", { ascending: false })) });
}
export function useSavings() {
  return useQuery({ queryKey: ["savings"], queryFn: () => must<Saving[]>(supabase.from("savings_entries").select("*").order("used_on", { ascending: false })) });
}
export function useDonations() {
  return useQuery({ queryKey: ["donations"], queryFn: () => must<Donation[]>(supabase.from("donations").select("*").order("created_at", { ascending: false })) });
}

export function useAddFoods() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (items: NewFood[]) => must(supabase.from("foods").insert(items).select()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["foods"] }),
  });
}
export function useDeleteFood() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => must(supabase.from("foods").delete().eq("id", id).select()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["foods"] }),
  });
}

/** Money lost for a wasted item: price × fraction wasted. */
export function wasteCost(price: number | null, fraction: number) {
  return price == null ? 0 : Math.round(price * fraction * 100) / 100;
}

/** Close out a food: fully used → savings; wasted (fraction 0–1) → guilt tracker, remaining part counts as saved. */
export function useResolveFood() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ food, outcome, fraction = 1, reason = "Expired" }: { food: Food; outcome: "used" | "wasted"; fraction?: number; reason?: string }) => {
      const kg = toKg(food.quantity, food.unit);
      if (outcome === "used") {
        await must(supabase.from("savings_entries").insert({ name: food.name, amount: food.price ?? 0, kg, used_on: todayISO() }).select());
      } else {
        await must(
          supabase.from("waste_entries").insert({
            name: food.name,
            quantity: food.quantity == null ? null : food.quantity * fraction,
            unit: food.unit,
            kg: kg * fraction,
            cost_lost: wasteCost(food.price, fraction),
            reason,
            wasted_on: todayISO(),
          }).select(),
        );
      }
      await must(supabase.from("foods").delete().eq("id", food.id).select());
    },
    onSuccess: () => {
      for (const k of ["foods", "waste", "savings"]) qc.invalidateQueries({ queryKey: [k] });
    },
  });
}

export function useLogWaste() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (w: { name: string; quantity: number | null; unit: string; price: number | null; reason: string; wasted_on: string }) =>
      must(supabase.from("waste_entries").insert({ name: w.name, quantity: w.quantity, unit: w.unit, kg: toKg(w.quantity, w.unit), cost_lost: w.price ?? 0, reason: w.reason, wasted_on: w.wasted_on }).select()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["waste"] }),
  });
}
export function useDeleteWaste() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => must(supabase.from("waste_entries").delete().eq("id", id).select()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["waste"] }),
  });
}

export const inr = (n: number) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 0 });
export const kgFmt = (n: number) => (n < 1 ? `${Math.round(n * 1000)} g` : `${n.toFixed(1)} kg`);
