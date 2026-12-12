import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Flame, IndianRupee, Plus, Scale, Trash2, TrendingDown } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Empty, PageHeader, Panel, StatCard, selectCls } from "@/components/app-ui";
import { UNITS, inr, kgFmt, useDeleteWaste, useLogWaste, useWaste } from "@/lib/data";
import { lastMonths, toDMY, todayISO } from "@/lib/dates";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/_app/guilt")({
  head: pageHead("Guilt Tracker", "Total food and money you've wasted, and how to waste less."),
  component: Guilt,
});

function LogDialog() {
  const [open, setOpen] = useState(false);
  const log = useLogWaste();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const n = (k: string) => (f.get(k) ? Number(f.get(k)) : null);
    await log.mutateAsync({ name: String(f.get("name")), quantity: n("quantity"), unit: String(f.get("unit")), price: n("price"), reason: String(f.get("reason")), wasted_on: todayISO() });
    toast.success("Logged in guilt tracker"); setOpen(false);
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant="outline"><Plus /> Log wasted food</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle className="font-display">Log wasted food</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="grid gap-3">
          <div className="grid gap-1.5"><Label htmlFor="w-n">Food</Label><Input id="w-n" name="name" required /></div>
          <div className="grid grid-cols-3 gap-2">
            <div className="grid gap-1.5"><Label htmlFor="w-q">Quantity</Label><Input id="w-q" name="quantity" type="number" step="any" /></div>
            <div className="grid gap-1.5"><Label htmlFor="w-u">Unit</Label><select id="w-u" name="unit" className={selectCls}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select></div>
            <div className="grid gap-1.5"><Label htmlFor="w-p">Money lost (₹)</Label><Input id="w-p" name="price" type="number" step="any" /></div>
          </div>
          <div className="grid gap-1.5"><Label htmlFor="w-r">Reason</Label><select id="w-r" name="reason" className={selectCls}>{["Expired", "Spoiled", "Cooked too much", "Forgot about it", "Didn't like it"].map((r) => <option key={r}>{r}</option>)}</select></div>
          <Button type="submit" disabled={log.isPending}>Save</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Guilt() {
  const waste = useWaste().data ?? [];
  const del = useDeleteWaste();
  const totalCost = waste.reduce((s, w) => s + Number(w.cost_lost), 0);
  const totalKg = waste.reduce((s, w) => s + Number(w.kg), 0);
  const thisMonth = lastMonths(1)[0]!.key;
  const monthCost = waste.filter((w) => w.wasted_on.startsWith(thisMonth)).reduce((s, w) => s + Number(w.cost_lost), 0);
  const last = waste[0]?.wasted_on;
  const streak = last ? Math.max(0, Math.round((Date.parse(todayISO()) - Date.parse(last)) / 86400000)) : null;
  const chart = lastMonths(6).map((m) => ({ month: m.label, Lost: waste.filter((w) => w.wasted_on.startsWith(m.key)).reduce((a, w) => a + Number(w.cost_lost), 0) }));
  const top = Object.values(waste.reduce<Record<string, { name: string; times: number; cost: number }>>((acc, w) => {
    const k = w.name.toLowerCase(); const e = acc[k] ?? { name: w.name, times: 0, cost: 0 };
    e.times++; e.cost += Number(w.cost_lost); acc[k] = e; return acc;
  }, {})).sort((a, b) => b.times - a.times || b.cost - a.cost).slice(0, 5);
  const maxTimes = top[0]?.times ?? 1;

  return (
    <>
      <PageHeader eyebrow="Guilt tracker" title="Food you've wasted" description="Every wasted item, the money it cost you, and the total weight of food thrown away." actions={<LogDialog />} />
      {waste.length > 0 && (
        <div className="mb-6 rounded-xl border border-destructive/30 bg-destructive/5 p-5">
          <p className="font-display text-lg font-semibold text-destructive">You have wasted {inr(totalCost)} and {kgFmt(totalKg)} of food.</p>
          <p className="mt-1 text-sm text-muted-foreground">That's {waste.length} item{waste.length > 1 ? "s" : ""}. {top[0] && `Your most wasted food is ${top[0].name} — buy smaller amounts or cook it earlier.`}</p>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total money wasted" value={inr(totalCost)} tone="bad" icon={<IndianRupee className="size-4" />} />
        <StatCard label="Total food wasted" value={kgFmt(totalKg)} tone="bad" icon={<Scale className="size-4" />} hint={`${waste.length} items`} />
        <StatCard label="Wasted this month" value={inr(monthCost)} tone="warn" icon={<TrendingDown className="size-4" />} />
        <StatCard label="Days without waste" value={streak == null ? "—" : String(streak)} tone="good" icon={<Flame className="size-4" />} hint="Keep the streak going" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Money lost — last 6 months" className="lg:col-span-2">
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chart}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} /><YAxis stroke="var(--muted-foreground)" fontSize={12} />
                <Tooltip formatter={(v: number) => inr(v)} />
                <Area dataKey="Lost" stroke="var(--chart-3)" fill="var(--chart-3)" fillOpacity={0.15} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Most wasted foods">
          {top.length === 0 ? <Empty>No waste logged. Keep it up!</Empty> : (
            <ul className="space-y-3">{top.map((t) => (
              <li key={t.name}><div className="flex justify-between text-sm"><span className="font-medium">{t.name}</span><span className="text-muted-foreground">{t.times}× · {inr(t.cost)}</span></div>
                <div className="mt-1 h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-destructive" style={{ width: `${(t.times / maxTimes) * 100}%` }} /></div></li>
            ))}</ul>
          )}
        </Panel>
      </div>
      <Panel title="Wasted food log" className="mt-6">
        {waste.length === 0 ? <Empty>Nothing logged yet.</Empty> : (
          <Table>
            <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Food</TableHead><TableHead>Quantity</TableHead><TableHead>Reason</TableHead><TableHead className="text-right">Money lost</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>{waste.map((w) => (
              <TableRow key={w.id}>
                <TableCell className="tabular-nums">{toDMY(w.wasted_on)}</TableCell><TableCell className="font-medium">{w.name}</TableCell>
                <TableCell>{w.quantity != null ? `${Number(w.quantity)} ${w.unit}` : kgFmt(Number(w.kg))}</TableCell><TableCell className="text-muted-foreground">{w.reason}</TableCell>
                <TableCell className="text-right font-medium text-destructive">{inr(Number(w.cost_lost))}</TableCell>
                <TableCell><Button variant="ghost" size="icon" aria-label="Delete entry" onClick={() => del.mutate(w.id)}><Trash2 className="size-4" /></Button></TableCell>
              </TableRow>
            ))}</TableBody>
          </Table>
        )}
      </Panel>
    </>
  );
}
