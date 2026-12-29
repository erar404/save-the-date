-- Organizer-chosen colours for the invitation, as "background,text,accent". Null keeps the theme's own.
alter table save_the_date.events add column palette text
  constraint events_palette_check check (palette ~ '^#[0-9a-f]{6},#[0-9a-f]{6},#[0-9a-f]{6}$');
