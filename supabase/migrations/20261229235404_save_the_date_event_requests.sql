-- Requests to organize a new event, sent from the home page and reviewed by web admins.
-- Server only: there are no policies, so only the secret key can touch it.
create table save_the_date.event_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  email text not null check (char_length(email) <= 254),
  event_type text not null check (event_type in ('wedding', 'birthday', 'anniversary', 'outing', 'corporate', 'other')),
  event_date date not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  note text check (char_length(note) <= 500),
  ip text,
  event_id uuid references save_the_date.events (id) on delete set null,
  reviewed_by uuid references save_the_date.profiles (id) on delete set null,
  reviewed_at timestamptz,
  notified_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index event_requests_one_pending on save_the_date.event_requests (email) where status = 'pending';
create index on save_the_date.event_requests (status, created_at);
create index on save_the_date.event_requests (ip, created_at);
create index on save_the_date.event_requests (event_id);
create index on save_the_date.event_requests (reviewed_by);
alter table save_the_date.event_requests enable row level security;
revoke all on save_the_date.event_requests from anon, authenticated;
grant all on save_the_date.event_requests to service_role;

-- The request form lives at /request, so no event may take that address.
alter table save_the_date.events drop constraint slug_reserved;
alter table save_the_date.events add constraint slug_reserved
  check (slug not in ('admin', 'events', 'signin', 'signout', 'auth', 'api', 'dev', 'request'));
