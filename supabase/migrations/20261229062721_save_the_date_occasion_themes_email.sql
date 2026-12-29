-- Premade occasion themes, more lettering, and the organizer's own invitation email.
alter table save_the_date.events add column theme text
  constraint events_theme_check check (theme ~ '^(wedding|birthday|anniversary|outing|corporate)-[a-z]+$');
alter table save_the_date.events drop constraint events_font_check;
alter table save_the_date.events add constraint events_font_check
  check (font in ('poster', 'serif', 'tall', 'round', 'script', 'didone', 'deco', 'swash', 'slab', 'wide'));
alter table save_the_date.events add column email_subject text
  constraint events_email_subject_check check (char_length(email_subject) <= 120);
alter table save_the_date.events add column email_message text
  constraint events_email_message_check check (char_length(email_message) <= 1000);
