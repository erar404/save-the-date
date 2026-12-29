-- A task or honour a guest has at the event, such as bridesmaid or emcee.
alter table save_the_date.guests add column special_role text
  constraint guests_special_role_check check (char_length(special_role) <= 60);
