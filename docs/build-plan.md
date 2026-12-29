# Build plan

Follow the steps in order. A step is finished only when every check passes. Screens are described in `design-brief.md`.

## Stack

- Next.js (App Router) with TypeScript, hosted on Vercel
- Supabase for the database (Postgres), sign-in (Auth) and event photos (Storage)
- Supabase Auth creates and verifies the magic links; the app sends them with Nodemailer
- All email uses SMTP settings from environment variables only, with nothing set in the Supabase dashboard

The Supabase MCP server is configured in `.mcp.json` for project `tmtydxacbfajdeybwvkb`. Schema changes are saved as migration files in `supabase/migrations/`, not only applied through MCP.

## Needed from you

| What | By step |
|---|---|
| A Gmail account with 2-Step Verification and an app password | 3 |
| The email address of the first web admin | 3 |
| Supabase MCP authenticated (`claude /mcp` in a regular terminal) | 1 |
| A Vercel account | 11 |

Put secrets in `.env.local` locally and in Vercel's environment variables when deployed. Email needs `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `SMTP_FROM` (for Gmail: `smtp.gmail.com`, port 465). `SMTP_FROM` is optional and is the sender address only; it defaults to `SMTP_USER`. The sender name is the event's title on event emails, and "Save the Date" on emails that belong to no single event, such as sign-in links. The name is passed to Nodemailer as a separate field, never pasted into the address string. `APP_URL` sets the site address used in links. Never commit them or paste them into chat.

Gmail limits how many messages an account can send per day (a few hundred for a personal account, more for Workspace). Sign-in links are well within it; check the current limit before relying on step 9.

## Steps

### 1. Foundation
Create the project and git repository, connect Supabase, turn the `DESIGN.md` tokens into CSS variables, load the two fonts, add `.env.example` with empty values.

- [x] The app runs locally
- [x] A test page shows all three inks and both fonts
- [x] `.env.local` is ignored by git

### 2. Data model
Applied to project `tmtydxacbfajdeybwvkb`, which is shared with another app, so everything is in the `save_the_date` and `save_the_date_private` schemas. Never change the other app's objects. Sample data is in `supabase/seed.sql`.

Tables: profiles (linked to Supabase Auth users, with web admin flag), events (with a unique slug), past_slugs, event_admins, guests (link token, plus-one limit), replies, plus_ones. Row level security is on for every table. Guests have no direct table access: the server checks their link token and uses the secret key, which never reaches the browser.
- [x] Migrations run on an empty database
- [x] Sample data: one event, 120 guests with mixed replies
- [x] Deleting an event removes its guests, replies and photo
- [x] The public key alone can't read any table
- [x] Supabase's security advisors report no problems for these schemas

### 3. Magic-link sign-in
Steps 3 to 9 are built. Sign-in was tested with a local mail catcher, not yet with real SMTP. Unticked checks below have not been verified.

The server checks the email is invited, generates the link with Supabase Auth, and sends it through the SMTP settings in the environment. The Auth settings are shared with the other app and are left unchanged: the app refuses uninvited emails itself and rejects links older than 15 minutes. It also has a confirm button on the landing page, sign-out, the app's own rate limit, first web admin from an environment variable.
- [x] An invited email receives a link and signs in
- [x] A used or expired link is refused
- [x] An uninvited email gets the same "check your email" reply and no message
- [x] Repeated requests are limited
- [x] Changing the SMTP variables changes the sender without code changes

### 4. Web admin
Events list, create with a custom address, archive, delete, appoint event admins, manage web admins.
- [x] A newly appointed event admin can sign in and sees only their events
- [x] An event admin is refused on `/admin`, checked on the server
- [x] The last web admin can't be removed
- [x] Taken, reserved or badly formed addresses are refused

### 5. Invitation page
The poster at `/[slug]` and `/[slug]/[code]`, all three inks, and the invalid, draft, cancelled and passed states.
- [x] Readable at 320px wide with an 80-character event name
- [x] Reply button visible on the first screen
- [x] Not indexed by search engines
- [x] `/[slug]` shows no time, venue, message or guest data
- [x] An old address redirects to the new one

### 6. Reply
The ticket stub, plus-ones, changing a reply, deadline, stamp animation.
- [x] The server enforces the plus-one limit and deadline
- [x] A failed send keeps what the guest typed
- [x] Works with keyboard only and with reduced motion
- [x] Sending twice doesn't create duplicates

### 7. Invitation editor
Fields, photo upload, live preview, publish and unpublish.
- [x] The preview uses the same component as the real page
- [x] Guest links stay blank until published
- [x] An event admin can't edit another event

### 8. Guest list
Add, edit, remove, CSV import with preview, search, filters, copy link, regenerate link, CSV export.
- [x] Summary numbers match the sample data
- [x] Importing 300 rows works and reports bad rows
- [x] A regenerated link disables the old one
- [x] Exported CSV opens in Excel with names intact and no formula injection

### 9. Calendar and sharing
`.ics` download and Google Calendar link. Optional: email a guest their link, one at a time or everyone not yet sent. Bulk sending goes in batches of 10, stops at `SMTP_DAILY_LIMIT` guest emails in 24 hours (default 400) or when the provider refuses, and resumes when the button is pressed again.
- [x] Events with and without a time show the correct date in Asia/Manila
- [x] If emailing is built, send failures are shown per guest
- [x] Guest emails show the event title as the sender name

### 10. Hardening
Run impeccable `harden`, `audit` and `polish`. Test the permission rules and reply rules automatically.
- [x] WCAG 2.1 AA on guest and admin screens (automated axe scan and keyboard reply test; no screen reader pass yet)
- [x] Permission and reply tests pass
- [ ] Checked on a real phone

### 11. Deploy
Preview deployment first, then production when you approve it.
- [x] Environment variables set in Vercel
- [ ] Sign-in and one full reply work on the live URL (https://save-the-date-erar.vercel.app)

Step 9's email option can be dropped without affecting the others.
