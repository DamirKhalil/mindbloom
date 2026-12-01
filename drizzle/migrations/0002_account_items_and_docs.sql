CREATE TABLE public.user_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  coll text NOT NULL CHECK (coll IN ('notes','tasks','events','trips','holidays')),
  item_id text NOT NULL CHECK (length(item_id) BETWEEN 1 AND 100),
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, coll, item_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_items TO authenticated;
GRANT ALL ON public.user_items TO service_role;
ALTER TABLE public.user_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read items" ON public.user_items FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Owners insert items" ON public.user_items FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners update items" ON public.user_items FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners delete items" ON public.user_items FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

CREATE TABLE public.user_docs (
  user_id uuid NOT NULL,
  key text NOT NULL CHECK (key IN ('settings','kids')),
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, key)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_docs TO authenticated;
GRANT ALL ON public.user_docs TO service_role;
ALTER TABLE public.user_docs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read docs" ON public.user_docs FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Owners insert docs" ON public.user_docs FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners update docs" ON public.user_docs FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners delete docs" ON public.user_docs FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

INSERT INTO public.user_items (user_id, coll, item_id, data)
SELECT user_id, 'notes', local_id, jsonb_build_object('id', local_id, 'title', title, 'body', body, 'pinned', pinned, 'updatedAt', (extract(epoch from created_at)*1000)::bigint)
FROM public.cloud_notes ON CONFLICT DO NOTHING;
INSERT INTO public.user_items (user_id, coll, item_id, data)
SELECT user_id, 'tasks', local_id, jsonb_strip_nulls(jsonb_build_object('id', local_id, 'title', title, 'done', done, 'due', due::text, 'createdAt', (extract(epoch from created_at)*1000)::bigint))
FROM public.cloud_tasks ON CONFLICT DO NOTHING;
INSERT INTO public.user_docs (user_id, key, data) SELECT user_id, 'kids', data FROM public.cloud_kids ON CONFLICT DO NOTHING;
COMMENT ON TABLE public.cloud_notes IS 'DEPRECATED: replaced by user_items (coll=notes)';
COMMENT ON TABLE public.cloud_tasks IS 'DEPRECATED: replaced by user_items (coll=tasks)';
COMMENT ON TABLE public.cloud_kids IS 'DEPRECATED: replaced by user_docs (key=kids)';