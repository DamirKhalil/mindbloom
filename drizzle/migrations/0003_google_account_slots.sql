CREATE TABLE public.google_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  label text NOT NULL CHECK (char_length(label) BETWEEN 1 AND 40),
  expected_email text CHECK (expected_email IS NULL OR char_length(expected_email) <= 320),
  is_legacy boolean NOT NULL DEFAULT false,
  sort int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, label)
);
CREATE UNIQUE INDEX google_accounts_one_legacy ON public.google_accounts(user_id) WHERE is_legacy;
GRANT SELECT ON public.google_accounts TO authenticated;
GRANT ALL ON public.google_accounts TO service_role;
ALTER TABLE public.google_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner reads accounts" ON public.google_accounts FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);

CREATE TABLE public.google_account_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  account_id uuid NOT NULL REFERENCES public.google_accounts(id) ON DELETE CASCADE,
  connector_id text NOT NULL CHECK (connector_id IN ('google_mail','google_calendar')),
  gateway_app_user_id uuid NOT NULL,
  connection_key_ciphertext text,
  scopes text[] NOT NULL DEFAULT '{}',
  verified_email text,
  status text NOT NULL DEFAULT 'disconnected',
  error text,
  connected_at timestamptz,
  last_sync_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (account_id, connector_id)
);
GRANT ALL ON public.google_account_links TO service_role;
ALTER TABLE public.google_account_links ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.google_oauth_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  account_id uuid NOT NULL REFERENCES public.google_accounts(id) ON DELETE CASCADE,
  connector_id text NOT NULL,
  gateway_app_user_id uuid NOT NULL DEFAULT gen_random_uuid(),
  scopes text[] NOT NULL,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '15 minutes',
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.google_oauth_attempts TO service_role;
ALTER TABLE public.google_oauth_attempts ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.account_messages (
  user_id uuid NOT NULL,
  account_id uuid NOT NULL REFERENCES public.google_accounts(id) ON DELETE CASCADE,
  message_id text NOT NULL,
  thread_id text,
  subject text NOT NULL DEFAULT '',
  sender text NOT NULL DEFAULT '',
  received_at timestamptz,
  snippet text NOT NULL DEFAULT '',
  unread boolean NOT NULL DEFAULT false,
  link text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, message_id)
);
CREATE INDEX account_messages_user ON public.account_messages(user_id, received_at DESC);

CREATE TABLE public.account_calendars (
  user_id uuid NOT NULL,
  account_id uuid NOT NULL REFERENCES public.google_accounts(id) ON DELETE CASCADE,
  calendar_id text NOT NULL,
  summary text NOT NULL,
  is_primary boolean NOT NULL DEFAULT false,
  access_role text NOT NULL DEFAULT 'reader',
  selected boolean NOT NULL DEFAULT false,
  PRIMARY KEY (account_id, calendar_id)
);

CREATE TABLE public.account_events (
  user_id uuid NOT NULL,
  account_id uuid NOT NULL REFERENCES public.google_accounts(id) ON DELETE CASCADE,
  calendar_id text NOT NULL,
  event_id text NOT NULL,
  summary text NOT NULL,
  location text,
  all_day boolean NOT NULL DEFAULT false,
  start_at timestamptz, end_at timestamptz, start_date date, end_date date,
  day_key date NOT NULL,
  html_link text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, calendar_id, event_id)
);
CREATE INDEX account_events_user_day ON public.account_events(user_id, day_key);

CREATE TABLE public.account_ranges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  account_id uuid NOT NULL REFERENCES public.google_accounts(id) ON DELETE CASCADE,
  from_day date NOT NULL, to_day date NOT NULL,
  synced_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.google_event_writes (
  user_id uuid NOT NULL,
  idempotency_key uuid NOT NULL,
  account_id uuid NOT NULL REFERENCES public.google_accounts(id) ON DELETE CASCADE,
  calendar_id text NOT NULL,
  google_event_id text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  error text,
  html_link text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, idempotency_key)
);

GRANT SELECT ON public.account_messages, public.account_calendars, public.account_events, public.account_ranges, public.google_event_writes TO authenticated;
GRANT ALL ON public.account_messages, public.account_calendars, public.account_events, public.account_ranges, public.google_event_writes TO service_role;
ALTER TABLE public.account_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.account_calendars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.account_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.account_ranges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.google_event_writes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner reads" ON public.account_messages FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "owner reads" ON public.account_calendars FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "owner reads" ON public.account_events FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "owner reads" ON public.account_ranges FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "owner reads" ON public.google_event_writes FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);