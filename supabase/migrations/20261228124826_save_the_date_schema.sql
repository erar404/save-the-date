-- Save the Date: initial schema.
-- The Supabase project is shared with another app, so everything lives in its own schemas and
-- nothing is attached to shared objects such as auth.users. The server creates a profile when it
-- invites an admin.

create schema save_the_date;
create schema save_the_date_private;

create table save_the_date.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  is_web_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table save_the_date.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    constraint slug_format check (char_length(slug) between 3 and 50 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
    constraint slug_reserved check (slug not in ('admin', 'events', 'signin', 'signout', 'auth', 'api', 'dev')),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  event_date date not null,
  event_time time,
  venue text check (char_length(venue) <= 160),
  message text check (char_length(message) <= 400),
  photo_path text,
  photo_alt text check (char_length(photo_alt) <= 160),
  ink text not null default 'marigold' check (ink in ('marigold', 'cobalt', 'tomato')),
  reply_by date,
  status text not null default 'draft' check (status in ('draft', 'published', 'cancelled')),
  archived_at timestamptz,
  created_at timestamptz not null default now()
);

create table save_the_date.past_slugs (
  slug text primary key,
  event_id uuid not null references save_the_date.events (id) on delete cascade
);

create table save_the_date.event_admins (
  event_id uuid not null references save_the_date.events (id) on delete cascade,
  user_id uuid not null references save_the_date.profiles (id) on delete cascade,
  primary key (event_id, user_id)
);

-- 8 characters from 32 unambiguous ones. Uses only the random bytes of a v4 UUID.
create function save_the_date_private.new_guest_code() returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('abcdefghjkmnpqrstuvwxyz23456789x', (get_byte(r.b, i) % 32) + 1, 1), '')
  from (select uuid_send(gen_random_uuid()) as b) r, unnest(array[0, 1, 2, 3, 4, 5, 10, 11]) as i
$$;

create table save_the_date.guests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references save_the_date.events (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  email text check (char_length(email) <= 254),
  code text not null unique default save_the_date_private.new_guest_code(),
  plus_one_limit smallint not null default 1 check (plus_one_limit between 0 and 10),
  created_at timestamptz not null default now()
);

-- One reply per guest, so sending twice updates rather than duplicates.
create table save_the_date.replies (
  guest_id uuid primary key references save_the_date.guests (id) on delete cascade,
  attending boolean not null,
  message text check (char_length(message) <= 300),
  updated_at timestamptz not null default now()
);

create table save_the_date.plus_ones (
  guest_id uuid not null references save_the_date.replies (guest_id) on delete cascade,
  position smallint not null check (position between 1 and 10),
  name text check (char_length(name) <= 120),
  primary key (guest_id, position)
);

create index on save_the_date.past_slugs (event_id);
create index on save_the_date.event_admins (user_id);
create index on save_the_date.guests (event_id);

-- Old addresses stay reserved for their event.
create function save_the_date_private.keep_slugs() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.slug));
  if exists (select 1 from save_the_date.past_slugs p where p.slug = new.slug and p.event_id <> new.id) then
    raise unique_violation using message = 'That address is taken';
  end if;
  if tg_op = 'UPDATE' and new.slug <> old.slug then
    delete from save_the_date.past_slugs where slug = new.slug;
    insert into save_the_date.past_slugs (slug, event_id) values (old.slug, old.id);
  end if;
  return new;
end $$;

create trigger events_insert_slug before insert on save_the_date.events
  for each row execute function save_the_date_private.keep_slugs();
create trigger events_update_slug before update of slug on save_the_date.events
  for each row execute function save_the_date_private.keep_slugs();

create function save_the_date_private.check_plus_one() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from save_the_date.guests g join save_the_date.replies r on r.guest_id = g.id
    where g.id = new.guest_id and r.attending and new.position <= g.plus_one_limit
  ) then
    raise check_violation using message = 'Plus-one not allowed for this guest';
  end if;
  return new;
end $$;

create trigger plus_ones_limit before insert or update on save_the_date.plus_ones
  for each row execute function save_the_date_private.check_plus_one();

create function save_the_date_private.drop_plus_ones() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not new.attending then
    delete from save_the_date.plus_ones where guest_id = new.guest_id;
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger replies_changed before update on save_the_date.replies
  for each row execute function save_the_date_private.drop_plus_ones();

-- Permission helpers. Kept outside the exposed schema.
create function save_the_date_private.is_web_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from save_the_date.profiles where id = (select auth.uid()) and is_web_admin)
$$;

create function save_the_date_private.manages_event(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select save_the_date_private.is_web_admin() or exists (
    select 1 from save_the_date.event_admins where event_id = target and user_id = (select auth.uid()))
$$;

create function save_the_date_private.web_admin_only_archive() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.archived_at is distinct from old.archived_at and (select auth.uid()) is not null and not save_the_date_private.is_web_admin() then
    raise insufficient_privilege using message = 'Only a web admin can archive events';
  end if;
  return new;
end $$;

create trigger events_archive before update of archived_at on save_the_date.events
  for each row execute function save_the_date_private.web_admin_only_archive();

alter table save_the_date.profiles enable row level security;
alter table save_the_date.events enable row level security;
alter table save_the_date.past_slugs enable row level security;
alter table save_the_date.event_admins enable row level security;
alter table save_the_date.guests enable row level security;
alter table save_the_date.replies enable row level security;
alter table save_the_date.plus_ones enable row level security;

-- Guests and visitors get nothing directly; the server reads for them with the secret key.
revoke all on save_the_date.profiles, save_the_date.events, save_the_date.past_slugs, save_the_date.event_admins,
  save_the_date.guests, save_the_date.replies, save_the_date.plus_ones from anon, authenticated;
grant usage on schema save_the_date, save_the_date_private to authenticated, service_role;
grant execute on all functions in schema save_the_date_private to authenticated, service_role;
grant all on save_the_date.profiles, save_the_date.events, save_the_date.past_slugs, save_the_date.event_admins,
  save_the_date.guests, save_the_date.replies, save_the_date.plus_ones to service_role;
grant select on save_the_date.profiles, save_the_date.past_slugs, save_the_date.replies, save_the_date.plus_ones to authenticated;
grant select, insert, update, delete on save_the_date.events, save_the_date.event_admins, save_the_date.guests to authenticated;

create policy "see own profile and co-admins" on save_the_date.profiles for select to authenticated using (
  id = (select auth.uid()) or (select save_the_date_private.is_web_admin()) or exists (
    select 1 from save_the_date.event_admins a where a.user_id = profiles.id and save_the_date_private.manages_event(a.event_id)));

create policy "managers read events" on save_the_date.events for select to authenticated
  using (save_the_date_private.manages_event(id));
create policy "managers edit events" on save_the_date.events for update to authenticated
  using (save_the_date_private.manages_event(id)) with check (save_the_date_private.manages_event(id));
create policy "web admins create events" on save_the_date.events for insert to authenticated
  with check ((select save_the_date_private.is_web_admin()));
create policy "web admins delete events" on save_the_date.events for delete to authenticated
  using ((select save_the_date_private.is_web_admin()));

create policy "managers read old addresses" on save_the_date.past_slugs for select to authenticated
  using (save_the_date_private.manages_event(event_id));

create policy "managers see admins" on save_the_date.event_admins for select to authenticated
  using (save_the_date_private.manages_event(event_id));
create policy "web admins appoint" on save_the_date.event_admins for insert to authenticated
  with check ((select save_the_date_private.is_web_admin()));
create policy "web admins remove" on save_the_date.event_admins for delete to authenticated
  using ((select save_the_date_private.is_web_admin()));

create policy "managers handle guests" on save_the_date.guests for all to authenticated
  using (save_the_date_private.manages_event(event_id)) with check (save_the_date_private.manages_event(event_id));

create policy "managers read replies" on save_the_date.replies for select to authenticated using (
  exists (select 1 from save_the_date.guests g where g.id = replies.guest_id and save_the_date_private.manages_event(g.event_id)));
create policy "managers read plus ones" on save_the_date.plus_ones for select to authenticated using (
  exists (select 1 from save_the_date.guests g where g.id = plus_ones.guest_id and save_the_date_private.manages_event(g.event_id)));
