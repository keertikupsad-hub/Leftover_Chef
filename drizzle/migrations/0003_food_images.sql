CREATE TABLE public.food_images (
  key text PRIMARY KEY,
  image text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.food_images TO authenticated;
GRANT ALL ON public.food_images TO service_role;
ALTER TABLE public.food_images ENABLE ROW LEVEL SECURITY;
CREATE POLICY "signed in read food images" ON public.food_images FOR SELECT TO authenticated USING (true);