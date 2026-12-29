-- The lettering for everything on the invitation except the name, date and venue.
alter table save_the_date.events add column text_font text not null default 'clear'
  constraint events_text_font_check check (text_font in ('clear', 'book', 'classic', 'soft', 'slim', 'typewriter', 'hand'));
