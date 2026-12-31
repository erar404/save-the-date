---
name: Save the Date, by ERAR404
description: Indie gig-poster invitations with a calm organizer desk behind them
colors:
  plum-ink: "#24122e"
  soft-plum: "#5b4a66"
  paper: "#f7f5fa"
  mist: "#ebe7f1"
  edge: "#7d6e88"
  marigold: "#ffb81f"
  cobalt: "#2f3fc4"
  tomato: "#c2331f"
  success: "#1f6b45"
  error: "#a8231a"
typography:
  display:
    fontFamily: "Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "clamp(3rem, 14vw, 7.5rem)"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1.1
  title:
    fontFamily: "Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 700
    lineHeight: 1.3
rounded:
  sm: "4px"
  md: "10px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "32px"
  xl: "64px"
components:
  button-primary:
    backgroundColor: "{colors.plum-ink}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "16px 32px"
    height: "52px"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.plum-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "12px 24px"
    height: "48px"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.plum-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "12px 16px"
    height: "48px"
  ticket-stub:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.plum-ink}"
    rounded: "{rounded.md}"
    padding: "24px"
---

<!-- SEED: proposed values, not yet built. Re-run /impeccable document once there's code to capture the real tokens and components. -->

# Design System: Save the Date, by ERAR404

## 1. Overview

**Creative North Star: "The Gig Poster and the Ticket Stub"**

Every event is a small show with its own screen-printed poster. The guest sees one loud ink filling the screen, the event name set huge, and a ticket stub to claim. It should feel made by a person for a particular night, warm, festive and personal, not issued by a platform.

The organizer side is the desk where the posters get made. It uses the same type and the same ink, on a quiet surface, so admins can work quickly. Guest pages are `brand`; admin screens are `product`.

The physical scene: a guest taps a link in a group chat, on a phone, often in the evening, and wants to know what, when, and whether to say yes. Design for that phone first.

This system rejects the **corporate form tool** (the reply must not read like a survey) and the **generic SaaS dashboard** (no rows of metric cards, identical card grids or decorative gradients).

**Key Characteristics:**
- One ink per event, covering the whole invitation
- Oversized, left-aligned event names that wrap like poster lettering
- The reply as a ticket stub, one extra stub per plus-one
- Flat printed surfaces, perforations instead of shadows
- A small "made by ERAR404" signature at the foot of every page

## 2. Colors

Saturated printing inks on the guest side, a restrained plum-tinted neutral set on the organizer side.

### Primary
- **Plum Ink** (`plum-ink`): all text, primary buttons and the admin accent. It stands in for black everywhere.

### Secondary: the event inks
Organizers pick one per event, shown to them as the theme. Each comes with its text colour fixed, and the four newer ones add a flat printed trim.
- **Forest** (#1d5a43): Paper text, checker trim.
- **Night** (`plum-ink`): Paper text, dot trim.
- **Blush** (#ffc4d2): Plum Ink text, stripe trim.
- **Sky** (#bfe2f7): Plum Ink text, scallop trim.
- **Marigold** (`marigold`): the default. Plum Ink text (10.1:1).
- **Cobalt** (`cobalt`): Paper text (7.4:1).
- **Tomato** (`tomato`): Paper text (5.1:1).

### Neutral
- **Paper** (`paper`): stub and admin surface, and text on dark inks.
- **Mist** (`mist`): admin sidebar, table header and selected rows.
- **Soft Plum** (`soft-plum`): secondary text on Paper or Mist only.
- **Edge** (`edge`): input borders and dividers.

`success` and `error` are for reply status and form messages, always with words or an icon, never colour alone.

### Named Rules
**The One Ink Rule.** An invitation uses one event ink plus Plum Ink and Paper. Two event inks on one page is forbidden.

**The Readable Palette Rule.** Organizers may keep a design's colours, take a ready-made palette or pick background, text and accent themselves (`src/lib/palette.ts`). A text colour under 4.5:1 is darkened or lightened until it passes.

**The Quiet Desk Rule.** On admin screens the event ink appears only as a small swatch identifying the event.

## 3. Typography

**Display Font:** Bricolage Grotesque (with system-ui)
**Body Font:** Atkinson Hyperlegible Next (with system-ui)

**Character:** The display face has uneven, hand-cut energy, like poster lettering. The body face was drawn for legibility and keeps details clear for every guest.

### Hierarchy
- **Display** (800, fluid 3rem to 7.5rem, 0.95): the event name on an invitation. Once per page.
- **Headline** (700, 2rem, 1.1): the date on invitations, page titles in admin.
- **Title** (700, 1.375rem, 1.25): section and stub headings.
- **Body** (400, 1.0625rem, 1.55): details and messages, at most 65ch.
- **Label** (700, 0.9375rem, 1.3): buttons, field labels, table headings. Sentence case.

### Named Rules
**The Poster Voice Rule.** Display type belongs to the event name. It never appears in admin screens, buttons or data.

**The Long Name Rule.** Event names wrap and step down in size. They are never truncated or allowed to overflow.

### Organizer lettering
The event name and date can use Gig poster (Bricolage Grotesque, default), Storybook serif (Young Serif), Tall headline (Anton) or Soft and round (Fredoka). Premade themes also use Flowing script (Great Vibes), Fine serif (Bodoni Moda), Art deco (Italiana), Party swash (Shrikhand), Heavy slab (Alfa Slab One) and Wide modern (Unbounded). These also set the time and venue line.

The rest of the invitation (greeting, message, attire, section text and headings, reply card) has its own choice: Clear sans (Atkinson Hyperlegible Next, default), Book serif (Literata), Classic serif (EB Garamond), Soft rounded (Nunito), Slim and elegant (Josefin Sans), Typewriter (Courier Prime) and Neat handwriting (Patrick Hand). Organizer screens always stay in Atkinson.

### Occasion themes
Twenty-five premade themes, five each for weddings, birthdays, anniversaries, outings and corporate events, defined in `src/lib/themes.ts`. Each has its own paired colours (text meets 4.5:1), flat hand-drawn artwork, lettering and one of six layouts (poster, centred, frame, arch, band, ticket). The artwork is shapes only, so the same drawing serves the page and the email. Floral, deco and script ornament is allowed inside these themes; the plain colour themes stay as before.

## 4. Elevation

The system is flat, like ink on card. Depth comes from the contrast between the event ink and the Paper stub, and from perforated tear lines. There are no shadows at rest. Only overlays that float above content (menus, dialogs) get a soft one.

On organizer screens motion is responsive, not choreographed: 150 to 250ms with an ease-out curve, for screens settling in and for state changes. Waiting is always shown, with words: a ticket stub and placeholder shapes while a screen loads, a ring on the button or link at work, and a pulse where a photo, map or video has not arrived. The invitation is the exception: each design has its own entrance for its artwork and name (`src/app/motion.css`), playing once and finishing within 5 seconds, replayable by tapping the artwork. Sections further down settle in as they are scrolled to. The stub is still stamped when a reply is sent. After the entrance, small parts of each design idle (`src/app/idle.css`): leaves sway, balloons bob, flames flicker, the role tag nods, attire dots bob. Names and dates never move. Guests can stop it with Pause animations. With reduced motion, everything is simply there.

### Named Rules
**The Printed Flat Rule.** No gradients, glass or glow. If a surface needs separating, change its ink or add a perforation.

## 5. Components

Chunky, tappable and plain-spoken. These are proposals until built.

### Buttons
- **Shape:** full pill (999px), at least 48px tall.
- **Primary:** Plum Ink with Paper text. On a Cobalt or Tomato page it sits on the Paper stub.
- **Secondary:** Paper with Plum Ink text and a 2px Plum Ink border.
- **States:** a 3px focus ring offset from the button, a slight press on active, a text change while sending.

### Inputs / Fields
- **Style:** Paper fill, 1px Edge border, 4px corners, label always visible above.
- **Focus:** border becomes 2px Plum Ink.
- **Error:** `error` border with a sentence saying how to fix it.

### Ticket Stub (signature component)
The reply, attached to the invitation by a perforated line.
- Asks "Can you make it?" with two large choices: "I'm in" and "Can't make it".
- "I'm in" reveals plus-ones. Each one tears off as an extra stub with a name field, up to the limit set for that guest.
- After sending, the stub is stamped with the answer and offers "Add to calendar" and "Change my reply".

### Event Poster (signature component)
Full-bleed event ink, huge event name, date, venue and the host's message. An optional photo is printed as its own block, never behind text. The stub must be reachable without hunting: a button on the first screen jumps to it.

### Tear-off Stub (home page only)
The tool's front door: a stub on a perforated line that bends and tears tooth by tooth when pulled, then falls away to show how it works. A button does the same without dragging. With reduced motion it swaps at once; without JavaScript the text is simply shown.

### Page Sections
Optional blocks an organizer places anywhere on the invitation: above the headline, between its parts, or below the reply card. They are moved by dragging in a page outline, or with arrow buttons.

- **Text** is formatted with headings, lists, quotes, bold, italic, size, lettering, alignment, colour and links. A chosen colour is always adjusted until it reads on its background. Stored as plain data, never HTML.
- **Picture slider** moves on every five seconds. It holds still on hover, keyboard focus, Pause, or reduced motion.
- **Video or music** is a YouTube player. Nothing plays until the guest presses play.

Each block has a layout design (the ones suited to the event's occasion are offered first, and a new block starts in one of them) drawn from the invitation's own two colours. Pictures can be cut to a shape; a video player is only framed, never cut or covered.

### Attire
Optional. A dress code line and up to six colours, each shown as a round swatch with who wears it and the colour's name, so nothing depends on seeing colour.

### Venue Map
Optional. The organizer searches Google Maps and can rename the venue; guests see an embedded map with an "Open in Google Maps" link below the details. The map is Google's and is not restyled.

### Special Role
Optional, per guest. On the invitation and in the email it reads "Your role: ..." in an outlined pill under the greeting. Suggestions follow the theme's occasion; any wording is allowed.

### Decoration Photos
Up to six snapshots with a Paper border, set slightly askew below the details. Never behind text, and left out of screen readers.

### Seating
Organizers add tables, then either let the app seat everyone who said yes (keeping each party together) or pick every seat themselves. An optional floor view draws each table from above with its chairs; initials mark taken ones. Every move can also be made from the list below it, so the drawing is never the only way. Guests don't see the plan.

### Organizer Guest List
A list, not a metrics dashboard. One plain sentence summarises it ("42 coming, including 11 plus-ones. 18 haven't replied."), followed by a table with reply filters. On phones each row stacks.

### Organizer Controls
Numbers have a minus and a plus button. Common answers (roles, reply-by dates, email placeholders) are tappable chips, and anything else can still be typed. File boxes are large dashed drop areas. An address box shows the site's name joined to the part being typed.

### Sign-in Pass
The page a sign-in link opens shows an admit-one ticket holding the Sign in button. It drops in, loosens when the button is reached for, tears off while signing in, and turns grey with an Expired stamp when the link is spent, offering a new one.

### Finding the Way
The event header lists what is left before guests have their links and marks the next step; it goes once everything is done. Long forms have a jump bar at the top and keep Save pinned at the bottom.

### Screen Layout
Organizer screens share one centred column (72rem) that the top bar and footer line up with. An event's header is the name and guest page links on one line, a one-line checklist, then one row of tabs that slides sideways on phones and stays at the top on larger screens. Editors put the work on the left and what it affects on the right (preview, outline, people); on phones these stack. Single-message screens share one narrow centred column.

Page section editors show unsaved choices in the preview at once and mark the section "Not saved". Sections and the page outline can be minimized. On phones, Edit and Preview are two views.

### Brand and home page
The mark is a marigold admit-one ticket with a heart, tipped slightly, on a plum square (`src/app/icon.svg`), with "Save the Date" in Bricolage Grotesque beside it (`Logo`). The home page is a live invitation: as each capability is described, the real invitation component changes beside the words, and the page takes its colours, opening out from the invitation. Behind it, paper tickets and confetti drift on a canvas. Pause motion stops all of it; reduced motion shows it still.

### Invitation ornaments
Each theme has two small drawn pieces and a ground (`src/lib/trimmings.ts`) that run down both sides and along the foot of the invitation. They live in the side padding and never sit behind text. A new theme needs its own entry.

### Phones
Below 640px the main action of a form fills the width. Below 768px the event tabs are a four-column grid so all eight show, the guest list becomes two-column records, and Edit and Preview split the width.

### Navigation
Admin only: a simple top bar with the event switcher, then tabs for Invitation, Guests and Admins. Invitations have no navigation.

### Colophon
"made by ERAR404" in small label type at the foot of every page, in the page's text colour.

## 6. Do's and Don'ts

### Do:
- **Do** design the invitation for a phone first, left-aligned.
- **Do** write like a host: "Can you make it?", "Who are you bringing?".
- **Do** meet WCAG 2.1 AA, with keyboard access and reduced-motion support.
- **Do** keep tap targets at 48px or more.

### Don't:
- **Don't** build a **corporate form tool**: no survey-style stacks of numbered fields.
- **Don't** build a **generic SaaS dashboard**: no rows of metric cards, identical card grids or decorative gradients.
- **Don't** use script fonts or ornament outside the premade occasion themes; never in admin screens or body text.
- **Don't** fake the indie look with torn-tape stickers, scribbles or heavy grain textures.
- **Don't** let organizers set fonts, or colours that are used unchecked: custom colours always pass through the readability rule.
- **Don't** use coloured side stripes, gradient text or emoji as icons.
