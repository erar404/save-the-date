/** Pure helpers. No server or browser dependencies, so they can be tested directly. */

export const RESERVED_SLUGS = ["admin", "events", "signin", "signout", "auth", "api", "dev", "request"];

export function slugify(name: string) {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50)
    .replace(/-+$/, "");
}

export function slugError(slug: string) {
  if (slug.length < 3 || slug.length > 50 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))
    return "Use 3 to 50 lowercase letters, numbers and single hyphens.";
  if (RESERVED_SLUGS.includes(slug)) return "That address is taken. Try another.";
  return null;
}

export function normalizeEmail(value: string) {
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/.test(email) ? email : null;
}

export function isDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().startsWith(value);
}

/** Today's date in Asia/Manila as YYYY-MM-DD. */
export function manilaToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(now);
}

export function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-PH", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

export function formatTime(time: string) {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

type CalendarEvent = { name: string; event_date: string; event_time: string | null; venue: string | null };

/** Start and end stamps. Manila has no daylight saving, so UTC is always 8 hours behind. */
function calendarRange({ event_date, event_time }: CalendarEvent) {
  const compact = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
  if (!event_time) {
    const next = new Date(`${event_date}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    return { allDay: true, start: event_date.replaceAll("-", ""), end: compact(next).slice(0, 8) };
  }
  const start = new Date(`${event_date}T${event_time.slice(0, 5)}:00+08:00`);
  return { allDay: false, start: compact(start), end: compact(new Date(start.getTime() + 3 * 3600_000)) };
}

export function googleCalendarUrl(event: CalendarEvent, url: string) {
  const { start, end } = calendarRange(event);
  const query = new URLSearchParams({
    action: "TEMPLATE", text: event.name, dates: `${start}/${end}`, details: url, location: event.venue ?? "",
  });
  return `https://calendar.google.com/calendar/render?${query}`;
}

export function icsFile(event: CalendarEvent, uid: string, url: string, now = new Date()) {
  const { allDay, start, end } = calendarRange(event);
  const text = (v: string) => v.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
  const kind = allDay ? ";VALUE=DATE" : "";
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ERAR404//Save the Date//EN", "BEGIN:VEVENT",
    `UID:${uid}@save-the-date`,
    `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d{3}/g, "")}`,
    `DTSTART${kind}:${start}`, `DTEND${kind}:${end}`,
    `SUMMARY:${text(event.name)}`,
    ...(event.venue ? [`LOCATION:${text(event.venue)}`] : []),
    `DESCRIPTION:${text(url)}`,
    "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
}

export function parseCsv(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const text = input.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  row.push(cell);
  rows.push(row);
  return rows.filter((r) => r.some((v) => v.trim() !== ""));
}

/** Quotes every cell and stops spreadsheet formulas from running. */
export function toCsv(rows: (string | number)[][]) {
  const cell = (value: string | number) => {
    let text = String(value);
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  return "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}

export type ImportedGuest = { name: string; email: string | null; plus_one_limit: number; special_role: string | null };
export type ImportRow = { line: number; guest?: ImportedGuest; error?: string };

/** Columns: name, email, plus-ones, role. A header row is optional. */
export function readGuestCsv(input: string): ImportRow[] {
  const rows = parseCsv(input);
  const start = rows[0]?.[0]?.trim().toLowerCase() === "name" ? 1 : 0;
  return rows.slice(start).map((r, i) => {
    const line = i + start + 1;
    const name = (r[0] ?? "").trim();
    const rawEmail = (r[1] ?? "").trim();
    const rawLimit = (r[2] ?? "").trim();
    const role = (r[3] ?? "").trim();
    const email = rawEmail ? normalizeEmail(rawEmail) : null;
    const limit = rawLimit === "" ? 1 : Number(rawLimit);
    if (!name || name.length > 120) return { line, error: "Name is missing or longer than 120 characters." };
    if (rawEmail && !email) return { line, error: `"${rawEmail}" is not an email address.` };
    if (!Number.isInteger(limit) || limit < 0 || limit > 10)
      return { line, error: "Plus-ones must be a whole number from 0 to 10." };
    if (role.length > 60) return { line, error: "Role is longer than 60 characters." };
    return { line, guest: { name, email, plus_one_limit: limit, special_role: role || null } };
  });
}

/** Why a send failed: the provider's sending limit, this one address, or the mail server itself. */
export function mailFailure(error: unknown): "limit" | "recipient" | "server" {
  const { code, response } = (error ?? {}) as { code?: string; response?: string };
  if (/sending limit|rate limit|daily[^.]*(limit|quota)|too many (messages|emails|recipients|login)|\b[45]\.[47]\.[05]\b.*(limit|try again later)|5\.4\.5/i.test(response ?? ""))
    return "limit";
  return code === "EENVELOPE" ? "recipient" : "server";
}
