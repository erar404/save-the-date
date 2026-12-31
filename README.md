<div align="center">
  <img src="src/app/icon.svg" width="96" height="96" alt="Save the Date logo: an admit-one ticket with a heart" />
  <h1>Save the Date</h1>
  <p><strong>Invitations that feel like receiving a real one, with the replies counted for you.</strong></p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-16.5.3-24122e?logo=nextdotjs&logoColor=white" alt="Next.js 16.5.3" />
    <img src="https://img.shields.io/badge/React-19.3-2f3fc4?logo=react&logoColor=white" alt="React 19.3" />
    <img src="https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white" alt="TypeScript 5" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-4.3-06b6d4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4.3" />
    <img src="https://img.shields.io/badge/Supabase-Postgres-1d5a43?logo=supabase&logoColor=white" alt="Supabase Postgres" />
    <img src="https://img.shields.io/badge/Deployed_on-Vercel-000?logo=vercel&logoColor=white" alt="Deployed on Vercel" />
    <img src="https://img.shields.io/badge/Node-%E2%89%A5_22-5fa04e?logo=nodedotjs&logoColor=white" alt="Node 22 or later" />
  </p>

  <p><a href="https://save-the-date-erar.vercel.app"><strong>save-the-date-erar.vercel.app</strong></a></p>
</div>

---

## 🎟️ What is this?

A reusable save-the-date and event organizing app by **ERAR404**. Every event gets its own invitation page at a readable address such as `/ana-and-ben`, each guest gets a personal link, and organizers see at a glance who is coming and how many.

```diff
+ Personal invitations   →  each guest's own link, by email or copied by hand
+ Replies with plus-ones →  companions are named, limits and deadlines enforced on the server
+ 25 occasion themes     →  plus colours, lettering, photos and page sections
+ Public page sign-ups   →  strangers ask to join, organizers approve
+ Table seating          →  seat everyone who said yes, or pick every chair yourself
- No passwords           →  organizers and admins sign in with an emailed link
```

## 🏗️ Architecture

```mermaid
flowchart TD
    Browser["🌐 Guest, organizer or web admin"]

    subgraph App["Next.js app on Vercel"]
        Proxy["proxy.ts<br/>session refresh"]
        Guest["Guest pages<br/>/[slug] and /[slug]/[code]"]
        Desk["Organizer screens<br/>/events"]
        Admin["Web admin screens<br/>/admin"]
        Actions["Server Actions<br/>and route handlers"]
    end

    subgraph Supabase["Supabase (shared project)"]
        Auth["Auth<br/>magic links"]
        DB[("Postgres<br/>save_the_date schema + RLS")]
        Storage[("Private photo bucket")]
    end

    subgraph Other["Other services"]
        SMTP["SMTP server"]
        Google["Google Maps and YouTube"]
    end

    Browser -->|"page requests"| Proxy
    Proxy --> Desk
    Proxy --> Admin
    Browser -->|"opens invitation"| Guest
    Guest --> Actions
    Desk --> Actions
    Admin --> Actions
    Actions -->|"sign-in"| Auth
    Actions -->|"read and write"| DB
    Actions -->|"photos"| Storage
    Actions -->|"invitations and notices"| SMTP
    Actions -->|"video search"| Google
    Browser -->|"maps and players"| Google
```

Signed-in organizers reach the database through a client that obeys row level security. Guests have no direct table access: the server checks their link code, then uses the secret key, which never reaches the browser.

## ✨ Features

### 💌 Invitations and replies

Guests open a personal link, see the invitation in the organizer's design and answer "I'm in" or "Can't make it". They can name their companions, change their reply until the deadline and add the date to their calendar.

| Part | What it does |
|---|---|
| Personal link | `/[slug]/[code]`, one per guest, can be regenerated to disable the old one |
| Plus-ones | Named companions, up to the limit set for each guest |
| Special role | Optional per guest, shown on the invitation and email |
| Calendar | `.ics` download |
| Changed address | An old event address redirects to the new one |

### 🎨 Invitation design

Organizers customize the page without design or developer help. There are five themes each for weddings, birthdays, anniversaries, outings and corporate events, as well as plain colour themes. Text colours that would be unreadable are adjusted automatically.

| Part | What it does |
|---|---|
| Colours and lettering | Ready-made or custom palette, separate fonts for the name and the rest |
| Photos | A main photo and up to six decoration snapshots |
| Venue map | Google Maps search with a custom venue name |
| Dress code | A line of text and colour swatches |
| Page sections | Formatted text, picture slider, YouTube video or music, placed by drag and drop |
| Motion | Each theme has its own entrance and idle movement, with a Pause button and reduced-motion support |

### 📋 Guest list and email

A searchable table with reply filters and a one-sentence summary. Invitations are sent in batches and stop at a daily limit so the mail provider's quota isn't exceeded.

| Operation | What it does |
|---|---|
| Add, edit, remove | One guest at a time |
| CSV import | Preview before adding, bad rows reported |
| CSV export | Replies, companions and links, protected against spreadsheet formulas |
| Send invitations | Batches of 10, 400 a day by default (`SMTP_DAILY_LIMIT`) |
| Email wording | Custom subject and message per event |

### 🪑 Seating

Organizers add tables, then let the app seat everyone who said yes while keeping each party together, or choose every seat. A floor view draws each table with its chairs, and guests never see the plan.

### 🌍 Public page and sign-ups

The shareable address `/[slug]` shows only what the organizer switches on. By default that is the name, date and photo. With sign-ups on, visitors can ask to join, and nothing is emailed until an organizer approves them on the Approvals tab.

| Setting | Options |
|---|---|
| Also show | Photo, time, venue and map, message, dress code, extra photos, page sections |
| Welcome note | Optional short text |
| Sign-ups | Off by default, with a limit on companions |

### 🙋 Event requests

Anyone can ask to become an organizer from the home page. A web admin approves or declines the request, the requester is emailed the result, and an approval includes a link to get started.

### 🔑 Sign-in and roles

Sign-in is an emailed link that works once and lasts 15 minutes. The page it opens shows a backstage pass with the Sign in button, so mail scanners that open links can't use it up.

| Role | Can do |
|---|---|
| Web admin | Create, archive and delete events, appoint organizers and admins, review requests |
| Organizer | Manage only the events they are appointed to |
| Guest | View their invitation and reply, no account needed |

## 🗂️ Project structure

```
save-the-date/
├── src/
│   ├── app/
│   │   ├── [slug]/        # Public page and personal invitations
│   │   ├── admin/         # Web admin: events, admins, requests
│   │   ├── events/[id]/   # Organizer tabs: guests, invitation, email, sections, seating, approvals, public page
│   │   ├── request/       # Ask to organize an event
│   │   ├── signin/        # Email me a link
│   │   ├── auth/confirm/  # Where the emailed link lands
│   │   └── page.tsx       # Home page
│   ├── components/        # Invitation and shared UI
│   ├── lib/               # Themes, mail, auth, Supabase clients, validation
│   └── proxy.ts           # Keeps the session cookie fresh
├── supabase/
│   ├── migrations/        # Schema, row level security and photo bucket
│   └── seed.sql           # Sample data, development only
├── tests/                 # Helper and database rule tests
├── docs/                  # Build plan and design brief
├── PRODUCT.md             # Users, purpose and principles
└── DESIGN.md              # Visual system
```

## 🚀 Getting started

### Prerequisites

- **Node.js 22 or later.** `npm run` scripts use the Node 24 installed with the project.
- **A Supabase project.**
- **An SMTP account**, for example Gmail with an app password. Sign-in depends on it.
- **A Google API key** (optional), for venue maps and YouTube search.

### Local setup

1. Clone and install.

   ```bash
   git clone https://github.com/erar404/save-the-date.git
   cd save-the-date
   npm install
   ```

2. Prepare the database. Apply the files in `supabase/migrations/` in name order, then add `save_the_date` to the exposed schemas in the Supabase Data API settings.

3. Create your settings file and fill it in.

   ```bash
   cp .env.example .env.local
   ```

4. Run the app.

   ```bash
   npm run dev
   ```

5. Open `http://localhost:3000/signin` and enter the `FIRST_WEB_ADMIN_EMAIL` address. It becomes the web admin while no web admin exists.

> [!WARNING]
> The original Supabase project is shared with another app. Change only the `save_the_date` and `save_the_date_private` schemas and the `save-the-date-photos` bucket, and leave project-wide Auth settings alone. Run `supabase/seed.sql` only on a development database.

### Environment variables

<details>
<summary><strong>All variables</strong></summary>

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=              # Project URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=  # Publishable key, safe in the browser
SUPABASE_SECRET_KEY=                   # Server only. Never prefix with NEXT_PUBLIC_

# Email
SMTP_HOST=                             # e.g. smtp.gmail.com
SMTP_PORT=                             # e.g. 465
SMTP_USER=
SMTP_PASS=                             # For Gmail, an app password
SMTP_FROM=                             # Optional sender address, defaults to SMTP_USER
SMTP_DAILY_LIMIT=                      # Optional, guest emails per 24 hours, default 400

# Site
APP_URL=http://localhost:3000          # Used to build links in emails
FIRST_WEB_ADMIN_EMAIL=                 # Becomes the first web admin

# Optional: maps and YouTube search
NEXT_GOOGLE_API_KEY=                   # Browser-visible: restrict it by API and site address
```

For the Google key, enable the Maps JavaScript API, Places API (New), Maps Embed API and YouTube Data API v3.

</details>

### Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm test` | Helper tests, plus database rules in an in-memory Postgres |

In development, `/dev/styleguide` shows the colour themes and fonts.

## 📦 Deployment

The app runs on Vercel, and a push to `master` deploys to production.

```bash
npm run lint
npm test
npm run build
git push origin master
```

- Set every variable above in the Vercel project's environment variables, with `APP_URL` set to the live address. Secrets are never committed.
- Apply new migrations to the database before pushing code that needs them.
- Photos are limited to 3 MB each, and an upload request to 4 MB.

## 🔗 Related applications

<table>
  <tr><th>Service</th><th>Role</th></tr>
  <tr><td>Supabase</td><td>Database, sign-in links and photo storage</td></tr>
  <tr><td>SMTP provider</td><td>Sends sign-in links, invitations and review results</td></tr>
  <tr><td>Google Maps Platform</td><td>Venue search and embedded maps (optional)</td></tr>
  <tr><td>YouTube Data API</td><td>Video and music search for page sections (optional)</td></tr>
  <tr><td>Vercel</td><td>Hosting and deployment</td></tr>
  <tr><td>A second app in the same Supabase project</td><td>Shares the project and its Auth settings, not this app's data</td></tr>
  <tr><td><a href="https://erar-portfolio.vercel.app/">ERAR404 portfolio</a></td><td>The developer's site, linked from page footers</td></tr>
</table>

## 🧰 Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16.5.3 (App Router, Server Actions) |
| Language | TypeScript 5 |
| UI | React 19.3, Tailwind CSS 4.3 |
| Database | Supabase Postgres with row level security |
| Auth | Supabase Auth magic links, `@supabase/ssr` cookie sessions |
| Storage | Supabase Storage, images processed with `sharp` |
| Email | Nodemailer over SMTP |
| Testing | Node test runner, PGlite |
| Hosting | Vercel |

---

<div align="center">
  <sub>Made by <a href="https://erar-portfolio.vercel.app/">ERAR404</a> · © 2026 Save the Date</sub>
</div>
