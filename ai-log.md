# AI log

Session times for the 4 hour budget. Setup (repo, hosting, domain, Loom) was preparation and is not counted.

## Sessions

| Session | Date | Start | End | Minutes | Work |
| --- | --- | --- | --- | --- | --- |
| 0 | 26 Nov | Evening | Evening | about 30 | First read and synthesis draft |
| 1 | 28 Nov | 10:30am| | | Thinking, build, wrapper page, Loom |
| Total | | | | | |

## Prompts

Each Claude Code prompt in order, what it built, and anything Claude got wrong and how it was caught.

### Prompt 1, the app

Goal: a working task app at /app/ that shows Vy one list of what's due, ordered by which promise breaks first, with no login.

- Built Kept in vanilla HTML, CSS and JS: tokens.css copies the portfolio's neutrals, fonts and radii, adds a fixed type scale and one overdue accent (6.6:1).
- Today list in Overdue, Due today and End of day (rejections batched for 5:30pm), sorted by time left then priority, with a collapsed Done today group.
- Add by keyboard (text, role, when), tick to done with a 6 second Undo toast (also Ctrl or Cmd+Z), all announced in a polite live region.
- localStorage persistence, seed data timed relative to first open, Reset demo data, and Simulate call ended adding a Granola assessment task.
- Caught in testing: the source label wrapped onto a line starting with a stray dot, so it moved under the time; the role select was too wide. Tomorrow tasks had nowhere to go, so a "Coming up" group appears when needed.
