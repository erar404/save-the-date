-- Optional dress code, and the colours guests are asked to wear, as [{"colour":"#rrggbb","label":"..."}].
alter table save_the_date.events
  add column dress_code text constraint events_dress_code_check check (char_length(dress_code) <= 200),
  add column attire jsonb not null default '[]'
    constraint events_attire_check check (
      case when jsonb_typeof(attire) = 'array'
        then jsonb_array_length(attire) <= 6 and octet_length(attire::text) <= 2000
        else false
      end
    );
