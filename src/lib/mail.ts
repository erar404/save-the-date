import "server-only";
import nodemailer from "nodemailer";
import { requireEnv } from "./env";

export function assertMailConfigured() {
  for (const name of ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS"]) requireEnv(name);
}

/** `from` is the event title, or "Save the Date" for mail that belongs to no single event. */
export async function sendMail({ from, to, subject, text }: { from: string; to: string; subject: string; text: string }) {
  assertMailConfigured();
  const port = Number(requireEnv("SMTP_PORT"));
  const transport = nodemailer.createTransport({
    host: requireEnv("SMTP_HOST"),
    port,
    secure: port === 465,
    auth: { user: requireEnv("SMTP_USER"), pass: requireEnv("SMTP_PASS") },
  });
  await transport.sendMail({
    // Name and address stay separate fields, so an event title cannot inject headers.
    from: { name: from.replace(/[\r\n]+/g, " "), address: process.env.SMTP_FROM || requireEnv("SMTP_USER") },
    to,
    subject: subject.replace(/[\r\n]+/g, " "),
    text,
  });
}
