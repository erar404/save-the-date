-- More themes, a choice of lettering, and extra decoration photos per event.
alter table save_the_date.events drop constraint events_ink_check;
alter table save_the_date.events add constraint events_ink_check
  check (ink in ('marigold', 'cobalt', 'tomato', 'forest', 'night', 'blush', 'sky'));
alter table save_the_date.events add column font text not null default 'poster'
  constraint events_font_check check (font in ('poster', 'serif', 'tall', 'round'));
alter table save_the_date.events add column decor_paths text[] not null default '{}'
  constraint events_decor_limit check (cardinality(decor_paths) <= 6);
