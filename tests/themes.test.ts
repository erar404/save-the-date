import assert from "node:assert/strict";
import { test } from "node:test";
import { inviteEmail } from "../src/lib/email.ts";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { contrast, PALETTES, parsePalette, readable } from "../src/lib/palette.ts";
import { colourName, parseAttire } from "../src/lib/attire.ts";
import { isPlaceId, mapEmbedUrl, mapLink } from "../src/lib/maps.ts";
import { parseSections, youtubeId } from "../src/lib/sections.ts";
import { lookupVideo, searchVideos } from "../src/lib/youtube.ts";
import { FONTS, INK_COLOURS, lookOf, OCCASIONS, THEMES } from "../src/lib/themes.ts";
import { TRIMMED_MOTIFS, trimmingsOf } from "../src/lib/trimmings.ts";

test("every occasion has five readable themes of its own", () => {
  for (const occasion of Object.keys(OCCASIONS))
    assert.ok(Object.values(THEMES).filter((t) => t.occasion === occasion).length >= 5, occasion);
  for (const [id, theme] of Object.entries(THEMES)) {
    assert.ok(id.startsWith(`${theme.occasion}-`) && /^[a-z]+-[a-z]+$/.test(id), id);
    assert.ok(theme.font in FONTS, id);
    assert.ok(contrast(theme.fg, theme.bg) >= 4.5, `${id} text ${contrast(theme.fg, theme.bg).toFixed(2)}`);
    assert.ok(!/NaN|undefined|Infinity/.test(lookOf({ theme: id }).art), `${id} artwork`);
  }
  assert.equal(new Set(Object.keys(THEMES).map((id) => lookOf({ theme: id }).art)).size, Object.keys(THEMES).length);
  for (const [ink, { fg, bg }] of Object.entries(INK_COLOURS)) assert.ok(contrast(fg, bg) >= 4.5, ink);
});

test("the invitation email escapes what people typed and keeps the link", () => {
  const mail = inviteEmail({
    guest: '<img src=x onerror="a">',
    event: "Ana & Ben $&",
    date: "Saturday",
    details: "<b>Hall</b>",
    subject: "For {guest}\r\nBcc: x@y.z",
    message: "Hello {guest}, join {event}.\n<script>",
    link: "https://example.test/a/code",
    colours: { bg: "#000000", fg: "#ffffff" },
    headingFont: "serif",
    art: null,
  });
  assert.ok(!/<img src=x|<script>|<b>Hall/.test(mail.html));
  assert.ok(mail.html.includes("Ana &amp; Ben $&amp;"));
  assert.ok(!/[\r\n]/.test(mail.subject));
  assert.ok(mail.text.includes("https://example.test/a/code") && mail.text.includes("join Ana & Ben $&."));
});

test("map addresses keep what was typed out of the query", () => {
  assert.ok(isPlaceId("ChIJN1t_tDeuEmsRUsoyG83frY4") && !isPlaceId("short") && !isPlaceId('x" onload="y'));
  assert.equal(new URL(mapEmbedUrl("k&x=1", "abcdefghij")).searchParams.get("key"), "k&x=1");
  assert.equal(new URL(mapLink("Tom & Co #2", "abcdefghij")).searchParams.get("query"), "Tom & Co #2");
});

test("YouTube links are read, and nothing else", () => {
  for (const link of ["dQw4w9WgXcQ", "https://youtu.be/dQw4w9WgXcQ?t=3", "youtube.com/watch?v=dQw4w9WgXcQ&list=x",
    "https://m.youtube.com/shorts/dQw4w9WgXcQ", "https://www.youtube.com/live/dQw4w9WgXcQ"])
    assert.equal(youtubeId(link), "dQw4w9WgXcQ", link);
  for (const bad of ["https://evil.test/watch?v=dQw4w9WgXcQ", "https://youtube.com.evil.test/embed/dQw4w9WgXcQ",
    "https://youtube.com/watch?v=short", "javascript:alert(1)", ""])
    assert.equal(youtubeId(bad), null, bad);
});

test("stored sections can't reach another event's files", () => {
  const out = parseSections([
    { id: "1", type: "slider", photos: [{ path: "mine/a.webp" }, { path: "other/b.webp" }, { path: "mine/../other/c.webp" }] },
    { id: "2", type: "media", videoId: '"><script>' },
    { id: "3", type: "nonsense" },
    null,
  ], "mine");
  assert.equal(out.length, 2);
  assert.deepEqual(out[0].type === "slider" && out[0].photos.map((p) => p.path), ["mine/a.webp"]);
  assert.equal(out[1].type === "media" && out[1].videoId, "");
});

test("YouTube calls keep the key out of the address and refuse blocked videos", async () => {
  let seen = "";
  const answer = (body: object, ok = true) => (async (url: string, init: RequestInit) => {
    seen = `${url} ${JSON.stringify(init.headers)}`;
    return { ok, status: ok ? 200 : 403, json: async () => body };
  }) as unknown as typeof fetch;
  const found = await searchVideos("secret", "a & b", answer({ items: [{ id: { videoId: "dQw4w9WgXcQ" }, snippet: { title: "Ben&#39;s &amp; Ana", channelTitle: "C" } }] }));
  assert.equal(found[0].title, "Ben's & Ana");
  assert.ok(!seen.split(" ")[0].includes("secret") && seen.includes('"X-Goog-Api-Key":"secret"'));
  const video = (embeddable: boolean) => answer({ items: [{ id: "x", snippet: { title: "t", channelTitle: "c" }, status: { embeddable } }] });
  assert.ok(await lookupVideo("k", "dQw4w9WgXcQ", video(true)));
  assert.equal(await lookupVideo("k", "dQw4w9WgXcQ", video(false)), null);
  await assert.rejects(searchVideos("k", "q", answer({ error: { errors: [{ reason: "quotaExceeded" }] } }, false)), /quotaExceeded/);
});

test("the server's YouTube calls really send the site address", async () => {
  let referer: string | undefined;
  const server = createServer((req, res) => {
    referer = req.headers.referer;
    res.end(JSON.stringify({ items: [] }));
  }).listen(0);
  const before = process.env.APP_URL;
  process.env.APP_URL = "https://example.test/some/path";
  const { port } = server.address() as AddressInfo;
  await searchVideos("k", "q", (_, init) => fetch(`http://127.0.0.1:${port}`, init));
  process.env.APP_URL = before;
  server.close();
  assert.equal(referer, "https://example.test/");
});

test("chosen colours stay readable and reach the artwork", () => {
  for (const [name, p] of Object.entries(PALETTES)) assert.ok(contrast(p.bg, p.fg) >= 4.5, name);
  for (const bg of ["#000000", "#ffffff", "#777777", "#ff0000", "#1188ee"])
    for (const fg of ["#777777", bg, "#ffff00"]) assert.ok(contrast(bg, readable(bg, fg)) >= 4.5, `${fg} on ${bg}`);
  assert.equal(parsePalette("#111111,#222222"), null);
  assert.equal(parsePalette('#111111,#222222,"><x'), null);
  for (const theme of [...Object.keys(THEMES), ""]) {
    const look = lookOf({ theme, palette: "#101010,#f0f0f0,#abcdef" });
    assert.equal(look.bg, "#101010");
    assert.ok(look.art.includes("#abcdef") || look.art.includes("#f0f0f0"), theme);
    assert.notEqual(look.id, lookOf({ theme }).id);
  }
});

test("attire colours are checked and named", () => {
  assert.equal(colourName("#000000"), "black");
  assert.equal(colourName("#9caf88"), "sage green");
  assert.deepEqual(parseAttire([{ colour: "#112233", label: "Sponsors" }, { colour: "red" }, null, { colour: "#aabbcc;x" }]), [{ colour: "#112233", label: "Sponsors" }]);
  assert.equal(parseAttire(Array(9).fill({ colour: "#112233" })).length, 6);
  assert.deepEqual(parseAttire("nope"), []);
});

test("every theme has its own side and foot ornaments", () => {
  for (const motif of Object.keys(THEMES)) assert.ok(TRIMMED_MOTIFS.includes(motif), `${motif} has none`);
  for (const motif of TRIMMED_MOTIFS) {
    const { pieces, ground } = trimmingsOf(motif, "#111111", "#222222", "#eeeeee");
    assert.equal(pieces.length, 2);
    for (const drawing of [...pieces, ground]) assert.ok(!/NaN|undefined/.test(drawing), `${motif}: bad drawing`);
  }
});
