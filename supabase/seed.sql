-- Sample data for development only: one event, 120 guests, mixed replies.
insert into save_the_date.events (slug, name, event_date, event_time, venue, message, status, reply_by)
values ('ana-and-ben', 'Ana and Ben', '2027-03-14', '16:00', 'Tagaytay', 'We would love to have you there.', 'published', '2027-02-14');

insert into save_the_date.guests (event_id, name, email, plus_one_limit)
select e.id, 'Sample Guest ' || n, 'guest' || n || '@example.test', n % 3
from save_the_date.events e, generate_series(1, 120) as n
where e.slug = 'ana-and-ben';

-- Of every four guests: two coming, one not coming, one yet to reply.
insert into save_the_date.replies (guest_id, attending)
select id, rn % 4 in (1, 2)
from (select id, row_number() over (order by name) as rn from save_the_date.guests) g
where rn % 4 <> 0;

insert into save_the_date.plus_ones (guest_id, position, name)
select g.id, 1, 'Companion of ' || g.name
from save_the_date.guests g join save_the_date.replies r on r.guest_id = g.id
where r.attending and g.plus_one_limit >= 1;
