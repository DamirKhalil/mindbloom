CREATE TABLE public.cloud_kids (
  user_id uuid PRIMARY KEY,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cloud_kids TO authenticated;
GRANT ALL ON public.cloud_kids TO service_role;
ALTER TABLE public.cloud_kids ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads kids" ON public.cloud_kids FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Owner inserts kids" ON public.cloud_kids FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owner updates kids" ON public.cloud_kids FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owner deletes kids" ON public.cloud_kids FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

CREATE TABLE public.synced_ranges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  from_day date NOT NULL,
  to_day date NOT NULL,
  synced_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX synced_ranges_user_idx ON public.synced_ranges (user_id, from_day, to_day);
GRANT SELECT ON public.synced_ranges TO authenticated;
GRANT ALL ON public.synced_ranges TO service_role;
ALTER TABLE public.synced_ranges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads ranges" ON public.synced_ranges FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);