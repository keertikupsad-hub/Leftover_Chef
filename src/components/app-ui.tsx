import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { daysLeft, normalizeDate, toDMY, urgency } from "@/lib/dates";
import { CATEGORIES, UNITS, useAddFoods } from "@/lib/data";

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow: string; title: string; description: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">{eyebrow}</p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-foreground sm:text-4xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{description}</p>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, hint, icon, tone = "default" }: { label: string; value: string; hint?: string; icon: ReactNode; tone?: "default" | "warn" | "bad" | "good" }) {
  const toneCls = { default: "bg-secondary text-primary", warn: "bg-warning/20 text-warning-foreground", bad: "bg-destructive/10 text-destructive", good: "bg-success/15 text-primary" }[tone];
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-card transition-transform hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", toneCls)}>{icon}</span>
      </div>
      <p className="mt-3 font-display text-3xl font-semibold">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Panel({ title, action, children, className }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border bg-card shadow-card", className)}>
      <div className="flex items-center justify-between gap-3 border-b px-5 py-4">
        <h2 className="font-display text-lg font-semibold">{title}</h2>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function ExpiryBadge({ expiry }: { expiry: string }) {
  const d = daysLeft(expiry);
  const u = urgency(d);
  const label = u === "expired" ? `Expired ${-d}d ago` : u === "today" ? "Expires today" : `${d} day${d === 1 ? "" : "s"} left`;
  const cls = {
    expired: "bg-destructive text-destructive-foreground",
    today: "bg-destructive text-destructive-foreground",
    critical: "bg-destructive/15 text-destructive",
    reminder: "bg-warning/25 text-warning-foreground",
    fresh: "bg-success/15 text-primary",
  }[u];
  return <Badge className={cn("border-0 font-medium", cls)}>{label}</Badge>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{children}</p>;
}

const selectCls = "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm";

export function AddFoodDialog({ trigger }: { trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [dateText, setDateText] = useState("");
  const add = useAddFoods();
  const parsed = dateText ? normalizeDate(dateText) : null;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (!parsed) { toast.error("Enter a valid expiry date"); return; }
    const num = (k: string) => { const v = String(f.get(k) ?? ""); return v ? Number(v) : null; };
    await add.mutateAsync([{ name: String(f.get("name")), expiry: parsed, price: num("price"), quantity: num("quantity"), unit: String(f.get("unit")), category: String(f.get("category")) }]);
    toast.success("Item added to your pantry");
    setDateText(""); setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-display">Add food item</DialogTitle>
          <DialogDescription>Type the expiry in any format — “25/12/26”, “Best before Jan 2027”, “in 4 days”.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-1.5"><Label htmlFor="f-name">Food name</Label><Input id="f-name" name="name" required maxLength={80} placeholder="e.g. Paneer" /></div>
          <div className="grid gap-1.5">
            <Label htmlFor="f-exp">Expiry date</Label>
            <Input id="f-exp" value={dateText} onChange={(e) => setDateText(e.target.value)} required placeholder="e.g. EXP 05 JAN 2027" />
            {dateText && <p className={cn("text-xs", parsed ? "text-primary" : "text-destructive")}>{parsed ? `Understood as ${toDMY(parsed)}` : "Couldn't understand this date yet"}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5"><Label htmlFor="f-q">Quantity</Label><Input id="f-q" name="quantity" type="number" step="any" min="0" /></div>
            <div className="grid gap-1.5"><Label htmlFor="f-u">Unit</Label><select id="f-u" name="unit" className={selectCls}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select></div>
            <div className="grid gap-1.5"><Label htmlFor="f-p">Price (₹)</Label><Input id="f-p" name="price" type="number" step="any" min="0" /></div>
            <div className="grid gap-1.5"><Label htmlFor="f-c">Category</Label><select id="f-c" name="category" className={selectCls}>{CATEGORIES.map((u) => <option key={u}>{u}</option>)}</select></div>
          </div>
          <Button type="submit" disabled={add.isPending}>{add.isPending ? "Saving…" : "Add to pantry"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export { selectCls };
