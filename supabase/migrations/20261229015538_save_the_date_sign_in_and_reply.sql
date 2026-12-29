-- Sign-in log: rate limits, our own 15 minute expiry and single use. Server only.
create table save_the_date.sign_in_links (
  id bigint generated always as identity primary key,
  email text not null,
  ip text,
  token_digest text unique,
  created_at timestamptz not null default now(),
  used_at timestamptz
);
create index on save_the_date.sign_in_links (email, created_at);
create index on save_the_date.sign_in_links (ip, created_at);
alter table save_the_date.sign_in_links enable row level security;
revoke all on save_the_date.sign_in_links from anon, authenticated;
grant all on save_the_date.sign_in_links to service_role;

-- One transaction for a reply and its plus-ones. Deadline and limit are enforced here.
create function save_the_date.submit_reply(p_code text, p_attending boolean, p_message text, p_names text[])
returns text language plpgsql set search_path = '' as $$
declare
  g record;
  today date := (now() at time zone 'Asia/Manila')::date;
begin
  select gu.id, gu.plus_one_limit, e.status, e.event_date, e.reply_by, e.archived_at into g
  from save_the_date.guests gu join save_the_date.events e on e.id = gu.event_id
  where gu.code = p_code for update of gu;

  if not found or g.archived_at is not null or g.status <> 'published' then return 'unavailable'; end if;
  if today > g.event_date or (g.reply_by is not null and today > g.reply_by) then return 'closed'; end if;
  if p_attending and coalesce(cardinality(p_names), 0) > g.plus_one_limit then return 'too_many'; end if;

  insert into save_the_date.replies (guest_id, attending, message) values (g.id, p_attending, p_message)
  on conflict (guest_id) do update set attending = excluded.attending, message = excluded.message, updated_at = now();

  delete from save_the_date.plus_ones where guest_id = g.id;
  if p_attending then
    insert into save_the_date.plus_ones (guest_id, position, name)
    select g.id, t.ord, nullif(btrim(t.n), '') from unnest(p_names) with ordinality as t(n, ord);
  end if;
  return 'ok';
end $$;
revoke execute on function save_the_date.submit_reply(text, boolean, text, text[]) from public, anon, authenticated;
grant execute on function save_the_date.submit_reply(text, boolean, text, text[]) to service_role;

create function save_the_date_private.keep_a_web_admin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.is_web_admin and not new.is_web_admin then
    perform pg_advisory_xact_lock(hashtext('save_the_date.web_admins'));
    if not exists (select 1 from save_the_date.profiles where is_web_admin and id <> old.id) then
      raise check_violation using message = 'The last web admin cannot be removed';
    end if;
  end if;
  return new;
end $$;
create trigger profiles_keep_web_admin before update of is_web_admin on save_the_date.profiles
  for each row execute function save_the_date_private.keep_a_web_admin();
