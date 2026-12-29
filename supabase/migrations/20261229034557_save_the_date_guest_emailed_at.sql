-- When a guest was last sent their link. Lets batch sending resume and count the daily allowance.
alter table save_the_date.guests add column emailed_at timestamptz;
create index guests_emailed_at_idx on save_the_date.guests (emailed_at) where emailed_at is not null;

-- A new address or a new link has not been sent yet.
create function save_the_date_private.reset_emailed_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.email is distinct from old.email or new.code is distinct from old.code then
    new.emailed_at := null;
  end if;
  return new;
end $$;

grant execute on function save_the_date_private.reset_emailed_at() to authenticated, service_role;

create trigger reset_emailed_at before update on save_the_date.guests
  for each row execute function save_the_date_private.reset_emailed_at();
