import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, Camera, ChefHat, IndianRupee, Leaf, Plus, Refrigerator, Scale, Sparkles, Sun, TrendingDown } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { AddFoodDialog, Empty, ExpiryBadge, Panel, StatCard } from "@/components/app-ui";
import { inr, kgFmt, useFoods, useSavings, useWaste } from "@/lib/data";
import { daysLeft, lastMonths, toDMY, urgency } from "@/lib/dates";
import { pageHead } from "@/lib/meta";
export const Route = createFileRoute("/_app/dashboard")({
  head: pageHead("Overview", "Your kitchen at a glance: items, expiring food, savings and waste."),
  component: Dashboard,
});

const QUOTES = [
  "Every meal you finish is a small gift to the planet.",
  "Cook with what you have, and be proud of what you save.",
  "Less waste, more taste — one plate at a time.",
  "A mindful kitchen is a happy kitchen.",
  "Good food deserves to be eaten, not thrown away.",
];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function Dashboard() {
  const foods = useFoods().data ?? [];
  const waste = useWaste().data ?? [];
  const savings = useSavings().data ?? [];
  const soon = foods.filter((f) => urgency(daysLeft(f.expiry)) !== "fresh");
  const saved = savings.reduce((s, x) => s + Number(x.amount), 0);
  const lost = waste.reduce((s, x) => s + Number(x.cost_lost), 0);
  const chart = lastMonths(6).map((m) => ({
    month: m.label,
    Saved: savings.filter((s) => s.used_on.startsWith(m.key)).reduce((a, s) => a + Number(s.amount), 0),
    Wasted: waste.filter((w) => w.wasted_on.startsWith(m.key)).reduce((a, w) => a + Number(w.cost_lost), 0),
  }));
  const used = savings.length, wasted = waste.length;
  const score = used + wasted === 0 ? 100 : Math.round((used / (used + wasted)) * 100);
  const mood = soon.length > 0
    ? { title: `${soon.length} item${soon.length > 1 ? "s" : ""} would love to be cooked soon`, text: "A little planning today saves money and food tomorrow. Pick a recipe video and enjoy a calm, tasty meal." }
    : { title: "Your kitchen is calm and in good shape", text: "Nothing is close to expiring. Keep adding items and we'll gently remind you 5 to 3 days before they expire." };
  const quote = QUOTES[new Date().getDate() % QUOTES.length];

  return (
    <>
      <section className="relative mb-8 overflow-hidden rounded-2xl border shadow-card border-welcome-border bg-welcome text-welcome-foreground">
        <div className="relative h-44 sm:absolute sm:inset-0 sm:h-auto">
          <img src="/kitchen-bright.jpg" alt="Fresh tomatoes, basil, lemons and herbs on a bright kitchen counter" className="size-full object-cover object-[80%_center] sm:object-right" fetchPriority="high" />
          <div className="welcome-scrim-mobile absolute inset-0 sm:hidden" />
          <div className="welcome-scrim absolute inset-0 hidden sm:block" />
        </div>
        <div className="relative -mt-6 px-5 pb-7 sm:mt-0 sm:px-8 sm:py-10">
          <div className="max-w-lg sm:max-w-[55%]">
            <p className="flex items-center gap-2 text-sm font-medium text-welcome-leaf"><Sun className="size-4 text-welcome-sun" /> {greeting()} <span aria-hidden="true">·</span> Your mindful kitchen</p>
            <h1 className="mt-3 font-display text-3xl font-semibold leading-tight sm:text-5xl">Leftover Chef<span className="text-welcome-leaf">.</span></h1>
            <p className="mt-4 text-lg font-semibold leading-snug">{mood.title}</p>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-welcome-muted">{mood.text}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Button asChild className="bg-welcome-leaf text-primary-foreground hover:bg-welcome-leaf/90"><Link to="/scan"><Camera /> Scan label</Link></Button>
              <AddFoodDialog trigger={<Button variant="outline" className="border-welcome-border bg-welcome/80 text-welcome-foreground hover:bg-welcome"><Plus /> Add item</Button>} />
              <Button asChild variant="ghost" className="text-welcome-leaf hover:bg-welcome-leaf/10"><Link to="/recipes"><ChefHat /> Cook something</Link></Button>
            </div>
            <p className="mt-5 flex items-center gap-2 text-xs font-medium text-welcome-leaf"><Leaf className="size-4" /> {kgFmt(savings.reduce((a, x) => a + Number(x.kg), 0))} of food rescued so far</p>
          </div>
        </div>
        <div className="relative flex items-start gap-2 border-t border-welcome-border bg-welcome/95 px-5 py-3 sm:px-8">
          <Sparkles className="mt-0.5 size-4 shrink-0 text-welcome-sun" />
          <p className="font-display text-sm italic text-welcome-muted">“{quote}”</p>
        </div>
      </section>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Items in pantry" value={String(foods.length)} icon={<Refrigerator className="size-4" />} />
        <StatCard label="Expiring within 5 days" value={String(soon.length)} tone="warn" icon={<AlertTriangle className="size-4" />} hint="Use these first" />
        <StatCard label="Money saved" value={inr(saved)} tone="good" icon={<IndianRupee className="size-4" />} hint={`${used} items used fully`} />
        <StatCard label="Money wasted" value={inr(lost)} tone="bad" icon={<TrendingDown className="size-4" />} hint={kgFmt(waste.reduce((s, x) => s + Number(x.kg), 0)) + " of food"} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Saved vs wasted (₹, last 6 months)" className="lg:col-span-2">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                <Tooltip formatter={(v: number) => inr(v)} />
                <Bar dataKey="Saved" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Wasted" fill="var(--chart-3)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Zero-waste score">
          <div className="flex flex-col items-center py-4">
            <div className="grid size-36 place-items-center rounded-full" style={{ background: `conic-gradient(var(--primary) ${score * 3.6}deg, var(--muted) 0)` }}>
              <div className="grid size-28 place-items-center rounded-full bg-card font-display text-4xl font-semibold">{score}%</div>
            </div>
            <p className="mt-4 text-center text-sm text-muted-foreground">{used} used · {wasted} wasted</p>
            <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><Scale className="size-3" /> Items used fully vs thrown away</p>
          </div>
        </Panel>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Use these first" action={<Link to="/alerts" className="text-sm text-primary hover:underline">All alerts</Link>}>
          {soon.length === 0 ? <Empty>🌿 Nothing is expiring in the next 5 days. Great job!</Empty> : (
            <ul className="divide-y">
              {soon.slice(0, 6).map((f) => (
                <li key={f.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0"><p className="truncate font-medium">{f.name}</p><p className="text-xs text-muted-foreground">Expires {toDMY(f.expiry)}</p></div>
                  <ExpiryBadge expiry={f.expiry} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Quick actions">
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { to: "/scan" as const, icon: Camera, t: "Scan a packet", d: "Read expiry from a photo" },
              { to: "/recipes" as const, icon: ChefHat, t: "What should I cook?", d: "Recipes from expiring food" },
              { to: "/guilt" as const, icon: TrendingDown, t: "Guilt tracker", d: "See what you've wasted" },
              { to: "/pantry" as const, icon: Refrigerator, t: "Manage pantry", d: "All your items" },
            ].map((a) => (
              <Link key={a.to} to={a.to} className="rounded-lg border p-4 transition-colors hover:border-primary hover:bg-secondary">
                <a.icon className="size-5 text-primary" /><p className="mt-2 font-medium">{a.t}</p><p className="text-xs text-muted-foreground">{a.d}</p>
              </Link>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}
