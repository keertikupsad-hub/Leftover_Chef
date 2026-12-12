CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE OR REPLACE FUNCTION public.purge_expired_foods()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  WITH gone AS (
    DELETE FROM public.foods WHERE expiry < (now() AT TIME ZONE 'Asia/Kolkata')::date RETURNING *
  )
  INSERT INTO public.waste_entries (user_id, name, quantity, unit, kg, cost_lost, reason, wasted_on)
  SELECT user_id, name, quantity, unit,
    CASE WHEN quantity IS NULL THEN 0 WHEN unit='kg' OR unit='l' THEN quantity WHEN unit='g' OR unit='ml' THEN quantity/1000 ELSE 0 END,
    coalesce(price,0), 'Expired', (now() AT TIME ZONE 'Asia/Kolkata')::date
  FROM gone;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;
REVOKE EXECUTE ON FUNCTION public.purge_expired_foods() FROM public, anon, authenticated;
SELECT cron.schedule('purge-expired-foods', '5 18 * * *', 'SELECT public.purge_expired_foods();');
SELECT public.purge_expired_foods();