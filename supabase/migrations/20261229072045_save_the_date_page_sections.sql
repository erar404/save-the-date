-- Optional blocks an organizer adds below the invitation: text, picture sliders and YouTube players.
alter table save_the_date.events add column sections jsonb not null default '[]'
  constraint events_sections_check check (
    case when jsonb_typeof(sections) = 'array'
      then jsonb_array_length(sections) <= 8 and octet_length(sections::text) <= 60000
      else false
    end
  );
