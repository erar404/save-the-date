import "server-only";
import nodemailer from "nodemailer";
import type SMTPPool from "nodemailer/lib/smtp-pool";
import { requireEnv } from "./env";

export function assertMailConfigured() {
  for (const name of ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS"]) requireEnv(name);
}

/** One connection, so a batch can reuse it. Close it when done. */
export function mailTransport(pool = false) {
  assertMailConfigured();
  const port = Number(requireEnv("SMTP_PORT"));
  return nodemailer.createTransport({
    pool,
    maxConnections: 1,
    host: requireEnv("SMTP_HOST"),
    port,
    secure: port === 465,
    auth: { user: requireEnv("SMTP_USER"), pass: requireEnv("SMTP_PASS") },
  } as SMTPPool.Options); // typed as pool options; with pool false, each send opens its own connection
}

/** `from` is the event title, or "Save the Date" for mail that belongs to no single event. */
export async function sendMail(
  { from, to, subject, text, html, attachments }: {
    from: string;
    to: string;
    subject: string;
    text: string;
    html?: string;
    /** Pictures the HTML refers to by `cid:`. */
    attachments?: { filename: string; content: Buffer; cid: string }[];
  },
  transport = mailTransport(),
) {
  await transport.sendMail({
    // Name and address stay separate fields, so an event title cannot inject headers.
    from: { name: from.replace(/[\r\n]+/g, " "), address: process.env.SMTP_FROM || requireEnv("SMTP_USER") },
    to,
    subject: subject.replace(/[\r\n]+/g, " "),
    text,
    html,
    attachments,
  });
}
