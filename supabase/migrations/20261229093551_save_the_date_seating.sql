-- One seating plan per event: the tables and who sits where. Organizers only; guests never read it.
create table save_the_date.seating (
  event_id uuid primary key references save_the_date.events (id) on delete cascade,
  plan jsonb not null check (
    case when jsonb_typeof(plan) = 'object' then octet_length(plan::text) <= 300000 else false end
  ),
  updated_at timestamptz not null default now()
);
alter table save_the_date.seating enable row level security;
revoke all on save_the_date.seating from anon, authenticated;
grant all on save_the_date.seating to service_role;
grant select, insert, update, delete on save_the_date.seating to authenticated;
create policy "managers handle seating" on save_the_date.seating for all to authenticated
  using (save_the_date_private.manages_event(event_id)) with check (save_the_date_private.manages_event(event_id));
