-- The Google Maps place chosen for the venue. Only the ID is kept; the venue column stays the name guests see.
alter table save_the_date.events add column venue_place_id text
  constraint events_venue_place_check check (venue_place_id ~ '^[A-Za-z0-9_-]{10,300}$');
