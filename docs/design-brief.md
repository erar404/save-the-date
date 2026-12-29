# Design brief: invitation, reply, web admin, event admin

Status: **confirmed**. Visual rules live in `DESIGN.md`, product rules in `PRODUCT.md`.

## 1. Summary

A working save-the-date app. Web admins create events and appoint event admins. Event admins customize the invitation, manage a guest list of typically 50 to 300, and share personal links. Guests open their link and reply, with plus-ones.

## 2. Primary action per screen

| Screen | Who | Primary action |
|---|---|---|
| Invitation and reply | Guest | Say yes or no, and name plus-ones |
| Web admin | Web admin | Create an event and appoint its admins |
| Event admin | Event admin | See who is coming, and get links to the people who haven't replied |

## 3. Design direction

- **Guest page:** drenched in the event's ink (marigold, cobalt or tomato).
- **Admin screens:** restrained. Paper and plum ink, the event ink only as a swatch.
- **Theme:** light. Guests read on a phone from a group chat, often at night; admins work at a laptop or check replies on a phone.
- **References:** screen-printed gig posters, tear-off ticket stubs, and a host's guest list in a notebook.
- **Visual probes:** skipped for now because `DESIGN.md` already sets the direction. They can be generated in Stitch on request.

## 4. Scope

Production-ready working app, all four screen areas, with Supabase for the database, magic-link sign-in and photo storage. Built step by step from `build-plan.md`.

## 5. Screens and layout

### Event addresses

Each event has a custom address chosen by its admins, such as `save-the-date.(site)/ana-and-ben`.

| Address | Shows |
|---|---|
| `/ana-and-ben` | The poster with event name, date and photo. No reply; it asks guests to open their personal link. |
| `/ana-and-ben/k7m2qx9d` | The full invitation and reply for one guest |

The guest code on the end is what stops someone replying as another person.

- 3 to 50 characters: lowercase letters, numbers and single hyphens.
- Unique, checked while typing. App paths such as `admin`, `events`, `signin`, `auth` and `api` are reserved.
- Set by the web admin when creating the event; event admins can change it.
- After a change, old addresses redirect and can't be reused by another event.

### Invitation and reply: `/[slug]/[code]`
One page, one column, left-aligned, phone first.
1. Greeting with the guest's name.
2. Event name at poster size, then date, then time and venue.
3. A "Reply" button on the first screen that jumps to the stub.
4. Host message, then the optional photo as its own block.
5. Perforation, then the ticket stub: "Can you make it?"
6. "made by ERAR404".

On wide screens the poster sits left and the stub stays in view on the right.

### Sign-in: `/signin`
One email field. After sending: "Check your email". The emailed link opens a page with a "Sign in" button, so that mail scanners can't use up the link by opening it.

### Web admin: `/admin`
- **Events:** a list with name, date, admins and reply summary. "New event" asks for name, custom address, date and first admin only.
- **Event row:** appoint or remove event admins, archive, delete.
- **Web admins:** add or remove by email. The last one can't be removed.

### Event admin: `/events` and `/events/[id]`
`/events` lists the events you run; with only one, it opens directly.

| Tab | Layout |
|---|---|
| **Guests** (default) | One summary sentence, search, filters (All, Coming, Not coming, No reply), then the list. Rows show name, reply, plus-ones and "Copy link". |
| **Invitation** | Fields on the left, live phone preview on the right. On a phone, "Edit" and "Preview" toggle. |
| **Admins** | Who can manage this event. Event admins can view; web admins can change. |

## 6. Key states

| Area | States |
|---|---|
| Invitation | Not replied, coming, not coming, changing a reply, reply deadline passed (read-only), event passed, event cancelled, link invalid or revoked, draft not yet published |
| Reply | Sending, saved (stamp), failed to save with entries kept and a retry, plus-one limit reached, limit of zero (no plus-one control) |
| Sign-in | Sent, link expired, link already used, email not invited, sending failed |
| Guest list | No guests yet (add one or import), no search results, loading, import preview with row errors, duplicate names or emails |
| Editor | Unsaved changes, saving, saved, save failed, photo too large or wrong type |
| Web admin | No events yet, delete confirmation, removing the last admin of an event |

## 7. Interaction rules

- "I'm in" reveals the plus-one control. Each added plus-one is a stub with an optional name.
- "Can't make it" sends with one more tap and offers an optional short message.
- Guests can change their reply until the reply-by date.
- Publishing is explicit. Guest links show nothing about the event while it is a draft.
- Removing a guest or regenerating a link asks for confirmation in the row, not in a dialog.
- Deleting an event requires typing its name.

## 8. Content

### Event fields
| Field | Rule |
|---|---|
| Name | Required, up to 80 characters |
| Address | Required, suggested from the name, rules above |
| Date | Required |
| Time, venue | Optional; shows "Details to follow" |
| Host message | Optional, up to 400 characters |
| Photo | Optional, one image with a short description for screen readers |
| Ink | Marigold, cobalt or tomato |
| Reply-by date | Optional |

Times use Asia/Manila.

### Guest fields
Name (required), email (optional), plus-one limit (0 to 10, default 1).

### Key copy
- "Hi {name}, save the date."
- "Can you make it?" / "I'm in" / "Can't make it"
- "Who are you bringing?"
- "You're on the list. See you there." / "Thanks for letting us know."
- "Replies closed on {date}. Contact your host to make a change."
- "This link doesn't work anymore. Ask your host for a new one."
- "No guests yet. Add someone, or import a list."
- "That address is taken. Try another."
- "To reply, open the personal link your host sent you."

## 9. Privacy

Guest names, emails and replies are personal data. Collect nothing else, keep invitation pages out of search engines, and delete them with the event. A forwarded link lets its holder reply as that guest; the admin can regenerate it.

## 10. Implementation references

impeccable `interaction-design.md`, `responsive-design.md`, `motion-design.md`, `ux-writing.md`, then `harden` and `audit` before release.
