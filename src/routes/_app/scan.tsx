import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Camera, Loader2, ScanLine, Sparkles, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Empty, PageHeader, Panel, selectCls } from "@/components/app-ui";
import { scanLabel } from "@/lib/ai.functions";
import { UNITS, useAddFoods } from "@/lib/data";
import { normalizeDate, toDMY, todayISO } from "@/lib/dates";
import { foodPhotoKey, saveLocalFoodPhoto } from "@/lib/local-food-photos";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/_app/scan")({
  head: pageHead("Scan Label", "Photograph a food packet and let AI read the expiry date."),
  component: ScanPage,
});

type Row = { name: string; printed: string; dateText: string; price: string; quantity: string; unit: string };

async function shrink(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
  const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  return c.toDataURL("image/jpeg", 0.85);
}

function ScanPage() {
  const scan = useServerFn(scanLabel);
  const add = useAddFoods();
  const queryClient = useQueryClient();
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [camOpen, setCamOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const camFileRef = useRef<HTMLInputElement>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    try { await runScan(await shrink(file)); } catch { toast.error("Could not open that photo."); }
  }

  async function runScan(data: string) {
    setRows(null); setBusy(true);
    try {
      setPreview(data);
      const res = await scan({ data: { image: data, today: toDMY(todayISO()) } });
      if (res.error) toast.error(res.error);
      setRows(res.items.map((i) => ({ name: i.name, printed: i.printed_date, dateText: i.expiry, price: i.price?.toString() ?? "", quantity: i.quantity?.toString() ?? "", unit: i.unit })));
    } catch {
      toast.error("Could not read that photo. Please try another one.");
    } finally { setBusy(false); }
  }

  const update = (i: number, patch: Partial<Row>) => setRows((r) => r && r.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  async function save() {
    if (!rows || saving) return;
    const items = rows.map((r) => ({ r, iso: normalizeDate(r.dateText) }));
    if (items.some((x) => !x.iso || !x.r.name)) { toast.error("Fix the highlighted dates or names first"); return; }
    setSaving(true);
    let foods;
    try {
      foods = await add.mutateAsync(items.map(({ r, iso }) => ({ name: r.name, expiry: iso!, price: r.price ? Number(r.price) : null, quantity: r.quantity ? Number(r.quantity) : null, unit: r.unit })));
    } catch (error) {
      console.error("Could not add scanned food to the pantry", error);
      toast.error("Could not add these items to your pantry. Please try again.");
      setSaving(false);
      return;
    }

    if (preview) {
      try {
        await Promise.all(foods.map(async (food) => {
          const key = foodPhotoKey(food.user_id, food.id);
          await saveLocalFoodPhoto(key, preview);
          queryClient.setQueryData(["food-photo", key], preview);
        }));
      } catch (error) {
        console.error("Items were added, but their scanned photo could not be saved", error);
        toast.error("Items were added, but the scanned photo could not be saved on this browser.");
        setRows(null);
        setPreview(null);
        setSaving(false);
        return;
      }
    }

    toast.success(`${items.length} item${items.length > 1 ? "s" : ""} added to your pantry`);
    setRows(null); setPreview(null);
    setSaving(false);
  }

  return (
    <>
      <PageHeader eyebrow="Smart scan" title="Scan a food label" description="Take a photo of the packet showing the expiry date. AI reads dates in any format — EXP 12/05/26, BB MAY 2026, 12MAY26 — and converts them to dd-mm-yyyy." />
      <div className="grid gap-6 lg:grid-cols-5">
        <Panel title="Photo" className="lg:col-span-2">
          <input ref={fileRef} type="file" accept="image/*" hidden data-testid="scan-file" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
          <input ref={camFileRef} type="file" accept="image/*" capture="environment" hidden data-testid="scan-camera-file" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
          {preview ? <img src={preview} alt="Scanned packet" className="aspect-[4/3] w-full rounded-lg object-cover" /> : (
            <div className="grid aspect-[4/3] place-items-center rounded-lg border-2 border-dashed bg-muted text-center text-sm text-muted-foreground">
              <div><Camera className="mx-auto mb-2 size-8 text-primary" />Make sure the expiry date is clearly visible</div>
            </div>
          )}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button onClick={() => setCamOpen(true)} disabled={busy}><Camera /> Open camera</Button>
            <Button variant="outline" onClick={() => fileRef.current?.click()} disabled={busy}><Upload /> Upload</Button>
          </div>
        </Panel>
        <Panel title="What we found" className="lg:col-span-3" action={<Sparkles className="size-4 text-accent" />}>
          {busy ? <div className="flex items-center gap-2 py-10 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Reading the label…</div>
            : rows === null ? <Empty>Your scan results will appear here for you to check before saving.</Empty>
            : rows.length === 0 ? <Empty>No food or expiry date found. Try a clearer photo, or <Link to="/pantry" className="text-primary underline">add it manually</Link>.</Empty>
            : (
              <div className="space-y-3">
                {rows.map((r, i) => {
                  const iso = normalizeDate(r.dateText);
                  return (
                    <div key={i} className="rounded-lg border p-3">
                      <div className="flex gap-2">
                        <Input aria-label="Food name" value={r.name} onChange={(e) => update(i, { name: e.target.value })} className="font-medium" />
                        <Button variant="ghost" size="icon" aria-label="Remove" onClick={() => setRows(rows.filter((_, j) => j !== i))}><X /></Button>
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <Input aria-label="Expiry" value={r.dateText} onChange={(e) => update(i, { dateText: e.target.value })} className={iso ? "" : "border-destructive"} placeholder="dd-mm-yyyy" />
                        <Input aria-label="Price" value={r.price} onChange={(e) => update(i, { price: e.target.value })} placeholder="₹ price" type="number" />
                        <Input aria-label="Quantity" value={r.quantity} onChange={(e) => update(i, { quantity: e.target.value })} placeholder="Qty" type="number" />
                        <select aria-label="Unit" value={r.unit} onChange={(e) => update(i, { unit: e.target.value })} className={selectCls}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select>
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">Printed: “{r.printed || "—"}” → <span className={iso ? "font-medium text-primary" : "text-destructive"}>{iso ? toDMY(iso) : "date needed"}</span></p>
                    </div>
                  );
                })}
                <Button className="w-full" onClick={save} disabled={add.isPending || saving}>{saving ? "Saving…" : `Add ${rows.length} to pantry`}</Button>
              </div>
            )}
        </Panel>
      </div>
      {camOpen && <CameraScanner onClose={() => setCamOpen(false)} onFallback={() => { setCamOpen(false); camFileRef.current?.click(); }} onCapture={(d) => { setCamOpen(false); runScan(d); }} />}
    </>
  );
}

function CameraScanner({ onClose, onCapture, onFallback }: { onClose: () => void; onFallback: () => void; onCapture: (dataUrl: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let stopped = false;
    if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) { setError("Live camera isn't available here. Use your phone camera to take the photo instead."); return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
      .then((s) => {
        if (stopped) { s.getTracks().forEach((t) => t.stop()); return; }
        stream = s;
        if (videoRef.current) { videoRef.current.srcObject = s; videoRef.current.play().then(() => setReady(true)).catch(() => setReady(true)); }
      })
      .catch(() => setError("We couldn't open the live camera. Allow camera access in your browser, or use your phone camera instead."));
    return () => { stopped = true; stream?.getTracks().forEach((t) => t.stop()); };
  }, []);

  function capture() {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const scale = Math.min(1, 1600 / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(v.videoWidth * scale); c.height = Math.round(v.videoHeight * scale);
    c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
    onCapture(c.toDataURL("image/jpeg", 0.88));
  }

  return (
    <div role="dialog" aria-label="Camera scanner" className="fixed inset-0 z-50 flex flex-col bg-foreground">
      <div className="flex items-center justify-between p-4 text-primary-foreground">
        <p className="font-display text-lg">Point at the expiry date</p>
        <Button variant="ghost" size="icon" aria-label="Close camera" onClick={onClose} className="text-primary-foreground hover:bg-primary-foreground/10"><X /></Button>
      </div>
      <div className="relative flex-1 overflow-hidden">
        {error ? (
          <div className="grid h-full place-items-center p-6 text-center text-primary-foreground">
            <div className="space-y-4"><p>{error}</p><Button onClick={onFallback} className="bg-accent text-accent-foreground hover:bg-accent/90"><Camera /> Use phone camera instead</Button></div>
          </div>
        ) : (
          <>
            <video ref={videoRef} autoPlay playsInline muted className="size-full object-cover" />
            <div className="pointer-events-none absolute inset-0 grid place-items-center">
              <div className="relative h-1/3 w-4/5 max-w-xl rounded-2xl border-4 border-accent shadow-[0_0_0_9999px_rgb(0_0_0/0.45)]">
                <div className="absolute inset-x-4 top-1/2 h-0.5 animate-pulse bg-accent" />
              </div>
            </div>
            <p className="absolute inset-x-0 bottom-4 text-center text-sm text-primary-foreground/90">Keep the date inside the box, then tap Scan</p>
          </>
        )}
      </div>
      <div className="flex justify-center p-6">
        <Button size="lg" onClick={capture} disabled={!ready || !!error} className="h-16 rounded-full px-10 bg-accent text-accent-foreground hover:bg-accent/90"><ScanLine /> Scan expiry date</Button>
      </div>
    </div>
  );
}
