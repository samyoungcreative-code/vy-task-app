# AI log

Session times for the 4 hour budget. Setup (repo, hosting, domain, Loom) was preparation and is not counted.

## Sessions

| Session | Date | Start | End | Minutes | Work |
| --- | --- | --- | --- | --- | --- |
| 0 | 26 Nov | Evening | Evening | about 30 | First read and synthesis draft |
| 1 | 28 Nov | 10:30 | 14:00 | 3h30 | Thinking, build, wrapper page, Loom |
| Total | | | | 4 hours across 2 sessions | |

After time: about 25 minutes after 14:00 to embed the Loom, hide the embed's chrome and complete this log. No changes to the app.

## Prompts

Each Claude Code prompt in order, what it built, and anything Claude got wrong and how it was caught.

### Prompt 1, the app

Goal: a working task app at /app/ that shows Vy one list of what's due, ordered by which promise breaks first, with no login.

- Built Kept in vanilla HTML, CSS and JS: tokens.css copies the portfolio's neutrals, fonts and radii, adds a fixed type scale and one overdue accent (6.6:1).
- Today list in Overdue, Due today and End of day (rejections batched for 5:30pm), sorted by time left then priority, with a collapsed Done today group.
- Add by keyboard (text, role, when), tick to done with a 6 second Undo toast (also Ctrl or Cmd+Z), all announced in a polite live region.
- localStorage persistence, seed data timed relative to first open, Reset demo data, and Simulate call ended adding a Granola assessment task.
- Caught in testing: the source label wrapped onto a line starting with a stray dot, so it moved under the time; the role select was too wide. Tomorrow tasks had nowhere to go, so a "Coming up" group appears when needed.

### Prompt 1.1, hierarchy pass

Goal: review found the list too dense to scan, so each fact is now shown once and time left leads.

- Header summary line replaced by three stat blocks (Overdue, Due today, End of day) that jump to and focus their group; Overdue only takes the accent when above zero.
- Group headers carry shared context: Overdue state lives in its heading, End of day shows "by 5:30pm · 6h left" live. Rows are two lines with a fixed mono time column; overdue rows read "3h late", End of day rows have no time.
- Priority has two states (P0 filled, P1 to P3 plain mono text). Meta separators are drawn in CSS so wrapped lines never end in a dot.
- Undo has no time limit: unticking in Done today restores a row. The toast button reads "Undo (Cmd+Z)" or "Undo (Ctrl+Z)", and the shortcut never fires in text fields or selects.
- Caught in review: repeated indicators on every row, priority encoded twice, a timed-only undo keyboard users could barely reach, wrapped lines ending in a stray dot.

### Prompt 1.2, polish pass

Goal: a calmer, noise-free first screen, with manual add made secondary.

- The always-visible add bar became an "Add task" button beside the date that opens a panel (not a modal); focus moves to the input, Enter keeps it open, Esc returns focus to the button.
- Counts live only in the stat strip; group headings drop them (Done today keeps its count), empty groups are hidden, and a stat at 0 is plain text.
- Priority moved to a fixed column at the start of line 1, so priority and time form two aligned scan columns. Every group heading, Done today included, shares one style.
- Wordmark is now "kept." with no tick. Demo controls sit in a boxed "Demo" group in the footer, and Simulate call ended shows a toast.
- Caught in review: the skip link pointed at the add input, which is now hidden behind the panel, so it targets the list; long durations already showed days, so no change was needed there.

### Prompt 1.3, second polish pass

Goal: each row reads checkbox, task, time, with the promise as the most readable supporting line, and no duplicate structure or unneeded boxes.

- Stat strip removed; counts return to the group headings in one mono style ("Overdue 3", "Through the day 6", "End of day, by 5:30pm · 3" with live time left).
- The P column is gone. Only P0 rows show a hairline "P0" tag after the title; priority otherwise only breaks ties. Line 2 leads with the promise, then role, then source.
- No boxes: rows split by hairlines, demo controls under a rule and a "Demo" label, only Overdue keeps its icon. Checkboxes get a 44px hit area without taller rows.
- Add panel opens in place of "Add task" as a borderless row with quiet selects, Add and ×. Assessments name the candidate ("Send assessment on Leo Marchetti", "for Tomás Reyes") and Simulate never duplicates one; seeds keep clear of the 5:30pm time left.
- Caught in review: an outside review found the leading P column read as the sort key (a P3 at the top of Overdue looked like a mistake), and the stat strip repeated the group headings.
- Caught in review: removing the outlines also removed the surfaces, so the list lost definition; group cards were restored without borders.

### Prompt 1.4, final details

Goal: ticking a task feels like closing a promise, the demo controls are visible on first load without looking like product features, and the header holds up at 320px.

- Ticking draws the check into the box, strikes the title, then moves the row to "Achieved today" (renamed from Done today); unticking mid animation cancels it, and reduced motion makes it instant.
- Simulate call ended and Reset demo data moved from the footer to a quiet strip above the wordmark, after the skip link in tab order; the footer went with them.
- "Add task" never wraps; at 320px the date wraps instead.

### Prompt 2, the presentation page

Goal: a root page the reviewer opens first, reading like a case study from my portfolio, with the Loom and a summary in the hero.

- index.html uses the portfolio's own stylesheet and General Sans, copied into /assets/ with the font paths fixed; no script.js (nothing on the page needs it) and nothing from the password gate.
- Dark card hero with the title, tagline, outline, a Loom slot and "Open the app", then The problem, What I left out (a real table), The trade-off, Look and feel and Built with AI, using the portfolio's facts, section head, turn band, fact cards and call card.
- A small assets/page.css adds only what the portfolio has no component for: the Loom frame, the table, card lists and a visible focus ring on the light pill in the dark hero.

### Prompt 2.1, page elevation

Goal: a lighter, more visual page that shows how tasks reach Kept and how I directed the AI.

- New "How tasks arrive" section: a real table laid out as Event, Rule and Task columns joined by arrows, for the four Ashby and Granola rules.
- Screenshots of the full app and an annotated row with four numbered callouts and a matching list; app colour swatches with contrast ratios and type specimens, copied from app/tokens.css.
- Built with AI is now a five-step loop and a "What it got wrong, how I caught it" table; every section cut to three sentences or fewer, the drafted reasons replaced, and the phone hero's spare top padding removed.
- Caught in review: an earlier report gave the dividers as 1.31:1; measured, they're 1.43:1.
- Final pass: a cropped hero image, Vy titled Founding Talent Partner, Look and feel cut to colour chips and one line per typeface, and What it got wrong rebuilt as a featured miss, a four-column table and the overrules.
