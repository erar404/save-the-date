import { chromium } from "file:///C:/Users/Arellano/AppData/Local/Temp/claude/s/329522431351/scratchpad/e2e/node_modules/playwright-core/index.mjs";
import AxeBuilder from "file:///C:/Users/Arellano/AppData/Local/Temp/claude/s/329522431351/scratchpad/e2e/node_modules/@axe-core/playwright/dist/index.mjs";
import { createRequire } from "node:module";
import fs from "node:fs";
const req = createRequire(process.cwd() + "/package.json");
const { createClient } = req("@supabase/supabase-js");

const HERE = "file:///C:/Users/Arellano/AppData/Local/Temp/claude/s/329522431351/scratchpad/e2e/";
const B = "http://localhost:3218";
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false }, db: { schema: "save_the_date" },
});
const WEB = "web@qa.example.test", HOST = "host@qa.example.test", SECOND = "second@qa.example.test";
const results = [], a11y = new Map(), layout = new Set();
const check = (name, ok, extra = "") => console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : " " + extra}`);
const step = async (name, fn) => { try { await fn(); } catch (e) { check(name, false, e.message.split("\n").slice(0, 3).join(" | ")); } };

async function cleanup() {
  await db.from("events").delete().like("slug", "qa-%");
  const { data } = await db.from("profiles").select("id").like("email", "%@qa.example.test");
  for (const p of data ?? []) await db.auth.admin.deleteUser(p.id);
  await db.from("sign_in_links").delete().like("email", "%@qa.example.test");
}

async function scan(page, label) {
  // Judge the page at rest, not halfway through an entrance.
  await page.evaluate(() => document.getAnimations().filter((a) => a.timeline instanceof DocumentTimeline && a.effect.getComputedTiming().endTime !== Infinity).forEach((a) => a.finish()));
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  for (const v of violations) a11y.set(`${label}: ${v.id} (${v.impact})`, v.nodes[0].target.join(" "));
  const size = page.viewportSize();
  await page.setViewportSize({ width: 320, height: 700 });
  const problems = await page.evaluate(() => {
    const out = [];
    if (document.documentElement.scrollWidth > window.innerWidth) out.push(`sideways scroll ${document.documentElement.scrollWidth}px`);
    for (const el of document.querySelectorAll("a[href], button, summary, input:not([type=radio],[type=checkbox],[type=hidden]), textarea")) {
      const r = el.getBoundingClientRect();
      if (r.width && r.height && r.height < 43.5) out.push(`small target ${Math.round(r.height)}px: ${(el.textContent || el.getAttribute("name") || el.tagName).trim().slice(0, 30)}`);
    }
    return out;
  });
  problems.forEach((p) => layout.add(`${label}: ${p}`));
  await page.setViewportSize(size);
}

const lastLink = (to) => {
  const mail = fs.readFileSync(new URL("mail.log", HERE), "utf8").split("=====").filter((m) => m.includes(`To: ${to}`));
  return mail.map((m) => m.match(/http:\/\/localhost:3218\/auth\/confirm\?token=[\w-]+/)?.[0]).filter(Boolean).at(-1);
};

async function signIn(context, email) {
  const stale = lastLink(email);
  const page = await context.newPage();
  await page.goto(`${B}/signin`);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Email me a link" }).click();
  await page.getByText("Check your email").waitFor();
  for (let i = 0; i < 180 && lastLink(email) === stale; i++) await page.waitForTimeout(500);
  await page.goto(lastLink(email));
  await scan(page, "confirm");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/(admin|events)/).catch(async (e) => { console.log("STUCK at", page.url().split("?")[0], "|", await page.locator("body").innerText()); throw e; });
  return page;
}

const browser = await chromium.launch({ channel: "chrome" });
const ctx = () => browser.newContext({ viewport: { width: 1280, height: 800 }, baseURL: B });
await cleanup();
try {
  const adminCtx = await ctx(), hostCtx = await ctx();
  const anon = await (await ctx()).newPage();
  for (const [path, label] of [["/", "home"], ["/signin", "sign in"], ["/no-such-event", "not found"]]) {
    await anon.goto(path);
    await scan(anon, label);
  }

  const made = await db.from("events").insert({ slug: "qa-hardening", name: "QA Hardening", event_date: "2027-06-12" }).select("id").single();
  if (made.error) throw made.error;
  const user = await db.auth.admin.createUser({ email: HOST, email_confirm: true });
  if (user.error) throw user.error;
  await db.from("profiles").insert({ id: user.data.user.id, email: HOST });
  await db.from("event_admins").insert({ event_id: made.data.id, user_id: user.data.user.id });

  const host = await signIn(hostCtx, HOST);
  const { data: event } = await db.from("events").select("id").eq("slug", "qa-hardening").single();
  const home = `/events/${event.id}`;
  const guest = async (name) => (await db.from("guests").select("code").eq("event_id", event.id).eq("name", name).single()).data.code;
  const item = (name) => host.locator("main tbody tr").filter({ hasText: name }).first();
  const editor = () => host.locator("main tbody tr").filter({ has: host.locator("form") });
  const edit = (name) => host.getByRole("button", { name: `Edit ${name}` }).click();

  await step("guests", async () => {
    await host.goto(home);
    await host.getByText("Add a guest").click();
    for (const [name, limit] of [["Ana Keyboard", "2"], ["Ben Remove", "1"]]) {
      await host.getByLabel("Name").first().fill(name);
      await host.getByLabel("Plus-ones").first().fill(limit);
      await host.getByRole("button", { name: "Add guest" }).click();
      await host.getByText(`${name} added.`).waitFor();
    }
    await edit("Ana Keyboard");
    check("guests are listed in a table", (await host.getByRole("table", { name: "Guests" }).getByRole("row").count()) === 4);
    await scan(host, "guest list");
  });

  const ana = await guest("Ana Keyboard");
  const guestCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, baseURL: B, reducedMotion: "reduce" });
  const g = await guestCtx.newPage();

  await step("draft", async () => {
    await g.goto(`/qa-hardening/${ana}`);
    const body = await g.locator("body").innerText();
    check("draft link shows nothing about the event", body.includes("isn't ready yet") && !body.includes("QA Hardening") && !body.includes("2027"));
  });

  await step("publish and copy", async () => {
    await host.goto(`${home}/invitation`);
    await scan(host, "editor");
    await host.getByRole("button", { name: "Publish" }).click();
    await host.getByRole("button", { name: "Unpublish" }).waitFor();
    await host.goto(`${home}/admins`);
    await scan(host, "event admins");
    check("event admin sees no admin controls", (await host.getByRole("button", { name: /Remove|Add admin/ }).count()) === 0);
    await hostCtx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: B });
    await host.goto(home);
    await host.getByRole("button", { name: "Copy link for Ana Keyboard" }).click();
    await host.getByText("Link copied.").waitFor();
    check("copied link is the guest's link", (await host.evaluate(() => navigator.clipboard.readText())) === `${B}/qa-hardening/${ana}`);
  });

  await step("email a guest their link", async () => {
    const row = () => item("Ana Keyboard");
    await host.goto(home);
    check("no email button without an address", (await row().getByRole("button", { name: /Email link/ }).count()) === 0);
    const send = async (address) => {
      await db.from("guests").update({ email: address }).eq("event_id", event.id).eq("name", "Ana Keyboard");
      await host.goto(home);
      await row().getByRole("button", { name: `Email link to ${address}` }).click();
      await row().getByRole("button", { name: "Yes" }).click();
    };
    await send("bounce@qa.example.test");
    await row().getByText("The email didn't send").waitFor();
    check("send failure is shown on that guest", true);
    await send("ana@qa.example.test");
    await row().getByText("Sent to ana@qa.example.test.").waitFor();
    const mail = fs.readFileSync(new URL("mail.log", HERE), "utf8").split("=====").find((m) => m.includes("To: ana@qa.example.test"));
    check("sender name is the event title", /^From: "?QA Hardening"? </m.test(mail), mail?.match(/^From:.*$/m)?.[0]);
    check("mail carries the guest's own link", mail.includes(`${B}/qa-hardening/${ana}`));
    await scan(host, "guest list with email");
    await db.from("events").update({ status: "draft" }).eq("id", event.id);
    await host.goto(home);
    check("no email button while a draft", (await row().getByRole("button", { name: /Email link/ }).count()) === 0);
    await db.from("events").update({ status: "published" }).eq("id", event.id);
  });

  await step("batch sending with a daily limit", async () => {
    // The server runs with a limit of 15 and Ana has already been emailed, so 14 can go out.
    const rows = Array.from({ length: 24 }, (_, i) => ({ event_id: event.id, name: `Bulk ${String(i + 1).padStart(2, "0")}`, email: `bulk${i + 1}@qa.example.test` }));
    await db.from("guests").insert([...rows, { event_id: event.id, name: "Bounce Guest", email: "bounce@qa.example.test" }]);
    await host.goto(home);
    await host.getByRole("button", { name: "Email everyone not yet sent (25)" }).click();
    await host.getByRole("button", { name: "Send", exact: true }).click();
    await host.getByText("14 sent. 10 still to send.").waitFor({ timeout: 60000 });
    check("batches stop at the daily limit", await host.getByText("The daily limit of 15 emails is reached.").isVisible());
    check("a bad address doesn't stop the batch", await host.getByText("Couldn't send to: Bounce Guest.").isVisible());
    const bulk = () => fs.readFileSync(new URL("mail.log", HERE), "utf8").match(/^To: bulk\d+@qa\.example\.test/gm) ?? [];
    check("each guest is emailed once", bulk().length === 14 && new Set(bulk()).size === 14, `${bulk().length} mails`);
    await scan(host, "bulk send stopped at limit");
    await host.goto(home);
    check("unsent guests stay queued", await host.getByRole("button", { name: "Email everyone not yet sent (11)" }).waitFor().then(() => true));
    await host.getByRole("button", { name: "Email everyone not yet sent (11)" }).click();
    await host.getByRole("button", { name: "Send", exact: true }).click();
    await host.getByText("0 sent. 11 still to send.").waitFor();
    check("nothing more goes out while at the limit", bulk().length === 14);
    // A day later the allowance is free again and sending resumes where it stopped.
    await db.from("guests").update({ emailed_at: "2020-01-01" }).eq("event_id", event.id).not("emailed_at", "is", null);
    await host.goto(home);
    await host.getByRole("button", { name: "Email everyone not yet sent (11)" }).click();
    await host.getByRole("button", { name: "Send", exact: true }).click();
    await host.getByText("10 sent.", { exact: true }).waitFor({ timeout: 60000 });
    check("sending resumes without repeats", bulk().length === 24 && new Set(bulk()).size === 24, `${bulk().length} mails`);
    await db.from("guests").delete().eq("event_id", event.id).or("name.like.Bulk%,name.eq.Bounce Guest");
  });

  // Presses Tab until the wanted control has focus, then returns whether focus is visible.
  const tabTo = async (name) => {
    for (let i = 0; i < 30; i++) {
      await g.keyboard.press("Tab");
      const at = await g.evaluate(() => ({ text: document.activeElement?.textContent?.trim(), outline: getComputedStyle(document.activeElement).outlineStyle }));
      if (at.text?.startsWith(name)) return at.outline !== "none";
    }
    throw new Error(`could not tab to ${name}`);
  };

  await step("keyboard reply", async () => {
    await g.goto(`/qa-hardening/${ana}`);
    await scan(g, "invitation");
    check("focus is visible on reply buttons", await tabTo("I'm in"));
    await g.keyboard.press("Enter");
    await tabTo("Add a plus-one");
    await g.keyboard.press("Enter");
    await g.keyboard.type("Cara Plus");
    await scan(g, "reply with plus-one");
    await guestCtx.setOffline(true);
    await tabTo("Send reply");
    await g.keyboard.press("Enter");
    await g.getByText("didn't send").waitFor();
    check("failed send keeps what was typed", (await g.getByLabel("Plus-one 1 name").inputValue()) === "Cara Plus");
    await guestCtx.setOffline(false);
    await g.getByRole("button", { name: "Send reply" }).press("Enter");
    await g.getByText("You're on the list").waitFor();
    check("keyboard-only reply saved", true);
    check("reduced motion stops the stamp animation", (await g.locator(".stamp").evaluate((e) => getComputedStyle(e).animationName)) === "none");
    await scan(g, "replied");
  });

  await step("change reply", async () => {
    await g.getByRole("button", { name: "Change my reply" }).click();
    await g.getByRole("button", { name: "Can't make it" }).click();
    await g.getByLabel("A note to your host").fill("Sorry, travelling.");
    await g.getByRole("button", { name: "Send reply" }).dblclick();
    await g.getByText("Thanks for letting us know.").waitFor();
    await host.goto(home);
    check("host sees the new reply and note", (await item("Ana Keyboard").innerText()).includes("Not coming") && (await host.getByText("Sorry, travelling.").isVisible()));
    check("singular wording", await host.getByText("1 guest hasn't replied.").isVisible());
  });

  await step("lower limit trims plus-ones", async () => {
    await g.getByRole("button", { name: "Change my reply" }).click();
    await g.getByRole("button", { name: "I'm in" }).click();
    const add = g.getByRole("button", { name: "Add a plus-one" });
    check("earlier plus-one name is remembered", (await g.getByLabel("Plus-one 1 name").inputValue()) === "Cara Plus");
    while (await add.count()) await add.click();
    check("limit reached message", await g.getByText("That's all 2 of your plus-ones.").isVisible());
    await g.getByRole("button", { name: "Send reply" }).click();
    check("an unnamed plus-one blocks the reply", (await g.getByRole("button", { name: "Send reply" }).isVisible()) && (await g.getByLabel("Plus-one 2 name").evaluate((e) => e.validity.valueMissing)));
    await g.getByLabel("Plus-one 2 name").fill("   ");
    await g.getByRole("button", { name: "Send reply" }).click();
    check("spaces aren't a name", await g.getByLabel("Plus-one 2 name").evaluate((e) => e.validity.patternMismatch));
    await g.getByLabel("Plus-one 2 name").fill("Dan Plus");
    await g.getByRole("button", { name: "Send reply" }).click();
    await g.getByText("You're on the list").waitFor();
    await host.goto(home);
    const listed = host.getByRole("list", { name: "Ana Keyboard's plus-ones" }).getByRole("listitem");
    await listed.first().waitFor();
    check("each plus-one is listed by name", (await listed.allInnerTexts()).join() === "Cara Plus,Dan Plus", (await listed.allInnerTexts()).join());
    await host.getByLabel("Search").fill("dan plus");
    check("a guest can be found by a plus-one's name", await item("Ana Keyboard").isVisible());
    await host.getByLabel("Search").fill("");
    await scan(host, "guest list with plus-one names");
    await edit("Ana Keyboard");
    await editor().getByLabel("Plus-ones").fill("0");
    await editor().getByRole("button", { name: "Save" }).click();
    await host.getByText("1 coming, including 0 plus-ones").waitFor();
    check("lowering the limit removes extra plus-ones", true);
    await g.goto(`/qa-hardening/${ana}`);
    await g.getByRole("button", { name: "Change my reply" }).click();
    check("limit zero hides plus-one control", (await g.getByRole("button", { name: "Add a plus-one" }).count()) === 0);
  });

  await step("regenerate and remove", async () => {
    await host.goto(home);
    await edit("Ana Keyboard");
    await editor().getByRole("button", { name: "Make a new link" }).click();
    await editor().getByRole("button", { name: "Yes" }).click();
    await host.getByText("New link made").waitFor();
    const fresh = await guest("Ana Keyboard");
    check("old link stops working", (await anon.goto(`/qa-hardening/${ana}`)).status() === 404);
    check("new link works", (await anon.goto(`/qa-hardening/${fresh}`)).status() === 200);
    const ben = await guest("Ben Remove");
    await host.goto(home);
    await edit("Ben Remove");
    await editor().getByRole("button", { name: "Remove guest" }).click();
    await editor().getByRole("button", { name: "Yes" }).click();
    await item("Ben Remove").waitFor({ state: "detached" });
    check("removed guest's link stops working", (await anon.goto(`/qa-hardening/${ben}`)).status() === 404);
  });

  await step("closed, passed and cancelled", async () => {
    const code = await guest("Ana Keyboard");
    const set = (values) => db.from("events").update(values).eq("id", event.id);
    await g.goto(`/qa-hardening/${code}`);
    await g.getByRole("button", { name: "Change my reply" }).click();
    await g.getByRole("button", { name: "Can't make it" }).click();
    await set({ reply_by: "2020-01-01" });
    await g.getByRole("button", { name: "Send reply" }).click();
    check("server refuses a reply after the deadline", await g.getByText("Replies have closed").waitFor().then(() => true));
    await g.reload();
    check("closed page is read-only", (await g.getByText("Replies closed on").isVisible()) && (await g.locator("#reply").getByRole("button").count()) === 0);
    await scan(g, "replies closed");
    await set({ reply_by: null, event_date: "2020-01-01" });
    await g.reload();
    check("passed event says so", await g.getByText("This event has passed.").isVisible());
    await set({ event_date: "2027-06-12", status: "cancelled" });
    await g.reload();
    check("cancelled event says so", await g.getByText("has been cancelled").isVisible());
    await scan(g, "cancelled");
  });

  await step("export", async () => {
    const res = await hostCtx.request.get(`${B}${home}/export`);
    const bytes = await res.body();
    check("export has a UTF-8 marker for Excel", bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf);
    const stranger = await anon.context().request.get(`${B}${home}/export`, { maxRedirects: 0 });
    check("export refused when signed out", stranger.status() >= 300);
  });

  const stored = async () => (await db.storage.from("save-the-date-photos").list(event.id)).data.length;
  const shot = (page, name) => page.screenshot({ path: new URL(name, HERE).pathname.slice(1), fullPage: true });

  await step("theme, lettering and decoration photos", async () => {
    await db.from("events").update({ status: "published" }).eq("id", event.id);
    await host.goto(`${home}/invitation`);
    await host.getByRole("radio", { name: "night" }).check();
    await host.getByRole("radio", { name: "Storybook serif" }).check();
    await host.getByLabel("Venue name shown to guests").fill("The Garden Room, Quezon City");
    await host.getByLabel("Host message (optional)").fill("Dinner, dancing and a very long table. Come hungry.");
    await host.getByRole("button", { name: "Save changes" }).click();
    await host.getByText("Saved.").waitFor();
    // Large, differently shaped pictures, so the browser has to scale them down.
    const pictures = await host.evaluate(() => [...Array(7)].map((_, i) => {
      const c = document.createElement("canvas");
      [c.width, c.height] = i % 3 === 0 ? [2000, 3000] : [3000, 2000];
      const x = c.getContext("2d");
      for (let y = 0; y < c.height; y += 100) { x.fillStyle = `hsl(${i * 50 + y / 30} 70% 55%)`; x.fillRect(0, y, c.width, 100); }
      x.fillStyle = "#fff"; x.font = "900px sans-serif"; x.fillText(String(i + 1), 500, 1400);
      return c.toDataURL("image/png").split(",")[1];
    }));
    await host.getByLabel("Add photos").setInputFiles(pictures.map((p, i) => ({ name: `snap${i + 1}.png`, mimeType: "image/png", buffer: Buffer.from(p, "base64") })));
    await host.getByText("Added 6. There is only room for 6 photos.").waitFor({ timeout: 90000 });
    check("six photos are kept and stored", (await stored()) === 6, String(await stored()));
    check("no picker once full", await host.getByLabel("Add photos").waitFor({ state: "detached", timeout: 15000 }).then(() => true, () => false));
    await host.getByRole("button", { name: "Remove decoration 6" }).click();
    await host.getByLabel("Add photos").waitFor();
    check("removing a photo deletes its file", (await stored()) === 5, String(await stored()));
    await host.reload();
    check("choices are remembered", (await host.getByRole("radio", { name: "night" }).isChecked()) && (await host.getByRole("radio", { name: "Storybook serif" }).isChecked()));
    await scan(host, "editor with decorations");
    await shot(host, "editor.png");

    const code = await guest("Ana Keyboard");
    for (const [width, file] of [[1280, "invite-wide.png"], [390, "invite-phone.png"]]) {
      const p = await adminCtx.newPage();
      await p.setViewportSize({ width, height: 800 });
      await p.goto(`${B}/qa-hardening/${code}`);
      await p.evaluate(async () => { for (const i of document.images) { i.loading = "eager"; await i.decode(); } });
      const seen = await p.evaluate(() => ({
        ink: document.querySelector("main").dataset.ink,
        font: getComputedStyle(document.querySelector("h1")).fontFamily,
        photos: [...document.querySelectorAll(".decor img")].map((i) => Math.max(i.naturalWidth, i.naturalHeight)),
        covering: [...document.querySelectorAll(".decor img")].some((i) => [...document.querySelectorAll("main h1, main p")].some((t) => {
          const a = i.getBoundingClientRect(), b = t.getBoundingClientRect();
          return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
        })),
        sideways: document.documentElement.scrollWidth > innerWidth,
      }));
      check(`${width}px: chosen theme and lettering applied`, seen.ink === "night" && /Young.?Serif/i.test(seen.font), seen.ink + " " + seen.font);
      check(`${width}px: five photos, scaled to 1600px`, seen.photos.length === 5 && seen.photos.every((n) => n === 1600), String(seen.photos));
      check(`${width}px: photos never cover text`, !seen.covering && !seen.sideways);
      await shot(p, file);
      await scan(p, `themed invitation ${width}`);
      await p.close();
    }
    for (const ink of ["forest", "blush", "sky", "marigold"]) {
      await db.from("events").update({ ink, font: ink === "forest" ? "tall" : "round" }).eq("id", event.id);
      const p = await adminCtx.newPage();
      await p.goto(`${B}/qa-hardening/${code}`);
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({ path: new URL(`theme-${ink}.png`, HERE).pathname.slice(1) });
      await scan(p, `theme ${ink}`);
      await p.close();
    }
  });

  await step("premade theme", async () => {
    await db.from("events").update({ status: "published", ink: "marigold", font: "poster" }).eq("id", event.id);
    await host.goto(`${home}/invitation`);
    for (const occasion of ["Wedding", "Birthday", "Anniversary", "Outing", "Corporate event"]) {
      await host.getByRole("button", { name: occasion }).click();
      const count = await host.locator('input[name="look"]').count();
      check(`${occasion}: five themes offered`, count === 5, String(count));
    }
    await host.getByRole("button", { name: "Wedding" }).click();
    await host.getByRole("radio", { name: "Garden vows" }).check();
    check("choosing a theme sets its lettering", await host.getByRole("radio", { name: "Flowing script" }).isChecked());
    await scan(host, "theme picker");
    await host.getByRole("button", { name: "Save changes" }).click();
    await host.getByText("Saved.").waitFor();
    const { data } = await db.from("events").select("theme, font").eq("id", event.id).single();
    check("theme is saved", data.theme === "wedding-garden" && data.font === "script", JSON.stringify(data));
    await host.screenshot({ path: new URL("picker.png", HERE).pathname.slice(1), fullPage: true });
  });

  await step("customised email", async () => {
    await host.goto(`${home}/email`);
    await host.getByLabel("Subject").fill("Come celebrate, {guest}");
    await host.getByLabel("Message").fill("Dear {guest},\nplease join us at {event}. <b>No gifts.</b>");
    const preview = host.frameLocator('iframe[title="Email preview"]');
    await preview.getByText("please join us at QA Hardening").waitFor();
    check("preview follows what is typed", await preview.getByText("<b>No gifts.</b>").isVisible());
    await host.getByRole("button", { name: "Save email" }).click();
    await host.getByText("Saved.").waitFor();
    await host.reload();
    check("wording is remembered", (await host.getByLabel("Subject").inputValue()) === "Come celebrate, {guest}");
    await host.screenshot({ path: new URL("email-tab.png", HERE).pathname.slice(1), fullPage: true });
    await scan(host, "email tab");

    await db.from("guests").insert({ event_id: event.id, name: "Mail Theme", email: "theme@qa.example.test" });
    await host.goto(home);
    await host.getByRole("button", { name: "Email link to theme@qa.example.test" }).click();
    await item("Mail Theme").getByRole("button", { name: "Yes" }).click();
    await host.getByText("Sent to theme@qa.example.test.").waitFor();
    const mail = fs.readFileSync(new URL("mail.log", HERE), "utf8").split("=====").find((m) => m.includes("To: theme@qa.example.test"));
    check("sent with the organizer's subject", mail.includes("Subject: Come celebrate, Mail Theme"), mail.match(/^Subject:.*$/m)?.[0]);
    check("sent in the theme's colours", mail.includes("#eef1e6") && mail.includes("#24452f"));
    check("artwork travels inside the email", /Content-Type: image\/png/.test(mail) && /Content-ID: <artwork>/i.test(mail) && mail.includes('src="cid:artwork"'));
    check("typed markup is shown as text", mail.includes("&lt;b&gt;No gifts.&lt;/b&gt;"));
    check("plain-text copy carries the link", /text\/plain/.test(mail) && mail.includes(`${B}/qa-hardening/${await guest("Mail Theme")}`));
    await db.from("guests").delete().eq("event_id", event.id).eq("name", "Mail Theme");
  });

  await step("venue map", async () => {
    // Stand-ins for Google, so this runs without a real key.
    const referers = [];
    const fake = async (context) => {
      await context.route("https://maps.googleapis.com/**", (route) => route.fulfill({ contentType: "text/javascript", body: `
        window.google = { maps: { importLibrary: async () => ({
          AutocompleteSessionToken: class {},
          AutocompleteSuggestion: { fetchAutocompleteSuggestions: async ({ input }) => ({ suggestions: input.startsWith("zzz") ? [] : [
            { placePrediction: { placeId: "ChIJfakeplace_0001", text: { text: "x" }, mainText: { text: "The Garden Room" }, secondaryText: { text: "Tomas Morato, Quezon City" }, toPlace: () => ({ fetchFields: async () => {} }) } },
            { placePrediction: { placeId: "ChIJfakeplace_0002", text: { text: "x" }, mainText: { text: "Harbour Hall" }, secondaryText: { text: "Pasay" }, toPlace: () => ({ fetchFields: async () => {} }) } },
          ] }) },
        }) } };
        window.onMapsReady();` }));
      await context.route("https://www.google.com/maps/**", (route) => {
        referers.push(route.request().headers().referer);
        return route.fulfill({ contentType: "text/html", body: "<!doctype html><title>map</title><body>map</body>" });
      });
    };
    await fake(hostCtx);
    await db.from("events").update({ status: "published", venue: null, venue_place_id: null }).eq("id", event.id);
    await host.goto(`${home}/invitation`);
    const search = host.getByLabel("Find it on Google Maps");
    const nameField = host.getByLabel("Venue name shown to guests");
    await search.fill("zzzz");
    await host.getByText("No places found").waitFor();
    check("no match is said plainly", true);
    await search.fill("garden");
    await search.press("Enter");
    check("enter in the search doesn't save the form", (await host.getByText("Saved.").count()) === 0);
    await host.getByRole("button", { name: /The Garden Room/ }).click();
    const frame = host.locator('iframe[title^="Map of"]');
    check("choosing a place previews it", (await frame.getAttribute("src")).includes("place_id%3AChIJfakeplace_0001"));
    check("an empty name is filled from the map", (await nameField.inputValue()) === "The Garden Room");
    await search.fill("harbour");
    await host.getByRole("button", { name: /Harbour Hall/ }).click();
    check("a copied name follows a new choice", (await nameField.inputValue()) === "Harbour Hall");
    await nameField.fill("Lola's garden");
    await search.fill("garden");
    await host.getByRole("button", { name: /The Garden Room/ }).click();
    check("a name the organizer wrote is kept", (await nameField.inputValue()) === "Lola's garden");
    check("the map's name is offered", await host.getByRole("button", { name: /Use .The Garden Room. as the name/ }).isVisible());
    await scan(host, "venue search");
    await host.getByRole("button", { name: "Save changes" }).click();
    await host.getByText("Saved.").waitFor();
    const saved = (await db.from("events").select("venue, venue_place_id").eq("id", event.id).single()).data;
    check("name and place are saved", saved.venue === "Lola's garden" && saved.venue_place_id === "ChIJfakeplace_0001", JSON.stringify(saved));
    await host.screenshot({ path: new URL("venue-editor.png", HERE).pathname.slice(1), fullPage: true });

    const code = await guest("Ana Keyboard");
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, baseURL: B });
    await fake(phone);
    const p = await phone.newPage();
    referers.length = 0;
    await p.goto(`/qa-hardening/${code}`);
    await p.locator('iframe[title="Map of Lola\'s garden"]').scrollIntoViewIfNeeded();
    await p.waitForTimeout(800);
    check("guests see the map and the custom name", (await p.getByText("Lola's garden").first().isVisible()) && (await p.locator("iframe").count()) === 1);
    check("Google gets the site address but not the guest's code", referers.length > 0 && referers.every((r) => r === `${B}/`), JSON.stringify(referers));
    const link = await p.getByRole("link", { name: "Open in Google Maps" }).getAttribute("href");
    check("directions link points at the place", link.includes("query_place_id=ChIJfakeplace_0001"));
    await scan(p, "invitation with map");
    await p.screenshot({ path: new URL("venue-guest.png", HERE).pathname.slice(1), fullPage: true });
    await p.goto(`/qa-hardening`);
    check("the public address shows no venue or map", (await p.locator("iframe").count()) === 0 && (await p.getByText("Lola's garden").count()) === 0);
    await phone.close();

    await host.getByRole("button", { name: "Remove the map" }).click();
    await host.getByRole("button", { name: "Save changes" }).click();
    await host.getByText("Saved.").waitFor();
    const after = (await db.from("events").select("venue, venue_place_id").eq("id", event.id).single()).data;
    check("removing the map keeps the name", after.venue === "Lola's garden" && after.venue_place_id === null, JSON.stringify(after));
  });

  await step("special role", async () => {
    await db.from("events").update({ status: "published", theme: "wedding-garden", font: "script", email_message: "We need our {role}." }).eq("id", event.id);
    await host.goto(home);
    check("role suggestions follow the occasion", (await host.locator('#guest-roles option[value="Ring bearer"]').count()) === 1 && (await host.locator('#guest-roles option[value="Speaker"]').count()) === 0);
    await edit("Ana Keyboard");
    await editor().getByLabel("Special role (optional)").fill("Principal sponsor");
    await editor().getByRole("button", { name: "Save" }).click();
    await host.getByText("Saved.").waitFor();
    check("role shows in the table", (await host.getByRole("columnheader", { name: "Role" }).count()) === 1 && (await item("Ana Keyboard").innerText()).includes("Principal sponsor"));
    await host.getByLabel("Search").fill("sponsor");
    check("guests can be searched by role", await item("Ana Keyboard").isVisible());
    await host.getByLabel("Search").fill("");
    await scan(host, "guest list with role");

    const code = await guest("Ana Keyboard");
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, baseURL: B });
    const p = await phone.newPage();
    await p.goto(`/qa-hardening/${code}`);
    check("the invitation names the role", await p.getByText("Your role: Principal sponsor").isVisible());
    await scan(p, "invitation with role");
    await p.screenshot({ path: new URL("role-guest.png", HERE).pathname.slice(1) });
    await phone.close();

    await db.from("guests").update({ email: "role@qa.example.test", emailed_at: null }).eq("event_id", event.id).eq("name", "Ana Keyboard");
    await host.goto(home);
    await host.getByRole("button", { name: "Email link to role@qa.example.test" }).click();
    await item("Ana Keyboard").getByRole("button", { name: "Yes" }).click();
    await host.getByText("Sent to role@qa.example.test.").waitFor();
    const mail = fs.readFileSync(new URL("mail.log", HERE), "utf8").split("=====").find((m) => m.includes("To: role@qa.example.test"));
    check("the email names the role and fills {role}", mail.includes("Your role: Principal sponsor") && mail.includes("We need our Principal sponsor."));
    const csv = await (await hostCtx.request.get(`${B}${home}/export`)).text();
    check("export has the role in the fourth column", csv.includes('"limit","role"') || (csv.includes('"role","reply"') && csv.includes('"Principal sponsor"')));
  });

  await step("page sections", async () => {
    const stored = async () => (await db.from("events").select("sections").eq("id", event.id).single()).data.sections;
    const fake = async (context) => {
      await context.route("https://www.youtube-nocookie.com/**", (r) => r.fulfill({ contentType: "text/html", body: "<!doctype html><title>player</title><body>player</body>" }));
    };
    await fake(hostCtx);
    await db.from("events").update({ status: "published", sections: [] }).eq("id", event.id);
    await host.goto(`${home}/sections`);
    const form = (name) => host.getByRole("form", { name });
    const saveIn = async (name) => {
      await form(name).getByRole("button", { name: "Save section" }).click();
      await form(name).getByText("Saved.").waitFor();
    };
    await host.getByRole("button", { name: "Add text" }).click();
    await form("Text 1").getByLabel("Heading (optional)").fill("What to wear");
    await form("Text 1").getByLabel("Text", { exact: true }).fill("Garden colours.\nNo white please. <b>not bold</b>");
    await saveIn("Text 1");

    await host.getByRole("button", { name: "Add picture slider" }).click();
    const png = await host.evaluate(() => [0, 1, 2].map((i) => {
      const c = document.createElement("canvas"); c.width = 2400; c.height = 1800;
      const x = c.getContext("2d"); x.fillStyle = `hsl(${i * 110} 60% 45%)`; x.fillRect(0, 0, 2400, 1800);
      x.fillStyle = "#fff"; x.font = "900px sans-serif"; x.fillText(String(i + 1), 900, 1200);
      return c.toDataURL("image/png").split(",")[1];
    }));
    await form("Picture slider 2").getByLabel("Add pictures").setInputFiles(png.map((p, i) => ({ name: `s${i + 1}.png`, mimeType: "image/png", buffer: Buffer.from(p, "base64") })));
    await form("Picture slider 2").getByText("Added 3.").waitFor({ timeout: 30000 });
    await form("Picture slider 2").getByLabel("Caption 1 (optional)").fill("Where we met");
    await saveIn("Picture slider 2");
    check("slider photos and caption are saved", (await stored())[1].photos.length === 3 && (await stored())[1].photos[0].caption === "Where we met");

    await host.getByRole("button", { name: "Add video or music" }).click();
    const media = form("Video or music 3");
    await media.getByLabel("Search YouTube").fill("our song");
    await media.getByLabel("Search YouTube").press("Enter");
    await media.getByText("YouTube search didn't work. Paste a link instead.").waitFor({ timeout: 20000 });
    check("a failed search is said plainly", true);
    await media.getByLabel("YouTube link").fill("https://example.com/video");
    await media.getByRole("button", { name: "Save section" }).click();
    await media.getByText("Paste a YouTube link").waitFor();
    check("a link that isn't YouTube is refused", (await stored())[2].videoId === "");
    await media.getByLabel("YouTube link").fill("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    await media.getByLabel("Compact music player").check();
    await saveIn("Video or music 3");
    check("the video is saved as music", (await stored())[2].videoId === "dQw4w9WgXcQ" && (await stored())[2].mode === "music");

    await form("Video or music 3").getByRole("button", { name: "Move up" }).click();
    await form("Video or music 2").waitFor();
    check("sections can be reordered", (await stored()).map((x) => x.type).join() === "text,media,slider");
    await scan(host, "sections editor");

    const code = await guest("Ana Keyboard");
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, baseURL: B });
    await fake(phone);
    const p = await phone.newPage();
    await p.goto(`/qa-hardening/${code}`);
    check("guests see the text as typed", (await p.getByRole("heading", { name: "What to wear" }).isVisible()) && (await p.getByText("<b>not bold</b>").isVisible()));
    const player = p.locator('iframe[src*="youtube-nocookie.com/embed/dQw4w9WgXcQ"]');
    const box = await player.boundingBox();
    check("the player is visible and at least 200px", box && box.height >= 200 && !(await player.getAttribute("src")).includes("autoplay"), JSON.stringify(box));
    await p.getByText("1 of 3").scrollIntoViewIfNeeded();
    await p.getByRole("button", { name: "Next photo" }).click();
    await p.getByText("2 of 3").waitFor();
    check("the slider moves with its buttons", true);
    check("caption is shown", (await p.getByText("Where we met").count()) === 1);
    await scan(p, "invitation with sections");
    await p.screenshot({ path: new URL("sections-guest.png", HERE).pathname.slice(1), fullPage: true });
    await p.setViewportSize({ width: 320, height: 700 });
    check("no sideways scroll at 320px", await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    await phone.close();

    const paths = (await stored())[2].photos.map((x) => x.path);
    const left = async () => (await db.storage.from("save-the-date-photos").list(event.id)).data.filter((f) => paths.includes(`${event.id}/${f.name}`)).length;
    await form("Picture slider 3").getByRole("button", { name: "Remove photo 1" }).click();
    await form("Picture slider 3").getByText("2.", { exact: false }).first().waitFor().catch(() => {});
    for (let i = 0; i < 40 && (await left()) !== 2; i++) await host.waitForTimeout(500);
    check("removing a slide deletes its file", (await left()) === 2, String(await left()));
    await form("Picture slider 3").getByRole("button", { name: "Remove section" }).click();
    await form("Picture slider 3").getByRole("button", { name: "Yes" }).click();
    await form("Picture slider 3").waitFor({ state: "detached" });
    await host.waitForTimeout(1000);
    check("removing a slider deletes its files", (await left()) === 0, String(await left()));
  });

  await step("motion, palette and attire", async () => {
    const { THEMES } = await import("file:///C:/Users/Arellano/ERA/Coding/save-the-date/src/lib/themes.ts");
    await db.from("events").update({ status: "published", sections: [], palette: null, dress_code: null, attire: [] }).eq("id", event.id);
    const code = await guest("Ana Keyboard");
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, baseURL: B });
    const p = await phone.newPage();
    const still = await browser.newContext({ viewport: { width: 390, height: 844 }, baseURL: B, reducedMotion: "reduce" });
    const q = await still.newPage();
    const running = () => document.getAnimations().filter((a) => a.timeline instanceof DocumentTimeline)
      .filter((a) => a.animationName !== "loading-pulse").map((a) => ({ name: a.animationName, end: a.effect.getComputedTiming().endTime, art: !!a.effect.target.closest("[data-art]") }));
    const slow = [], quiet = [], moved = [], sheet = [], signatures = new Map();
    for (const id of [...Object.keys(THEMES), ""]) {
      await db.from("events").update({ theme: id || null, font: id ? THEMES[id].font : "poster" }).eq("id", event.id);
      await p.goto(`/qa-hardening/${code}`);
      await p.locator("[data-art]").waitFor();
      const list = await p.evaluate(running);
      const art = list.filter((a) => a.art);
      if (!art.length || !list.some((a) => a.name.startsWith("t-"))) quiet.push(id || "plain");
      if (list.some((a) => !(a.end <= 5000))) slow.push(`${id} ${Math.max(...list.map((a) => a.end))}`);
      signatures.set(id || "plain", await p.evaluate(() => [...new Set([...document.querySelectorAll("[data-art] .p, [data-art] .p > *")].map((e) => getComputedStyle(e).animationName).filter((n) => n !== "none"))].sort().join()));
      const shot = async (at) => {
        await p.evaluate((t) => document.getAnimations().filter((a) => a.timeline instanceof DocumentTimeline).forEach((a) => { a.pause(); a.currentTime = t; }), at);
        return (await p.locator(".art").screenshot()).toString("base64");
      };
      sheet.push([id || "plain", await shot(700), await shot(5000)]);
      await q.goto(`/qa-hardening/${code}`);
      await q.locator("[data-art]").waitFor();
      if ((await q.evaluate(() => document.getAnimations().length)) !== 0) moved.push(id || "plain");
    }
    check("every design animates its artwork and name", quiet.length === 0, quiet.join());
    check("all motion is over within 5 seconds", slow.length === 0, slow.join("; "));
    check("reduced motion means no animation", moved.length === 0, moved.join());
    console.log("SIGNATURES " + JSON.stringify([...signatures]));
    const view = await phone.newPage();
    await view.setViewportSize({ width: 900, height: 600 });
    for (const [n, part] of [[1, sheet.slice(0, 13)], [2, sheet.slice(13)]]) {
      await view.setContent(`<body style="margin:0;font:13px sans-serif">${part.map(([id, a, b]) => `<div style="display:grid;grid-template-columns:150px 1fr 1fr;gap:6px;margin:4px"><b>${id}</b><img style="width:100%" src="data:image/png;base64,${a}"><img style="width:100%" src="data:image/png;base64,${b}"></div>`).join("")}</body>`);
      await view.screenshot({ path: new URL(`motion-${n}.png`, HERE).pathname.slice(1), fullPage: true });
    }

    await host.goto(`${home}/invitation`);
    await host.getByRole("radio", { name: "Ube" }).check();
    await host.getByLabel("Dress code").fill("Garden semi-formal");
    await host.getByRole("button", { name: "Add attire colour" }).click();
    await host.getByRole("button", { name: "Add attire colour" }).click();
    await host.getByLabel("Who wears it (optional)").first().fill("Bridesmaids");
    await host.getByLabel("Colour 2", { exact: true }).fill("#17264d");
    await scan(host, "editor with palette and attire");
    await host.getByRole("button", { name: "Save changes" }).click();
    await host.getByText("Saved.").waitFor();
    let row = (await db.from("events").select("palette, dress_code, attire").eq("id", event.id).single()).data;
    check("palette, dress code and attire are saved", row.palette === "#3f1f5c,#f6eefc,#e0b0ff" && row.dress_code === "Garden semi-formal" && row.attire.length === 2 && row.attire[1].colour === "#17264d", JSON.stringify(row));
    await host.getByLabel("Text", { exact: true }).fill("#401f5d");
    check("an unreadable text colour is pointed out", await host.getByText("was hard to read").isVisible());

    await db.from("events").update({ theme: "wedding-garden", font: "script" }).eq("id", event.id);
    await p.goto(`/qa-hardening/${code}`);
    check("the invitation takes the palette", (await p.evaluate(() => getComputedStyle(document.querySelector("main")).backgroundColor)) === "rgb(63, 31, 92)");
    check("guests see the dress code and named colours", (await p.getByText("Garden semi-formal").isVisible()) && (await p.getByText("Bridesmaids").isVisible()) && (await p.getByText("sage green").count()) === 1 && (await p.getByText("navy").count()) === 1);
    await p.waitForTimeout(3600);
    await p.getByRole("button", { name: "Play the artwork again" }).click();
    check("tapping the artwork replays it", (await p.evaluate(running)).some((a) => a.art));
    await p.waitForTimeout(3600);
    await scan(p, "invitation with palette and attire");
    await p.screenshot({ path: new URL("attire-guest.png", HERE).pathname.slice(1), fullPage: true });
    await p.goto(`/qa-hardening`);
    check("the public address shows no dress code", (await p.getByText("Garden semi-formal").count()) === 0);
    await db.from("events").update({ palette: null, dress_code: null, attire: [] }).eq("id", event.id);
    await phone.close();
    await still.close();
  });

  await step("screens animate and show waiting", async () => {
    await db.from("events").update({ status: "published", theme: null, sections: [] }).eq("id", event.id);
    await host.goto(home);
    const entrance = () => host.evaluate(() => document.getAnimations().map((a) => a.animationName));
    check("organizer screens settle in", (await entrance()).includes("screen-in"));
    // Hold each server answer back, so the waiting states can be seen.
    const hold = async (route) => { await new Promise((r) => setTimeout(r, 1500)); await route.fallback(); };
    await host.route(`**${home}/**`, hold);
    await host.getByRole("navigation", { name: "Event" }).getByRole("link", { name: /^Email/ }).click();
    const sign = host.locator(".screen-loading, nav[aria-label=Event] .spinner").first();
    await sign.waitFor({ timeout: 1400 });
    check("changing tabs shows a loading animation", (await entrance()).some((n) => n === "ticket-wag" || n === "spin"));
    await host.getByRole("button", { name: "Save email" }).waitFor();
    await host.unroute(`**${home}/**`, hold);
    await host.route(`**${home}/email`, hold);
    await host.getByRole("button", { name: "Save email" }).click();
    await host.locator('button[aria-busy="true"]').waitFor({ timeout: 1400 });
    check("a button at work turns", (await host.evaluate(() => getComputedStyle(document.querySelector('button[aria-busy="true"]'), "::before").animationName)) === "spin");
    await host.getByText("Saved.").waitFor();
    await host.unroute(`**${home}/email`, hold);

    const code = await guest("Ana Keyboard");
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, baseURL: B });
    const p = await phone.newPage();
    let release;
    const held = new Promise((r) => (release = r));
    await phone.route(/\/storage\/v1\/object\//, async (route) => { await held; await route.fallback(); });
    await p.goto(`/qa-hardening/${code}`, { waitUntil: "domcontentloaded" });
    await p.waitForTimeout(600);
    const waiting = await p.locator("img[data-loading]").count();
    check("photos still on their way are marked", waiting > 0, String(waiting));
    release();
    await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await p.waitForFunction(() => !document.querySelector("img[data-loading]"), null, { timeout: 10000 });
    check("the mark clears once they arrive", true);
    await phone.close();
    const missing = await (await browser.newContext({ baseURL: B })).newPage();
    check("a wrong link is still a 404", (await missing.goto("/no-such-event/abcdefgh")).status() === 404);
  });

  await step("seating", async () => {
    // Its own guests, with plus-ones, on top of whoever has already said yes.
    for (const [name, plus, role] of [["Seat Ana", ["Seat Ben", "Seat Cel"], "Bridesmaid"], ["Seat Dee", ["Seat Eli"], null], ["Seat Fay", [], null]]) {
      const { data: g, error } = await db.from("guests").insert({ event_id: event.id, name, plus_one_limit: 3, special_role: role }).select("id").single();
      if (error) throw error;
      const r = await db.from("replies").insert({ guest_id: g.id, attending: true });
      if (r.error) throw r.error;
      if (plus.length) {
        const p = await db.from("plus_ones").insert(plus.map((n, i) => ({ guest_id: g.id, position: i + 1, name: n })));
        if (p.error) throw p.error;
      }
    }
    const stored = async () => (await db.from("seating").select("plan").eq("event_id", event.id).maybeSingle()).data?.plan;
    await host.goto(`${home}/seating`);
    const people = host.getByRole("list", { name: "People coming" }).getByRole("listitem");
    await people.first().waitFor();
    const total = await people.count();
    check("plus-ones are listed as people to seat", total >= 6 && (await host.getByText("With Seat Ana").count()) === 2, String(total));
    await host.getByLabel("Tables to add").fill(String(Math.ceil(total / 4) + 1));
    await host.getByLabel("Seats at each").fill("4");
    await host.getByRole("button", { name: "Add tables" }).click();
    check("shortage clears once there are chairs", (await host.getByText(/You need \d+ more chair/).count()) === 0);
    await host.getByRole("button", { name: "Seat everyone without a chair" }).click();
    check("auto assignment seats everyone", await host.getByText(`${total} of ${total} seated.`).isVisible());
    const at = async (name) => (await people.filter({ hasText: name }).first().locator("p").last().innerText());
    const tableOf = async (name) => (await at(name)).split(",")[0];
    check("a party sits together", (await tableOf("Seat Ana")) === (await tableOf("Seat Ben")) && (await tableOf("Seat Ana")) === (await tableOf("Seat Cel")) && (await tableOf("Seat Dee")) === (await tableOf("Seat Eli")));
    await host.getByLabel("Show the floor view").check();
    const floor = host.getByRole("list", { name: "Floor view" });
    check("the floor view draws each table", (await floor.getByRole("listitem").count()) === Math.ceil(total / 4) + 1);
    await scan(host, "seating auto with floor view");
    await host.screenshot({ path: new URL("seating.png", HERE).pathname.slice(1), fullPage: true });
    await host.waitForTimeout(800);
    await host.screenshot({ path: new URL("seating-screen.png", HERE).pathname.slice(1) });
    await host.setViewportSize({ width: 390, height: 780 });
    await host.screenshot({ path: new URL("seating-phone.png", HERE).pathname.slice(1) });
    await host.setViewportSize({ width: 1280, height: 800 });
    const save = host.getByRole("button", { name: "Save seating" });
    check("the save button stays on screen and can be pressed", await save.evaluate((b) => {
      const r = b.getBoundingClientRect();
      return r.bottom <= innerHeight && b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    }));

    // Picking seats by hand.
    await host.getByLabel("Pick each seat myself").check();
    const select = (what, name) => host.getByLabel(`${what} for ${name}`, { exact: true });
    await select("Table", "Seat Fay").selectOption({ label: "Not seated" });
    const spare = `Table ${Math.ceil(total / 4) + 1}`;
    await select("Table", "Seat Fay").selectOption({ label: spare });
    await select("Seat", "Seat Fay").selectOption("3");
    check("a chosen seat shows on the floor", await floor.getByRole("button", { name: `SF, Seat Fay, ${spare}, seat 3` }).isVisible());
    await floor.getByRole("button", { name: `SF, Seat Fay, ${spare}, seat 3` }).click();
    await floor.getByRole("button", { name: `${spare}, seat 4: empty` }).click();
    check("tapping chairs moves someone", (await select("Seat", "Seat Fay").inputValue()) === "4");
    const benSeat = await select("Seat", "Seat Ben").inputValue();
    const benTable = await select("Table", "Seat Ben").inputValue();
    await host.getByRole("button", { name: "Move Seat Fay" }).click();
    await floor.getByRole("button", { name: /^SB, Seat Ben,/ }).click();
    check("a taken chair swaps the two", (await select("Table", "Seat Fay").inputValue()) === benTable && (await select("Seat", "Seat Fay").inputValue()) === benSeat && (await select("Seat", "Seat Ben").inputValue()) === "4");
    await scan(host, "seating manual");

    await host.getByRole("button", { name: "Save seating" }).click();
    await host.getByText("Saved.").waitFor();
    const plan = await stored();
    check("the plan is saved", plan.mode === "manual" && Object.keys(plan.seats).length === total, JSON.stringify(plan).slice(0, 200));
    await host.reload();
    await select("Seat", "Seat Ben").waitFor();
    check("the plan survives a reload", (await select("Seat", "Seat Ben").inputValue()) === "4");

    // Someone who drops out gives up their chairs.
    const dee = (await db.from("guests").select("id").eq("event_id", event.id).eq("name", "Seat Dee").single()).data.id;
    await db.from("replies").update({ attending: false }).eq("guest_id", dee);
    await host.reload();
    await select("Seat", "Seat Ben").waitFor();
    check("a party that declines leaves the plan", (await select("Seat", "Seat Eli").count()) === 0 && (await host.getByText(`${total - 2} of ${total - 2} seated.`).isVisible()));

    const nobody = await (await browser.newContext({ baseURL: B })).newPage();
    await nobody.goto(`${home}/seating`);
    await nobody.waitForURL(/signin$/);
    check("the seating is for organizers only", !(await nobody.content()).includes("Seat Ana"));
    await db.from("guests").delete().eq("event_id", event.id).like("name", "Seat %");
  });

  await step("guest table", async () => {
    await host.goto(home);
    await shot(host, "table-wide.png");
    await host.setViewportSize({ width: 390, height: 800 });
    await shot(host, "table-phone.png");
    await host.setViewportSize({ width: 1280, height: 800 });
  });

  await step("sign out", async () => {
    await host.getByRole("button", { name: "Sign out" }).click();
    await host.waitForURL(/signin/);
    await host.goto(home);
    await host.waitForURL(/signin$/);
    check("signed out means signed out", true);
    const body = await (await hostCtx.request.get(`${B}${home}`)).text();
    check("a signed-out request carries no guest data", !body.includes("Ana Keyboard") && !body.includes("@qa.example.test"));
  });
} finally {
  const { data: left } = await db.from("events").select("id").eq("slug", "qa-hardening").maybeSingle();
  if (left) {
    const bucket = db.storage.from("save-the-date-photos");
    const { data: files } = await bucket.list(left.id);
    if (files?.length) await bucket.remove(files.map((f) => `${left.id}/${f.name}`));
    console.log("test photos left in storage:", (await bucket.list(left.id)).data.length);
  }
  await cleanup();
  await browser.close();
}
console.log("\nACCESSIBILITY (axe, WCAG 2.1 A/AA):", a11y.size ? "" : "no violations");
for (const [k, v] of a11y) console.log(" ", k, "->", v);
console.log("\nLAYOUT at 320px:", layout.size ? "" : "no problems");
for (const l of layout) console.log(" ", l);
