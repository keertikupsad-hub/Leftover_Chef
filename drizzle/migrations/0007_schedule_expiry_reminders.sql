CREATE OR REPLACE FUNCTION public.claim_expiry_reminders(p_limit integer DEFAULT 50)
RETURNS TABLE (delivery_id uuid, user_id uuid, food_name text, kind text, title text, body text)
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
WITH clock AS (
  SELECT now() AT TIME ZONE 'Asia/Kolkata' AS local_time,
    (now() AT TIME ZONE 'Asia/Kolkata')::date AS today,
    EXTRACT(hour FROM now() AT TIME ZONE 'Asia/Kolkata')::integer AS hour
), due AS (
  SELECT f.id AS food_id, f.user_id,
    CASE WHEN f.expiry = c.today THEN 'expiry_day' ELSE 'advance' END AS kind,
    CASE WHEN f.expiry = c.today
      THEN ((date_trunc('hour', c.local_time) - ((c.hour % 2) * interval '1 hour')) AT TIME ZONE 'Asia/Kolkata')
      ELSE ((c.today::timestamp + interval '9 hours') AT TIME ZONE 'Asia/Kolkata') END AS slot_start,
    CASE WHEN f.expiry = c.today THEN f.name || ' expires today' ELSE 'Use ' || f.name || ' first' END AS title,
    CASE WHEN f.expiry = c.today
      THEN 'Did you use it or waste it? Choose Used it or Wasted in Expiry Alerts.'
      ELSE f.name || ' expires in ' || (f.expiry - c.today) || ' days. Use this first. Do not waste food!' END AS body
  FROM public.foods AS f CROSS JOIN clock AS c
  WHERE (f.expiry = c.today AND c.hour >= 8 AND c.hour < 22)
    OR (f.expiry BETWEEN c.today + 3 AND c.today + 5 AND c.local_time >= c.today::timestamp + interval '9 hours')
), fresh AS (
  SELECT d.* FROM due AS d
  LEFT JOIN public.reminder_deliveries AS r ON r.food_id = d.food_id AND r.kind = d.kind AND r.slot_start = d.slot_start
  WHERE r.id IS NULL
  ORDER BY d.slot_start, d.food_id
  LIMIT LEAST(GREATEST(p_limit, 1), 100)
), inserted AS (
  INSERT INTO public.reminder_deliveries (food_id, user_id, kind, slot_start, title, body)
  SELECT food_id, user_id, kind, slot_start, title, body FROM fresh
  ON CONFLICT (food_id, kind, slot_start) DO NOTHING
  RETURNING id, food_id, user_id, kind, title, body
)
SELECT i.id, i.user_id, f.name, i.kind, i.title, i.body
FROM inserted AS i JOIN public.foods AS f ON f.id = i.food_id;
$$;
REVOKE EXECUTE ON FUNCTION public.claim_expiry_reminders(integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_expiry_reminders(integer) TO service_role;