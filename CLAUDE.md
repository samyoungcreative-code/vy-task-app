# Kept: rules for this repo

A Product Designer take-home for Healthtech-1. Kept is a task app for Vy, their only
in-house recruiter. Her problem is broken promises to candidates, so the list is ordered
by which promise breaks first.

## Layout
- `/app/` is the app: `index.html`, `tokens.css`, `styles.css`, `app.js`, `fonts/`.
- `/index.html` is the presentation page, on the portfolio's `assets/style.css` plus `assets/page.css`. It never shares a stylesheet with `/app/`.
- Cloudflare Pages deploys from `main`. Sam pushes from GitHub Desktop: commit, never push.
- `CLAUDE.md` and `ai-log.md` are kept files. Never delete them. Never edit the Sessions table in `ai-log.md`.

## Stack
- Vanilla HTML, CSS and JS. No frameworks, no build step, no UI kit, no npm.
- Icons are inline Lucide SVGs, stroke from `--ctl-stroke`.
- State is in localStorage under `kept.v2`. Seed times are relative to the moment of seeding.

## Styling
- Every value in `styles.css` comes from a token in `tokens.css`. No hardcoded values.
- Foundations come from the samyoungcreative.com portfolio and keep its names: `--paper`, `--ink`, `--mute`, `--rule`, `--sans`, `--mono`, `--r-sm` to `--r-xl`. Read that repo, never edit it.
- Fixed type scale (`--fs-*`), not the portfolio's fluid sizes.
- No hue. State is shown by contrast, weight and surface. The one exception is `--overdue`, used only for overdue and always next to a text label.
- Show each fact once, at the highest level where it is true (group headers carry shared context, rows carry what differs).
- Only P0 is shown, as a text tag after the title; priority otherwise only breaks ties in the sort. Time left is the primary signal.
- The first screen is what Vy works through: date and list. Manual add is secondary, a row-style panel behind "Add task". Demo controls live in a quiet top strip (aside "Demo controls"), outside main.
- Counts live in the group headings, one mono style for all. Empty groups are hidden. Groups sit on borderless `--paper` cards; rows are split by hairlines.

## Accessibility
- Real button, input, select and checkbox elements, each with a label.
- The whole flow works by keyboard, with a visible focus ring.
- Text contrast at least 4.5:1; control edges and icons at least 3:1 (`--rule` is for separators only, use `--edge` for controls).
- Overdue and priority never rely on colour alone. Checkbox hit areas are at least 24px.
- Changes are announced in the `aria-live="polite"` region. Respect `prefers-reduced-motion`.
- `lang` set, one `h1`, header, main and the demo aside as landmarks. Motion durations are tokens.

## Content
- Fake data only. Invent every name; no real people or companies.
- No em dashes in copy, code or docs.
- Out of scope: phone layout, WhatsApp, scheduling, Calendar, tags, projects, subtasks, editing, accounts.
