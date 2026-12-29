# Save the Date

Invitations and replies, by ERAR404.

Requires Node.js 22 or later. `npm run` scripts use the Node 24 installed with the project.

The database is the `save_the_date` schema in a Supabase project shared with another app.

```bash
npm install
cp .env.example .env.local   # then fill it in
npm run dev
```

`npm test` checks the helpers and runs the database rules in an in-memory Postgres.

Sign-in needs the `SMTP_` settings. The first web admin is `FIRST_WEB_ADMIN_EMAIL`: enter it at `/signin` while no web admin exists.

The design check page is at `/dev/styleguide` (development only).

See `PRODUCT.md`, `DESIGN.md` and `docs/`.
