import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { HandHeart, MapPin, Phone, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Empty, PageHeader } from "@/components/app-ui";
import { supabase } from "@/integrations/supabase/client";
import { useDonations } from "@/lib/data";
import { normalizeDate, toDMY } from "@/lib/dates";
import { useSession } from "@/lib/use-auth";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/_app/donations")({
  head: pageHead("Donations", "Share safe surplus food with people near you."),
  component: Donations,
});

function Donations() {
  const { session } = useSession();
  const uid = session?.user.id;
  const list = useDonations().data ?? [];
  const qc = useQueryClient();
  const contacts = useQuery({ queryKey: ["donations", "contacts"], queryFn: async () => {
    const { data, error } = await supabase.from("donation_contacts").select("donation_id, contact"); if (error) throw error;
    return Object.fromEntries(data.map((c) => [c.donation_id, c.contact])) as Record<string, string>;
  } }).data ?? {};
  const [open, setOpen] = useState(false);
  const refresh = () => qc.invalidateQueries({ queryKey: ["donations"] });
  const create = useMutation({
    mutationFn: async (v: { title: string; quantity: string; location: string; contact: string; available_until: string | null; notes: string }) => {
      const { contact, ...rest } = v;
      const { data, error } = await supabase.from("donations").insert(rest).select("id").single(); if (error) throw error;
      const { error: e2 } = await supabase.from("donation_contacts").insert({ donation_id: data.id, contact }); if (e2) throw e2;
    }, onSuccess: refresh,
  });
  const claim = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("donations").update({ claimed_by: uid ?? null, claimed_at: new Date().toISOString() }).eq("id", id); if (error) throw error; },
    onSuccess: () => { refresh(); toast.success("Requested! Contact the donor to arrange pickup."); },
  });
  const remove = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("donations").delete().eq("id", id); if (error) throw error; }, onSuccess: refresh,
  });

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget); const g = (k: string) => String(f.get(k) ?? "");
    await create.mutateAsync({ title: g("title"), quantity: g("quantity"), location: g("location"), contact: g("contact"), available_until: normalizeDate(g("until")), notes: g("notes") });
    toast.success("Donation listed"); setOpen(false);
  }

  return (
    <>
      <PageHeader eyebrow="Community" title="Food donation" description="Have safe, unused food you won't finish? List it so someone nearby can use it instead of it going to waste."
        actions={<Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button><Plus /> List surplus food</Button></DialogTrigger>
          <DialogContent><DialogHeader><DialogTitle className="font-display">List surplus food</DialogTitle></DialogHeader>
            <form onSubmit={submit} className="grid gap-3">
              <div className="grid gap-1.5"><Label htmlFor="d-t">What are you donating?</Label><Input id="d-t" name="title" required placeholder="e.g. 2 packets of bread" /></div>
              <div className="grid grid-cols-2 gap-2"><div className="grid gap-1.5"><Label htmlFor="d-q">Quantity</Label><Input id="d-q" name="quantity" /></div>
                <div className="grid gap-1.5"><Label htmlFor="d-u">Available until</Label><Input id="d-u" name="until" placeholder="dd-mm-yyyy" /></div></div>
              <div className="grid gap-1.5"><Label htmlFor="d-l">Pickup area</Label><Input id="d-l" name="location" required /></div>
              <div className="grid gap-1.5"><Label htmlFor="d-c">Contact number</Label><Input id="d-c" name="contact" required /></div>
              <div className="grid gap-1.5"><Label htmlFor="d-n">Notes</Label><Textarea id="d-n" name="notes" /></div>
              <Button type="submit" disabled={create.isPending}>Publish</Button>
            </form></DialogContent></Dialog>} />
      {list.length === 0 ? <Empty>No donations listed yet. Be the first to share!</Empty> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((d) => {
            const mine = d.user_id === uid; const claimed = !!d.claimed_by;
            return (
              <div key={d.id} className="flex flex-col rounded-xl border bg-card p-5 shadow-card">
                <div className="flex items-start justify-between gap-2"><h3 className="font-display text-lg font-semibold">{d.title}</h3>
                  {claimed ? <Badge variant="secondary">Requested</Badge> : <Badge className="border-0 bg-success/15 text-primary">Available</Badge>}</div>
                {d.quantity && <p className="text-sm text-muted-foreground">{d.quantity}</p>}
                <p className="mt-3 flex items-center gap-1.5 text-sm"><MapPin className="size-4 text-primary" />{d.location}</p>
                {d.available_until && <p className="text-xs text-muted-foreground">Until {toDMY(d.available_until)}</p>}
                {d.notes && <p className="mt-2 text-sm text-muted-foreground">{d.notes}</p>}
                {contacts[d.id] && <p className="mt-2 flex items-center gap-1.5 text-sm"><Phone className="size-4 text-primary" />{contacts[d.id]}</p>}
                <div className="mt-auto pt-4">
                  {mine ? <Button variant="outline" size="sm" onClick={() => remove.mutate(d.id)}><Trash2 /> Remove</Button>
                    : !claimed ? <Button size="sm" onClick={() => claim.mutate(d.id)}><HandHeart /> Request this food</Button> : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
