CREATE TABLE public.foods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL,
  expiry date NOT NULL,
  price numeric,
  quantity numeric,
  unit text NOT NULL DEFAULT 'pcs',
  category text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.foods TO authenticated;
GRANT ALL ON public.foods TO service_role;
ALTER TABLE public.foods ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own foods" ON public.foods FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE INDEX foods_user_expiry_idx ON public.foods (user_id, expiry);

CREATE TABLE public.waste_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL,
  quantity numeric,
  unit text NOT NULL DEFAULT 'pcs',
  kg numeric NOT NULL DEFAULT 0,
  cost_lost numeric NOT NULL DEFAULT 0,
  reason text NOT NULL DEFAULT 'Expired',
  wasted_on date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.waste_entries TO authenticated;
GRANT ALL ON public.waste_entries TO service_role;
ALTER TABLE public.waste_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own waste" ON public.waste_entries FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE INDEX waste_user_idx ON public.waste_entries (user_id, wasted_on desc);

CREATE TABLE public.savings_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  kg numeric NOT NULL DEFAULT 0,
  used_on date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.savings_entries TO authenticated;
GRANT ALL ON public.savings_entries TO service_role;
ALTER TABLE public.savings_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own savings" ON public.savings_entries FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE INDEX savings_user_idx ON public.savings_entries (user_id, used_on desc);

CREATE TABLE public.donations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL,
  quantity text,
  location text NOT NULL,
  contact text NOT NULL,
  available_until date,
  notes text,
  claimed_by uuid,
  claimed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.donations TO authenticated;
GRANT ALL ON public.donations TO service_role;
ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "signed in read donations" ON public.donations FOR SELECT TO authenticated USING (true);
CREATE POLICY "donor inserts" ON public.donations FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "donor or claimer updates" ON public.donations FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id OR claimed_by IS NULL)
  WITH CHECK ((select auth.uid()) = user_id OR claimed_by = (select auth.uid()));
CREATE POLICY "donor deletes" ON public.donations FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);
CREATE INDEX donations_created_idx ON public.donations (created_at desc);
CREATE INDEX donations_user_idx ON public.donations (user_id);