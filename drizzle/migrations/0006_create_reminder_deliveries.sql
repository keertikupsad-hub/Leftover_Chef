CREATE TABLE public.reminder_deliveries (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), food_id uuid NOT NULL REFERENCES public.foods(id) ON DELETE CASCADE, user_id uuid NOT NULL, kind text NOT NULL CHECK (kind IN ('advance', 'expiry_day')), slot_start timestamptz NOT NULL, title text NOT NULL, body text NOT NULL, status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')), error text, created_at timestamptz NOT NULL DEFAULT now(), sent_at timestamptz, UNIQUE (food_id, kind, slot_start));
GRANT SELECT ON public.reminder_deliveries TO authenticated;
GRANT ALL ON public.reminder_deliveries TO service_role;
ALTER TABLE public.reminder_deliveries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own reminder deliveries" ON public.reminder_deliveries FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX reminder_deliveries_user_created_idx ON public.reminder_deliveries (user_id, created_at desc);