-- profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 60),
  handle text NOT NULL UNIQUE CHECK (handle ~ '^[a-z0-9_]{2,32}$'),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- wins
CREATE TABLE public.wins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  date date NOT NULL,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 80),
  impact text CHECK (impact IS NULL OR char_length(impact) <= 1000),
  who text CHECK (who IS NULL OR char_length(who) <= 200),
  link text CHECK (link IS NULL OR char_length(link) <= 2000),
  tags text[] NOT NULL DEFAULT '{}' CHECK (tags <@ ARRAY['shipped','fixed','led','mentored','learned','spoke','helped']::text[]),
  size smallint NOT NULL DEFAULT 3 CHECK (size BETWEEN 1 AND 5),
  kind text NOT NULL DEFAULT 'win' CHECK (kind IN ('win','refund','to_try')),
  visibility text NOT NULL DEFAULT 'private' CHECK (visibility IN ('private','shared')),
  source_win_id uuid REFERENCES public.wins(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT to_try_private CHECK (kind <> 'to_try' OR visibility = 'private')
);
CREATE INDEX wins_user_date_idx ON public.wins (user_id, date DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.wins TO authenticated;
GRANT ALL ON public.wins TO service_role;
ALTER TABLE public.wins ENABLE ROW LEVEL SECURITY;

-- tabs
CREATE TABLE public.tabs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 40),
  invite_code text NOT NULL UNIQUE CHECK (invite_code ~ '^[a-z0-9]{8}$'),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE, DELETE ON public.tabs TO authenticated;
GRANT ALL ON public.tabs TO service_role;
ALTER TABLE public.tabs ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.tab_members (
  tab_id uuid NOT NULL REFERENCES public.tabs(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tab_id, user_id)
);
CREATE INDEX tab_members_user_idx ON public.tab_members (user_id);
GRANT SELECT, DELETE ON public.tab_members TO authenticated;
GRANT ALL ON public.tab_members TO service_role;
ALTER TABLE public.tab_members ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.stamps (
  win_id uuid NOT NULL REFERENCES public.wins(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  kind text NOT NULL CHECK (kind IN ('nice','paid','steal','same')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (win_id, user_id, kind)
);
GRANT SELECT, INSERT, DELETE ON public.stamps TO authenticated;
GRANT ALL ON public.stamps TO service_role;
ALTER TABLE public.stamps ENABLE ROW LEVEL SECURITY;

-- helpers
CREATE OR REPLACE FUNCTION public.is_tab_member(_tab uuid, _user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.tab_members WHERE tab_id = _tab AND user_id = _user)
$$;

CREATE OR REPLACE FUNCTION public.shares_a_tab(_a uuid, _b uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.tab_members m1
    JOIN public.tab_members m2 ON m1.tab_id = m2.tab_id
    WHERE m1.user_id = _a AND m2.user_id = _b
  )
$$;

CREATE OR REPLACE FUNCTION public.can_see_win(_win uuid, _user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.wins w
    WHERE w.id = _win AND (
      w.user_id = _user OR
      (w.visibility = 'shared' AND w.kind <> 'to_try' AND public.shares_a_tab(_user, w.user_id))
    )
  )
$$;

-- policies
CREATE POLICY "profiles read own or tabmates" ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.shares_a_tab(auth.uid(), id));
CREATE POLICY "profiles update own" ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE POLICY "wins read own or shared with tabmates" ON public.wins FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR (visibility = 'shared' AND kind <> 'to_try' AND public.shares_a_tab(auth.uid(), user_id)));
CREATE POLICY "wins insert own" ON public.wins FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "wins update own" ON public.wins FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "wins delete own" ON public.wins FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE POLICY "tabs read members" ON public.tabs FOR SELECT TO authenticated USING (public.is_tab_member(id, auth.uid()));
CREATE POLICY "tabs update creator" ON public.tabs FOR UPDATE TO authenticated
  USING (created_by = auth.uid()) WITH CHECK (created_by = auth.uid());
CREATE POLICY "tabs delete creator" ON public.tabs FOR DELETE TO authenticated USING (created_by = auth.uid());

CREATE POLICY "tab_members read members" ON public.tab_members FOR SELECT TO authenticated USING (public.is_tab_member(tab_id, auth.uid()));
CREATE POLICY "tab_members leave" ON public.tab_members FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE POLICY "stamps read visible" ON public.stamps FOR SELECT TO authenticated USING (public.can_see_win(win_id, auth.uid()));
CREATE POLICY "stamps insert on friends items" ON public.stamps FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid() AND kind IN ('nice','paid','same')
    AND public.can_see_win(win_id, auth.uid())
    AND NOT EXISTS (SELECT 1 FROM public.wins w WHERE w.id = win_id AND w.user_id = auth.uid())
  );
CREATE POLICY "stamps delete own" ON public.stamps FOR DELETE TO authenticated USING (user_id = auth.uid());

-- profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  base text;
  nm text;
BEGIN
  nm := left(coalesce(nullif(btrim(NEW.raw_user_meta_data->>'full_name'), ''), nullif(btrim(NEW.raw_user_meta_data->>'name'), ''), split_part(coalesce(NEW.email, 'friend'), '@', 1), 'friend'), 60);
  base := left(regexp_replace(lower(split_part(coalesce(NEW.email, 'friend'), '@', 1)), '[^a-z0-9_]', '', 'g'), 24);
  IF char_length(base) < 2 THEN base := 'friend'; END IF;
  INSERT INTO public.profiles (id, display_name, handle)
  VALUES (NEW.id, nm, base || '_' || substr(replace(NEW.id::text, '-', ''), 1, 6));
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- RPCs: acting user is always auth.uid()
CREATE OR REPLACE FUNCTION public.create_tab(_name text)
RETURNS public.tabs LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  t public.tabs;
  code text;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  IF _name IS NULL OR char_length(btrim(_name)) NOT BETWEEN 1 AND 40 THEN RAISE EXCEPTION 'Tab name must be 1-40 characters'; END IF;
  LOOP
    code := substr(md5(gen_random_uuid()::text), 1, 8);
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.tabs WHERE invite_code = code);
  END LOOP;
  INSERT INTO public.tabs (name, invite_code, created_by) VALUES (btrim(_name), code, uid) RETURNING * INTO t;
  INSERT INTO public.tab_members (tab_id, user_id) VALUES (t.id, uid);
  RETURN t;
END $$;

CREATE OR REPLACE FUNCTION public.join_tab(_code text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  tid uuid;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  SELECT id INTO tid FROM public.tabs WHERE invite_code = lower(btrim(coalesce(_code, '')));
  IF tid IS NULL THEN RAISE EXCEPTION 'That invite code does not match a tab'; END IF;
  IF EXISTS (SELECT 1 FROM public.tab_members WHERE tab_id = tid AND user_id = uid) THEN RETURN tid; END IF;
  PERFORM 1 FROM public.tabs WHERE id = tid FOR UPDATE;
  IF (SELECT count(*) FROM public.tab_members WHERE tab_id = tid) >= 20 THEN
    RAISE EXCEPTION 'This tab is full (20 people max)';
  END IF;
  INSERT INTO public.tab_members (tab_id, user_id) VALUES (tid, uid);
  RETURN tid;
END $$;

CREATE OR REPLACE FUNCTION public.steal_win(_win uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  src public.wins;
  new_id uuid;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  IF NOT public.can_see_win(_win, uid) THEN RAISE EXCEPTION 'Item not found'; END IF;
  SELECT * INTO src FROM public.wins WHERE id = _win;
  IF src.user_id = uid THEN RAISE EXCEPTION 'You cannot steal your own item'; END IF;
  INSERT INTO public.stamps (win_id, user_id, kind) VALUES (_win, uid, 'steal') ON CONFLICT DO NOTHING;
  SELECT id INTO new_id FROM public.wins WHERE user_id = uid AND source_win_id = _win AND kind = 'to_try' LIMIT 1;
  IF new_id IS NULL THEN
    INSERT INTO public.wins (user_id, date, title, tags, size, kind, visibility, source_win_id)
    VALUES (uid, current_date, left('TRY: ' || src.title, 80), src.tags, 3, 'to_try', 'private', _win)
    RETURNING id INTO new_id;
  END IF;
  RETURN new_id;
END $$;

REVOKE EXECUTE ON FUNCTION public.is_tab_member(uuid, uuid), public.shares_a_tab(uuid, uuid), public.can_see_win(uuid, uuid),
  public.create_tab(text), public.join_tab(text), public.steal_win(uuid), public.handle_new_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_tab_member(uuid, uuid), public.shares_a_tab(uuid, uuid), public.can_see_win(uuid, uuid),
  public.create_tab(text), public.join_tab(text), public.steal_win(uuid) TO authenticated;