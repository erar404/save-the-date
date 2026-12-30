// Runs the migrations in an in-memory Postgres and checks the permission and reply rules.
import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

const dir = new URL("../supabase/", import.meta.url);

test("database rules", async () => {
  const db = new PGlite();
  // Minimal stand-ins for what Supabase provides.
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    grant usage on schema public, auth to anon, authenticated, service_role;
  `);
  // The photo bucket migration needs Supabase Storage, so it is skipped here.
  const files = fs.readdirSync(new URL("migrations/", dir)).filter((f) => f.endsWith(".sql") && !f.includes("bucket")).sort();
  for (const f of files) await db.exec(fs.readFileSync(new URL(`migrations/${f}`, dir), "utf8"));
  await db.exec(fs.readFileSync(new URL("seed.sql", dir), "utf8"));
  await db.exec("set search_path = save_the_date, public");

  const n = async (q) => (await db.query(`select (${q})::int as n`)).rows[0].n;
  const refused = (q) => assert.rejects(db.exec(q));
  const code = async (name) => (await db.query(`select code from guests where name = '${name}'`)).rows[0].code;
  const reply = async (c, attending, names) =>
    (await db.query("select save_the_date.submit_reply($1, $2, null, $3) as r", [c, attending, names])).rows[0].r;

  assert.equal(await n("select count(*) from guests"), 120);
  assert.equal(await n("select count(distinct code) from guests where code ~ '^[a-z2-9]{8}$'"), 120);

  // Changing the address or the link marks the guest as not yet emailed.
  const stamp = "update guests set emailed_at = now() where name = 'Sample Guest 1'";
  const unsent = () => n("select count(*) from guests where name = 'Sample Guest 1' and emailed_at is null");
  await db.exec(stamp);
  await db.exec("update guests set plus_one_limit = 1 where name = 'Sample Guest 1'");
  assert.equal(await unsent(), 0);
  await db.exec("update guests set email = 'new@example.test' where name = 'Sample Guest 1'");
  assert.equal(await unsent(), 1);
  await db.exec(stamp);
  await db.exec("update guests set code = 'zzzzzzzz' where name = 'Sample Guest 1'");
  assert.equal(await unsent(), 1);

  // Only the offered themes and lettering, and at most six decoration photos.
  await db.exec("update events set ink = 'night', font = 'serif', decor_paths = array['a','b','c','d','e','f']");
  await refused("update events set ink = 'neon'");
  await refused("update events set font = 'comic'");
  await refused("update events set decor_paths = array['a','b','c','d','e','f','g']");

  await db.exec("update events set theme = 'wedding-garden', font = 'script', email_subject = 'Come', email_message = 'Please'");
  await refused("update events set theme = '<script>'");
  await refused("update events set email_subject = repeat('a', 121)");
  await refused("update events set email_message = repeat('a', 1001)");

  await db.exec("update events set venue_place_id = 'ChIJ0000000000abc_-'");
  await refused("update events set venue_place_id = 'a b\" onload=x'");

  await db.exec("update guests set special_role = 'Ring bearer' where name = 'Sample Guest 4'");
  await refused("update guests set special_role = repeat('a', 61)");

  await db.exec(`update events set sections = '[{"id":"a","type":"text"}]'`);
  await refused(`update events set sections = '{}'`);
  await refused("update events set sections = (select jsonb_agg(g) from generate_series(1, 9) g)");

  await db.exec("update events set palette = '#ffffff,#000000,#ff0000'");
  await refused("update events set palette = 'red,#000000,#ff0000'");

  await refused("update events set attire = '{}'");
  await refused("update events set dress_code = repeat('a', 201)");

  await db.exec("insert into seating (event_id, plan) select id, '{}' from events limit 1");
  await refused("update seating set plan = '[]'");

  // Guest 2 has a limit of two plus-ones, guest 3 none.
  const two = await code("Sample Guest 2");
  const none = await code("Sample Guest 3");
  assert.equal(await reply(two, true, ["A", ""]), "ok");
  assert.equal(await reply(two, true, ["A", ""]), "ok", "sending twice is harmless");
  assert.equal(await n(`select count(*) from plus_ones p join guests g on g.id = p.guest_id where g.code = '${two}'`), 2);
  assert.equal(await reply(two, true, ["A", "B", "C"]), "too_many");
  assert.equal(await reply(none, true, ["A"]), "too_many");
  assert.equal(await reply("nope", true, []), "unavailable");
  assert.equal(await reply(two, false, ["A"]), "ok");
  assert.equal(await n(`select count(*) from plus_ones p join guests g on g.id = p.guest_id where g.code = '${two}'`), 0);
  await db.exec("update events set reply_by = '2020-01-01'");
  assert.equal(await reply(two, true, []), "closed");
  await db.exec("update events set reply_by = null, status = 'draft'");
  assert.equal(await reply(two, true, []), "unavailable");

  await refused("insert into events (slug,name,event_date) values ('admin','x','2027-01-01')");
  await refused("insert into events (slug,name,event_date) values ('Bad--Slug','x','2027-01-01')");
  await db.exec("update events set slug = 'ana-ben'");
  assert.equal(await n("select count(*) from past_slugs where slug = 'ana-and-ben'"), 1);
  await refused("insert into events (slug,name,event_date) values ('ana-and-ben','x','2027-01-01')");

  await db.exec("set role anon");
  for (const table of ["profiles", "events", "past_slugs", "event_admins", "guests", "replies", "plus_ones", "sign_in_links"])
    await refused(`select * from ${table}`);
  await db.exec("reset role; set role authenticated");
  await refused("select * from sign_in_links");
  await refused(`select save_the_date.submit_reply('${two}', true, null, '{}')`);
  await db.exec("reset role");

  const add = async (email) => (await db.query(`insert into auth.users (email) values ('${email}') returning id`)).rows[0].id;
  const manager = await add("manager@example.test");
  const stranger = await add("stranger@example.test");
  assert.equal(await n("select count(*) from profiles"), 0, "sign-ups elsewhere get no profile");
  await db.exec("insert into profiles (id, email) select id, email from auth.users");
  await db.exec(`insert into event_admins select id, '${manager}' from events`);

  await db.exec(`set test.uid = '${stranger}'; set role authenticated`);
  assert.equal(await n("select count(*) from events"), 0);
  assert.equal(await n("select count(*) from guests"), 0);
  await db.exec(`reset role; set test.uid = '${manager}'; set role authenticated`);
  assert.equal(await n("select count(*) from guests"), 120);
  await refused("insert into events (slug,name,event_date) values ('new-one','x','2027-01-01')");
  await refused("update events set archived_at = now()");
  await refused("update profiles set is_web_admin = true");
  await db.exec("update events set venue = 'Moved'");
  assert.equal(await n("select count(*) from events where venue = 'Moved'"), 1);
  await db.exec("reset role; set test.uid = ''");

  await db.exec(`update profiles set is_web_admin = true where id = '${manager}'`);
  await refused(`update profiles set is_web_admin = false where id = '${manager}'`);

  await db.exec("delete from events");
  assert.equal(await n("(select count(*) from guests) + (select count(*) from replies) + (select count(*) from plus_ones) + (select count(*) from past_slugs)"), 0);
});
