ALTER TABLE public.profiles ADD COLUMN name_set boolean NOT NULL DEFAULT false;
GRANT SELECT, UPDATE ON public.profiles TO authenticated;