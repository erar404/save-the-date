import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_TEXT, parseBlocks, safeLink } from "../src/lib/richtext.ts";
import { hasContent, parseSections } from "../src/lib/sections.ts";

test("formatted text keeps only what is allowed", () => {
  const [block] = parseBlocks([{ kind: "script", align: "justify", size: "huge", onclick: "x", runs: [{ t: "<img onerror=x>", b: true, c: "red", href: "javascript:alert(1)" }] }]);
  assert.deepEqual(block, { kind: "p", runs: [{ t: "<img onerror=x>", b: true }] });
  assert.equal(safeLink("data:text/html,x"), null);
  assert.equal(safeLink("https://example.com"), "https://example.com/");
  assert.equal(parseBlocks([{ kind: "p", runs: [{ t: "a".repeat(MAX_TEXT + 50) }] }])[0].runs[0].t.length, MAX_TEXT);
});

test("sections saved before formatting and placement still read", () => {
  const [old] = parseSections([{ id: "a", type: "text", title: "", body: "One\nline\n\nTwo" }], "e");
  assert.equal(old.place, "end");
  assert.equal(old.design, "plain");
  assert.deepEqual(old.type === "text" && old.body.map((b) => b.runs[0].t), ["One\nline", "Two"]);
  assert.ok(hasContent(old));
});

test("a video is never cut to a shape", () => {
  const [video] = parseSections([{ id: "v", type: "media", videoId: "abcdefghijk", shape: "heart", place: "nowhere" }], "e");
  assert.equal(video.type === "media" && video.shape, "rounded");
  assert.equal(video.place, "end");
});
