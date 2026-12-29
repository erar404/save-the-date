/**
 * The invitation email. Pure, so the editor can preview exactly what is sent. Tables and inline
 * styles because mail clients support little else.
 */

export const DEFAULT_SUBJECT = "You're invited: {event}";
export const DEFAULT_MESSAGE = "You're invited to {event}. We'd love to have you there.";

/** Swaps {guest}, {event} and {role} for the real words. Someone with no special role is a "guest". */
export const fill = (template: string, guest: string, event: string, role?: string | null) =>
  template.replace(/\{(guest|event|role)\}/g, (_, key) => (key === "guest" ? guest : key === "event" ? event : role || "guest"));

const escape = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export type InviteEmail = {
  guest: string;
  /** The guest's task at the event, if they have one. */
  role?: string | null;
  event: string;
  /** Already formatted: the date, then time and venue if there are any. */
  date: string;
  details: string;
  subject: string | null;
  message: string | null;
  link: string;
  colours: { bg: string; fg: string };
  headingFont: string;
  /** Picture address for the artwork band, or null to leave it out. */
  art: string | null;
};

export function inviteEmail(input: InviteEmail) {
  const { guest, role, event, date, details, link, colours, headingFont, art } = input;
  const subject = fill(input.subject || DEFAULT_SUBJECT, guest, event, role).replace(/[\r\n]+/g, " ");
  const message = fill(input.message || DEFAULT_MESSAGE, guest, event, role);
  const private_ = "This link is just for you, so please don't forward it.";
  const body = "font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.55;";

  const text = [`Hi ${guest},`, ...(role ? [`Your role: ${role}`] : []), message, [event, date, details].filter(Boolean).join("\n"), `See the invitation and reply here:\n${link}`, private_].join("\n\n");

  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(subject)}</title></head>
<body style="margin:0;padding:0;background:#f7f5fa;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f5fa;"><tr><td align="center" style="padding:16px 8px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${colours.bg};color:${colours.fg};border-radius:10px;overflow:hidden;">
${art ? `<tr><td style="padding:0;"><img src="${escape(art)}" width="600" alt="" style="display:block;width:100%;height:auto;border:0;"></td></tr>` : ""}
<tr><td style="padding:28px 28px 8px;${body}color:${colours.fg};">
<p style="margin:0 0 8px;font-weight:bold;">Hi ${escape(guest)},</p>
${role ? `<p style="margin:0 0 14px;"><span style="display:inline-block;border:2px solid ${colours.fg};border-radius:999px;padding:4px 14px;font-weight:bold;">Your role: ${escape(role)}</span></p>` : ""}
<h1 style="margin:0;font-family:${headingFont};font-size:38px;line-height:1.1;color:${colours.fg};">${escape(event)}</h1>
<p style="margin:14px 0 0;font-family:${headingFont};font-size:22px;">${escape(date)}</p>
${details ? `<p style="margin:2px 0 0;">${escape(details)}</p>` : ""}
<p style="margin:20px 0 0;white-space:pre-line;">${escape(message).replace(/\n/g, "<br>")}</p>
</td></tr>
<tr><td style="padding:20px 28px 28px;${body}">
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:${colours.fg};border-radius:999px;">
<a href="${escape(link)}" style="display:inline-block;padding:14px 28px;${body}font-weight:bold;color:${colours.bg};text-decoration:none;">See the invitation and reply</a>
</td></tr></table>
<p style="margin:20px 0 0;font-size:13px;color:${colours.fg};">${private_}<br><a href="${escape(link)}" style="color:${colours.fg};word-break:break-all;">${escape(link)}</a></p>
</td></tr>
</table>
</td></tr></table>
</body></html>`;

  return { subject, text, html };
}
