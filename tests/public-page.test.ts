import assert from "node:assert/strict";
import { test } from "node:test";
import { publicView, signupsOpen } from "../src/lib/public-page.ts";
import type { EventRow } from "../src/lib/types.ts";

const event = {
  name: "Party", event_date: "2027-06-12", event_time: "16:00", venue: "Secret Hall", venue_place_id: "abc", message: "Gate code 4321",
  dress_code: "Black tie", attire: [], photo_path: "p.jpg", photo_alt: "Us", decor_paths: ["d.jpg"], sections: [{}],
  status: "published", archived_at: null, public_signup: true, reply_by: "2027-06-01", public_show: [] as string[],
} as unknown as EventRow;

test("nothing extra reaches the public page unless it is switched on", () => {
  const hidden = JSON.stringify(publicView(event));
  for (const secret of ["16:00", "Secret Hall", "abc", "4321", "Black tie", "p.jpg", "d.jpg"]) assert.ok(!hidden.includes(secret), secret);
  const shown = publicView({ ...event, public_show: ["venue", "nonsense"] });
  assert.equal(shown.event.venue, "Secret Hall");
  assert.equal(shown.event.message, null);
});

test("sign-ups need the switch, publishing and an open date", () => {
  assert.ok(signupsOpen(event, "2027-06-01"));
  assert.ok(!signupsOpen(event, "2027-06-02"));
  assert.ok(!signupsOpen({ ...event, public_signup: false }, "2027-05-01"));
  assert.ok(!signupsOpen({ ...event, status: "draft" }, "2027-05-01"));
});
