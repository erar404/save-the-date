-- Postgres regular expressions cap repeats at 255, so the length is checked separately.
alter table save_the_date.events drop constraint events_venue_place_check;
alter table save_the_date.events add constraint events_venue_place_check
  check (char_length(venue_place_id) between 10 and 300 and venue_place_id ~ '^[A-Za-z0-9_-]+$');
