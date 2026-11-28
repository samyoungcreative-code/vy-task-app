# Kept: rules for this repo

A Product Designer take-home for Healthtech-1. Kept is a task app for Vy, their only
in-house recruiter. Her problem is broken promises to candidates, so the list is ordered
by which promise breaks first.

## Layout
- `/app/` is the app: `index.html`, `tokens.css`, `styles.css`, `app.js`, `fonts/`.
- `/` will be the presentation page (not built yet).
- Cloudflare Pages deploys from `main`. Sam pushes from GitHub Desktop: commit, never push.
- `CLAUDE.md` and `ai-log.md` are kept files. Never delete them. Never edit the Sessions table in `ai-log.md`.

## Stack
- Vanilla HTML, CSS and JS. No frameworks, no build step, no UI kit, no npm.
- Icons are inline Lucide SVGs, stroke from `--ctl-stroke`.
- State is in localStorage under `kept.v1`. Seed times are relative to the moment of seeding.

## Styling
- Every value in `styles.css` comes from a token in `tokens.css`. No hardcoded values.
- Foundations come from the samyoungcreative.com portfolio and keep its names: `--paper`, `--ink`, `--mute`, `--rule`, `--sans`, `--mono`, `--r-sm` to `--r-xl`. Read that repo, never edit it.
- Fixed type scale (`--fs-*`), not the portfolio's fluid sizes.
- No hue. State is shown by contrast, weight and surface. The one exception is `--overdue`, used only for overdue and always next to a text label.
- Show each fact once, at the highest level where it is true (group headers carry shared context, rows carry what differs).
- Priority has two visual states: P0 emphasised, P1 to P3 plain; time left is the primary signal.
- The first screen is what Vy works through: date, stat strip, list. Manual add is secondary, a panel behind the "Add task" button. Demo controls sit in the footer under "Demo".
- Counts live in the stat strip only. Group headings carry no counts (except collapsed Done today), and empty groups are hidden.

## Accessibility
- Real button, input, select and checkbox elements, each with a label.
- The whole flow works by keyboard, with a visible focus ring.
- Text contrast at least 4.5:1; control edges and icons at least 3:1 (`--rule` is for separators only, use `--edge` for controls).
- Overdue and priority never rely on colour alone.
- Changes are announced in the `aria-live="polite"` region. Respect `prefers-reduced-motion`.
- `lang` set, one `h1`, header, main and footer landmarks.

## Content
- Fake data only. Invent every name; no real people or companies.
- No em dashes in copy, code or docs.
- Out of scope: phone layout, WhatsApp, scheduling, Calendar, tags, projects, subtasks, editing, accounts.
