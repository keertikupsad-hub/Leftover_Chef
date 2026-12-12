import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { BellRing, Check, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Empty, ExpiryBadge, PageHeader, Panel } from "@/components/app-ui";
import { type Food, inr, useFoods, useResolveFood, wasteCost } from "@/lib/data";
import { daysLeft, toDMY, urgency } from "@/lib/dates";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/_app/alerts")({
  head: pageHead("Expiry Alerts", "Food expiring soon — use it first and don't waste it."),
  component: Alerts,
});

function Resolve({ food }: { food: Food }) {
  const resolve = useResolveFood();
  const [wasting, setWasting] = useState(false);
  const done = (msg: string) => toast.success(msg);
  if (wasting) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">How much was wasted?</span>
        {[0.25, 0.5, 0.75, 1].map((fr) => (
          <Button key={fr} size="sm" variant="outline" onClick={() => resolve.mutate({ food, outcome: "wasted", fraction: fr }, { onSuccess: () => done(`Logged in guilt tracker: ${inr(wasteCost(food.price, fr))} lost`) })}>
            {fr * 100}%
          </Button>
        ))}
        <Button size="sm" variant="ghost" onClick={() => setWasting(false)}>Cancel</Button>
      </div>
    );
  }
  return (
    <div className="flex gap-2">
      <Button size="sm" onClick={() => resolve.mutate({ food, outcome: "used" }, { onSuccess: () => done("Nice! Added to money saved") })}><Check /> Used it</Button>
      <Button size="sm" variant="outline" className="text-destructive" onClick={() => setWasting(true)}><Trash2 /> Wasted</Button>
    </div>
  );
}

function Group({ title, note, items }: { title: string; note: string; items: Food[] }) {
  return (
    <Panel title={`${title} (${items.length})`}>
      <p className="-mt-1 mb-3 text-sm text-muted-foreground">{note}</p>
      {items.length === 0 ? <Empty>Nothing here.</Empty> : (
        <ul className="divide-y">
          {items.map((f) => (
            <li key={f.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-2"><p className="truncate font-medium">{f.name}</p><ExpiryBadge expiry={f.expiry} /></div>
                <p className="text-xs text-muted-foreground">Expiry {toDMY(f.expiry)}{f.price != null && ` · ${inr(Number(f.price))}`}</p>
              </div>
              <Resolve food={f} />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function Alerts() {
  const foods = useFoods().data ?? [];
  const by = (pred: (u: string) => boolean) => foods.filter((f) => pred(urgency(daysLeft(f.expiry))));
  const enable = async () => {
    if (!("Notification" in window)) { toast.error("This browser does not support notifications"); return; }
    const p = await Notification.requestPermission();
    toast[p === "granted" ? "success" : "error"](p === "granted" ? "Notifications turned on" : "Notifications blocked in browser settings");
  };
  return (
    <>
      <PageHeader eyebrow="Notifications" title="Expiry alerts" description="You are reminded 5 to 3 days before an item expires. On or after the expiry day, tell us whether you used it — wasted food goes to the guilt tracker."
        actions={<Button variant="outline" onClick={enable}><BellRing /> Enable browser notifications</Button>} />
      <div className="grid gap-6">
        <Group title="Expired or expiring today" note="Did you use these completely?" items={by((u) => u === "expired" || u === "today")} />
        <Group title="Urgent — 1 to 2 days left" note="Cook these today or tomorrow." items={by((u) => u === "critical")} />
        <Group title="Use this first — 3 to 5 days left" note="This food is expiring soon, so use it first. Do not waste food." items={by((u) => u === "reminder")} />
      </div>
    </>
  );
}
