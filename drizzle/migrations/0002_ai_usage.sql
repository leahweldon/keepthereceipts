CREATE TABLE public.ai_usage (
  user_id uuid NOT NULL,
  day date NOT NULL,
  count int NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
GRANT SELECT ON public.ai_usage TO authenticated;
GRANT ALL ON public.ai_usage TO service_role;
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ai_usage read own" ON public.ai_usage FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.use_ai_draft(_user uuid, _limit int)
RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d date := (now() AT TIME ZONE 'Europe/Dublin')::date; n int;
BEGIN
  INSERT INTO public.ai_usage(user_id, day, count) VALUES (_user, d, 1)
  ON CONFLICT (user_id, day) DO UPDATE SET count = ai_usage.count + 1
  WHERE ai_usage.count < _limit
  RETURNING count INTO n;
  RETURN COALESCE(n, -1);
END $$;
REVOKE EXECUTE ON FUNCTION public.use_ai_draft(uuid, int) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.use_ai_draft(uuid, int) TO service_role;