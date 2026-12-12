import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Bell, Camera, ChefHat, HeartHandshake, Leaf, TrendingDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/use-auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Leftover Chef — Cook smart, waste less" },
      { name: "description", content: "Scan food labels, get reminders 5 to 3 days before expiry, cook recipes from what expires first and track the money you waste." },
      { property: "og:title", content: "Leftover Chef — Cook smart, waste less" },
      { property: "og:description", content: "Scan labels, get expiry reminders, and stop wasting food." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: Camera, title: "Scan with camera", text: "Point your camera at the label — AI reads the expiry in any format and saves it as dd-mm-yyyy." },
  { icon: Bell, title: "Timely reminders", text: "Get notified 5 to 3 days before food expires: use this first, don't waste it." },
  { icon: ChefHat, title: "Recipe videos", text: "Cook-along videos picked for whatever expires first." },
  { icon: TrendingDown, title: "Guilt tracker", text: "See exactly how much food and money you've wasted — and improve." },
  { icon: HeartHandshake, title: "Food donation", text: "Share safe surplus food with people nearby instead of throwing it away." },
];

function Landing() {
  const { session } = useSession();
  const navigate = useNavigate();
  useEffect(() => { if (session) navigate({ to: "/dashboard" }); }, [session, navigate]);

  return (
    <div className="min-h-screen bg-background">
      <header className="relative overflow-hidden bg-hero text-primary-foreground">
        <div className="pointer-events-none absolute -right-24 top-10 size-96 rounded-full bg-accent/25 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 bottom-0 size-80 rounded-full bg-primary-glow/40 blur-3xl" />
        <div className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-2 font-display text-xl font-semibold"><Leaf className="size-6 text-accent" /> Leftover Chef</div>
          <Button asChild variant="secondary"><Link to="/auth">Sign in</Link></Button>
        </div>
        <div className="relative mx-auto max-w-6xl px-6 pb-28 pt-14">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">🌱 A calmer, kinder kitchen</p>
          <h1 className="mt-4 max-w-3xl font-display text-5xl font-semibold leading-tight sm:text-6xl">Feel good about every meal you make.</h1>
          <p className="mt-6 max-w-xl text-lg opacity-85">Leftover Chef gently looks after your kitchen — it remembers expiry dates, reminds you in time, and shows you recipe videos for what to cook next. Less stress, less waste, more savings.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90"><Link to="/auth">Start saving food today</Link></Button>
            <span className="flex items-center gap-2 text-sm opacity-85">✨ Free · takes under a minute</span>
          </div>
        </div>
      </header>
      <main className="mx-auto -mt-12 grid max-w-6xl gap-4 px-6 pb-20 sm:grid-cols-2 lg:grid-cols-5">
        {features.map((f) => (
          <div key={f.title} className="rounded-2xl border bg-card p-5 shadow-card transition-transform hover:-translate-y-1">
            <span className="grid size-11 place-items-center rounded-xl bg-secondary"><f.icon className="size-6 text-primary" /></span>
            <h3 className="mt-3 font-display text-lg font-semibold">{f.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
          </div>
        ))}
      </main>
      <section className="mx-auto max-w-4xl px-6 pb-24 text-center">
        <p className="font-display text-3xl italic leading-snug text-foreground sm:text-4xl">“Every meal you finish is a small gift to your wallet and to the planet.”</p>
        <Button asChild size="lg" className="mt-8"><Link to="/auth">Join Leftover Chef</Link></Button>
      </section>
    </div>
  );
}
