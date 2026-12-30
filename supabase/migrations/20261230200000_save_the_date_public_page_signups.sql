-- What the public page shows beyond the name and date, and whether visitors may ask to join.
alter table save_the_date.events
  add column public_show text[] not null default '{photo}'
    constraint events_public_show_check check (public_show <@ array['photo', 'time', 'venue', 'message', 'attire', 'decor', 'sections']),
  add column public_note text constraint events_public_note_check check (char_length(public_note) <= 400),
  add column public_signup boolean not null default false,
  add column public_plus_ones smallint not null default 0
    constraint events_public_plus_ones_check check (public_plus_ones between 0 and 10);

-- People asking to join from the public page. The server files them; organizers review them.
create table save_the_date.guest_signups (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references save_the_date.events (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  email text not null check (char_length(email) <= 254),
  plus_ones text[] not null default '{}' check (cardinality(plus_ones) <= 10),
  message text check (char_length(message) <= 300),
  ip text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  guest_id uuid references save_the_date.guests (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index guest_signups_one_pending on save_the_date.guest_signups (event_id, email) where status = 'pending';
create index on save_the_date.guest_signups (event_id, status, created_at);
create index on save_the_date.guest_signups (ip, created_at);
create index on save_the_date.guest_signups (guest_id);
alter table save_the_date.guest_signups enable row level security;
revoke all on save_the_date.guest_signups from anon, authenticated;
grant all on save_the_date.guest_signups to service_role;
grant select, update on save_the_date.guest_signups to authenticated;
create policy "managers see sign-ups" on save_the_date.guest_signups for select to authenticated
  using (save_the_date_private.manages_event(event_id));
create policy "managers review sign-ups" on save_the_date.guest_signups for update to authenticated
  using (save_the_date_private.manages_event(event_id)) with check (save_the_date_private.manages_event(event_id));
