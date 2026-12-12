DROP POLICY IF EXISTS "signed in read food images" ON public.food_images;
REVOKE ALL ON public.food_images FROM authenticated, anon;