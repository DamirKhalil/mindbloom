CREATE TABLE public.cloud_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  local_id text NOT NULL,
  title text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  pinned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, local_id)
);
CREATE TABLE public.cloud_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  local_id text NOT NULL,
  title text NOT NULL DEFAULT '',
  done boolean NOT NULL DEFAULT false,
  due date,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, local_id)
);
CREATE TABLE public.user_settings (
  user_id uuid PRIMARY KEY,
  daily_enabled boolean NOT NULL DEFAULT false,
  daily_time text NOT NULL DEFAULT '08:00',
  selected_calendars text[] NOT NULL DEFAULT '{}',
  last_scheduled_date date,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.connector_status (
  user_id uuid NOT NULL,
  connector_id text NOT NULL,
  status text NOT NULL DEFAULT 'disconnected',
  error text,
  connected_at timestamptz,
  last_sync_at timestamptz,
  PRIMARY KEY (user_id, connector_id)
);
CREATE TABLE public.google_calendars (
  user_id uuid NOT NULL,
  calendar_id text NOT NULL,
  summary text NOT NULL DEFAULT '',
  is_primary boolean NOT NULL DEFAULT false,
  PRIMARY KEY (user_id, calendar_id)
);
CREATE TABLE public.synced_events (
  user_id uuid NOT NULL,
  calendar_id text NOT NULL,
  event_id text NOT NULL,
  summary text NOT NULL DEFAULT '',
  location text,
  all_day boolean NOT NULL DEFAULT false,
  start_at timestamptz,
  end_at timestamptz,
  start_date date,
  end_date date,
  day_key date NOT NULL,
  html_link text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, calendar_id, event_id)
);
CREATE INDEX synced_events_user_day_idx ON public.synced_events (user_id, day_key);
CREATE TABLE public.synced_messages (
  user_id uuid NOT NULL,
  message_id text NOT NULL,
  thread_id text,
  subject text NOT NULL DEFAULT '',
  sender text NOT NULL DEFAULT '',
  received_at timestamptz,
  snippet text NOT NULL DEFAULT '',
  unread boolean NOT NULL DEFAULT false,
  link text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, message_id)
);
CREATE INDEX synced_messages_user_received_idx ON public.synced_messages (user_id, received_at DESC);
CREATE TABLE public.daily_briefs (
  user_id uuid NOT NULL,
  brief_date date NOT NULL,
  content text NOT NULL,
  generated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, brief_date)
);
CREATE TABLE public.app_user_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  connector_id text NOT NULL,
  connection_key_ciphertext text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, connector_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.cloud_notes, public.cloud_tasks, public.user_settings TO authenticated;
GRANT SELECT ON public.connector_status, public.google_calendars, public.synced_events, public.synced_messages, public.daily_briefs TO authenticated;
GRANT ALL ON public.cloud_notes, public.cloud_tasks, public.user_settings, public.connector_status, public.google_calendars, public.synced_events, public.synced_messages, public.daily_briefs, public.app_user_connections TO service_role;

ALTER TABLE public.cloud_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cloud_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.connector_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.google_calendars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.synced_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.synced_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_briefs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_user_connections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own notes" ON public.cloud_notes FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "own tasks" ON public.cloud_tasks FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "own settings" ON public.user_settings FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "read own status" ON public.connector_status FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "read own calendars" ON public.google_calendars FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "read own events" ON public.synced_events FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "read own messages" ON public.synced_messages FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "read own briefs" ON public.daily_briefs FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);