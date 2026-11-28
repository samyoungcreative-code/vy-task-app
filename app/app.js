/* Kept: one list of what Vy owes candidates, ordered by which promise breaks first.
   Vanilla JS, no build step. State lives in localStorage under STORAGE_KEY.
   All names and data are invented. */
(() => {
  'use strict';

  // v2: assessment tasks name the candidate and carry the hiring manager.
  const STORAGE_KEY = 'kept.v2';
  const STORAGE_VERSION = 2;
  const MIN = 60 * 1000;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;
  const EOD_HOUR = 17;
  const EOD_MINUTE = 30;
  const TOAST_MS = 6000;
  const NEW_ROW_MS = 2500;
  const TICK_MS = 30 * 1000;

  /* Invented roles and candidates. Hiring managers are invented too.
     Priority only breaks ties in the sort; the UI shows P0 alone. */
  const ROLES = [
    { id: 'sbe', name: 'Senior Backend Engineer', priority: 0, manager: 'Tomás Reyes' },
    { id: 'ae',  name: 'Account Executive',       priority: 1, manager: 'Hannah Lindqvist' },
    { id: 'pd',  name: 'Product Designer',        priority: 1, manager: 'Imani Clarke' },
    { id: 'ops', name: 'Operations Lead',         priority: 2, manager: 'Dev Mistry' },
    { id: 'sdr', name: 'Sales Development Rep',   priority: 3, manager: 'Laura Brennan' },
  ];

  const CANDIDATES = [
    { name: 'Maya Okafor', role: 'sbe' },
    { name: 'Leo Marchetti', role: 'sbe' },
    { name: 'Priya Nair', role: 'sbe' },
    { name: 'Jonas Berg', role: 'ae' },
    { name: 'Ben Hartley', role: 'ae' },
    { name: 'Aisha Rahman', role: 'pd' },
    { name: 'Rosa Delgado', role: 'pd' },
    { name: 'Chen Wei', role: 'ops' },
    { name: 'Nadia Sokolova', role: 'ops' },
    { name: 'Felix Brandt', role: 'sdr' },
    { name: 'Grace Owusu', role: 'sdr' },
  ];

  const SOURCES = { ashby: 'from Ashby', granola: 'from Granola', you: 'added by you' };
  const ASSESSMENT_PROMISE = 'Write-up owed 24h after call';

  /* Inline Lucide icons (stroke set in CSS from --ctl-stroke). */
  const ICONS = {
    alert: '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
  };
  const icon = (name, cls = 'icon') =>
    `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name]}</svg>`;

  /* ---------- Time helpers ---------- */

  const endOfDay = (t) => { const d = new Date(t); d.setHours(24, 0, 0, 0); return d.getTime(); };
  const startOfDay = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  /* The next 5:30pm rejection cutoff: today if it has not passed, else tomorrow. */
  const nextCutoff = (t) => {
    const d = new Date(t);
    d.setHours(EOD_HOUR, EOD_MINUTE, 0, 0);
    if (d.getTime() <= t) d.setDate(d.getDate() + 1);
    return d.getTime();
  };
  const prevCutoff = (t) => { const d = new Date(nextCutoff(t)); d.setDate(d.getDate() - 1); return d.getTime(); };
  const tomorrowCutoff = (t) => {
    const d = new Date(t);
    d.setDate(d.getDate() + 1);
    d.setHours(EOD_HOUR, EOD_MINUTE, 0, 0);
    return d.getTime();
  };

  const clock = (t) => {
    const d = new Date(t);
    const h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0');
    return `${h % 12 || 12}:${m}${h < 12 ? 'am' : 'pm'}`;
  };

  const UNIT_WORDS = { m: ['minute', 'minutes'], h: ['hour', 'hours'], d: ['day', 'days'] };

  /* Floors a duration to the unit shown on screen: minutes under an hour,
     hours under 48h, days from 48h. `mins` is the shown value in minutes,
     used as the sort key so rows that read the same sort by priority. */
  const span = (ms) => {
    const m = Math.max(1, Math.floor(ms / MIN));
    if (m < 60) return { n: m, u: 'm', mins: m };
    const h = Math.floor(m / 60);
    if (h < 48) return { n: h, u: 'h', mins: h * 60 };
    const d = Math.floor(h / 24);
    return { n: d, u: 'd', mins: d * 1440 };
  };
  const spanWords = (s) => `${s.n} ${UNIT_WORDS[s.u][s.n === 1 ? 0 : 1]}`;

  const timeLeft = (task, now) => {
    const diff = task.due - now;
    const s = span(Math.abs(diff));
    if (diff <= 0) {
      return { overdue: true, key: -s.mins, short: `${s.n}${s.u} late`, long: `${spanWords(s)} late` };
    }
    return { overdue: false, key: s.mins, short: `${s.n}${s.u} left`, long: `${spanWords(s)} left` };
  };

  /* ---------- State ---------- */

  let storageOK = true;
  let state = null;
  let lastDoneId = null;
  let toastTimer = null;
  /* Rows mid tick animation: id -> timer that moves the row to Achieved today. */
  const closing = new Map();
  let doneOpen = false;
  const newRows = new Map(); // id -> expiry time

  const roleById = (id) => state.roles.find((r) => r.id === id) || null;
  const taskById = (id) => state.tasks.find((t) => t.id === id) || null;
  const priorityOf = (task) => { const r = roleById(task.role); return r ? r.priority : 9; };
  const uid = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

  function seed(now) {
    const untilMidnight = endOfDay(now) - now;
    const eod = nextCutoff(now);
    /* "Through the day" seeds sit at least an hour from the 5:30pm cutoff, so
       their time left never reads the same as the End of day heading. */
    const awayFromCutoff = (due) => {
      if (Math.abs(due - eod) >= HOUR) return due;
      const before = eod - 75 * MIN;
      return before > now + 5 * MIN ? before : Math.min(eod + 75 * MIN, endOfDay(now) - 2 * MIN);
    };
    /* Due later today: the wanted offset, squeezed before midnight if the demo
       is opened late, so these always land in "Through the day". */
    const later = (mins, share) =>
      awayFromCutoff(now + Math.max(5 * MIN, Math.min(mins * MIN, untilMidnight * share)));
    const doneEarlier = (mins) => Math.max(startOfDay(now), now - mins * MIN);
    let n = 0;
    const t = (o) => ({
      id: `s${++n}`, kind: 'task', rejection: false, assessment: false, candidate: null,
      manager: null, createdAt: now, doneAt: null, ...o,
    });
    const assess = (name, roleId, o) => {
      const role = ROLES.find((r) => r.id === roleId);
      return t({ title: `Send assessment on ${name}`, role: roleId, candidate: name, manager: role.manager,
        assessment: true, promise: ASSESSMENT_PROMISE, source: 'granola', ...o });
    };

    return {
      version: STORAGE_VERSION,
      seededAt: now,
      roles: ROLES.map((r) => ({ ...r })),
      tasks: [
        // Overdue
        t({ title: 'Reply to Maya Okafor', role: 'sbe', candidate: 'Maya Okafor', promise: 'Promised a reply within 48h', due: now - 3 * HOUR - 10 * MIN, source: 'ashby' }),
        assess('Aisha Rahman', 'pd', { due: now - 70 * MIN }),
        t({ title: 'Send rejection to Felix Brandt', role: 'sdr', kind: 'eod', rejection: true, candidate: 'Felix Brandt', promise: 'Promised an answer by 5:30pm', due: prevCutoff(now), source: 'ashby' }),
        // Through the day
        t({ title: 'Follow up with Jonas Berg', role: 'ae', candidate: 'Jonas Berg', promise: 'No reply in 3 days, follow-up promised', due: later(130, 0.3), source: 'ashby' }),
        t({ title: 'Reply to Leo Marchetti', role: 'sbe', candidate: 'Leo Marchetti', promise: 'Promised a reply within 24h', due: later(150, 0.35), source: 'granola' }),
        assess('Priya Nair', 'sbe', { due: later(250, 0.5) }),
        t({ title: 'Review application from Chen Wei', role: 'ops', candidate: 'Chen Wei', promise: 'Application review promised within 2 weeks', due: later(320, 0.65), source: 'ashby' }),
        t({ title: 'Reply to Rosa Delgado', role: 'pd', candidate: 'Rosa Delgado', promise: 'Promised a reply within 48h', due: later(430, 0.8), source: 'ashby' }),
        t({ title: 'Call Ola Adeyemi about notice period', role: 'ae', promise: 'Set for today', due: awayFromCutoff(endOfDay(now) - MIN), source: 'you' }),
        // End of day
        t({ title: 'Send rejection to Ben Hartley', role: 'ae', kind: 'eod', rejection: true, candidate: 'Ben Hartley', promise: 'Rejection promised today', due: eod, source: 'ashby' }),
        t({ title: 'Send rejection to Nadia Sokolova', role: 'ops', kind: 'eod', rejection: true, candidate: 'Nadia Sokolova', promise: 'Rejection promised today', due: eod, source: 'ashby' }),
        t({ title: 'Send rejection to Grace Owusu', role: 'sdr', kind: 'eod', rejection: true, candidate: 'Grace Owusu', promise: 'Rejection promised today', due: eod, source: 'ashby' }),
        // Done earlier today
        t({ title: 'Send rejection to Omar Haddad', role: 'sdr', kind: 'eod', rejection: true, promise: 'Rejection promised today', due: eod, source: 'ashby', doneAt: doneEarlier(95) }),
        t({ title: 'Review application from Elif Demir', role: 'pd', promise: 'Application review promised within 2 weeks', due: later(200, 0.4), source: 'ashby', doneAt: doneEarlier(40) }),
      ],
    };
  }

  function load() {
    try {
      const probe = '__kept_probe__';
      localStorage.setItem(probe, probe);
      localStorage.removeItem(probe);
      localStorage.removeItem('kept.v1'); // superseded by v2
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (data && data.version === STORAGE_VERSION && Array.isArray(data.tasks) && Array.isArray(data.roles)) return data;
    } catch (err) {
      storageOK = false;
    }
    return null;
  }

  function save() {
    if (!storageOK) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      storageOK = false;
      showStorageNote();
    }
  }

  /* Done tasks older than a week are not shown anywhere, so drop them. */
  function prune(now) {
    const cutoff = startOfDay(now) - 7 * DAY;
    state.tasks = state.tasks.filter((t) => !t.doneAt || t.doneAt >= cutoff);
  }

  /* ---------- Grouping and sorting ---------- */

  function groupOf(task, now) {
    if (task.doneAt) return task.doneAt >= startOfDay(now) ? 'done' : null;
    if (task.due <= now) return 'overdue';
    if (task.kind === 'eod') return 'eod';
    if (task.due < endOfDay(now)) return 'today';
    return 'upcoming';
  }

  /* Time left first; priority only breaks ties between rows that read the same. */
  function byPromise(now) {
    return (a, b) =>
      timeLeft(a, now).key - timeLeft(b, now).key ||
      priorityOf(a) - priorityOf(b) ||
      a.due - b.due ||
      a.createdAt - b.createdAt;
  }

  function grouped(now) {
    const g = { overdue: [], today: [], eod: [], upcoming: [], done: [] };
    for (const task of state.tasks) {
      const key = groupOf(task, now);
      if (key) g[key].push(task);
    }
    const sort = byPromise(now);
    g.overdue.sort(sort);
    g.today.sort(sort);
    g.eod.sort(sort);
    g.upcoming.sort(sort);
    g.done.sort((a, b) => b.doneAt - a.doneAt);
    return g;
  }

  /* ---------- Rendering ---------- */

  const el = {};
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, one, many) => (n === 1 ? one : many);

  /* A row reads checkbox, task, time. The group heading carries what every row
     shares (overdue state, the 5:30pm deadline); rows carry only what differs. */
  function rowHTML(task, now, group) {
    const id = esc(task.id);
    const role = roleById(task.role);
    const done = Boolean(task.doneAt);
    const untimed = group === 'eod'; // the deadline lives in the End of day heading
    const time = done || untimed ? null : timeLeft(task, now);
    const p0 = Boolean(role && role.priority === 0);
    const classes = ['row'];
    if (time && time.overdue) classes.push('row--late');
    if (untimed) classes.push('row--untimed');
    if (done) classes.push('row--done');
    if (newRows.has(task.id)) classes.push('row--new');
    const closingNow = closing.has(task.id);
    if (closingNow) classes.push('row--closing');

    // P0 is the only priority shown: a text tag straight after the title.
    const tagHTML = p0
      ? ` <span class="tag-p0" id="prio-${id}"><span class="visually-hidden">Priority </span>P0</span>`
      : '';

    // Line 2: promise first and most readable, then who it is for, role, source (quietest).
    // Separators are drawn in CSS; the hidden commas give screen readers pauses.
    const meta = [];
    if (task.promise) meta.push(`<span class="meta-promise">${esc(task.promise)}</span>`);
    if (task.manager) meta.push(`<span class="meta-for">for ${esc(task.manager)}</span>`);
    if (role) meta.push(`<span class="meta-role">${esc(role.name)}</span>`);
    meta.push(`<span class="meta-source">${esc(SOURCES[task.source] || '')}</span>`);
    const metaHTML = meta
      .map((m, i) => (i ? m.replace('>', '><span class="visually-hidden">, </span>') : m))
      .join('');

    let timeHTML = '';
    if (done) {
      timeHTML = `<p class="row-time" id="time-${id}"><span aria-hidden="true">Done ${clock(task.doneAt)}</span><span class="visually-hidden">Done at ${clock(task.doneAt)}</span></p>`;
    } else if (time) {
      timeHTML = `<p class="row-time" id="time-${id}"><span aria-hidden="true">${time.short}</span><span class="visually-hidden">${time.long}</span></p>`;
    }
    const describedBy = [
      untimed ? 'deadline-eod' : `time-${id}`,
      p0 ? `prio-${id}` : '',
      `meta-${id}`,
    ].filter(Boolean).join(' ');

    // The checkbox sits in a padded label so its hit area is 44px
    // without making the row any taller.
    return `
      <li class="${classes.join(' ')}" data-id="${id}">
        <label class="row-hit"><input class="row-check" type="checkbox" id="cb-${id}" data-key="cb-${id}" data-id="${id}"
               aria-describedby="${describedBy}"${done || closingNow ? ' checked' : ''}><svg class="row-checkmark" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20 6 9 17l-5-5" pathLength="1"/></svg></label>
        <p class="row-main"><label class="row-title" for="cb-${id}">${esc(task.title)}</label>${tagHTML}</p>
        ${timeHTML}
        <p class="row-meta" id="meta-${id}">${metaHTML}</p>
      </li>`;
  }

  /* One heading structure for every group: title and mono count on the left,
     optional context right-aligned over the time column. Screen readers hear
     e.g. "Overdue, 3 tasks" or "End of day, by 5:30pm, 3 tasks".
     Empty groups are not rendered. */
  function countHTML(n) {
    return `<span class="group-count"><span class="visually-hidden">, </span>${n}<span class="visually-hidden"> ${plural(n, 'task', 'tasks')}</span></span>`;
  }

  function groupHTML({ key, title, context, iconName, note, aside, tasks, now }) {
    if (!tasks.length) return '';
    return `
      <section class="group group--${key}" aria-labelledby="h-${key}">
        <div class="group-head">
          <h2 class="group-title" id="h-${key}">
            ${iconName ? icon(iconName) : ''}
            <span>${title}${context ? `<span class="visually-hidden">, ${context}</span>` : ''}</span>
            ${countHTML(tasks.length)}
          </h2>
          ${aside ? `<p class="group-aside" id="deadline-${key}">${aside}</p>` : ''}
          ${note ? `<p class="group-note">${note}</p>` : ''}
        </div>
        <ul class="rows" role="list">${tasks.map((t) => rowHTML(t, now, key)).join('')}</ul>
      </section>`;
  }

  /* Achieved today shares the heading style; its chevron shows it expands. */
  function doneHTML(tasks, now) {
    if (!tasks.length) return '';
    return `
      <section class="group group--done" aria-label="Achieved today">
        <details class="done" id="done-details"${doneOpen ? ' open' : ''}>
          <summary class="group-head done-summary" data-key="done-summary">
            <span class="group-title">
              ${icon('chevron', 'icon done-chevron')}
              <span>Achieved today</span>
              ${countHTML(tasks.length)}
            </span>
          </summary>
          <ul class="rows" role="list">${tasks.map((t) => rowHTML(t, now, 'done')).join('')}</ul>
        </details>
      </section>`;
  }

  /* End of day heading context: "by 5:30pm", or "by 5:30pm tomorrow" after the cutoff. */
  function eodContext(now) {
    return `by 5:30pm${nextCutoff(now) >= endOfDay(now) ? ' tomorrow' : ''}`;
  }

  /* "by 5:30pm · 5h left", live, right-aligned in the time column of the End of day heading. */
  function eodLeft(now) {
    const left = span(nextCutoff(now) - now);
    return `<span aria-hidden="true">${eodContext(now)} · ${left.n}${left.u} left</span><span class="visually-hidden">Due ${eodContext(now)}, ${spanWords(left)} left</span>`;
  }

  function render(opts = {}) {
    const now = Date.now();
    const active = document.activeElement;
    const inList = active && el.groups.contains(active);
    const focusKey = opts.focusKey || (inList ? active.dataset.key || active.id : null);

    for (const [id, expiry] of newRows) if (expiry <= now) newRows.delete(id);

    const g = grouped(now);
    el.date.textContent = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(now);

    const allClear = !g.overdue.length && !g.today.length && !g.eod.length && !g.upcoming.length;
    el.groups.innerHTML = [
      allClear ? '<p class="all-clear">Nothing owed right now. Every promise is kept.</p>' : '',
      groupHTML({ key: 'overdue', title: 'Overdue', iconName: 'alert', now, tasks: g.overdue }),
      groupHTML({ key: 'today', title: 'Through the day', now, tasks: g.today }),
      groupHTML({ key: 'eod', title: 'End of day', context: eodContext(now), aside: eodLeft(now), now, tasks: g.eod }),
      groupHTML({ key: 'upcoming', title: 'Coming up', note: 'Due after today.', now, tasks: g.upcoming }),
      doneHTML(g.done, now),
    ].join('');

    const details = el.groups.querySelector('#done-details');
    if (details) details.addEventListener('toggle', () => { doneOpen = details.open; });

    if (focusKey) {
      const target = document.querySelector(`[data-key="${CSS.escape(focusKey)}"]`) || document.getElementById(focusKey);
      if (target) target.focus({ preventScroll: true });
    }
  }

  /* Where focus goes when the list has nothing left to land on. */
  const homeFocusKey = () => (el.addPanel.hidden ? 'add-toggle' : 'add-input');

  /* ---------- Announcements and toast ---------- */

  function announce(text) {
    el.announcer.textContent = '';
    // A fresh text node after a beat makes repeated messages announce again.
    setTimeout(() => { el.announcer.textContent = text; }, 60);
  }

  function startToastTimer() {
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, TOAST_MS);
  }

  /* One toast at a time. Only "Marked done" offers Undo; any other toast
     replaces it, so the pending undo is dropped (Achieved today still restores). */
  function showToast(text, { undo = false } = {}) {
    if (!undo) lastDoneId = null;
    el.toastText.textContent = text;
    el.undo.hidden = !undo;
    el.toast.hidden = false;
    requestAnimationFrame(() => el.toast.classList.add('is-visible'));
    startToastTimer();
  }

  function hideToast() {
    clearTimeout(toastTimer);
    if (el.toast.contains(document.activeElement)) document.getElementById(homeFocusKey()).focus();
    el.toast.classList.remove('is-visible');
    el.toast.hidden = true;
    lastDoneId = null;
  }

  function showStorageNote() {
    el.demoNote.textContent = 'Demo data is invented. Storage is blocked in this browser, so changes last until the tab closes.';
  }

  /* ---------- Actions ---------- */

  /* Reads a duration token (e.g. "200ms") so the JS timing matches the CSS. */
  const msToken = (name) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Ticking closes the promise: the check draws, the title strikes, a pause,
     then the row moves. With reduced motion it moves straight away. */
  function tick(id) {
    if (reducedMotion()) { markDone(id); return; }
    const row = el.groups.querySelector(`.row[data-id="${CSS.escape(id)}"]`);
    if (row) row.classList.add('row--closing');
    const wait = msToken('--tick-draw') + msToken('--tick-strike') + msToken('--tick-pause');
    closing.set(id, setTimeout(() => {
      closing.delete(id);
      // Focus moves on only if it is still on this checkbox (or was lost to the page).
      const a = document.activeElement;
      const follow = !a || a === document.body || a.id === `cb-${id}`;
      markDone(id, follow);
    }, wait));
  }

  /* Unticking mid animation: nothing has changed yet, so just stop. */
  function cancelTick(id) {
    clearTimeout(closing.get(id));
    closing.delete(id);
    const row = el.groups.querySelector(`.row[data-id="${CSS.escape(id)}"]`);
    if (row) row.classList.remove('row--closing');
  }

  function markDone(id, follow = true) {
    const task = taskById(id);
    if (!task) return;
    const open = [...el.groups.querySelectorAll('.row:not(.row--done) .row-check')]
      .filter((c) => c.dataset.id === id || !closing.has(c.dataset.id));
    const i = open.findIndex((c) => c.dataset.id === id);
    const next = open[i + 1] || open[i - 1];
    task.doneAt = Date.now();
    save();
    lastDoneId = id;
    render(follow ? { focusKey: next ? next.dataset.key : homeFocusKey() } : {});
    showToast('Marked done', { undo: true });
    announce(`Marked done: ${task.title}. Undo is available for 6 seconds.`);
  }

  function restore(id, message) {
    const task = taskById(id);
    if (!task) return;
    task.doneAt = null;
    save();
    newRows.set(id, Date.now() + NEW_ROW_MS);
    render({ focusKey: `cb-${id}` });
    setTimeout(render, NEW_ROW_MS + 50);
    announce(`${message}: ${task.title}`);
  }

  function undo() {
    if (!lastDoneId) return;
    const id = lastDoneId;
    hideToast();
    restore(id, 'Restored');
  }

  function addTask(event) {
    event.preventDefault();
    const title = el.input.value.trim().replace(/\s+/g, ' ');
    if (!title) {
      announce('Type a task first.');
      el.input.focus();
      return;
    }
    const now = Date.now();
    const when = el.when.value;
    const task = {
      id: uid(),
      title,
      role: el.role.value || null,
      kind: 'task',
      rejection: /reject/i.test(title),
      assessment: false,
      candidate: null,
      manager: null,
      source: 'you',
      createdAt: now,
      doneAt: null,
    };
    if (when === 'eod') {
      task.kind = 'eod';
      task.due = nextCutoff(now);
      task.promise = 'Batched for 5:30pm';
    } else if (when === 'tomorrow') {
      task.due = tomorrowCutoff(now);
      task.promise = 'Set for tomorrow';
    } else {
      task.due = endOfDay(now) - MIN;
      task.promise = 'Set for today';
    }
    state.tasks.push(task);
    save();
    el.input.value = '';
    el.role.value = '';
    el.when.value = 'today';
    newRows.set(task.id, now + NEW_ROW_MS);
    render();
    setTimeout(render, NEW_ROW_MS + 50);
    const where = { today: 'Through the day', eod: 'End of day', tomorrow: 'Coming up' }[when];
    announce(`Added: ${title}. In ${where}.`);
  }

  /* A call ends: Granola adds the write-up the hiring manager is owed.
     Candidates who already have an assessment task (open or done) are skipped. */
  function simulateCall() {
    const now = Date.now();
    const taken = new Set(state.tasks.filter((t) => t.assessment).map((t) => t.candidate));
    const pool = CANDIDATES.filter((c) => !taken.has(c.name) && roleById(c.role));
    if (!pool.length) {
      showToast('Every candidate already has an assessment');
      announce('No call to simulate. Every candidate already has an assessment.');
      return;
    }
    const c = pool[Math.floor(Math.random() * pool.length)];
    const role = roleById(c.role);
    const task = {
      id: uid(),
      title: `Send assessment on ${c.name}`,
      role: role.id,
      kind: 'task',
      rejection: false,
      assessment: true,
      candidate: c.name,
      manager: role.manager,
      promise: ASSESSMENT_PROMISE,
      due: now + DAY,
      source: 'granola',
      createdAt: now,
      doneAt: null,
    };
    state.tasks.push(task);
    save();
    newRows.set(task.id, now + NEW_ROW_MS);
    render();
    setTimeout(render, NEW_ROW_MS + 50);
    showToast('Assessment added from Granola');
    announce(`Call with ${c.name} ended. Added from Granola: Send assessment on ${c.name}, for ${role.manager}, due in 24 hours.`);
  }

  /* Add is secondary: the panel replaces the "Add task" button and sits at the
     top of the list as a row being created. Not a modal. */
  function openAdd() {
    el.addPanel.hidden = false;
    el.addToggle.hidden = true;
    el.addToggle.setAttribute('aria-expanded', 'true');
    el.input.focus();
  }

  function closeAdd() {
    el.addPanel.hidden = true;
    el.addToggle.hidden = false;
    el.addToggle.setAttribute('aria-expanded', 'false');
    el.addToggle.focus();
  }

  function resetDemo() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (err) { /* storage blocked: reseed in memory */ }
    hideToast();
    newRows.clear();
    for (const t of closing.values()) clearTimeout(t);
    closing.clear();
    doneOpen = false;
    state = seed(Date.now());
    save();
    render();
    announce('Demo data reset.');
  }

  /* ---------- Start ---------- */

  function init() {
    el.date = document.getElementById('today-date');
    el.undoLabel = document.getElementById('toast-undo-label');
    el.groups = document.getElementById('groups');
    el.form = document.getElementById('add-form');
    el.input = document.getElementById('add-input');
    el.role = document.getElementById('add-role');
    el.when = document.getElementById('add-when');
    el.toast = document.getElementById('toast');
    el.toastText = document.getElementById('toast-text');
    el.undo = document.getElementById('toast-undo');
    el.announcer = document.getElementById('announcer');
    el.demoNote = document.querySelector('.demo-note');
    el.addToggle = document.getElementById('add-toggle');
    el.addPanel = document.getElementById('add-panel');
    el.input.dataset.key = 'add-input';

    const now = Date.now();
    state = load();
    if (!state) {
      state = seed(now);
      save();
    }
    prune(now);
    if (!storageOK) showStorageNote();

    for (const r of state.roles) {
      const opt = document.createElement('option');
      opt.value = r.id;
      opt.textContent = r.name;
      el.role.append(opt);
    }

    el.form.addEventListener('submit', addTask);
    el.addToggle.addEventListener('click', openAdd);
    document.getElementById('add-close').addEventListener('click', closeAdd);
    el.addPanel.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      closeAdd();
    });
    el.groups.addEventListener('change', (e) => {
      const box = e.target.closest('.row-check');
      if (!box) return;
      const id = box.dataset.id;
      if (box.checked) tick(id);
      else if (closing.has(id)) cancelTick(id);
      else restore(id, 'Moved back');
    });
    el.undo.addEventListener('click', undo);

    // Name the shortcut the way this keyboard labels it.
    const platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
    const isMac = /mac|iphone|ipad/i.test(platform);
    el.undoLabel.textContent = isMac ? 'Undo (Cmd+Z)' : 'Undo (Ctrl+Z)';
    el.undo.setAttribute('aria-keyshortcuts', isMac ? 'Meta+Z' : 'Control+Z');
    // Keep the toast up while someone is reaching for Undo.
    el.toast.addEventListener('mouseenter', () => clearTimeout(toastTimer));
    el.toast.addEventListener('mouseleave', startToastTimer);
    el.toast.addEventListener('focusin', () => clearTimeout(toastTimer));
    el.toast.addEventListener('focusout', startToastTimer);
    document.addEventListener('keydown', (e) => {
      const isUndo = (e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z';
      if (!isUndo || !lastDoneId) return;
      // Text fields and selects keep their native undo; the app never takes it there.
      const t = e.target;
      if (t.matches && t.matches('input:not([type="checkbox"]), textarea, select, [contenteditable="true"]')) return;
      e.preventDefault();
      undo();
    });
    document.getElementById('simulate').addEventListener('click', simulateCall);
    document.getElementById('reset').addEventListener('click', resetDemo);

    render();
    setInterval(render, TICK_MS);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
  }

  init();
})();
