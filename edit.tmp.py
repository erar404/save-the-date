def sub(path, old, new, count=1):
    s = open(path, encoding="utf-8").read()
    assert s.count(old) == count, (path, old[:70], s.count(old))
    open(path, "w", encoding="utf-8", newline="").write(s.replace(old, new))

sub("src/lib/types.ts", "  plus_one_limit: number;\n  emailed_at", "  plus_one_limit: number;\n  special_role: string | null;\n  emailed_at")
sub("src/lib/guests.ts", "plus_one_limit, emailed_at,", "plus_one_limit, special_role, emailed_at,")

f = "src/lib/format.ts"
sub(f, "export type ImportedGuest = { name: string; email: string | null; plus_one_limit: number };", "export type ImportedGuest = { name: string; email: string | null; plus_one_limit: number; special_role: string | null };")
sub(f, "/** Columns: name, email, plus-ones. A header row is optional. */", "/** Columns: name, email, plus-ones, role. A header row is optional. */")
s = open(f, encoding="utf-8").read()
print(s[s.index("export function readGuestCsv"):])

x = "src/app/events/[id]/export/route.ts"
sub(x, "    g.plus_one_limit,\n", '    g.plus_one_limit,\n    g.special_role ?? "",\n')
sub(x, '"plus-one limit", "reply"', '"plus-one limit", "role", "reply"')

a = "src/app/events/[id]/actions.ts"
sub(a, '  const limit = Number(text(data, "limit") || "1");\n', '  const limit = Number(text(data, "limit") || "1");\n  const role = text(data, "role");\n')
sub(a, '  return { guest: { name, email, plus_one_limit: limit } };', '  if (role.length > 60) return { error: "Keep the role under 60 characters." };\n  return { guest: { name, email, plus_one_limit: limit, special_role: role || null } };')
sub(a, "type Recipient = { name: string; email: string; code: string };", "type Recipient = { name: string; email: string; code: string; special_role: string | null };")
sub(a, '.select("name, email, code")', '.select("name, email, code, special_role")')
sub(a, '.select("id, name, email, code")', '.select("id, name, email, code, special_role")')

ie = "src/lib/invite-email.ts"
sub(ie, "guest: { name: string }, link: string)", "guest: { name: string; special_role?: string | null }, link: string)")
sub(ie, "    guest: guest.name,\n", "    guest: guest.name,\n    role: guest.special_role,\n")

m = "src/lib/email.ts"
sub(m, '''/** Swaps {guest} and {event} for the real names. */
export const fill = (template: string, guest: string, event: string) =>
  template.replace(/\\{(guest|event)\\}/g, (_, key) => (key === "guest" ? guest : event));''', '''/** Swaps {guest}, {event} and {role} for the real words. Someone with no special role is a "guest". */
export const fill = (template: string, guest: string, event: string, role?: string | null) =>
  template.replace(/\\{(guest|event|role)\\}/g, (_, key) => (key === "guest" ? guest : key === "event" ? event : role || "guest"));''')
sub(m, "  guest: string;\n  event: string;\n", "  guest: string;\n  /** The guest's task at the event, if they have one. */\n  role?: string | null;\n  event: string;\n")
sub(m, "const { guest, event, date, details, link, colours, headingFont, art } = input;", "const { guest, role, event, date, details, link, colours, headingFont, art } = input;")
sub(m, "fill(input.subject || DEFAULT_SUBJECT, guest, event)", "fill(input.subject || DEFAULT_SUBJECT, guest, event, role)")
sub(m, "fill(input.message || DEFAULT_MESSAGE, guest, event)", "fill(input.message || DEFAULT_MESSAGE, guest, event, role)")
sub(m, "const text = [`Hi ${guest},`, message,", "const text = [`Hi ${guest},`, ...(role ? [`Your role: ${role}`] : []), message,")
sub(m, '<p style="margin:0 0 8px;font-weight:bold;">Hi ${escape(guest)},</p>\n', '''<p style="margin:0 0 8px;font-weight:bold;">Hi ${escape(guest)},</p>
${role ? `<p style="margin:0 0 14px;"><span style="display:inline-block;border:2px solid ${colours.fg};border-radius:999px;padding:4px 14px;font-weight:bold;">Your role: ${escape(role)}</span></p>` : ""}
''')

em = "src/app/events/[id]/email/EmailEditor.tsx"
sub(em, "export function EmailEditor({ event, link }: { event: EventRow; link: string }) {", "export function EmailEditor({ event, link, sampleRole }: { event: EventRow; link: string; sampleRole: string }) {")
sub(em, '    guest: "Sam",\n', '    guest: "Sam",\n    role: sampleRole,\n')
sub(em, '''Write {"{guest}"} for the guest&apos;s name and {"{event}"} for the event name. The greeting, date, venue and each
          guest&apos;s personal link are added for you.''', '''Write {"{guest}"} for the guest&apos;s name, {"{event}"} for the event name and {"{role}"} for their special role. The
          greeting, date, venue and each guest&apos;s personal link are added for you. Sam is shown as {sampleRole} to
          preview a role; guests without one don&apos;t see that line.''')

ep = "src/app/events/[id]/email/page.tsx"
sub(ep, 'import { requireEnv } from "@/lib/env";', 'import { requireEnv } from "@/lib/env";\nimport { rolesFor } from "@/lib/roles";\nimport { themeOf } from "@/lib/themes";')
sub(ep, "their-code`} />;", "their-code`} sampleRole={rolesFor(themeOf(event)?.occasion)[0]} />;")

pg = "src/app/events/[id]/page.tsx"
sub(pg, 'import { loadGuests } from "@/lib/guests";', 'import { loadGuests } from "@/lib/guests";\nimport { rolesFor } from "@/lib/roles";\nimport { themeOf } from "@/lib/themes";')
sub(pg, 'published={event.status === "published"} />', 'published={event.status === "published"} roles={rolesFor(themeOf(event)?.occasion)} />')

gl = "src/app/events/[id]/GuestList.tsx"
sub(gl, '<div className="grid gap-3 sm:grid-cols-[1fr_1fr_8rem]">', '<div className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_8rem]">')
sub(gl, '''      <label className="field">
        Plus-ones''', '''      <label className="field">
        Special role (optional)
        <input className="input" name="role" list="guest-roles" defaultValue={guest?.special_role ?? ""} maxLength={60} autoComplete="off" />
      </label>
      <label className="field">
        Plus-ones''')
sub(gl, '''        <td role="cell" data-label="Reply" className={CELL}>''', '''        <td role="cell" data-label="Role" className={CELL}>
          <span className={guest.special_role ? "font-bold break-words" : "text-soft-plum"}>{guest.special_role ?? "None"}</span>
        </td>
        <td role="cell" data-label="Reply" className={CELL}>''')
sub(gl, "colSpan={5}", "colSpan={6}")
sub(gl, "CSV file with columns name, email, plus-ones", "CSV file with columns name, email, plus-ones, role")
sub(gl, "export function GuestList({ eventId, guests, base, published }: { eventId: string; guests: GuestRow[]; base: string; published: boolean }) {",
'''export function GuestList({
  eventId,
  guests,
  base,
  published,
  roles,
}: {
  eventId: string;
  guests: GuestRow[];
  base: string;
  published: boolean;
  roles: string[];
}) {''')
sub(gl, "`${g.name} ${g.email ?? \"\"}`", "`${g.name} ${g.email ?? \"\"} ${g.special_role ?? \"\"}`")
sub(gl, '["Guest", "Reply", "Plus-ones",', '["Guest", "Role", "Reply", "Plus-ones",')
sub(gl, '''  return (
    <div className="grid gap-4">
      <p className="max-w-prose font-display''', '''  return (
    <div className="grid gap-4">
      {/* Offered under every role field; any other wording is fine too. */}
      <datalist id="guest-roles">
        {roles.map((role) => <option key={role} value={role} />)}
      </datalist>
      <p className="max-w-prose font-display''')

pub = "src/lib/public.ts"
sub(pub, "  plus_one_limit: number;\n  reply:", "  plus_one_limit: number;\n  special_role: string | null;\n  reply:")
sub(pub, '.select("id, name, plus_one_limit, replies', '.select("id, name, plus_one_limit, special_role, replies')
sub(pub, "    plus_one_limit: data.plus_one_limit,\n", "    plus_one_limit: data.plus_one_limit,\n    special_role: data.special_role,\n")

p = "src/components/Poster.tsx"
sub(p, "  greeting,\n  teaser", "  greeting,\n  role,\n  teaser")
sub(p, "  greeting?: string;\n", "  greeting?: string;\n  /** This guest's task at the event. */\n  role?: string | null;\n")
sub(p, '{greeting && <p className="text-xl font-bold">{greeting}</p>}', '{greeting && <p className="text-xl font-bold">{greeting}</p>}\n        {role && <p className="role">Your role: {role}</p>}')
sub("src/app/[slug]/[code]/page.tsx", "greeting={`Hi ${guest.name}, save the date.`}", "greeting={`Hi ${guest.name}, save the date.`}\n          role={guest.special_role}")

c = "src/app/globals.css"
sub(c, "  /* A flat printed band along the top", '''  .role {
    justify-self: start;
    max-width: 100%;
    border: 2px solid currentColor;
    border-radius: var(--radius-pill);
    padding: 0.25rem 1rem;
    font-weight: 700;
    overflow-wrap: anywhere;
  }
  [data-layout="center"] .role,
  [data-layout="frame"] .role,
  [data-layout="arch"] .role,
  [data-layout="ticket"] .role {
    justify-self: center;
  }
  /* A flat printed band along the top''')

sub("tests/db.test.mjs", "  // Guest 2 has a limit", '''  await db.exec("update guests set special_role = 'Ring bearer' where name = 'Sample Guest 4'");
  await refused("update guests set special_role = repeat('a', 61)");

  // Guest 2 has a limit''')
sub("tests/format.test.ts", '{ name: "Cruz, Ana", email: "ana@x.ph", plus_one_limit: 2 }', '{ name: "Cruz, Ana", email: "ana@x.ph", plus_one_limit: 2, special_role: null }')
sub("tests/format.test.ts", '{ name: "Dee", email: null, plus_one_limit: 1 });', '{ name: "Dee", email: null, plus_one_limit: 1, special_role: null });\n  assert.equal(readGuestCsv("Eve,,1,Ring bearer")[0].guest?.special_role, "Ring bearer");\n  assert.ok(readGuestCsv(`Eve,,1,${"a".repeat(61)}`)[0].error);')

sub("DESIGN.md", "### Decoration Photos", "### Special Role\\nOptional, per guest. On the invitation and in the email it reads \\\"Your role: ...\\\" in an outlined pill under the greeting. Suggestions follow the theme's occasion; any wording is allowed.\\n\\n### Decoration Photos")
