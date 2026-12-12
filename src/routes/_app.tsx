import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Bell, Camera, ChefHat, HeartHandshake, LayoutDashboard, Leaf, LogOut, Refrigerator, TrendingDown } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/use-auth";
import { useFoods } from "@/lib/data";
import { daysLeft, todayISO, urgency } from "@/lib/dates";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app")({
  ssr: false,
  component: AppLayout,
});

const nav = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/pantry", label: "Pantry", icon: Refrigerator },
  { to: "/scan", label: "Scan Label", icon: Camera },
  { to: "/alerts", label: "Expiry Alerts", icon: Bell },
  { to: "/recipes", label: "Recipes", icon: ChefHat },
  { to: "/guilt", label: "Guilt Tracker", icon: TrendingDown },
  { to: "/donations", label: "Donations", icon: HeartHandshake },
] as const;

function AppLayout() {
  const { session, loading } = useSession();
  const navigate = useNavigate();
  useEffect(() => { if (!loading && !session) navigate({ to: "/auth" }); }, [loading, session, navigate]);
  if (!session) return <div className="grid min-h-screen place-items-center text-muted-foreground">Loading…</div>;
  return <Shell email={session.user.email ?? ""} />;
}

function useExpiryNotifications() {
  const { data: foods } = useFoods();
  useEffect(() => {
    if (!foods) return;
    const key = "lc-notified-" + todayISO();
    const done = new Set<string>(JSON.parse(localStorage.getItem(key) ?? "[]"));
    const due = foods.filter((f) => { const u = urgency(daysLeft(f.expiry)); return u !== "fresh" && !done.has(f.id); });
    if (!due.length) return;
    const lines = due.slice(0, 4).map((f) => {
      const d = daysLeft(f.expiry);
      return d < 0 ? `${f.name} has expired` : d === 0 ? `${f.name} expires today` : `${f.name} expires in ${d} day${d === 1 ? "" : "s"}`;
    });
    const msg = "Use this first. Do not waste food!";
    toast.warning(lines.join(" · "), { description: msg, duration: 8000 });
    if ("Notification" in window) {
      const show = () => new Notification("Leftover Chef — food expiring soon", { body: `${lines.join("\n")}\n${msg}` });
      if (Notification.permission === "granted") show();
      else if (Notification.permission === "default") Notification.requestPermission().then((p) => p === "granted" && show());
    }
    due.forEach((f) => done.add(f.id));
    localStorage.setItem(key, JSON.stringify([...done]));
  }, [foods]);
  return foods?.filter((f) => urgency(daysLeft(f.expiry)) !== "fresh").length ?? 0;
}

function Shell({ email }: { email: string }) {
  const alertCount = useExpiryNotifications();
  return (
    <div className="flex min-h-screen bg-background">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:flex">
        <div className="flex items-center gap-2 px-6 py-6 font-display text-xl font-semibold text-sidebar-accent-foreground"><Leaf className="size-6 text-sidebar-primary" /> Leftover Chef</div>
        <nav className="flex-1 space-y-1 px-3">
          {nav.map((n) => (
            <Link key={n.to} to={n.to} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-sidebar-accent" activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground" }}>
              <n.icon className="size-4" />
              <span className="flex-1">{n.label}</span>
              {n.to === "/alerts" && alertCount > 0 && <span className="rounded-full bg-sidebar-primary px-2 text-xs font-semibold text-sidebar-primary-foreground">{alertCount}</span>}
            </Link>
          ))}
        </nav>
        <div className="border-t border-sidebar-border p-4">
          <p className="truncate text-xs opacity-70">{email}</p>
          <button type="button" onClick={() => supabase.auth.signOut()} className="mt-2 flex items-center gap-2 text-sm hover:text-sidebar-accent-foreground"><LogOut className="size-4" /> Sign out</button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <nav className="flex gap-1 overflow-x-auto bg-sidebar px-2 py-2 md:hidden">
          {nav.map((n) => (
            <Link key={n.to} to={n.to} className={cn("flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs text-sidebar-foreground")} activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground" }}>
              <n.icon className="size-3.5" />{n.label}
            </Link>
          ))}
        </nav>
        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8"><Outlet /></main>
      </div>
    </div>
  );
}
