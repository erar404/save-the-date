import assert from "node:assert/strict";
import { test } from "node:test";
import { icsFile, readGuestCsv, slugError, slugify, toCsv, manilaToday, formatTime, mailFailure } from "../src/lib/format.ts";

test("addresses", () => {
  assert.equal(slugify("Añá & Ben's Big Day!"), "ana-ben-s-big-day");
  assert.equal(slugError("ana-and-ben"), null);
  for (const bad of ["ab", "admin", "a--b", "-abc", "Abc"]) assert.ok(slugError(bad), bad);
});

test("guest import reports bad rows and keeps good ones", () => {
  const rows = readGuestCsv('name,email,plus-ones\r\n"Cruz, Ana",ANA@x.ph,2\r\n,no@x.ph,1\r\nBen,nope,1\r\nCel,,11\r\nDee\r\n');
  assert.deepEqual(rows[0].guest, { name: "Cruz, Ana", email: "ana@x.ph", plus_one_limit: 2, special_role: null });
  assert.equal(rows.filter((r) => r.error).length, 3);
  assert.deepEqual(rows.at(-1)?.guest, { name: "Dee", email: null, plus_one_limit: 1, special_role: null });
  assert.equal(readGuestCsv("Eve,,1,Ring bearer")[0].guest?.special_role, "Ring bearer");
  assert.ok(readGuestCsv(`Eve,,1,${"a".repeat(61)}`)[0].error);
  const many = Array.from({ length: 300 }, (_, i) => `Guest ${i},,1`).join("\n");
  assert.equal(readGuestCsv(many).filter((r) => r.guest).length, 300);
});

test("export cannot run spreadsheet formulas", () => {
  const out = toCsv([["=1+1", "Niño", 'say "hi"']]);
  assert.equal(out, '\uFEFF"\'=1+1","Niño","say ""hi"""\r\n');
});

test("calendar dates are Asia/Manila", () => {
  const base = { name: "A, B", event_date: "2027-03-14", venue: null };
  const timed = icsFile({ ...base, event_time: "07:00:00" }, "1", "u");
  assert.match(timed, /DTSTART:20270313T230000Z/);
  assert.match(timed, /SUMMARY:A\\, B/);
  const allDay = icsFile({ ...base, event_time: null }, "1", "u");
  assert.match(allDay, /DTSTART;VALUE=DATE:20270314/);
  assert.match(allDay, /DTEND;VALUE=DATE:20270315/);
  assert.equal(manilaToday(new Date("2027-03-13T16:30:00Z")), "2027-03-14");
  assert.equal(formatTime("16:05"), "4:05 PM");
});

test("mail failures are told apart", () => {
  const limit = "550-5.4.5 Daily user sending limit exceeded.";
  assert.equal(mailFailure({ code: "EENVELOPE", response: limit }), "limit");
  assert.equal(mailFailure({ code: "EMESSAGE", response: "454 4.7.0 Too many login attempts, please try again later." }), "limit");
  assert.equal(mailFailure({ code: "EENVELOPE", response: "550 5.1.1 No such user" }), "recipient");
  assert.equal(mailFailure({ code: "EENVELOPE", response: "452 4.2.2 Mailbox over quota" }), "recipient");
  assert.equal(mailFailure({ code: "EAUTH", response: "535 5.7.8 Bad credentials" }), "server");
  assert.equal(mailFailure(new Error("timeout")), "server");
});
