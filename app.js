/* Set Sail: your goals are the home screen; a helping hand waits until you have chosen. */
(function () {
  'use strict';

  const view = document.getElementById('view');
  const tabs = document.getElementById('tabs');
  const overlay = document.getElementById('overlay');
  const picker = document.getElementById('picker');

  const MOOD_NAMES = { bored: 'Bored', tired: 'Tired', restless: 'Restless', curious: 'Curious', creative: 'Creative' };
  const MOOD_ICONS = {
    bored: '<circle cx="15" cy="15" r="12" fill="#f5b335"/><path d="M9.5 12h3M17.5 12h3M10 20h10" stroke="#5a3d10" stroke-width="2.2" stroke-linecap="round"/>',
    tired: '<path d="M20 4a12 12 0 1 0 6 20A14 14 0 0 1 20 4z" fill="#6f7fc4"/><path d="M19 7h6l-6 6h6" fill="none" stroke="#f5b335" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>',
    restless: '<path d="M17 2L6 17h8l-2 11l12-16h-8z" fill="#f26b4e"/>',
    curious: '<circle cx="13" cy="13" r="8" fill="#bfe3e8" stroke="#3f8f8a" stroke-width="3"/><path d="M19 19l7 7" stroke="#3f8f8a" stroke-width="4" stroke-linecap="round"/>',
    creative: '<path d="M15 3C8 3 3 8 3 15s5 12 11 12c4 0 2-4 3-6s10 2 10-7c0-7-6-11-12-11z" fill="#f26b4e"/><circle cx="10" cy="12" r="2.4" fill="#fff"/><circle cx="17" cy="9" r="2.4" fill="#f5b335"/><circle cx="21" cy="15" r="2.4" fill="#bfe3e8"/><circle cx="10" cy="19" r="2.4" fill="#dfedb9"/>'
  };
  // For each drawing: its sky and ground colours, and which part to keep when cropped.
  const ART = {
    beach: { sky: '#ffd9c3', floor: '#efc48a', focus: '80% 80%' }, magic: { sky: '#514c85', floor: '#3c3868', focus: '50% 80%', dark: true },
    piano: { sky: '#ffe4d1', floor: '#e9b48c', focus: '65% 80%' }, reading: { sky: '#cbe5f7', floor: '#6d9d6e', focus: '40% 80%' },
    walk: { sky: '#dfebdd', floor: '#f2e7d8', focus: '50% 80%' }, sewing: { sky: '#e6efd6', floor: '#d9b48c', focus: '50% 75%' },
    curious: { sky: '#2f4a6e', floor: '#3d6656', focus: '45% 80%', dark: true }, summit: { sky: '#ffe1cd', floor: '#5e9470', focus: '50% 75%' }
  };
  const COVERS = ['#3b6e91', '#4f7d63', '#c4553c', '#514c85', '#9a6a12', '#2f4a6e', '#8c5a3c', '#8f3f6a'];
  const BOOK_REWARD = 5000000;
  const LEVELS = [[0, 'Deckhand'], [2, 'Sailor'], [10, 'Helmsman'], [30, 'First mate'], [100, 'Captain']];

  const curiosity = GOALS.find(g => g.id === 'curiosity');
  curiosity.lessons = FACTS.map(([id, title, story]) => q(`fact-${id}`, title, 5, 'curious tired bored', 'Nothing but curiosity', [
    ['Read it', story],
    ['Tell it back', 'Look up from the phone and tell it in your own words, as if to a friend.']
  ], `You learned: ${title}.`, { fact: story }));

  let state = Store.load();
  let memories = [];
  // `home` is what is open over the home screen; `editing` is when its icons wiggle
  const nav = { tab: 'today', stack: [], home: { sheet: null }, editing: false };
  let lastRoute = '';
  let ticker = 0;
  let pageUrls = [];
  let afterRender = [];
  const mapView = {}; // where you left the map

  /* ---------- helpers ---------- */

  function save() {
    try {
      localStorage.setItem(Store.KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      alert('This phone could not save. Its storage may be full, or private browsing is on.');
      return false;
    }
  }

  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    children.flat(Infinity).forEach(c => {
      if (c === null || c === undefined || c === false) return;
      el.append(c.nodeType ? c : String(c));
    });
    return el;
  }

  function fromText(markup) {
    const t = document.createElement('template');
    t.innerHTML = markup.trim();
    return t.content.firstChild;
  }

  function svg(markup, box = '0 0 24 24', className = 'icon') {
    const t = document.createElement('template');
    t.innerHTML = `<svg class="${className}" viewBox="${box}" aria-hidden="true">${markup}</svg>`;
    return t.content.firstChild;
  }

  const money = n => n.toLocaleString('en-US');
  const dayKey = ms => { const d = new Date(ms); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const duration = m => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);
  const fill = text => String(text)
    .replaceAll('{book}', () => (currentBook() && currentBook().title) || (state.profile && state.profile.book) || 'your book')
    .replaceAll('{song}', () => (doing('piano')[0] || {}).name || (state.profile && state.profile.song) || 'your dream song');

  function when(ms) {
    const midnight = x => new Date(x).setHours(0, 0, 0, 0);
    const days = Math.round((midnight(Date.now()) - midnight(ms)) / 86400000);
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days > 1 && days < 7) return new Date(ms).toLocaleDateString('en-GB', { weekday: 'long' });
    return Film.niceDate(ms);
  }

  /* ---------- goals and quests ---------- */

  const kitOf = id => KIT[id] || GENERIC;
  const templates = () => GOALS.map(g => ({ ...g, name: state.home.names[g.id] || g.name, dream: state.dreams[g.id] || g.dream }));
  // A goal of your own has no lessons: what goes on its board is up to you.
  const customGoal = c => ({ id: c.id, name: state.home.names[c.id] || c.name, base: c.name, art: c.art, icon: c.icon, own: c.own, dream: c.dream || 'Become really good at this', custom: true, lessons: [], practice: [] });
  const allGoals = () => templates().filter(g => (state.mine || []).includes(g.id)).concat(state.custom.map(customGoal));
  // Also finds ready-made goals you are not using, so old journal entries keep their names.
  const findGoal = id => templates().concat(state.custom.map(customGoal)).find(g => g.id === id);

  function findQuest(id) {
    for (const goal of templates()) {
      const quest = goal.lessons.concat(goal.practice).find(x => x.id === id);
      if (quest) return { ...quest, goal };
    }
    return null;
  }

  const itemsOf = id => state.items.filter(i => i.goalId === id);
  const findItem = id => state.items.find(i => i.id === id);
  // What you are working on now, the newest first.
  const doing = id => itemsOf(id).filter(i => i.status === 'doing').sort((a, b) => b.added - a.added);

  const nextLesson = goal => goal.lessons.find(l => !state.done[l.id]);
  const lessonsDone = goal => goal.lessons.filter(l => state.done[l.id]).length;
  const goalSessions = id => state.sessions.filter(s => s.goalId === id);
  const minutesOf = list => list.reduce((sum, s) => sum + s.minutes, 0);
  const goalMemories = id => memories.filter(m => m.goalId === id);
  const findBook = id => state.books.find(b => b.id === id);
  // The one with a date you hope for comes first.
  const readingNow = () => state.books.filter(b => b.status === 'reading')
    .sort((a, b) => (a.by || '9999').localeCompare(b.by || '9999') || a.added - b.added);
  const currentBook = () => readingNow()[0];

  function level(minutes) {
    const hours = minutes / 60;
    let i = 0;
    while (i + 1 < LEVELS.length && hours >= LEVELS[i + 1][0]) i++;
    const next = LEVELS[i + 1];
    return {
      name: LEVELS[i][1],
      next: next && next[1],
      left: next ? Math.ceil(next[0] * 60 - minutes) : 0,
      share: next ? (hours - LEVELS[i][0]) / (next[0] - LEVELS[i][0]) : 1
    };
  }

  /* ---------- three goals for a mood ---------- */

  // A number from a piece of text: the same text always gives the same one.
  function chance(text) {
    let n = 2166136261;
    for (let i = 0; i < text.length; i++) n = Math.imul(n ^ text.charCodeAt(i), 16777619);
    n = Math.imul(n ^ (n >>> 13), 0x5bd1e995);
    return (((n ^ (n >>> 15)) >>> 0) + 1) / 4294967297;
  }

  // The same day and mood give the same three goals, so there is nothing to keep refreshing.
  function suggestions(mood) {
    const day = dayKey(Date.now());
    const lately = id => goalSessions(id).some(s => Date.now() - s.date < 2 * 86400000);
    return allGoals().filter(g => !state.paused[g.id])
      .map(goal => {
        const weight = (doing(goal.id).length ? 3 : 1) * (lately(goal.id) ? 0.5 : 1);
        return { goal, fits: !KIT[goal.id] || KIT[goal.id].moods.includes(mood), rank: Math.pow(chance(`${day}|${mood}|${goal.id}`), 1 / weight) };
      })
      .sort((a, b) => Number(b.fits) - Number(a.fits) || b.rank - a.rank)
      .slice(0, 3)
      .map(c => c.goal);
  }

  /* ---------- moving around ---------- */

  function push(page) { nav.stack.push(page); render(); }
  function pop() { nav.stack.pop(); render(); }
  function replace(page) { nav.stack[nav.stack.length - 1] = page; render(); }
  function goTab(tab) { Object.assign(nav, { tab, stack: [], home: { sheet: null }, editing: false }); render(); }

  const backButton = (label = 'Back', go = pop) => h('button', { class: 'round back', 'aria-label': label, onclick: go },
    svg('<path d="M15 4l-8 8l8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'));

  // every cross that closes something is this button, the size of the back arrow
  const closeButton = (label, go, extra = '') => h('button', { type: 'button', class: `round close ${extra}`.trim(), 'aria-label': label, onclick: go }, svg(CROSS));

  const pageHead = title => h('div', { class: 'page-head' }, backButton(), h('h1', {}, title));

  const artImage = (art, className, alt = '') => h('img', { class: className, src: `art/${art}.svg`, alt });

  function avatar() {
    if (state.profile.photo) return h('img', { src: state.profile.photo, alt: '' });
    return svg('<path d="M10 52c2-14 9-19 16-19s14 5 16 19z" fill="#f26b4e"/><circle cx="26" cy="24" r="12" fill="#f2b48f"/><path d="M14 27c-4-12 3-19 13-18c8 0 13 5 12 11c-6 1-11-1-13-4c-2 5-4 6-7 7c0 4 0 6 2 9c-3 0-6-2-7-5z" fill="#3b2b39"/><circle cx="31" cy="25" r="1.4" fill="#3b2b39"/>', '0 0 52 52', 'face');
  }

  const playIcon = () => svg('<path d="M8 5l11 7l-11 7z" fill="currentColor"/>');

  function thumb(memory) {
    return h('button', {
      class: 'thumb',
      'aria-label': `${memory.type === 'video' ? 'Video' : 'Photo'} from ${Film.niceDate(memory.date)}`,
      onclick: () => viewMemory(memory)
    },
      memory.thumb ? h('img', { src: memory.thumb, alt: '' }) : null,
      memory.type === 'video' && h('span', { class: 'thumb-play' }, playIcon()));
  }

  const bar = share => h('div', { class: 'progress' }, h('span', { style: `width:${Math.round(Math.min(1, share) * 100)}%` }));

  /* ---------- pictures ---------- */

  // The picture of a goal: a drawing for the ready-made ones, your chosen picture for the others.
  function goalPicture(goal, className) {
    if (goal && goal.icon) return h('img', { class: `${className} picture`, src: Icons.src(goal.icon), alt: '' });
    return artImage(goal ? goal.art : 'summit', className);
  }

  const findIcon = name => Icons.all()
    .then(list => list.find(i => i.n.toLowerCase() === name.toLowerCase()) || Icons.search(list, name, 1)[0] || list.find(i => i.n === 'glowing star'))
    .catch(() => null);

  // A picture from the set by name; it fills in as soon as the set has arrived.
  function namedIcon(name, className) {
    const img = h('img', { class: `${className} waiting`, alt: '' });
    findIcon(name).then(icon => { if (icon) { img.src = Icons.src(icon); img.classList.remove('waiting'); } });
    return img;
  }

  // The small picture of a goal.
  const badge = (goal, className) => (KIT[goal.id] ? namedIcon(KIT[goal.id].icon, className) : goalPicture(goal, className));

  // Adds a goal of your own. Its picture is guessed from its name unless you chose one.
  async function makeGoal({ name, icon, sea, spot, own }) {
    const picture = icon || await findIcon(name);
    const id = `c_${Store.uid()}`;
    state.custom.push({ id, name: (name.charAt(0).toUpperCase() + name.slice(1)).slice(0, 40), dream: '', art: 'summit', icon: picture ? Icons.keep(picture) : null, spot: spot ?? -1, sea: sea || 'line', steps: [], ...(own ? { own: true } : {}) });
    return id;
  }

  const templateNamed = name => GOALS.find(g => g.name.toLowerCase() === name.trim().toLowerCase());

  /* ---------- welcome ---------- */

  function onboarding() {
    const name = h('input', { type: 'text', maxlength: 40, autocomplete: 'nickname', required: true });
    const dream = h('input', { type: 'text', maxlength: 160 });
    dream.value = Store.DEFAULT_DREAM;
    return [
      artImage('summit', 'welcome-art'),
      h('form', {
        class: 'sheet',
        onsubmit: e => {
          e.preventDefault();
          if (!name.value.trim()) { name.focus(); return; }
          state.profile = {
            name: name.value.trim(), dream: dream.value.trim() || Store.DEFAULT_DREAM,
            book: '', song: '', photo: '', since: Date.now()
          };
          save();
          render();
        }
      },
        h('h1', {}, 'Set Sail'),
        h('p', { class: 'soft' }, 'Become the greatest version of yourself, one adventure at a time.'),
        h('label', {}, 'What should your crew call you?', name),
        h('label', {}, 'Your great dream', dream),
        h('button', { type: 'submit', class: 'cta' }, 'Next: my goals'))
    ];
  }

  // The first draft of your world: you say what your goals are.
  let draft = null;
  function choosePage() {
    // Someone who already had the app starts with what they had ticked.
    const already = state.sessions.length > 0 || state.books.length > 0 || Object.keys(state.done).length > 0 || Date.now() - state.profile.since > 86400000;
    draft = draft || { picked: new Set(already ? GOALS.map(g => g.id) : []), extra: [], typed: '', busy: false };
    const tile = (key, label, picture) => h('button', {
      type: 'button', class: 'tile', 'aria-pressed': String(draft.picked.has(key)),
      onclick: () => { if (!draft.picked.delete(key)) draft.picked.add(key); render(); }
    }, picture, h('span', {}, label));

    const own = h('input', { type: 'text', maxlength: 40, placeholder: 'Anything else: pottery, handstands…', 'aria-label': 'Another goal' });
    own.value = draft.typed;
    own.addEventListener('input', () => { draft.typed = own.value; });

    const finish = async () => {
      draft.busy = true;
      render();
      state.mine = GOALS.filter(g => draft.picked.has(g.id)).map(g => g.id);
      for (const [label, icon, sea] of STARTERS) {
        if (draft.picked.has(`new:${label}`)) await makeGoal({ name: label, sea, icon: await findIcon(icon) });
      }
      for (const name of draft.extra) if (draft.picked.has(`own:${name}`)) await makeGoal({ name });
      draft = null;
      save();
      nav.tab = 'today';
      render();
    };

    const have = new Set(state.custom.map(c => c.name.toLowerCase()));
    return [
      h('div', { class: 'choose' },
        h('h1', {}, already ? 'Which goals are yours?' : 'What do you want to get good at?'),
        h('p', { class: 'soft' }, 'Tap all that are yours. Each becomes an island. You can add more any day.'),
        h('div', { class: 'tiles' },
          GOALS.map(g => tile(g.id, g.name, namedIcon(KIT[g.id].icon, 'tile-icon'))),
          STARTERS.filter(([label]) => !have.has(label.toLowerCase())).map(([label, icon]) => tile(`new:${label}`, label, namedIcon(icon, 'tile-icon'))),
          draft.extra.map(name => tile(`own:${name}`, name, namedIcon(name, 'tile-icon')))),
        h('form', {
          class: 'add-own',
          onsubmit: e => {
            e.preventDefault();
            const name = own.value.trim();
            if (!name) { own.focus(); return; }
            const ready = templateNamed(name);
            if (ready) draft.picked.add(ready.id);
            else {
              if (!draft.extra.includes(name)) draft.extra.push(name);
              draft.picked.add(`own:${name}`);
            }
            draft.typed = '';
            render();
          }
        }, own, h('button', { type: 'submit', class: 'ghost' }, 'Add')),
        h('button', { class: 'cta', disabled: draft.busy || (!draft.picked.size && !state.custom.length), onclick: finish }, draft.busy ? 'Making your islands…' : 'Make my islands'))
    ];
  }

  /* ---------- home: the things that make you who you are ---------- */

  // The icon of a goal, like an app's on a phone. A picture you chose yourself is kept.
  function appIcon(goal, className = 'app-icon') {
    const drawn = goal.own ? null : AppIcons.of(goal.custom ? goal.base : goal.id); // a new name keeps its drawing
    if (!drawn) return h('span', { class: `${className} own-picture`, 'aria-hidden': 'true' }, badge(goal, 'app-picture'));
    const icon = svg(drawn.drawing, '0 0 60 60', className);
    icon.style.background = drawn.colour;
    return icon;
  }

  // Reading still wants you today until the day's pages are read.
  const pagesLeftToday = () => (state.goals.pages ? Math.max(0, state.goals.pages - (pagesByDay().get(dayNumber(Date.now())) || 0)) : 0);
  const alertFor = goal => (goal.id === 'reading' ? pagesLeftToday() : 0);

  // One goal on the home screen: its icon, with its name under it.
  function meCard(goal, open) {
    const left = alertFor(goal);
    return h('button', { type: 'button', class: 'me-card home-item', 'data-id': goal.id, onclick: open },
      h('span', { class: 'app-slot' }, appIcon(goal), left > 0 && h('span', { class: 'alert', role: 'img', 'aria-label': `${plural(left, 'page')} left today` }, Math.min(left, 999))),
      h('b', { class: 'me-name' }, goal.name));
  }

  /* A goal that has something to tell gets a widget, half the screen wide, like a phone's. For now, that is
     Book Island: your streak, the book you last had in your hands, and what is left to read today. */

  // The one with the newest note of reading, or else the one most newly started.
  function lastPicked() {
    const touched = book => Math.max(book.added, book.started || 0,
      state.reading && state.reading.bookId === book.id ? state.reading.start : 0,
      ...state.log.filter(e => e.bookId === book.id && e.pages >= 0).map(e => e.date),
      ...state.sessions.filter(s => s.bookId === book.id).map(s => s.date));
    return readingNow().sort((a, b) => touched(b) - touched(a))[0];
  }

  // the number big, to spur you on
  const pagesLeft = n => h('span', { class: 'widget-left' }, h('b', {}, n), ` ${n === 1 ? 'page' : 'pages'} left`);

  function readingWidget(goal) {
    const streak = streakOf(readingDays());
    const book = lastPicked();
    const island = extra => push({ name: 'goal', id: goal.id, ...extra });
    const where = !book ? '' : book.pages ? `page ${book.page} of ${book.pages}` : book.page ? `page ${book.page}` : '';
    const nothing = state.books.length ? 'Pick a book' : 'Add a book';
    // the cover carries on with the book; with nothing in your hands, it leads to the next one
    const cover = book
      ? h('button', { type: 'button', class: 'widget-book', 'aria-label': [`Keep reading ${book.title}`, where].filter(Boolean).join(', '), onclick: () => openBook(book) }, bookFace(book))
      : h('button', { type: 'button', class: 'widget-book none', 'aria-label': nothing, onclick: () => (state.books.length ? island() : push({ name: 'book', id: '' })) },
        h('span', { class: 'widget-gap' }, '+'));
    const left = alertFor(goal);
    return h('div', { class: 'widget-slot home-item', 'data-id': goal.id, 'data-wide': '1' },
      h('div', { class: 'widget' },
        left > 0 && h('span', { class: 'alert dot', role: 'img', 'aria-label': `${plural(left, 'page')} left today` }),
        // anywhere else on it opens the island
        h('button', { type: 'button', class: 'widget-open', 'aria-label': 'Open Book Island', onclick: () => island() }),
        h('div', { class: 'widget-top' },
          cover,
          h('div', { class: 'widget-side' },
            streak.current > 0 && h('span', { class: `widget-streak${streak.today ? ' lit' : ''}`, role: 'img', 'aria-label': `Reading streak: ${plural(streak.current, 'day')}` }, flame(), streak.current),
            // what is left of the book; without its number of pages, the page you are on
            book && (book.pages > 0 || book.page > 0) && h('span', { class: 'widget-where' },
              book.pages > 0 && h('span', { class: 'progress' }, h('span', { style: `width:${Math.round(Math.min(1, book.page / book.pages) * 100)}%` })),
              book.pages > 0 ? pagesLeft(Math.max(0, book.pages - book.page)) : `page ${book.page}`),
            !book && h('span', { class: 'widget-where' }, nothing))),
        state.books.length > 0 && todayStrip('Log your page', () => {
          nav.home = { sheet: state.goals.pages ? 'log' : 'goals' }; // with no goal yet, ask for one
          render();
        })),
      h('button', { type: 'button', class: 'me-card', onclick: () => island() }, h('b', { class: 'me-name' }, goal.name)));
  }

  const WIDGETS = { reading: readingWidget };
  const isWidget = goal => Boolean(WIDGETS[goal.id]) && !state.home.icons[goal.id];

  // Your goals where you put them. Until you move something, widgets come first.
  function homeOrder(goals) {
    const rank = goal => { const i = state.home.order.indexOf(goal.id); return i < 0 ? state.home.order.length : i; };
    return [...goals].sort((a, b) => rank(a) - rank(b) || Number(isWidget(b)) - Number(isWidget(a)));
  }

  const MENU = {
    widget: '<path d="M4 4h16v16H4z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M4 14h16" stroke="currentColor" stroke-width="2.2"/>',
    icon: '<rect x="6" y="6" width="12" height="12" rx="3.500" fill="currentColor"/>',
    rename: '<path d="M9 4c2 0 3 1 3 3v10c0 2-1 3-3 3M15 4c-2 0-3 1-3 3M15 20c-2 0-3-1-3-3M9.500 12h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    move: '<path d="M12 3v18M3 12h18M9 6l3-3l3 3M9 18l3 3l3-3M6 9l-3 3l3 3M18 9l3 3l-3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
  };

  function setEditing(on) {
    nav.editing = on;
    // only a class, so the icon under your finger is not drawn again
    if (on) view.classList.add('editing-home');
    else render();
  }

  // What holding an icon or a widget offers.
  function homeActions(id) {
    const goal = findGoal(id);
    const action = (label, icon, run) => ({ label, icon: () => svg(icon), run });
    const redraw = () => { save(); render(); };
    return [
      id === 'reading' && action('Log my page', BAR.log, () => { nav.home = { sheet: 'log' }; render(); }),
      WIDGETS[id] && (isWidget(goal)
        ? action('Turn into an icon', MENU.icon, () => { state.home.icons[id] = true; redraw(); })
        : action('Turn into a widget', MENU.widget, () => { delete state.home.icons[id]; redraw(); })),
      action('Rename', MENU.rename, () => { nav.home = { sheet: { rename: id } }; render(); }),
      action('Move', MENU.move, () => setEditing(true))
    ].filter(Boolean);
  }

  function renameWindow(goal) {
    const close = () => { nav.home = { sheet: null }; render(); };
    const first = goal.custom ? goal.base : GOALS.find(g => g.id === goal.id).name;
    const input = h('input', { type: 'text', maxlength: 20, 'aria-label': 'Name', enterkeyhint: 'done' });
    input.value = goal.name;
    afterRender.push(() => input.focus());
    return popUp('Rename', close, h('form', {
      class: 'goals-form',
      onsubmit: e => {
        e.preventDefault();
        const name = input.value.trim();
        if (name && name !== first) state.home.names[goal.id] = name;
        else delete state.home.names[goal.id]; // nothing puts the first name back
        input.blur();
        save();
        close();
      }
    }, input, h('button', { type: 'submit', class: 'cta' }, 'Save')));
  }

  // The pop-ups that open over the home screen.
  function homeSheet() {
    const sheet = nav.home.sheet;
    const close = () => { nav.home = { sheet: null }; render(); };
    if (sheet === 'log') return logWindow(nav.home);
    if (sheet === 'goals') return popUp('Reading goals', close, goalsForm(close));
    const goal = sheet && findGoal(sheet.rename);
    return goal ? renameWindow(goal) : null;
  }

  function todayTab() {
    const active = state.active && findQuest(state.active.questId);
    const practising = state.practice && findGoal(state.practice.goalId);
    const mine = allGoals().filter(g => !state.paused[g.id]);
    const choose = mood => {
      nav.mood = nav.mood === mood ? '' : mood;
      if (nav.mood) state.mood = nav.mood;
      save();
      render();
      // bring the suggestions into sight, after the screen has been put back where it was
      if (nav.mood) requestAnimationFrame(() => view.querySelector('.nudges')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
    };
    return [
      h('header', { class: 'hello' },
        h('h1', {}, 'Hello, ', h('b', {}, state.profile.name)),
        h('button', { class: 'avatar', 'aria-label': 'Your wanted poster', onclick: () => goTab('me') }, avatar()),
        h('button', { type: 'button', class: 'home-done', onclick: () => setEditing(false) }, 'Done')),
      h('h2', { class: 'ask' }, 'What do you want to improve today?'),
      state.news && h('div', { class: 'banner' },
        h('span', {}, 'A new look! What you logged before is in your Journal.'),
        h('button', { class: 'link', onclick: () => { state.news = false; save(); render(); } }, 'OK')),
      practising && h('button', { class: 'banner continue', onclick: () => push({ name: 'practise' }) },
        h('span', {}, `Still practising: ${practising.name}`), h('b', {}, '›')),
      active && h('button', { class: 'banner continue', onclick: () => push({ name: 'quest', id: active.id }) },
        h('span', {}, `Continue: ${fill(active.title)}`), h('b', {}, '›')),
      h('div', { class: 'me-grid' },
        HomeScreen.place([
          ...homeOrder(mine).map(goal => (isWidget(goal) ? WIDGETS[goal.id](goal) : meCard(goal, () => push({ name: 'goal', id: goal.id })))),
          h('button', { type: 'button', class: 'me-card add home-item', onclick: () => push({ name: 'newgoal' }) }, h('i', { class: 'app-icon', 'aria-hidden': 'true' }, '+'), h('b', { class: 'me-name' }, 'New goal'))
        ])),
      mine.length > 0 && [
        h('h2', { class: 'small-title' }, 'Not sure? How do you feel?'),
        moodRow(nav.mood, choose),
        nav.mood && h('div', { class: 'nudges' }, suggestions(nav.mood).map(goal => {
          const idea = nudge(goal, nav.mood);
          return h('button', { class: 'nudge-row', onclick: idea.go },
            appIcon(goal),
            h('span', { class: 'goal-info' }, h('b', {}, goal.name), h('span', {}, idea.say)),
            h('i', { 'aria-hidden': 'true' }, '›'));
        }))
      ],
      homeSheet()
    ];
  }

  /* ---------- a helping hand, when you cannot choose ---------- */

  const moodRow = (chosen, pick) => h('div', { class: 'moods', role: 'group', 'aria-label': 'How do you feel?' }, MOODS.map(mood =>
    h('button', { class: 'mood', 'aria-pressed': String(chosen === mood), onclick: () => pick(mood) },
      h('span', {}, svg(MOOD_ICONS[mood], '0 0 30 30')), MOOD_NAMES[mood])));

  // The verb for actually doing this goal's things.
  const DOING = { piano: 'practise', magic: 'practise', sewing: 'work on', watercolour: 'paint', explore: 'go and see', curiosity: 'read about' };

  // What would suit this goal in this mood, from what you told the app you are working on.
  function nudge(goal, mood) {
    const to = next => () => push(next);
    const clock = item => () => startPractice(goal.id, item && item.id);

    if (goal.id === 'reading') {
      const now = currentBook();
      const next = state.books.find(b => b.status === 'want');
      const line = state.passages[Math.floor(chance(dayKey(Date.now())) * state.passages.length) % state.passages.length];
      const open = book => to({ name: 'book', id: book.id });
      const fire = book => to({ name: 'read', id: book.id });
      if (!now && !next) return { say: 'Choose a story that is calling you.', label: 'Add a book', go: to({ name: 'book', id: '' }) };
      if (!now) return { say: `Start something new: ${next.title}.`, label: 'Look at it', go: open(next) };
      if (mood === 'tired' && line && findBook(line.bookId)) return { say: 'Go gently: reread a line you loved, and see where it takes you.', label: 'Read my lines', go: open(findBook(line.bookId)) };
      if (mood === 'tired') return { say: `Just a few quiet pages of ${now.title}, by the fire.`, label: 'Read a little', go: fire(now) };
      if (mood === 'curious' && next) return { say: `Peek at your next world: ${next.title}.`, label: 'Look at it', go: open(next) };
      if (mood === 'restless') return { say: `Put the phone down and give ${now.title} fifteen minutes.`, label: 'Read now', go: fire(now) };
      if (mood === 'creative') return { say: `Read ${now.title} and keep one line you love.`, label: 'Read now', go: fire(now) };
      return { say: `Pick up ${now.title} for ten pages.`, label: 'Open it', go: open(now) };
    }

    if (VOYAGES[goal.id]) {
      const [stage, invent, groove] = VOYAGES[goal.id];
      if (mood === 'tired') return { say: 'Just play something you love, with no aim at all.', label: 'Start the clock', go: clock() };
      const begun = [stage, invent, groove].find(v => v.steps.some(s => state.ticks[s.id]) && v.steps.some(s => !state.ticks[s.id]));
      const wish = { restless: stage, creative: invent, curious: groove }[mood] || begun || stage;
      const voyage = [wish, stage, invent, groove].find(v => v.steps.some(s => !state.ticks[s.id]));
      if (voyage) {
        const step = voyage.steps.find(s => !state.ticks[s.id]);
        return { say: `${voyage.name}: ${step.name.charAt(0).toLowerCase()}${step.name.slice(1)}.`, label: 'Show me how', go: to({ name: 'voyage', goalId: goal.id, id: voyage.id }) };
      }
    }

    const thing = kitOf(goal.id).thing;
    const verb = DOING[goal.id] || 'work on';
    const items = itemsOf(goal.id);
    const now = doing(goal.id)[0];
    const someday = items.find(i => i.status === 'someday');
    const got = items.find(i => i.status === 'done');
    const see = item => to({ name: 'item', id: item.id });
    const add = say => ({ say, label: `Add a ${thing}`, go: to({ name: 'newitem', goalId: goal.id }) });

    if (mood === 'tired') {
      if (got) return { say: `Just enjoy it: ${got.name}, which you already can do.`, label: 'Start the clock', go: clock(got) };
      if (now && linkIn(now.from)) return { say: `Take it easy: only watch how ${now.name} is done.`, label: 'Open it', go: see(now) };
      return { say: 'Ten gentle minutes, with nothing to prove.', label: 'Start the clock', go: clock(now) };
    }
    if (mood === 'restless') {
      return now
        ? { say: `Use that energy: ${verb} ${now.name} now.`, label: 'Start the clock', go: clock(now) }
        : { say: 'Use that energy: start the clock and begin.', label: 'Start the clock', go: clock() };
    }
    if (mood === 'curious') {
      if (goal.id === 'curiosity' && nextLesson(goal)) return { say: 'Here is something you do not know yet.', label: 'Tell me', go: to({ name: 'quest', id: nextLesson(goal).id }) };
      if (now && !now.from) return { say: `Hunt down a good video or guide for ${now.name}.`, label: 'Open it', go: see(now) };
      return add(`What are you curious about? Put a new ${thing} on your board.`);
    }
    if (mood === 'creative') {
      return now
        ? { say: `Film a try of ${now.name}, however rough.`, label: 'Open it', go: see(now) }
        : { say: 'Make something of your own, with no lesson.', label: 'Start the clock', go: clock() };
    }
    // bored: something fresh
    if (someday) return { say: `Try something new: ${someday.name}.`, label: 'Open it', go: see(someday) };
    if (now) return { say: `Have another go at ${now.name}.`, label: 'Open it', go: see(now) };
    return add(`Choose your first ${thing}.`);
  }

  /* ---------- voyages: the way to a big aim, its badges and its adventures ---------- */

  const STEP_REWARD = 500000;
  const BADGE_REWARD = 5000000;
  const voyagesOf = goalId => VOYAGES[goalId] || [];
  const tasksOf = voyageId => state.tasks.filter(t => t.voyage === voyageId);
  const earned = badge => badge.needs.every(id => state.ticks[id]);
  const badgesOf = goalId => BADGES.filter(b => b.goalId === goalId);

  const medal = badge => svg(`<path d="M13 2h9l5 16h-9z" fill="${earned(badge) ? '#e4664e' : '#d8cfc9'}"/><path d="M35 2h-9l-5 16h9z" fill="${earned(badge) ? '#f5a742' : '#e3dbd5'}"/><circle cx="24" cy="31" r="15" fill="${earned(badge) ? badge.colour : '#d8cfc9'}"/><circle cx="24" cy="31" r="11" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/><path d="M24 23.5l2.3 4.7l5.2.8l-3.8 3.6l.9 5.2l-4.6-2.5l-4.6 2.5l.9-5.2l-3.8-3.6l5.2-.8z" fill="#fff"/>`, '0 0 48 48', 'medal');

  const badgeRow = list => h('div', { class: 'badges' }, list.map(badge => h('figure', { class: earned(badge) ? '' : 'locked', title: badge.about },
    medal(badge), h('figcaption', {}, badge.name))));

  const stepLink = link => h('a', { class: 'step-link', href: link.url, target: '_blank', rel: 'noopener noreferrer' },
    h('i', { 'aria-hidden': 'true' }, link.video ? '▶' : '↗'), h('span', {}, link.label));

  // Ticking (or unticking) keeps the journal and the bounty in step, and notices new badges.
  function mark(goalId, id, name, done, change) {
    const before = badgesOf(goalId).filter(earned); // which you had before this tick
    change();
    const note = (questId, story) => {
      state.sessions.unshift({ id: Store.uid(), date: Date.now(), goalId, questId, title: story, story, minutes: 0, note: '', feeling: '' });
    };
    const forget = questId => { state.sessions = state.sessions.filter(s => s.questId !== questId); };
    if (done) {
      state.bounty += STEP_REWARD;
      note(`step:${id}`, `Done: ${name}.`);
    } else {
      state.bounty = Math.max(0, state.bounty - STEP_REWARD);
      forget(`step:${id}`);
    }
    const after = badgesOf(goalId).filter(earned);
    before.filter(b => !after.includes(b)).forEach(b => { state.bounty = Math.max(0, state.bounty - BADGE_REWARD); forget(`badge:${b.id}`); });
    const won = after.filter(b => !before.includes(b));
    won.forEach(b => { state.bounty += BADGE_REWARD; note(`badge:${b.id}`, `You earned “${b.name}”.`); });
    save();
    // a first is worth remembering
    if (won.length) push({ name: 'moment', goalId, badge: won[0].id });
    else render();
  }

  function voyageCards(goal) {
    const list = voyagesOf(goal.id);
    return list.length > 0 && [
      h('h2', {}, 'Where I am going'),
      list.map(v => {
        const own = tasksOf(v.id);
        const done = v.steps.filter(s => state.ticks[s.id]).length + own.filter(t => t.done).length;
        const total = v.steps.length + own.length;
        const next = v.steps.find(s => !state.ticks[s.id]);
        return h('button', { class: 'voyage-card', style: `--voyage:${v.colour}`, onclick: () => push({ name: 'voyage', goalId: goal.id, id: v.id }) },
          h('b', {}, v.name),
          h('span', { class: 'soft small' }, v.aim),
          bar(done / total),
          h('span', { class: 'small' }, next ? `Next: ${next.name}` : 'All done. What a voyage.'));
      }),
      badgeRow(badgesOf(goal.id))
    ];
  }

  function voyagePage(page) {
    const goal = findGoal(page.goalId);
    const voyage = voyagesOf(page.goalId).find(v => v.id === page.id);
    if (!goal || !voyage) { nav.stack = []; return todayTab(); }
    const own = tasksOf(voyage.id);
    const next = voyage.steps.find(s => !state.ticks[s.id]);
    page.open = page.open === undefined ? (next ? next.id : '') : page.open;
    const done = voyage.steps.filter(s => state.ticks[s.id]).length + own.filter(t => t.done).length;

    const box = (checked, name, flip) => h('button', { class: `tick-box${checked ? ' on' : ''}`, role: 'checkbox', 'aria-checked': String(checked), 'aria-label': `${checked ? 'Done' : 'Mark as done'}: ${name}`, onclick: flip }, checked ? '✓' : '');
    const unless = name => !confirm(`Untick “${name}”?`);

    const stepRow = step => {
      const checked = Boolean(state.ticks[step.id]);
      const open = page.open === step.id;
      return h('div', { class: `step${checked ? ' done' : ''}`, 'data-step': step.id },
        box(checked, step.name, () => {
          if (checked && unless(step.name)) return;
          page.open = undefined;
          mark(goal.id, step.id, step.name, !checked, () => { if (checked) delete state.ticks[step.id]; else state.ticks[step.id] = Date.now(); });
        }),
        h('div', { class: 'step-body' },
          h('button', { class: 'plain step-name', 'aria-expanded': String(open), onclick: () => { page.open = open ? '' : step.id; render(); } }, step.name),
          open && [h('p', {}, step.how), (step.links || []).map(stepLink)]));
    };

    const name = h('input', { type: 'text', maxlength: 100, placeholder: 'A task of your own', 'aria-label': 'A task of your own' });
    return [
      pageHead(voyage.name),
      h('div', { class: 'pad voyage', style: `--voyage:${voyage.colour}` },
        h('p', { class: 'soft' }, voyage.aim),
        bar(done / (voyage.steps.length + own.length)),
        voyage.steps.map(stepRow),
        own.map(task => h('div', { class: `step${task.done ? ' done' : ''}` },
          box(Boolean(task.done), task.name, () => {
            if (task.done && unless(task.name)) return;
            const done = !task.done;
            mark(goal.id, task.id, task.name, done, () => { task.done = done ? Date.now() : 0; });
          }),
          h('div', { class: 'step-body' }, h('span', { class: 'step-name' }, task.name),
            h('button', {
              class: 'link',
              onclick: () => {
                if (!confirm(`Remove “${task.name}”?`)) return;
                state.tasks = state.tasks.filter(t => t.id !== task.id);
                save();
                render();
              }
            }, 'Remove')))),
        h('form', {
          class: 'add-own',
          onsubmit: e => {
            e.preventDefault();
            if (!name.value.trim()) { name.focus(); return; }
            state.tasks.push({ id: `t_${Store.uid()}`, voyage: voyage.id, name: name.value.trim(), added: Date.now(), done: 0 });
            save();
            render();
          }
        }, name, h('button', { type: 'submit', class: 'ghost' }, 'Add')),
        badgeRow(badgesOf(goal.id).filter(b => b.needs.some(id => voyage.steps.some(s => s.id === id)))))
    ];
  }

  /* ---------- adventures: the moments worth keeping ---------- */

  const momentsOf = goalId => state.moments.filter(m => m.goalId === goalId).sort((a, b) => b.date - a.date);
  const mediaOf = momentId => memories.filter(m => m.momentId === momentId);
  const momentLine = m => [m.where, m.who && `with ${m.who}`, Film.niceDate(m.date)].filter(Boolean).join(' · ');

  function polaroid(moment) {
    const picture = mediaOf(moment.id)[0];
    const goal = findGoal(moment.goalId);
    return h('button', { class: 'polaroid', onclick: () => push({ name: 'adventure', id: moment.id }) },
      h('span', { class: 'polaroid-picture' }, picture && picture.thumb ? h('img', { class: 'polaroid-photo', src: picture.thumb, alt: '' }) : goal && badge(goal, 'polaroid-icon')),
      h('b', {}, moment.title),
      h('span', { class: 'soft small' }, momentLine(moment)));
  }

  function adventures(goal) {
    const list = momentsOf(goal.id);
    return [
      h('h2', {}, 'My adventures'),
      !list.length && h('p', { class: 'soft' }, 'The day something happens worth telling, keep it here.'),
      list.length > 0 && h('div', { class: 'polaroids' }, list.map(polaroid)),
      h('button', { class: 'ghost wide', onclick: () => push({ name: 'moment', goalId: goal.id }) }, '+ Keep an adventure')
    ];
  }

  function momentPage(page) {
    const goal = findGoal(page.goalId);
    if (!goal) { nav.stack = []; return todayTab(); }
    const won = BADGES.find(b => b.id === page.badge);
    page.values = page.values || { title: won ? won.name : '', where: '', who: '', felt: '' };
    const field = (key, el) => {
      el.value = page.values[key];
      el.addEventListener('input', () => { page.values[key] = el.value; });
      return el;
    };
    const title = field('title', h('input', { type: 'text', maxlength: 80 }));
    const pick = () => {
      picker.onchange = () => {
        const file = picker.files[0];
        picker.value = '';
        if (!file || !/^(video|image)\//.test(file.type)) return;
        page.file = file;
        render();
      };
      picker.click();
    };
    const button = h('button', { type: 'submit', class: 'cta' }, 'Keep this adventure');
    return [
      pageHead('An adventure'),
      h('form', {
        class: 'pad',
        onsubmit: async e => {
          e.preventDefault();
          if (!title.value.trim()) { title.focus(); return; }
          button.disabled = true;
          const { where, who, felt } = page.values;
          const moment = { id: Store.uid(), goalId: goal.id, badge: page.badge || '', title: title.value.trim(), where: where.trim(), who: who.trim(), felt: felt.trim(), date: Date.now() };
          if (page.file) {
            const url = URL.createObjectURL(page.file);
            const type = page.file.type.startsWith('video/') ? 'video' : 'photo';
            const meta = { id: Store.uid(), goalId: goal.id, sessionId: '', itemId: '', momentId: moment.id, date: moment.date, type, caption: moment.title, size: page.file.size, thumb: await makeThumb(url, type) };
            URL.revokeObjectURL(url);
            try {
              await Store.media.add(meta, page.file);
              memories = memories.concat(meta).sort((a, b) => a.date - b.date);
            } catch (err) {
              alert('There was not enough room for the video. The adventure is kept without it.');
            }
          }
          state.moments.push(moment);
          save();
          if (nav.stack.at(-1) === page) pop();
        }
      },
        won && h('div', { class: 'won' }, medal(won), h('h2', {}, `You earned “${won.name}”!`), h('p', { class: 'soft' }, won.about)),
        h('label', {}, 'What happened?', title),
        h('button', { type: 'button', class: 'ghost wide', onclick: pick }, page.file ? 'Change the video or photo' : '+ Add a video or photo'),
        page.file && h('p', { class: 'soft small' }, `Ready: ${page.file.name}`),
        h('label', {}, 'Where were you? (optional)', field('where', h('input', { type: 'text', maxlength: 80 }))),
        h('label', {}, 'Who was there? (optional)', field('who', h('input', { type: 'text', maxlength: 80 }))),
        h('label', {}, 'How did it feel? (optional)', field('felt', h('textarea', { maxlength: 2000 }))),
        button,
        h('button', { type: 'button', class: 'link center', onclick: pop }, 'Not now'))
    ];
  }

  function adventurePage(page) {
    const moment = state.moments.find(m => m.id === page.id);
    if (!moment) { nav.stack.pop(); return nav.stack.length ? PAGES[nav.stack.at(-1).name](nav.stack.at(-1)) : journalTab(); }
    const won = BADGES.find(b => b.id === moment.badge);
    const media = mediaOf(moment.id);
    return [
      pageHead('An adventure'),
      h('div', { class: 'pad' },
        h('div', { class: 'polaroid big' },
          media.length > 0 && h('div', { class: 'grid' }, media.map(thumb)),
          h('h2', {}, moment.title),
          h('p', { class: 'soft' }, momentLine(moment)),
          moment.felt && h('p', {}, moment.felt),
          won && h('div', { class: 'badges' }, h('figure', {}, medal(won), h('figcaption', {}, won.name)))),
        h('button', {
          class: 'link center',
          onclick: () => {
            if (!confirm('Delete this adventure? Its video stays in your memories.')) return;
            state.moments = state.moments.filter(m => m.id !== moment.id);
            save();
            pop();
          }
        }, 'Delete'))
    ];
  }

  /* ---------- a quest, step by step ---------- */

  function questPage(page) {
    const quest = findQuest(page.id);
    if (!quest) { nav.stack.pop(); return todayTab(); }
    const goal = quest.goal;
    const index = goal.lessons.findIndex(l => l.id === quest.id);
    const resume = state.active && state.active.questId === quest.id ? state.active.move : 0;
    const sub = index < 0 ? goal.name : quest.fact ? goal.name : `${goal.name} · lesson ${index + 1} of ${goal.lessons.length}`;
    return [
      h('div', { class: 'hero' }, artImage(goal.art, 'hero-art'), backButton()),
      h('div', { class: 'sheet' },
        h('div', { class: 'title-row' },
          h('div', {}, h('h1', {}, fill(quest.title)), h('p', { class: 'soft' }, sub)),
          h('span', { class: 'chip' }, duration(quest.min))),
        h('div', { class: 'need' }, h('b', {}, 'You need'), h('span', {}, fill(quest.need))),
        quest.diagram && h('img', { class: 'diagram', src: quest.diagram, alt: 'Wallet pattern: outside and lining 24 by 11.5 cm, two pockets 11 by 11 cm' }),
        quest.fact
          ? h('p', { class: 'soft' }, 'A two-minute story to keep forever.')
          : [
            h('h2', {}, `${quest.moves.length} ${quest.moves.length === 1 ? 'move' : 'moves'}, one at a time`),
            h('ol', { class: 'moves' }, quest.moves.map(([title, text], i) =>
              h('li', { class: i === resume ? 'now' : '' },
                h('span', { class: 'num' }, i + 1), h('span', {}, h('b', {}, `${title}. `), fill(text)))))
          ],
        h('button', {
          class: 'cta',
          onclick: () => {
            state.active = { questId: quest.id, move: resume };
            save();
            push({ name: 'play' });
          }
        }, quest.fact ? 'Tell me' : resume ? `Continue move ${resume + 1}` : 'Start move 1'),
        index >= 0 && !quest.fact && !state.done[quest.id] && h('button', {
          class: 'link center',
          onclick: () => {
            if (!confirm('Tick this lesson as already learned? No doubloons for past deeds.')) return;
            state.done[quest.id] = 1;
            state.skipped[quest.id] = true;
            if (state.active && state.active.questId === quest.id) state.active = null;
            save();
            pop();
          }
        }, 'I already know this'))
    ];
  }

  function timer(minutes) {
    const button = h('button', { class: 'timer' }, `Start a ${minutes}-minute timer`);
    let ends = 0;
    button.addEventListener('click', () => {
      clearInterval(ticker);
      if (ends) { ends = 0; button.textContent = `Start a ${minutes}-minute timer`; return; }
      ends = Date.now() + minutes * 60000;
      const draw = () => {
        const left = Math.max(0, Math.round((ends - Date.now()) / 1000));
        button.textContent = left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} · tap to stop` : 'Time! Well done.';
        if (!left) clearInterval(ticker);
      };
      draw();
      ticker = setInterval(draw, 500);
    });
    return button;
  }

  function playPage() {
    const quest = state.active && findQuest(state.active.questId);
    if (!quest) { nav.stack = []; return todayTab(); }
    const i = Math.min(state.active.move, quest.moves.length - 1);
    const [title, text, minutes] = quest.moves[i];
    const step = move => { state.active.move = move; save(); render(); };
    const last = i === quest.moves.length - 1;
    return [
      h('div', { class: 'play-top' },
        h('button', { class: 'round', 'aria-label': 'Leave this quest for now', onclick: pop },
          svg('<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>')),
        h('div', { class: 'dots', role: 'img', 'aria-label': `Move ${i + 1} of ${quest.moves.length}` },
          quest.moves.map((m, j) => h('span', { class: j <= i ? 'on' : '' }))),
        h('span', { class: 'round spacer' })),
      artImage(quest.goal.art, 'play-art'),
      h('div', { class: 'play-text' },
        h('p', { class: 'soft' }, `${fill(quest.title)} · ${i + 1} of ${quest.moves.length}`),
        h('h1', {}, title),
        h('p', { class: 'move-text' }, fill(text)),
        quest.diagram && h('img', { class: 'diagram', src: quest.diagram, alt: 'Wallet pattern with measurements' }),
        minutes && timer(minutes)),
      h('div', { class: 'play-actions' },
        i > 0 && h('button', { class: 'ghost', onclick: () => step(i - 1) }, 'Back'),
        h('button', { class: 'cta', onclick: () => (last ? complete(quest) : step(i + 1)) }, last ? 'I did it' : 'Next move'))
    ];
  }

  function complete(quest) {
    const session = {
      id: Store.uid(), date: Date.now(), goalId: quest.goal.id, questId: quest.id,
      title: fill(quest.title), story: fill(quest.story), minutes: quest.min, note: '', feeling: ''
    };
    state.sessions.unshift(session);
    state.done[quest.id] = (state.done[quest.id] || 0) + 1;
    delete state.skipped[quest.id];
    state.bounty += quest.min * Store.PER_MINUTE;
    if (quest.fact) state.facts.unshift({ id: Store.uid(), date: Date.now(), topic: quest.title, text: quest.fact });
    state.active = null;
    save();
    nav.stack = [{ name: 'done', sessionId: session.id }];
    render();
  }

  function donePage(page) {
    const session = state.sessions.find(s => s.id === page.sessionId);
    if (!session) { nav.stack = []; return todayTab(); }
    const quest = findQuest(session.questId);
    const goal = quest ? quest.goal : findGoal(session.goalId);
    const item = session.itemId && findItem(session.itemId);
    const attached = memories.filter(m => m.sessionId === session.id);
    const feelings = quest && quest.taste ? ['Loved it', 'Not sure', 'Not for me'] : ['Loved it', 'Okay', 'Hard'];
    const note = h('textarea', { maxlength: 2000, 'aria-label': 'Note', oninput: () => { session.note = note.value.trim(); save(); } });
    note.value = session.note;
    const book = quest && quest.page && currentBook();
    const pageNumber = h('input', {
      type: 'number', inputmode: 'numeric', min: 1,
      oninput: () => {
        const reached = Math.max(0, Number(pageNumber.value) || 0);
        if (book) book.page = book.pages ? Math.min(reached, book.pages) : reached;
        else state.page = reached;
        save();
      }
    });
    const reached = book ? book.page : state.page;
    if (reached) pageNumber.value = reached;

    return [
      goalPicture(goal, 'done-art'),
      h('div', { class: 'sheet center-text' },
        h('h1', {}, 'You did it!'),
        h('p', {}, session.story),
        h('p', { class: 'reward' }, `+ ${money(session.minutes * Store.PER_MINUTE)} doubloons`),
        h('div', { class: 'keep' },
          h('h2', {}, item ? 'Film your try' : quest && quest.record ? 'Add your video' : 'Keep this moment'),
          attached.length > 0 && h('div', { class: 'grid' }, attached.map(thumb)),
          h('button', { class: quest && quest.record && !attached.length ? 'cta' : 'ghost', onclick: () => addMemory(session.goalId, session.id, session.itemId) },
            attached.length ? 'Add another' : 'Add a video or photo')),
        item && item.status !== 'done' && h('button', { class: 'ghost wide', onclick: () => setStatus(item, 'done') }, `${kitOf(item.goalId).done}!`),
        item && item.status === 'done' && h('p', { class: 'reward' }, `${kitOf(item.goalId).done}!`),
        h('h2', {}, 'How was it?'),
        h('div', { class: 'choices' }, feelings.map(feeling =>
          h('button', {
            'aria-pressed': String(session.feeling === feeling),
            onclick: () => {
              session.feeling = feeling;
              if (feeling === 'Not for me') state.paused[session.goalId] = true;
              else if (quest && quest.taste) delete state.paused[session.goalId];
              save();
              render();
            }
          }, feeling))),
        session.feeling === 'Not for me' && h('p', { class: 'soft' }, 'No problem, that was worth finding out. It is put away. You can bring it back on the Map.'),
        quest && quest.page && h('label', {}, book ? `Page you reached in ${book.title} (optional)` : 'Page you reached (optional)', pageNumber),
        book && h('button', { class: 'link center', onclick: () => finishBook(book) }, `I finished ${book.title}`),
        h('details', { open: Boolean(session.note) }, h('summary', {}, 'Add a note (optional)'), note),
        h('button', { class: 'cta', onclick: () => goTab('today') }, 'Done'))
    ];
  }

  /* ---------- videos and photos ---------- */

  function addMemory(goalId, sessionId, itemId) {
    picker.onchange = () => {
      const file = picker.files[0];
      picker.value = '';
      if (!file) return;
      if (!/^(video|image)\//.test(file.type)) { alert('Please choose a video or a photo.'); return; }
      push({ name: 'memory', file, goalId, sessionId, itemId });
    };
    picker.click();
  }

  function makeThumb(url, type) {
    return new Promise(resolve => {
      let settled = false;
      const finish = value => { if (!settled) { settled = true; resolve(value); } };
      setTimeout(() => finish(''), 8000);
      const draw = (source, width, height) => {
        const side = Math.min(width, height);
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 320;
        canvas.getContext('2d').drawImage(source, (width - side) / 2, (height - side) / 2, side, side, 0, 0, 320, 320);
        return canvas.toDataURL('image/jpeg', 0.75);
      };
      if (type === 'photo') {
        const image = new Image();
        image.onload = () => finish(draw(image, image.naturalWidth, image.naturalHeight));
        image.onerror = () => finish('');
        image.src = url;
        return;
      }
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.preload = 'auto';
      const grab = () => { if (video.videoWidth) finish(draw(video, video.videoWidth, video.videoHeight)); };
      video.onloadeddata = () => {
        video.currentTime = Math.min(0.5, (video.duration || 1) / 2);
        setTimeout(grab, 2000); // some videos cannot skip ahead: take the frame there is
      };
      video.onseeked = grab;
      video.onerror = () => finish('');
      video.src = url;
      video.play().then(() => video.pause()).catch(() => {});
    });
  }

  function memoryPage(page) {
    if (!page.url) {
      page.url = URL.createObjectURL(page.file);
      pageUrls.push(page.url);
    }
    const type = page.file.type.startsWith('video/') ? 'video' : 'photo';
    const inputDate = ms => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    const date = h('input', { type: 'date', max: inputDate(Date.now()), required: true });
    date.value = inputDate(Math.min(page.file.lastModified || Date.now(), Date.now()));
    const caption = h('input', { type: 'text', maxlength: 100 });
    const goal = !page.goalId && h('select', {}, allGoals().map(g => h('option', { value: g.id }, g.name)));
    const button = h('button', { type: 'submit', class: 'cta' }, 'Keep this memory');
    const preview = type === 'video'
      ? h('video', { class: 'preview', src: page.url, controls: true, playsinline: true, preload: 'metadata' })
      : h('img', { class: 'preview', src: page.url, alt: 'Your photo' });

    return [
      pageHead('New memory'),
      h('form', {
        class: 'pad',
        onsubmit: async e => {
          e.preventDefault();
          button.disabled = true;
          button.textContent = 'Keeping it…';
          const [y, m, d] = date.value.split('-').map(Number);
          const chosen = date.value === inputDate(Date.now()) ? Date.now() : new Date(y, m - 1, d, 12).getTime();
          const meta = {
            id: Store.uid(), goalId: page.goalId || goal.value, sessionId: page.sessionId || '', itemId: page.itemId || '',
            date: chosen, type, caption: caption.value.trim(), size: page.file.size,
            thumb: await makeThumb(page.url, type)
          };
          try {
            await Store.media.add(meta, page.file);
          } catch (err) {
            alert('There was not enough room to keep this. Try a shorter video.');
            button.disabled = false;
            button.textContent = 'Keep this memory';
            return;
          }
          memories = memories.concat(meta).sort((a, b) => a.date - b.date);
          if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
          if (nav.stack.at(-1) === page) pop();
        }
      },
        preview,
        h('label', {}, 'When was this?', date),
        goal && h('label', {}, 'Which goal?', goal),
        h('label', {}, 'A few words (optional)', caption),
        type === 'video' && h('p', { class: 'soft small' }, 'Short clips are best, under a minute. Keep the original in Photos too.'),
        button)
    ];
  }

  function closeOverlay() {
    overlay.hidden = true;
    overlay.replaceChildren();
    overlay.className = '';
  }

  async function viewMemory(memory) {
    const blob = await Store.media.file(memory.id).catch(() => null);
    if (!blob) { alert('That memory could not be opened.'); return; }
    const url = URL.createObjectURL(blob);
    const close = () => { URL.revokeObjectURL(url); closeOverlay(); };
    const goal = findGoal(memory.goalId);
    overlay.className = 'film viewer';
    overlay.replaceChildren(
      memory.type === 'video'
        ? h('video', { src: url, controls: true, autoplay: true, playsinline: true })
        : h('img', { src: url, alt: memory.caption || 'Your photo' }),
      h('div', { class: 'film-top' },
        h('span', {}, `${goal ? `${goal.name} · ` : ''}${Film.niceDate(memory.date)}`),
        closeButton('Close', close)),
      h('div', { class: 'film-bottom' },
        memory.caption && h('p', {}, memory.caption),
        h('button', {
          class: 'film-button',
          onclick: async () => {
            if (!confirm('Delete this memory from the app? It cannot be brought back.')) return;
            await Store.media.remove(memory.id);
            memories = memories.filter(m => m.id !== memory.id);
            close();
            render();
          }
        }, 'Delete')));
    overlay.hidden = false;
  }

  async function openFilm(list, title, withGoal) {
    overlay.className = 'film';
    overlay.replaceChildren(h('div', { class: 'film-card' }, h('h2', {}, 'Gathering your memories…')));
    overlay.hidden = false;
    const items = [];
    for (const memory of list) {
      const blob = await Store.media.file(memory.id).catch(() => null);
      const goal = withGoal && findGoal(memory.goalId);
      if (blob) {
        items.push({
          type: memory.type, date: memory.date, url: URL.createObjectURL(blob),
          caption: [goal && goal.name, memory.caption].filter(Boolean).join(' · ')
        });
      }
    }
    if (!items.length) { closeOverlay(); alert('Those memories could not be opened.'); return; }
    Film.play(overlay, items, title, () => {
      items.forEach(i => URL.revokeObjectURL(i.url));
      overlay.className = '';
    });
  }

  /* ---------- goals ---------- */

  const ITEM_REWARD = 1000000;
  const STATUSES = [['someday', 'Someday'], ['doing', 'Working on'], ['done', 'Got it']];

  function goalRow(goal) {
    const minutes = minutesOf(goalSessions(goal.id));
    const items = itemsOf(goal.id);
    return h('button', { class: `goal-row${state.paused[goal.id] ? ' paused' : ''}`, onclick: () => push({ name: 'goal', id: goal.id }) },
      badge(goal, 'row-icon'),
      h('span', { class: 'goal-info' },
        h('b', {}, goal.name),
        h('span', { class: 'soft small' }, [level(minutes).name, minutes && duration(minutes)].filter(Boolean).join(' · ')),
        items.length > 0 && bar(items.filter(i => i.status === 'done').length / items.length)));
  }

  // Only ordinary web addresses are ever opened.
  function linkIn(text) {
    const found = /https?:\/\/\S+/i.exec(text) || /^\s*(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}(?:\/\S*)?\s*$/i.exec(text);
    if (!found) return '';
    const raw = found[0].trim();
    try {
      const url = new URL(/^https?:/i.test(raw) ? raw : `https://${raw}`);
      return /^https?:$/.test(url.protocol) ? url.href : '';
    } catch (e) { return ''; }
  }

  function learnFrom(item) {
    const url = linkIn(item.from);
    if (!url) return item.from ? h('p', {}, item.from) : null;
    const rest = item.from.replace(/https?:\/\/\S+/i, '').trim();
    return [
      rest && rest !== item.from.trim() && h('p', {}, rest),
      h('a', { class: 'ghost wide learn', href: url, target: '_blank', rel: 'noopener noreferrer' }, `Open ${new URL(url).hostname.replace(/^www\./, '')}`)
    ];
  }

  function startPractice(goalId, itemId) {
    state.practice = { goalId, itemId: itemId || '', start: Date.now() };
    save();
    push({ name: 'practise' });
  }

  function setStatus(item, status) {
    if (item.status === status) return;
    item.status = status;
    item.done = status === 'done' ? Date.now() : 0;
    // The first time you get something, the journal remembers it.
    if (status === 'done' && !state.sessions.some(s => s.itemId === item.id && s.questId === 'done')) {
      state.sessions.unshift({
        id: Store.uid(), date: Date.now(), goalId: item.goalId, itemId: item.id, questId: 'done', title: item.name,
        story: `You got it: ${item.name}.`, minutes: 0, note: '', feeling: ''
      });
      state.bounty += ITEM_REWARD;
    }
    save();
    render();
  }

  const triesOf = id => memories.filter(m => m.itemId === id);

  function itemCard(goal, item) {
    const tries = triesOf(item.id);
    const last = tries.at(-1);
    return h('button', { class: `item ${item.status}`, onclick: () => push({ name: 'item', id: item.id }) },
      h('span', { class: 'item-picture' }, last && last.thumb ? h('img', { class: 'item-photo', src: last.thumb, alt: '' }) : badge(goal, 'item-icon')),
      h('b', {}, item.name),
      tries.length > 0 && h('span', { class: 'soft small' }, `${tries.length} ${tries.length === 1 ? 'memory' : 'memories'}`));
  }

  // The board: everything you chose to learn or make, and how far each has come.
  function board(goal) {
    const kit = kitOf(goal.id);
    const items = itemsOf(goal.id);
    const section = (title, status) => {
      const list = items.filter(i => i.status === status);
      return list.length > 0 && [h('h3', { class: 'board-title' }, `${title} · ${list.length}`), h('div', { class: 'board' }, list.map(i => itemCard(goal, i)))];
    };
    return [
      h('h2', {}, goal.custom ? kit.things : `My ${kit.things.toLowerCase()}`),
      !items.length && h('p', { class: 'soft' }, `Nothing here yet. You decide: add your first ${kit.thing}, and where you want to learn it from.`),
      section('Working on', 'doing'),
      section('Got it', 'done'),
      section('Someday', 'someday'),
      h('button', { class: 'cta', onclick: () => push({ name: 'newitem', goalId: goal.id }) }, `+ Add a ${kit.thing}`),
      h('button', { class: 'ghost wide', onclick: () => startPractice(goal.id) }, 'Just practise, and keep the time')
    ];
  }

  function newItemPage(page) {
    const goal = findGoal(page.goalId);
    if (!goal) { nav.stack = []; return todayTab(); }
    const kit = kitOf(goal.id);
    page.values = page.values || { name: '', from: '', status: 'doing' };
    const field = (key, el) => {
      el.value = page.values[key];
      el.addEventListener('input', () => { page.values[key] = el.value; });
      return el;
    };
    const name = field('name', h('input', { type: 'text', maxlength: 80, placeholder: kit.hint }));
    const from = field('from', h('input', { type: 'text', maxlength: 500, placeholder: 'Paste a video link, or write a few words', autocapitalize: 'off' }));
    return [
      pageHead(`New ${kit.thing}`),
      h('form', {
        class: 'pad',
        onsubmit: e => {
          e.preventDefault();
          if (!name.value.trim()) { name.focus(); return; }
          state.items.push({ id: Store.uid(), goalId: goal.id, name: name.value.trim(), from: from.value.trim(), note: '', status: page.values.status, added: Date.now(), done: 0 });
          save();
          pop();
        }
      },
        h('label', {}, `Which ${kit.thing}?`, name),
        h('label', {}, 'Where will you learn it? (optional)', from),
        h('div', { class: 'choices' }, STATUSES.slice(0, 2).map(([value, label]) => h('button', {
          type: 'button', 'aria-pressed': String(page.values.status === value), onclick: () => { page.values.status = value; render(); }
        }, label))),
        h('button', { type: 'submit', class: 'cta' }, 'Add to my board'))
    ];
  }

  const thenNow = list => list.length >= 2 && h('div', { class: 'then-now' },
    h('div', {}, thumb(list[0]), h('span', { class: 'small' }, `Then · ${Film.niceDate(list[0].date)}`)),
    h('div', {}, thumb(list.at(-1)), h('span', { class: 'small' }, `Now · ${Film.niceDate(list.at(-1).date)}`)));

  function itemPage(page) {
    const item = findItem(page.id);
    const goal = item && findGoal(item.goalId);
    if (!goal) { nav.stack = []; return todayTab(); }
    const tries = triesOf(item.id);
    const note = h('textarea', { maxlength: 2000, 'aria-label': 'Notes', oninput: () => { item.note = note.value; save(); } });
    note.value = item.note;
    const from = h('input', { type: 'text', maxlength: 500, 'aria-label': 'Where will you learn it?', placeholder: 'Paste a video link, or write a few words', autocapitalize: 'off' });
    from.value = item.from;
    return [
      pageHead(goal.name),
      h('div', { class: 'pad' },
        h('h1', { class: 'item-name' }, item.name),
        h('div', { class: 'choices' }, STATUSES.map(([value, label]) => h('button', {
          type: 'button', 'aria-pressed': String(item.status === value), onclick: () => setStatus(item, value)
        }, label))),
        item.status === 'done' && h('p', { class: 'reward center-text' }, `${kitOf(goal.id).done}! ${item.done ? Film.niceDate(item.done) : ''}`),
        h('div', { class: 'card' },
          h('b', {}, 'Learn it from'),
          page.editing || !item.from
            ? h('form', {
              onsubmit: e => {
                e.preventDefault();
                item.from = from.value.trim();
                page.editing = false;
                save();
                render();
              }
            }, from, h('button', { type: 'submit', class: 'ghost wide' }, 'Save'))
            : [learnFrom(item), h('button', { class: 'link', onclick: () => { page.editing = true; render(); } }, 'Change')]),
        h('button', { class: 'cta', onclick: () => startPractice(goal.id, item.id) }, 'Practise now'),
        h('h2', {}, 'My tries'),
        !tries.length && h('p', { class: 'soft' }, 'Film a first try, however rough. Later you can watch how far you came.'),
        thenNow(tries),
        tries.length > 0 && h('div', { class: 'grid' }, tries.slice().reverse().map(thumb)),
        tries.length > 1 && h('button', { class: 'cta', onclick: () => openFilm(tries, item.name) }, `Watch my film (${tries.length})`),
        h('button', { class: 'ghost wide', onclick: () => addMemory(goal.id, '', item.id) }, '+ Add a video or photo'),
        h('label', {}, 'Notes (optional)', note),
        h('button', {
          class: 'link center',
          onclick: () => {
            if (!confirm(`Remove “${item.name}” from your board? Your videos and journal stay.`)) return;
            state.items = state.items.filter(i => i.id !== item.id);
            save();
            pop();
          }
        }, 'Remove from my board'))
    ];
  }

  function practisePage() {
    const p = state.practice;
    const goal = p && findGoal(p.goalId);
    if (!goal) { nav.stack = []; return todayTab(); }
    const item = p.itemId && findItem(p.itemId);
    const clock = h('p', { class: 'clock', role: 'timer' });
    const draw = () => {
      const s = Math.max(0, Math.floor((Date.now() - p.start) / 1000));
      clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    };
    draw();
    ticker = setInterval(draw, 1000);
    const done = () => {
      const minutes = Math.min(240, Math.max(1, Math.round((Date.now() - p.start) / 60000)));
      const session = {
        id: Store.uid(), date: Date.now(), goalId: goal.id, questId: 'practise', ...(item ? { itemId: item.id } : {}),
        title: item ? item.name : goal.name, story: item ? `You practised ${item.name}.` : `You gave time to ${goal.name.toLowerCase()}.`,
        minutes, note: '', feeling: ''
      };
      state.sessions.unshift(session);
      state.bounty += minutes * Store.PER_MINUTE;
      state.practice = null;
      save();
      nav.stack = [{ name: 'done', sessionId: session.id }];
      render();
    };
    return [
      h('div', { class: 'play-top' }, backButton('Leave it running'), h('span', { class: 'round spacer' })),
      goalPicture(goal, 'play-art'),
      h('div', { class: 'play-text center-text' },
        h('p', { class: 'soft' }, goal.name),
        h('h1', {}, item ? item.name : KIT[goal.id] ? KIT[goal.id].verb : goal.name),
        clock,
        item && learnFrom(item)),
      h('div', { class: 'play-actions' },
        h('button', { class: 'ghost', onclick: () => { state.practice = null; save(); pop(); } }, 'Don’t count it'),
        h('button', { class: 'cta', onclick: done }, 'I’m done'))
    ];
  }

  // Each kind of goal has its own sea. What fits none of them lies on the Grand Line.
  const seaOf = goal => (goal.custom ? state.custom.find(c => c.id === goal.id).sea || 'line' : KIT[goal.id].sea);

  // Where each goal lies. Your own goals take the place of an undiscovered island in their sea.
  function seaPlaces() {
    const taken = new Set();
    const places = {};
    allGoals().forEach(goal => {
      if (!goal.custom) { places[goal.id] = SeaMap.KNOWN[goal.id]; return; }
      const chosen = state.custom.find(c => c.id === goal.id).spot;
      const fits = i => !taken.has(i) && SeaMap.UNKNOWN[i] && SeaMap.UNKNOWN[i].sea === seaOf(goal);
      let spot = fits(chosen) ? chosen : SeaMap.UNKNOWN.findIndex((_, i) => fits(i));
      if (spot < 0) spot = SeaMap.UNKNOWN.findIndex((_, i) => !taken.has(i));
      if (spot < 0) spot = 0;
      taken.add(spot);
      places[goal.id] = SeaMap.UNKNOWN[spot];
    });
    // Land still waiting: the unused places, and those of ready-made goals you did not pick.
    const hidden = SeaMap.UNKNOWN.map((p, spot) => ({ ...p, spot })).filter(p => !taken.has(p.spot))
      .concat(Object.keys(KIT).filter(id => !(state.mine || []).includes(id)).map(id => ({ ...SeaMap.KNOWN[id], sea: KIT[id].sea, spot: -1 })));
    return { places, hidden };
  }

  // A message in a bottle is one of your own saved passages, a different one each day.
  function bottleNote() {
    if (!state.passages.length) return '';
    const p = state.passages[Math.floor(chance(dayKey(Date.now())) * state.passages.length) % state.passages.length];
    const book = findBook(p.bookId);
    return `“${p.text.length > 220 ? `${p.text.slice(0, 217)}…` : p.text}”${book ? ` (${book.title})` : ''}`;
  }

  function mapTab() {
    const goals = allGoals();
    const active = goals.filter(g => !state.paused[g.id]);
    const last = state.sessions.find(s => active.some(g => g.id === s.goalId));
    const { places, hidden } = seaPlaces();

    const islands = active.map(goal => {
      const items = itemsOf(goal.id);
      const got = items.filter(i => i.status === 'done').length;
      const rank = level(minutesOf(goalSessions(goal.id))).name;
      return {
        id: goal.id, art: goal.art, picture: goal.icon ? Icons.src(goal.icon) : '', about: goal.name, sea: places[goal.id].sea || seaOf(goal),
        name: goal.place || `${goal.name} Isle`, x: places[goal.id].x, y: places[goal.id].y,
        sub: goal.id === 'reading' && state.books.length
          ? `${state.books.filter(b => b.status === 'read').length} books read`
          : items.length ? `${rank} · ${got}/${items.length}` : rank
      };
    });

    const holder = h('div', { class: 'map-wrap' });
    // The map measures itself, so it is drawn once it is on the screen.
    afterRender.push(() => {
      SeaMap.mount(holder, {
        islands, hidden, shipAt: last && last.goalId, bottle: bottleNote(), away: goals.length - active.length
      }, mapView, {
        island: id => push({ name: 'goal', id }),
        mystery: land => push({ name: 'newgoal', spot: land.spot, sea: land.sea }),
        add: () => push({ name: 'newgoal' }),
        away: () => push({ name: 'away' })
      });
    });
    return [holder];
  }

  function awayPage() {
    return [
      pageHead('Put away for now'),
      h('div', { class: 'pad' }, allGoals().filter(g => state.paused[g.id]).map(goalRow))
    ];
  }

  function pathRow(goal, quest, mark, className) {
    return h('button', { class: `path-row ${className}`, onclick: () => push({ name: 'quest', id: quest.id }) },
      h('span', { class: 'num' }, mark),
      h('span', { class: 'goal-info' }, h('b', {}, fill(quest.title)), h('span', { class: 'soft small' }, duration(quest.min))));
  }

  function filmSection(goal) {
    const list = goalMemories(goal.id);
    return [
      h('h2', {}, 'Your journey on film'),
      list.length === 0 && h('p', { class: 'soft' }, 'Add your Day 1, even if it is rough. One day you will love watching it.'),
      thenNow(list),
      list.length > 0 && h('button', { class: 'cta', onclick: () => openFilm(list, `${goal.name}: my journey`) }, `Watch my film (${list.length})`),
      list.length > 0 && h('div', { class: 'grid' }, list.slice().reverse().map(thumb)),
      h('button', { class: 'ghost wide', onclick: () => addMemory(goal.id) }, '+ Add a video or photo')
    ];
  }

  function goalPage(page) {
    const goal = findGoal(page.id);
    if (!goal) { nav.stack.pop(); return mapTab(); }
    if (goal.id === 'reading') return nookPage(goal, page);
    if (Kitchen.matches(goal) && !page.board) return kitchen.home(goal, page);
    if (goal.id === 'magic') return magicPage(goal);
    const minutes = minutesOf(goalSessions(goal.id));
    const rank = level(minutes);
    const next = nextLesson(goal);
    const facts = goal.id === 'curiosity';
    const dream = h('input', { type: 'text', maxlength: 160, 'aria-label': 'What does great look like?' });
    dream.value = goal.dream;

    return [
      h('div', { class: `hero short${goal.icon ? ' own' : ''}` }, goalPicture(goal, 'hero-art'), backButton()),
      h('div', { class: 'sheet' },
        h('div', { class: 'title-row' }, h('h1', {}, goal.place || goal.name), goal.place && h('span', { class: 'chip' }, goal.name)),
        page.editing
          ? h('form', {
            onsubmit: e => {
              e.preventDefault();
              const value = dream.value.trim();
              if (goal.custom) state.custom.find(c => c.id === goal.id).dream = value;
              else if (value) state.dreams[goal.id] = value;
              else delete state.dreams[goal.id];
              page.editing = false;
              save();
              render();
            }
          }, dream, h('button', { type: 'submit', class: 'ghost wide' }, 'Save my dream'))
          : h('p', { class: 'dream' }, `“${goal.dream}” `,
            h('button', { class: 'link', onclick: () => { page.editing = true; render(); } }, 'Edit')),

        voyageCards(goal),
        adventures(goal),
        board(goal),
        facts && h('div', { class: 'row' },
          next && h('button', { class: 'ghost', onclick: () => push({ name: 'quest', id: next.id }) }, 'Tell me a fact'),
          h('button', { class: 'ghost', onclick: () => push({ name: 'facts' }) }, `Things I know (${state.facts.length})`)),

        h('div', { class: 'card' },
          h('div', { class: 'between' }, h('b', {}, rank.name), h('span', { class: 'soft' }, `${duration(minutes)} so far`)),
          bar(rank.share),
          h('p', { class: 'soft small' }, rank.next ? `${duration(rank.left)} to ${rank.next}` : 'You reached the top rank.')),

        // where adventures already hold the videos, the film waits until there is one
        (!VOYAGES[goal.id] || goalMemories(goal.id).length > 0) && filmSection(goal),

        // Lessons written in advance stay out of the way unless you look for them.
        !facts && !VOYAGES[goal.id] && goal.lessons.length > 0 && h('details', { class: 'card', open: page.ideas, ontoggle: e => { page.ideas = e.target.open; } },
          h('summary', {}, 'Ideas, if you want them'),
          goal.lessons.map((l, i) => pathRow(goal, l, state.done[l.id] ? '✓' : i + 1, state.done[l.id] ? 'done' : '')),
          goal.practice.map(p => pathRow(goal, p, '↻', '')),
          goal.lessons.some(l => state.skipped[l.id]) && h('button', {
            class: 'link',
            onclick: () => {
              goal.lessons.filter(l => state.skipped[l.id]).forEach(l => { delete state.done[l.id]; delete state.skipped[l.id]; });
              save();
              render();
            }
          }, 'Untick lessons I marked as known')),

        goal.custom && h('button', { class: 'link center', onclick: () => push({ name: 'icons', goalId: goal.id }) }, 'Change picture'),
        h('div', { class: 'between foot' },
          h('button', {
            class: 'link',
            onclick: () => {
              if (state.paused[goal.id]) delete state.paused[goal.id]; else state.paused[goal.id] = true;
              save();
              render();
            }
          }, state.paused[goal.id] ? 'Bring this goal back' : 'Put this goal away'),
          h('button', { class: 'link', onclick: () => removeGoal(goal) }, goal.custom ? 'Delete goal' : 'Not my goal')))
    ];
  }

  function removeGoal(goal) {
    if (!confirm(`Remove “${goal.name}” from your goals? Your journal and videos stay.`)) return;
    if (goal.custom) {
      state.custom = state.custom.filter(c => c.id !== goal.id);
      state.items = state.items.filter(i => i.goalId !== goal.id);
    } else state.mine = state.mine.filter(id => id !== goal.id); // its board waits, in case you come back
    if (state.practice && state.practice.goalId === goal.id) state.practice = null;
    delete state.paused[goal.id];
    save();
    pop();
  }

  /* ---------- magic: every trick has two videos, the performance and the explanation ---------- */

  const ROLES = [['perform', 'The performance'], ['explain', 'The explanation']];
  const clipOf = (item, role) => memories.filter(m => m.itemId === item.id && m.role === role).at(-1);

  // Keeps a video as one of a trick's two. With both in, the trick counts as learned.
  async function keepClip(item, role, file) {
    const url = URL.createObjectURL(file);
    const type = file.type.startsWith('video/') ? 'video' : 'photo';
    const meta = {
      id: Store.uid(), goalId: item.goalId, sessionId: '', itemId: item.id, momentId: '', role, date: Date.now(), type,
      caption: `${item.name}: ${ROLES.find(r => r[0] === role)[1].toLowerCase()}`, size: file.size, thumb: await makeThumb(url, type)
    };
    URL.revokeObjectURL(url);
    await Store.media.add(meta, file);
    memories = memories.concat(meta).sort((a, b) => a.date - b.date);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }

  function chooseVideo(done) {
    picker.accept = 'video/*';
    picker.onchange = () => {
      const file = picker.files[0];
      picker.value = '';
      picker.accept = 'video/*,image/*';
      if (file && /^(video|image)\//.test(file.type)) done(file);
    };
    picker.click();
  }

  function videoSlot(item, role, label) {
    const clip = clipOf(item, role);
    const add = () => chooseVideo(async file => {
      try {
        await keepClip(item, role, file);
      } catch (e) {
        alert('There was not enough room to keep this. Try a shorter video.');
        return;
      }
      if (item.status !== 'done' && ROLES.every(([r]) => clipOf(item, r))) setStatus(item, 'done');
      else render();
    });
    return h('div', { class: 'slot' },
      clip
        ? h('button', { class: 'clip', 'aria-label': `Play ${label.toLowerCase()} of ${item.name}`, onclick: () => viewMemory(clip) },
          clip.thumb && h('img', { src: clip.thumb, alt: '' }), h('span', { class: 'thumb-play' }, playIcon()))
        : h('button', { class: 'clip empty', 'aria-label': `Add ${label.toLowerCase()} of ${item.name}`, onclick: add },
          h('b', { 'aria-hidden': 'true' }, '+'), h('span', {}, 'Record or choose')),
      h('small', {}, label));
  }

  const trickCard = item => h('article', { class: 'trick' },
    h('button', { class: 'plain trick-name', onclick: () => push({ name: 'item', id: item.id }) }, h('h2', {}, item.name), h('span', { 'aria-hidden': 'true' }, '›')),
    h('div', { class: 'duo' }, ROLES.map(([role, label]) => videoSlot(item, role, label))));

  function magicPage(goal) {
    const items = itemsOf(goal.id);
    const known = items.filter(i => i.status === 'done').sort((a, b) => b.done - a.done);
    const learning = items.filter(i => i.status !== 'done').sort((a, b) => b.added - a.added);
    const add = h('button', { class: 'cta', onclick: () => push({ name: 'trick', goalId: goal.id }) }, '+ Add a trick');
    return [
      pageHead('Magic'),
      h('div', { class: 'pad tricks' },
        !items.length && h('p', { class: 'soft' }, 'Add your first trick: its name, a video of you doing it, and one of you explaining it.'),
        known.map(trickCard),
        learning.length > 0 && [h('h2', { class: 'still' }, 'Still learning'), learning.map(trickCard)],
        add,
        momentsOf(goal.id).length > 0 && adventures(goal),
        h('div', { class: 'between foot' },
          h('button', {
            class: 'link',
            onclick: () => {
              if (state.paused[goal.id]) delete state.paused[goal.id]; else state.paused[goal.id] = true;
              save();
              render();
            }
          }, state.paused[goal.id] ? 'Bring this goal back' : 'Put this goal away'),
          h('button', { class: 'link', onclick: () => removeGoal(goal) }, 'Not my goal')))
    ];
  }

  // A new trick: its name and, if you have them already, the two videos.
  function trickPage(page) {
    const goal = findGoal(page.goalId);
    if (!goal) { nav.stack = []; return todayTab(); }
    page.files = page.files || {};
    page.values = page.values || { name: '', from: '' };
    const field = (key, el) => {
      el.value = page.values[key];
      el.addEventListener('input', () => { page.values[key] = el.value; });
      return el;
    };
    const name = field('name', h('input', { type: 'text', maxlength: 80, placeholder: 'French drop' }));
    const button = h('button', { type: 'submit', class: 'cta' }, 'Keep this trick');
    return [
      pageHead('New trick'),
      h('form', {
        class: 'pad',
        onsubmit: async e => {
          e.preventDefault();
          if (!name.value.trim()) { name.focus(); return; }
          if (page.busy) return;
          page.busy = true;
          button.textContent = 'Keeping it…';
          const item = { id: Store.uid(), goalId: goal.id, name: name.value.trim(), from: page.values.from.trim(), note: '', status: 'doing', added: Date.now(), done: 0 };
          state.items.push(item);
          save();
          try {
            for (const [role] of ROLES) if (page.files[role]) await keepClip(item, role, page.files[role]);
          } catch (err) {
            alert('There was not enough room for a video. The trick is kept; add it again with a shorter clip.');
          }
          nav.stack.pop();
          if (ROLES.every(([role]) => clipOf(item, role))) setStatus(item, 'done');
          else render();
        }
      },
        h('label', {}, 'Which trick?', name),
        ROLES.map(([role, label]) => h('button', {
          type: 'button', class: `ghost wide pick-clip${page.files[role] ? ' picked' : ''}`,
          onclick: () => chooseVideo(file => { page.files[role] = file; render(); })
        }, page.files[role] ? `✓ ${label}: ${page.files[role].name}` : `+ ${label} (video)`)),
        h('label', {}, 'Where did you learn it? (optional)', field('from', h('input', { type: 'text', maxlength: 500, autocapitalize: 'off', placeholder: 'A video link, or a few words' }))),
        button)
    ];
  }

  /* ---------- a new goal, in a few seconds ---------- */

  function newGoalPage(page) {
    page.sea = page.sea || 'line';
    page.typed = page.typed || '';
    const name = h('input', { type: 'text', maxlength: 40, placeholder: 'Pottery, Japanese, handstands…', 'aria-label': 'Your new goal' });
    name.value = page.typed;
    const choices = h('div', { class: 'icon-row' });
    // Suggests pictures as you type, without redrawing the page (the keyboard would close).
    const suggest = () => Icons.all().then(list => {
      const shown = [page.icon, ...Icons.search(list, name.value, 6)]
        .filter((icon, i, all) => icon && all.findIndex(x => x && x.c === icon.c) === i).slice(0, 5);
      choices.replaceChildren(
        ...shown.map((icon, i) => h('button', {
          type: 'button', class: 'icon-choice', 'aria-label': icon.n || 'your picture',
          'aria-pressed': String(page.icon ? page.icon.c === icon.c : i === 0),
          onclick: () => { page.icon = icon; suggest(); }
        }, h('img', { src: Icons.src(icon), alt: '' }))),
        h('button', { type: 'button', class: 'icon-choice more', onclick: () => push({ name: 'icons', target: page }) }, 'All pictures'));
    }).catch(() => choices.replaceChildren(h('p', { class: 'soft small' }, 'The pictures could not be loaded. You can change it later.')));
    name.addEventListener('input', () => { page.typed = name.value; suggest(); });
    suggest();

    const spare = GOALS.filter(g => !state.mine.includes(g.id));
    return [
      pageHead('New goal'),
      h('form', {
        class: 'pad',
        onsubmit: async e => {
          e.preventDefault();
          const typed = name.value.trim();
          if (!typed || page.busy) { name.focus(); return; }
          page.busy = true;
          const ready = templateNamed(typed);
          let id;
          if (ready) {
            id = ready.id;
            if (!state.mine.includes(id)) state.mine.push(id);
          } else id = await makeGoal({ name: typed, icon: page.icon, sea: page.sea, spot: page.spot, own: Boolean(page.icon) });
          save();
          replace({ name: 'goal', id });
        }
      },
        h('label', {}, 'What do you want to do or learn?', name),
        h('p', { class: 'label' }, 'Its picture'),
        choices,
        h('p', { class: 'label' }, 'Which sea does it belong to?'),
        h('div', { class: 'sea-pick' }, Object.entries(SeaMap.SEAS).map(([id, s]) => h('button', {
          type: 'button', 'aria-pressed': String(page.sea === id),
          onclick: () => { page.sea = id; page.spot = -1; render(); }
        }, h('b', {}, s.kind), h('span', {}, s.sea)))),
        h('button', { type: 'submit', class: 'cta' }, 'Add my goal')),
      spare.length > 0 && h('div', { class: 'pad' },
        h('h2', {}, 'Or a ready-made one'),
        h('div', { class: 'tiles' }, spare.map(g => h('button', {
          type: 'button', class: 'tile',
          onclick: () => { state.mine.push(g.id); save(); replace({ name: 'goal', id: g.id }); }
        }, namedIcon(KIT[g.id].icon, 'tile-icon'), h('span', {}, g.name)))))
    ];
  }

  function iconsPage(page) {
    page.group = page.group || Icons.GROUPS[0][0];
    page.query = page.query || '';
    const search = h('input', { type: 'search', placeholder: 'Search: bread, wave, violin…', 'aria-label': 'Search pictures', autocapitalize: 'off' });
    search.value = page.query;
    const grid = h('div', { class: 'icon-grid' });
    const choose = icon => {
      if (page.goalId) {
        Object.assign(state.custom.find(c => c.id === page.goalId), { icon: Icons.keep(icon), own: true });
        save();
      } else page.target.icon = icon;
      pop();
    };
    let asked = 0;
    const show = () => {
      const turn = ++asked;
      const wanted = page.query.trim() ? Icons.all().then(list => Icons.search(list, page.query, 90)) : Icons.load(page.group);
      wanted.then(list => {
        if (turn !== asked) return;
        grid.replaceChildren(...(list.length
          ? list.map(icon => h('button', { type: 'button', class: 'icon-choice', 'aria-label': icon.n, onclick: () => choose(icon) },
            h('img', { src: Icons.src(icon), alt: '', loading: 'lazy' })))
          : [h('p', { class: 'soft' }, 'No picture by that name. Try another word.')]));
      }).catch(() => grid.replaceChildren(h('p', { class: 'soft' }, 'The pictures could not be loaded. Connect to the internet once.')));
    };
    const groups = h('div', { class: 'groups' }, Icons.GROUPS.map(([id, label]) => h('button', {
      type: 'button', 'aria-pressed': String(!page.query && page.group === id),
      onclick: () => { page.group = id; page.query = ''; render(); }
    }, label)));
    search.addEventListener('input', () => {
      page.query = search.value;
      [...groups.children].forEach((b, i) => b.setAttribute('aria-pressed', String(!page.query && page.group === Icons.GROUPS[i][0])));
      show();
    });
    show();
    return [
      pageHead('Pick a picture'),
      h('div', { class: 'pad' },
        search,
        groups,
        grid)
    ];
  }

  /* ---------- Book Island: the reading corner ---------- */

  const RATINGS = [[5, 'Loved with my whole heart'], [4, 'Really liked'], [3, 'Good'], [2, 'Not really for me'], [1, 'A struggle'], [-1, 'Hated it']];

  function cover(book, size = '') {
    if (book.cover) return h('img', { class: `cover ${size}`, src: book.cover, alt: `Cover of ${book.title}` });
    return h('span', { class: `cover ${size}`, style: `background:${colourOf(book)}` },
      h('b', {}, book.title), h('span', {}, book.author));
  }

  const colourOf = book => COVERS[Math.floor(chance(book.title) * COVERS.length) % COVERS.length];
  const passagesOf = id => state.passages.filter(p => p.bookId === id);
  const openBook = (book, edit) => push({ name: 'book', id: book.id, edit });
  const readBook = book => push({ name: 'read', id: book.id });

  // A kind nudge towards a date, never a countdown.
  function pace(book) {
    if (!book.by) return '';
    const [y, m, d] = book.by.split('-').map(Number);
    const end = new Date(y, m - 1, d, 23, 59);
    const days = Math.ceil((end - Date.now()) / 86400000);
    if (days <= 0) return 'No rush. Enjoy it.';
    const day = end.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    const left = book.pages - book.page;
    return book.pages && left > 0
      ? `Hoping for ${day}: about ${Math.ceil(left / days)} pages a day. Later is fine too.`
      : `Hoping to finish by ${day}. No pressure.`;
  }

  function finishBook(book) {
    book.status = 'read';
    book.finished = Date.now();
    // the last pages count, unless you never noted where you were
    if (book.pages && book.page > 0) turnTo(book, book.pages);
    else if (book.pages) book.page = book.pages;
    if (state.reading && state.reading.bookId === book.id) state.reading = null;
    state.sessions.unshift({
      id: Store.uid(), date: Date.now(), goalId: 'reading', questId: '', title: `Finished ${book.title}`,
      story: `You finished ${book.title}${book.author ? ` by ${book.author}` : ''}.`,
      minutes: 0, note: '', feeling: '', bookId: book.id
    });
    state.bounty += BOOK_REWARD;
    save();
    nav.stack = [{ name: 'finished', id: book.id }];
    render();
  }

  // The screen stays on while you read, so the fire and rain carry on.
  let wake = null;
  function keepAwake() {
    if (!wake && navigator.wakeLock) navigator.wakeLock.request('screen').then(lock => { wake = lock; }).catch(() => {});
  }
  function letSleep() {
    if (wake) wake.release().catch(() => {});
    wake = null;
  }

  function nookHeader() {
    const scene = fromText(Cozy.scene());
    const label = () => (Cozy.playing ? 'Sound on' : 'Rain and fire');
    const sound = h('button', { class: 'sound', 'aria-pressed': String(Cozy.playing) }, label());
    sound.addEventListener('click', () => {
      if (Cozy.playing) Cozy.stop(); else Cozy.start();
      sound.setAttribute('aria-pressed', String(Cozy.playing));
      sound.textContent = label();
    });
    return h('div', { class: 'nook-scene' }, scene, backButton(), sound);
  }

  function ratingPicker(book, draft) {
    const rate = value => {
      book.rating = book.rating === value ? 0 : value;
      if (draft) draft.rating = book.rating;
      save();
      render();
    };
    return h('div', { class: 'rating', role: 'group', 'aria-label': 'Your rating' },
      [1, 2, 3, 4, 5].map(n => h('button', {
        type: 'button', class: book.rating >= n ? 'star on' : 'star', 'aria-label': `${n} ${n === 1 ? 'star' : 'stars'}`,
        'aria-pressed': String(book.rating === n), onclick: () => rate(n)
      }, '★')),
      h('button', { type: 'button', class: 'hated', 'aria-pressed': String(book.rating === -1), onclick: () => rate(-1) }, 'Hated it'));
  }

  /* ---------- your post-it flags, and the passages under each ---------- */

  // Drawn as they sit in their holder. Press one to see what you saved under it.
  function flagStrip(book, open, press) {
    const key = keyOf(book);
    const lines = passagesOf(book.id);
    const colours = [...new Set([...FLAGS, ...key.map(k => k.c), ...lines.map(x => x.colour).filter(Boolean)])];
    if (lines.some(x => !x.colour)) colours.push('');
    return h('div', { class: 'flags', role: 'group', 'aria-label': 'Your post-its' }, colours.map(c => {
      const sense = key.find(k => k.c === c);
      const count = lines.filter(x => x.colour === c).length;
      const label = sense ? sense.name : c ? '' : 'No flag';
      return h('button', {
        type: 'button', class: `flag${c ? '' : ' plain-flag'}`, 'data-c': c, 'aria-pressed': String(open === c),
        'aria-label': `${label || c}, ${c || 'no colour'}: ${count} ${count === 1 ? 'passage' : 'passages'}`,
        style: c ? `--postit:${POSTITS[c]}` : '', onclick: () => press(c)
      }, h('i', {}, count > 0 && h('em', {}, count)), h('span', {}, label));
    }));
  }

  // The flags, what is under the one you pressed, and a way to add a passage.
  function flagSection(book, page) {
    const open = page.flag;
    const form = page.form;
    const lines = passagesOf(book.id).filter(x => x.colour === open);
    const sense = keyOf(book).find(k => k.c === open);
    const show = c => { page.flag = page.flag === c ? undefined : c; page.form = null; render(); };
    const card = x => h('button', {
      type: 'button', class: 'passage', 'aria-label': `Change this passage: ${x.text.slice(0, 60)}`,
      onclick: () => { page.form = { id: x.id, text: x.text, page: x.page || '', colour: x.colour }; render(); }
    }, h('span', { class: 'passage-text' }, x.text), x.page > 0 && h('small', {}, `page ${x.page}`));

    return [
      flagStrip(book, open, show),
      h('button', { type: 'button', class: 'link center edit-postits', onclick: () => editPostits(page, book) }, 'Edit post-its'),
      page.postits && postitEditor(page, book),
      open !== undefined && h('div', { class: 'flag-lines', style: open ? `--postit:${POSTITS[open]}` : '' },
        lines.map(x => (form && form.id === x.id ? passageForm(book, page) : card(x))),
        !lines.length && !form && h('p', { class: 'soft center-text' }, (sense && sense.look) || 'Nothing under this one yet.')),
      form && !form.id
        ? passageForm(book, page)
        : h('button', {
          type: 'button', class: 'ghost wide',
          onclick: () => { page.form = { id: '', text: '', page: '', colour: page.flag || '' }; render(); }
        }, '+ Add a passage')
    ];
  }

  // Type it, or say it with the keyboard's microphone. What you have typed survives a redraw.
  function passageForm(book, page) {
    const f = page.form;
    const text = h('textarea', { maxlength: 3000, 'aria-label': 'Passage', placeholder: 'Type it, or tap the microphone on your keyboard and say it' });
    const number = h('input', { type: 'number', inputmode: 'numeric', min: 0 });
    text.value = f.text;
    number.value = f.page;
    text.addEventListener('input', () => { f.text = text.value; });
    number.addEventListener('input', () => { f.page = number.value; });
    const key = keyOf(book);
    const shades = COLOUR_ORDER.filter(c => c === f.colour || key.some(k => k.c === c));
    const chips = h('div', { class: 'postit-pick', role: 'group', 'aria-label': 'Which post-it?' }, shades.map(c => h('button', {
      type: 'button', 'aria-pressed': String(f.colour === c), style: `--postit:${POSTITS[c]}`, 'data-c': c,
      onclick: () => {
        f.colour = f.colour === c ? '' : c;
        chips.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.c === f.colour)));
      }
    }, (key.find(k => k.c === c) || { name: capital(c) }).name)));
    const close = () => { page.form = null; render(); };

    return h('form', {
      class: 'passage-form',
      onsubmit: e => {
        e.preventDefault();
        if (!text.value.trim()) { text.focus(); return; }
        const written = { text: text.value.trim(), page: Math.max(0, Number(number.value) || 0), colour: f.colour };
        const old = state.passages.find(x => x.id === f.id);
        if (old) Object.assign(old, written);
        else state.passages.unshift({ id: Store.uid(), bookId: book.id, date: Date.now(), ...written });
        page.flag = written.colour; // show where it went
        page.form = null;
        save();
        render();
      }
    },
      text,
      chips,
      h('label', {}, 'Page (optional)', number),
      h('button', { type: 'submit', class: 'cta' }, 'Keep this passage'),
      h('div', { class: 'between' },
        h('button', { type: 'button', class: 'link', onclick: close }, 'Cancel'),
        f.id && h('button', {
          type: 'button', class: 'link',
          onclick: () => {
            if (!confirm('Delete this passage?')) return;
            state.passages = state.passages.filter(x => x.id !== f.id);
            page.form = null;
            save();
            render();
          }
        }, 'Delete')));
  }

  // A book is shown as its own picture, whole: nothing trimmed, rounded or painted over it.
  function bookFace(book) {
    if (book.cover) return h('img', { class: 'whole-cover', src: book.cover, alt: `Cover of ${book.title}` });
    return h('span', { class: 'whole-cover blank', style: `background:${colourOf(book)}` }, h('b', {}, book.title), h('span', {}, book.author));
  }


  /* ---------- reading days: your streak, and when you will finish ---------- */

  // Days are counted as whole numbers, so that tomorrow is always one more than today.
  const dayNumber = ms => Math.round(new Date(ms).setHours(0, 0, 0, 0) / 86400000);
  const inDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

  // Pages read on each day, for one book or for all of them.
  function pagesByDay(bookId) {
    const days = new Map();
    state.log.forEach(e => {
      if (bookId && e.bookId !== bookId) return;
      const day = dayNumber(e.date);
      days.set(day, (days.get(day) || 0) + e.pages);
    });
    days.forEach((n, day) => days.set(day, Math.max(0, n))); // a page number put right takes away, never below nothing
    return days;
  }

  // Which books you read on each day, and how many pages of each: day -> book -> pages.
  // A note of 0 pages means "I read this that day". Putting a wrong page right is not reading.
  function booksByDay() {
    const days = new Map();
    const add = (date, id, pages, seen) => {
      const day = dayNumber(date);
      if (!days.has(day)) days.set(day, new Map());
      const entry = days.get(day).get(id) || { pages: 0, seen: false };
      entry.pages += pages;
      entry.seen = entry.seen || seen;
      days.get(day).set(id, entry);
    };
    state.log.forEach(e => { if (findBook(e.bookId)) add(e.date, e.bookId, e.pages, e.pages === 0); });
    state.sessions.forEach(s => { if (s.questId === 'read' && findBook(s.bookId)) add(s.date, s.bookId, 0, true); });
    state.books.forEach(b => { if (b.status === 'read' && b.finished) add(b.finished, b.id, 0, true); });
    days.forEach((books, day) => {
      books.forEach((entry, id) => {
        if (entry.pages <= 0 && !entry.seen) books.delete(id);
        else entry.pages = Math.max(0, entry.pages);
      });
      if (!books.size) days.delete(day);
    });
    return days;
  }

  // The days you read, plus any you once marked by hand.
  function readingDays() {
    const days = new Set(Object.keys(state.marked).map(Number));
    booksByDay().forEach((books, day) => days.add(day));
    state.sessions.forEach(s => { if (s.questId === 'read' && (!s.bookId || findBook(s.bookId))) days.add(dayNumber(s.date)); });
    return days;
  }

  const booksFinished = test => state.books.filter(b => b.status === 'read' && b.finished && test(new Date(b.finished))).length;

  function streakOf(days) {
    const today = dayNumber(Date.now());
    let current = 0;
    // until today is over, yesterday's streak is still alive
    for (let day = days.has(today) ? today : today - 1; days.has(day); day--) current++;
    let best = 0;
    let run = 0;
    let last = null;
    [...days].sort((a, b) => a - b).forEach(day => {
      run = last !== null && day === last + 1 ? run + 1 : 1;
      best = Math.max(best, run);
      last = day;
    });
    return { current, best, today: days.has(today) };
  }

  /* When will this book be finished? Your pace is the average of pages a day since you began
     noting them, with each week further back counting half as much. Days without reading count
     as nothing, so a break pushes the date out and a good week brings it closer. */
  function forecast(book) {
    const left = book.pages - book.page;
    if (!book.pages || left <= 0) return null;
    const days = pagesByDay(book.id);
    if (![...days.values()].some(n => n > 0)) return { unknown: true };
    const today = dayNumber(Date.now());
    const readToday = days.get(today) > 0;
    const end = readToday ? today : today - 1; // today only counts once you have read
    const from = Math.max(Math.min(...days.keys()), end - 59);
    // a day you read it without noting a page says nothing about your pace
    const noted = new Set(state.log.filter(e => e.bookId === book.id && e.pages !== 0).map(e => dayNumber(e.date)));
    const unknown = new Set(state.log.filter(e => e.bookId === book.id && e.pages === 0).map(e => dayNumber(e.date)).filter(day => !noted.has(day)));
    let pages = 0;
    let weight = 0;
    for (let day = from; day <= end; day++) {
      if (unknown.has(day)) continue;
      const w = 0.5 ** ((end - day) / 7);
      pages += w * (days.get(day) || 0);
      weight += w;
    }
    const rate = weight ? pages / weight : 0;
    if (rate < 1) return { paused: true };
    const need = Math.ceil(left / rate);
    return { rate: Math.round(rate), away: readToday ? need : need - 1, early: end - from < 2 };
  }

  const finishDay = away => (away === 0 ? 'today' : away === 1 ? 'tomorrow'
    : inDays(away).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', ...(away > 300 ? { year: 'numeric' } : {}) }));

  function forecastLine(book) {
    const f = forecast(book);
    if (!f) return '';
    if (f.unknown) return 'Note your page as you read, and I’ll work out when you’ll finish.';
    if (f.paused) return 'This one is resting. Read a few pages and a finish date comes back.';
    if (f.away > 365) return `At about ${plural(f.rate, 'page')} a day, more than a year to go.`;
    return `You’ll finish ${f.away > 1 ? 'around ' : ''}${finishDay(f.away)}, at about ${plural(f.rate, 'page')} a day.${f.early ? ' An early guess.' : ''}`;
  }

  // Every change of page goes in the log: it feeds the streak and the finish date.
  function turnTo(book, page) {
    const next = Math.max(0, book.pages ? Math.min(Math.round(page), book.pages) : Math.round(page));
    if (next !== book.page) state.log.push({ date: Date.now(), bookId: book.id, pages: next - book.page });
    book.page = next;
  }

  const flame = () => svg('<path fill="currentColor" d="M13.6 1.8c.5 3.4-1.3 5.1-3.1 6.900C8.6 10.6 5.500 12.800 5.500 16.200a6.500 6.500 0 0 0 13 0c0-2.400-.9-4.300-2.200-5.700c-.2 1.4-1 2.300-2.100 2.800c.8-3.900-.100-8.500-.6-11.500z"/>', '0 0 24 24', 'flame');

  // Do something that may count as reading. Cheer the first time in a day, and when the
  // day's page goal is reached.
  function celebrating(act) {
    const today = dayNumber(Date.now());
    const pagesToday = () => pagesByDay().get(today) || 0;
    const had = readingDays().has(today);
    const before = pagesToday();
    act();
    const days = readingDays();
    const started = !had && days.has(today);
    const goal = state.goals.pages;
    const reached = goal > 0 && before < goal && pagesToday() >= goal;
    if (!started && !reached) return;
    const n = streakOf(days).current;
    const pop = h('div', { class: 'streak-pop', role: 'status' }, flame(),
      started && [h('b', {}, n), h('span', {}, n === 1 ? 'day. Your streak has begun!' : 'days in a row!')],
      reached && h('span', { class: 'goal-met' }, `Today’s ${plural(goal, 'page')}: done!`));
    document.body.append(pop);
    setTimeout(() => pop.remove(), 2400);
  }

  // Only a page further on than where you were, and inside the book, counts as reading.
  // Says what is wrong with a number, or nothing if it is good.
  function pageProblem(book, value) {
    if (value === '') return 'empty';
    const page = Number(value);
    if (!Number.isInteger(page) || page <= book.page) return `Choose a page after ${book.page}.`;
    if (book.pages && page > book.pages) return `This book has ${book.pages} pages.`;
    return '';
  }

  // A page box with a line under it that says why a number will not do.
  function pageBox(book, label) {
    const input = h('input', { type: 'number', inputmode: 'numeric', placeholder: 'New page', 'aria-label': label });
    const hint = h('p', { class: 'page-hint', 'aria-live': 'polite' });
    return { input, hint, check: () => { const problem = pageProblem(book, input.value); hint.textContent = problem === 'empty' ? '' : problem; return problem; } };
  }

  // Note the page you have reached. Save wakes up once the page is a new one.
  function pageTurn(book, done) {
    const { input, hint, check } = pageBox(book, `New page in ${book.title}`);
    const button = h('button', { type: 'submit', disabled: true }, 'Save');
    input.addEventListener('input', () => { button.disabled = Boolean(check()); });
    return h('form', {
      class: 'page-turn',
      novalidate: true,
      onsubmit: e => {
        e.preventDefault();
        if (pageProblem(book, input.value)) return;
        input.blur();
        celebrating(() => turnTo(book, Number(input.value)));
        save();
        if (done) done();
        if (book.pages && book.page >= book.pages && confirm(`Finished “${book.title}”?`)) { finishBook(book); return; }
        render();
      }
    }, input, button, hint);
  }

  /* ---------- the reading calendar ---------- */

  // A cover small enough for a calendar day, still whole and square.
  const miniCover = book => (book.cover ? h('img', { class: 'mini-cover', src: book.cover, alt: '' })
    : h('span', { class: 'mini-cover blank', style: `background:${colourOf(book)}` }, book.title.slice(0, 1)));

  // Books read the same day step down one diagonal, however many.
  function dayStack(books) {
    const n = books.length;
    const size = n === 1 ? 1 : [0, 0, 0.74, 0.64, 0.58][n] || 0.54;
    return books.map((book, i) => {
      const step = n === 1 ? 0 : (1 - size) / (n - 1);
      const left = i * step;
      const top = i * step;
      return h('span', { class: 'day-slot', style: `left:${left * 100}%;top:${top * 100}%;width:${size * 100}%;height:${size * 100}%` }, miniCover(book));
    });
  }

  // A small window over the calendar.
  function popUp(title, close, ...content) {
    return h('div', { class: 'pop-layer' },
      h('div', { class: 'pop-veil', onclick: close }),
      h('div', { class: 'pop-card', role: 'dialog', 'aria-label': title },
        h('div', { class: 'pop-head' }, h('h2', {}, title), closeButton('Close', close, 'pop-close')),
        content));
  }

  // Takes a book's reading off some days of the calendar, page and all.
  function unread(book, onDays) {
    const mine = e => e.bookId === book.id && onDays(dayNumber(e.date));
    const pages = state.log.filter(mine).reduce((sum, e) => sum + e.pages, 0);
    const back = book.status !== 'read' && pages > 0 ? Math.max(0, book.page - pages) : book.page;
    state.log = state.log.filter(e => !mine(e));
    state.sessions = state.sessions.filter(s => !(s.questId === 'read' && s.bookId === book.id && onDays(dayNumber(s.date))));
    book.page = back;
    if (book.finished && onDays(dayNumber(book.finished))) book.finished = 0;
    save();
  }

  // A book leaves for good, with its passages and its days on the calendar.
  function removeBook(book) {
    state.books = state.books.filter(b => b.id !== book.id);
    state.passages = state.passages.filter(p => p.bookId !== book.id);
    state.log = state.log.filter(e => e.bookId !== book.id);
    if (state.reading && state.reading.bookId === book.id) state.reading = null;
    save();
  }

  const askToRemove = book => confirm(`Remove “${book.title}” from your library? Its passages and calendar days go too.`);

  function goalsForm(close) {
    const field = value => {
      const input = h('input', { type: 'number', inputmode: 'numeric', min: 0 });
      input.value = value || '';
      return input;
    };
    const pages = field(state.goals.pages);
    const books = field(state.goals.books);
    return h('form', {
      class: 'goals-form',
      onsubmit: e => {
        e.preventDefault();
        state.goals = { pages: Math.min(2000, Math.max(0, Math.round(Number(pages.value) || 0))), books: Math.min(1000, Math.max(0, Math.round(Number(books.value) || 0))) };
        save();
        close();
      }
    },
      h('label', {}, 'Pages a day', pages),
      h('label', {}, 'Books a year', books),
      h('button', { type: 'submit', class: 'cta' }, 'Save goals'));
  }

  const star = () => svg('<path fill="currentColor" stroke="#fff" stroke-width="1.6" stroke-linejoin="round" d="M12 2.2l2.9 6.1l6.6.8l-4.9 4.6l1.3 6.6L12 17l-5.9 3.3l1.3-6.6l-4.9-4.6l6.6-.8z"/>', '0 0 24 24', 'star');
  const finishedOn = day => state.books.filter(b => b.status === 'read' && b.finished && dayNumber(b.finished) === day);

  // "What page are you on?": opens from the bar or from the calendar.
  function logWindow(page) {
    const close = () => { page.sheet = null; render(); };
    const reading = readingNow();
    const chosen = reading.find(book => book.id === page.pick) || lastPicked();
    if (!chosen) return popUp('Today’s reading', close, h('p', { class: 'soft' }, 'Start a book on your island, then note your pages here.'));
    return popUp('What page are you on?', close,
      h('div', { class: 'log-one' },
        // more than one book: tap the cover you mean
        reading.length > 1
          ? h('div', { class: 'pick-books', role: 'group', 'aria-label': 'Which book' }, reading.map(book => h('button', {
            type: 'button', 'aria-label': book.title, 'aria-pressed': String(book === chosen), onclick: () => { page.pick = book.id; render(); }
          }, miniCover(book))))
          : miniCover(chosen),
        h('b', {}, chosen.title),
        h('p', { class: 'soft small' }, chosen.pages ? `You were on page ${chosen.page} of ${chosen.pages}` : `You were on page ${chosen.page}`)),
      pageTurn(chosen, () => { page.sheet = null; }));
  }

  /* ---------- one day of the calendar ---------- */

  const noonOf = day => new Date(day * 86400000 + 43200000).setHours(12, 0, 0, 0);
  const dayName = day => new Date(noonOf(day)).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const notesOn = (book, day) => state.log.filter(e => e.bookId === book.id && dayNumber(e.date) === day);
  const pagesIn = notes => Math.max(0, notes.reduce((sum, e) => sum + e.pages, 0));

  /* What putting a day right would do. The page you are on is taken as true: pages added to an
     earlier day come out of the next day you noted, and only what is left over moves your page. */
  function dayChange(book, day, pages) {
    const sums = new Map();
    state.log.filter(e => e.bookId === book.id).forEach(e => { const d = dayNumber(e.date); sums.set(d, (sums.get(d) || 0) + e.pages); });
    const more = pages - (sums.get(day) || 0);
    const next = [...sums.keys()].filter(d => d > day && sums.get(d) > 0).sort((a, b) => a - b)[0];
    const moved = next === undefined ? 0 : more > 0 ? Math.min(more, sums.get(next)) : more;
    const page = book.status === 'read' ? book.page : Math.max(0, Math.min(book.pages || Infinity, book.page + more - moved));
    return { next, moved, page, left: next === undefined ? 0 : sums.get(next) - moved };
  }

  function setDayPages(book, day, pages) {
    const change = dayChange(book, day, pages);
    const put = (d, n) => {
      const old = notesOn(book, d);
      state.log = state.log.filter(e => !old.includes(e));
      if (n > 0) state.log.push({ date: old.length ? old[old.length - 1].date : noonOf(d), bookId: book.id, pages: n });
    };
    put(day, pages);
    if (change.moved) put(change.next, change.left);
    book.page = change.page;
  }

  // The number of pages of one day, and a box to say what it really was.
  function dayWindow(page) {
    const close = () => { page.sheet = null; render(); };
    const { day } = page.sheet;
    const title = new Date(noonOf(day)).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    const noted = booksByDay().get(day) || new Map();
    const total = [...noted.values()].reduce((sum, e) => sum + e.pages, 0);
    const ends = finishedOn(day);
    // the books you may have read then: those noted, those you are on, and those finished since
    const since = state.books.filter(b => b.status === 'read' && b.finished && dayNumber(b.finished) >= day).sort((a, b) => a.finished - b.finished).slice(0, 6);
    const books = [...new Set([...[...noted.keys()].map(findBook), ...readingNow(), ...since])].filter(Boolean);
    const chosen = books.find(b => b.id === page.pick) || (!noted.size && lastPicked()) || books[0];
    const head = [
      h('p', { class: 'day-total' }, total ? [h('b', {}, total), total === 1 ? 'page' : 'pages'] : noted.size ? 'You read, with no pages noted.' : 'Nothing noted.'),
      ends.length > 0 && h('p', { class: 'day-done' }, star(), `You finished ${ends.map(b => b.title).join(' and ')}!`)
    ];
    if (!chosen) return popUp(title, close, head, h('p', { class: 'soft center-text' }, 'Start a book on your island, then note your pages here.'));

    const have = pagesIn(notesOn(chosen, day));
    const input = h('input', { type: 'number', inputmode: 'numeric', min: 0, placeholder: '0', 'aria-label': `Pages of ${chosen.title} that day` });
    input.value = have || '';
    const button = h('button', { type: 'submit', disabled: true }, 'Save');
    const hint = h('p', { class: 'page-hint', 'aria-live': 'polite' });
    const value = () => Number(input.value || 0);
    const problem = () => (!Number.isInteger(value()) || value() < 0 ? 'Whole pages only.' : chosen.pages && value() > chosen.pages ? `This book has ${chosen.pages} pages.` : '');
    input.addEventListener('input', () => {
      const wrong = problem();
      button.disabled = Boolean(wrong) || value() === have;
      if (button.disabled) { hint.textContent = wrong; return; }
      const change = dayChange(chosen, day, value());
      // say what else this changes, before you save it
      hint.textContent = change.moved
        ? `${dayName(change.next)} becomes ${plural(change.left, 'page')}${change.page === chosen.page ? `, so you stay on page ${chosen.page}.` : `. You’ll be on page ${change.page}.`}`
        : change.page !== chosen.page ? `You’ll be on page ${change.page}.` : '';
    });
    const form = h('form', {
      class: 'page-turn', novalidate: true,
      onsubmit: e => {
        e.preventDefault();
        if (problem() || value() === have) return;
        input.blur();
        celebrating(() => setDayPages(chosen, day, value()));
        save();
        page.sheet = null;
        if (chosen.status === 'reading' && chosen.pages && chosen.page >= chosen.pages && confirm(`Finished “${chosen.title}”?`)) { finishBook(chosen); return; }
        render();
      }
    }, input, button, hint);
    return popUp(title, close, h('div', { class: 'day-window' },
      head,
      h('div', { class: 'log-one' },
        books.length > 1
          ? h('div', { class: 'pick-books', role: 'group', 'aria-label': 'Which book' }, books.map(book => h('button', {
            type: 'button', 'aria-label': book.title, 'aria-pressed': String(book === chosen), onclick: () => { page.pick = book.id; render(); }
          }, miniCover(book))))
          : miniCover(chosen),
        h('b', {}, chosen.title),
        h('p', { class: 'soft small' }, 'Pages you read that day')),
      form));
  }

  /* ---------- today, in one line ---------- */

  // Someone holding a book open in both hands, all white on the orange line. The gaps that keep the
  // hands and the spine apart are drawn in the line's own colour (see the style sheet).
  const READER = '<circle cx="14" cy="6.200" r="5.200"/><path d="M3 13.500c4.300-.6 8.200.6 11 3.300c2.800-2.700 6.700-3.900 11-3.300v10.300c-4.300-.5-8 .7-11 3.200c-3-2.500-6.700-3.700-11-3.200z"/><g stroke-width="1.700"><path d="M14 17.600v8.600" stroke-width="1.800" stroke-linecap="round"/><circle cx="3.600" cy="20" r="3.300"/><circle cx="24.400" cy="20" r="3.300"/></g>';

  // Today's goal in one small line: you reading, how far you are, and what is left.
  function todayStrip(label, press) {
    const goal = state.goals.pages;
    const read = pagesByDay().get(dayNumber(Date.now())) || 0;
    const left = Math.max(0, goal - read);
    const done = goal > 0 && !left;
    const words = !goal ? 'Set a goal' : done ? 'Done!' : `${left} to go`;
    const spoken = !goal ? 'Set a goal for today' : done ? 'Today’s goal reached' : `${plural(left, 'page')} to go to today’s goal`;
    return h('button', { type: 'button', class: `today-strip${done ? ' reached' : ''}`, 'aria-label': `${spoken}. ${label}`, onclick: press },
      svg(READER, '-2 -2 32 32', 'reader'),
      goal > 0 && h('span', { class: 'strip-bar' }, h('i', { style: `width:${Math.min(100, read / goal * 100)}%` })),
      h('b', {}, done && star(), words),
      goal > 0 && h('span', { class: 'strip-log', 'aria-hidden': 'true' }, svg(BAR.log)));
  }

  /* ---------- your stats: the month, the year, and you ---------- */

  const figure = (value, words, name) => h('div', {}, h('b', { class: name }, value), h('span', {}, words));
  const shadeOf = amount => (amount >= 50 ? 4 : amount >= 25 ? 3 : amount >= 10 ? 2 : 1);
  // one flat colour for each slice of a chart, in the order things come
  const SLICES = ['#d8632a', '#4f8a62', '#2f8f8a', '#d99a1e', '#7a4f33', '#3a95d3', '#c4527a', '#8c7ab8'];

  // A ring split by share, with a number in the middle.
  function donut(parts, big, small) {
    const radius = 70;
    const round = 2 * Math.PI * radius;
    const total = parts.reduce((sum, p) => sum + p.value, 0);
    const slices = parts.filter(p => p.value > 0);
    let at = 0;
    const arcs = slices.map(p => {
      const length = p.value / total * round;
      const gap = slices.length > 1 ? Math.min(3, length / 3) : 0;
      const arc = `<circle cx="90" cy="90" r="${radius}" fill="none" stroke="${p.colour}" stroke-width="24" stroke-dasharray="${(length - gap).toFixed(1)} ${(round - length + gap).toFixed(1)}" stroke-dashoffset="${(-at).toFixed(1)}" transform="rotate(-90 90 90)"/>`;
      at += length;
      return arc;
    });
    return h('div', { class: 'donut' },
      svg(`<circle cx="90" cy="90" r="${radius}" fill="none" stroke="#f0e6df" stroke-width="24"/>${arcs.join('')}`, '0 0 180 180', 'donut-ring'),
      h('div', { class: 'donut-middle' }, h('b', {}, big), h('span', {}, small)));
  }

  function monthView(page) {
    const byDay = booksByDay();
    const days = readingDays();
    const now = new Date();
    const today = dayNumber(now.getTime());
    const month = page.month ?? now.getFullYear() * 12 + now.getMonth();
    const year = Math.floor(month / 12);
    const index = month % 12;
    const first = new Date(year, index, 1);
    const dates = Array.from({ length: new Date(year, index + 1, 0).getDate() }, (_, i) => new Date(year, index, i + 1));
    const monthDays = new Set(dates.map(d => dayNumber(d.getTime())));
    const monthName = first.toLocaleDateString('en-GB', { month: 'long' });
    const booksOf = day => [...(byDay.get(day) || new Map())].map(([id, entry]) => ({ book: findBook(id), ...entry })).filter(x => x.book);
    const amountOf = day => booksOf(day).reduce((sum, x) => sum + x.pages, 0);
    const open = sheet => { page.sheet = sheet; render(); };
    const close = () => open(null);
    const turnMonth = by => { page.month = month + by; render(); };

    /* ---- the calendar: deeper colour for more pages, a star when you finish a book ---- */
    const picked = page.sheet && page.sheet.day;
    const cell = date => {
      const day = dayNumber(date.getTime());
      const list = booksOf(day);
      const done = days.has(day);
      const amount = amountOf(day);
      const ends = finishedOn(day);
      const later = day > today;
      return h('button', {
        type: 'button',
        class: `day s${done ? shadeOf(amount) : 0}${done ? ' done' : ''}${ends.length ? ' fin' : ''}${day === today ? ' today' : ''}${day === picked ? ' picked' : ''}${later ? ' later' : ''}`,
        disabled: later,
        'aria-label': `${date.getDate()} ${monthName}${done ? `, read${list.length ? `: ${list.map(x => x.book.title).join(', ')}` : ''}${amount ? `, ${plural(amount, 'page')}` : ''}` : ''}${ends.length ? `. Finished ${ends.map(b => b.title).join(' and ')}` : ''}`,
        onclick: () => { page.sheet = { day }; page.pick = undefined; render(); }
      },
        h('span', { class: 'day-number' }, date.getDate()),
        h('span', { class: `day-covers${list.length > 1 ? ' several' : ''}` }, list.length ? dayStack(list.map(x => x.book)) : done && flame()),
        ends.length > 0 && h('span', { class: 'fin-star' }, star()));
    };
    const calendar = h('section', { class: 'calendar' },
      h('div', { class: 'cal-head' },
        h('h2', {}, year === now.getFullYear() ? monthName : `${monthName} ${year}`),
        h('button', { type: 'button', 'aria-label': 'Month before', onclick: () => turnMonth(-1) }, '‹'),
        h('button', { type: 'button', 'aria-label': 'Month after', disabled: month >= now.getFullYear() * 12 + now.getMonth(), onclick: () => turnMonth(1) }, '›')),
      h('div', { class: 'cal' },
        ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(letter => h('span', { class: 'cal-day-name' }, letter)),
        Array.from({ length: (first.getDay() + 6) % 7 }, () => h('span', {})),
        dates.map(cell)),
      h('div', { class: 'cal-key' },
        h('span', { class: 'key-fin' }, star(), 'Finished a book'),
        'Fewer', [0, 1, 2, 3, 4].map(n => h('i', { class: `s${n}` })), 'More'));

    /* ---- where the month's pages went ---- */
    const tally = new Map();
    let pages = 0;
    monthDays.forEach(day => booksOf(day).forEach(x => {
      const sum = tally.get(x.book) || { days: 0, pages: 0 };
      tally.set(x.book, { days: sum.days + 1, pages: sum.pages + x.pages });
      pages += x.pages;
    }));
    const books = [...tally].sort((a, b) => b[1].pages - a[1].pages || b[1].days - a[1].days)
      .map(([book, sum], i) => ({ book, ...sum, colour: SLICES[i % SLICES.length] }));
    const ended = book => book.status === 'read' && book.finished && monthDays.has(dayNumber(book.finished));
    const daysRead = [...monthDays].filter(day => days.has(day)).length;
    const finished = booksFinished(d => d.getFullYear() === year && d.getMonth() === index);
    const bestDay = Math.max(0, ...[...monthDays].map(amountOf));
    const where = h('section', { class: 'where' },
      h('h2', {}, 'Where your pages went'),
      books.length ? [
        donut(books.map(b => ({ value: b.pages, colour: b.colour })), pages, pages === 1 ? 'page' : 'pages'),
        h('div', { class: 'figures' },
          figure(daysRead, daysRead === 1 ? 'day read' : 'days read', 'stat-days'),
          figure(finished, finished === 1 ? 'book finished' : 'books finished', 'stat-books'),
          figure(bestDay, 'pages on your best day', 'stat-best')),
        h('div', { class: 'split' }, books.map(x => h('button', {
          type: 'button', class: 'split-row',
          'aria-label': `${x.book.title}: ${plural(x.pages, 'page')}, ${plural(x.days, 'day')}${ended(x.book) ? ', finished' : ''}`,
          onclick: () => open({ book: x.book.id })
        },
          h('i', { style: `background:${x.colour}` }),
          miniCover(x.book),
          h('span', {}, h('b', {}, x.book.title), h('span', { class: 'soft small' }, `${plural(x.pages, 'page')} · ${plural(x.days, 'day')}`)),
          ended(x.book) && star())))
      ] : h('p', { class: 'soft center-text' }, `Nothing read in ${monthName} yet.`));

    // a book from the list: open it, or take it off
    const chosen = page.sheet && page.sheet.book && findBook(page.sheet.book);
    const sheet = chosen && popUp(chosen.title, close,
      tally.has(chosen) && h('p', { class: 'soft' }, `${plural(tally.get(chosen).days, 'day')} · ${plural(tally.get(chosen).pages, 'page')} in ${monthName}`),
      h('button', { type: 'button', class: 'cta', onclick: () => { page.sheet = null; openBook(chosen); } }, 'Open book'),
      h('button', { type: 'button', class: 'ghost', onclick: () => { unread(chosen, day => monthDays.has(day)); close(); } }, `Remove from ${monthName}’s calendar`),
      h('button', { type: 'button', class: 'link center', onclick: () => { if (askToRemove(chosen)) { removeBook(chosen); close(); } } }, 'Remove from my library'));

    return [[calendar, where], sheet];
  }

  // The whole year as one field of squares, a column a week, the way GitHub draws it. A phone is
  // too narrow for every week side by side, so July carries on underneath.
  function yearView(page) {
    const byDay = booksByDay();
    const days = readingDays();
    const now = new Date();
    const today = dayNumber(now.getTime());
    const year = page.year ?? now.getFullYear();
    const turn = by => { page.year = year + by; render(); };
    const lead = (new Date(year, 0, 1).getDay() + 6) % 7; // days of the first week that belong to the year before
    const length = Math.round((new Date(year + 1, 0, 1) - new Date(year, 0, 1)) / 86400000);
    let run = 0;
    let best = 0;
    const cells = Array.from({ length }, (_, i) => {
      const date = new Date(year, 0, i + 1);
      const day = dayNumber(date.getTime());
      const done = days.has(day);
      run = done ? run + 1 : 0;
      best = Math.max(best, run);
      const amount = [...(byDay.get(day) || new Map()).values()].reduce((sum, e) => sum + e.pages, 0);
      return { date, day, done, amount, ends: finishedOn(day), week: Math.floor((lead + i) / 7), weekday: (date.getDay() + 6) % 7 };
    });
    const split = cells.find(c => c.date.getMonth() === 6).week;
    const weeks = cells[cells.length - 1].week + 1;
    const columns = Math.max(split, weeks - split);
    const openMonth = m => { Object.assign(page, { period: 'month', month: year * 12 + m }); render(); window.scrollTo(0, 0); };

    const square = (c, from) => {
      const past = c.day <= today;
      const what = c.amount ? plural(c.amount, 'page') : c.done ? 'read' : 'no reading';
      return h(past ? 'button' : 'i', {
        class: `heat-cell ${past ? `s${c.done ? shadeOf(c.amount) : 0}` : 'later'}${c.ends.length ? ' fin' : ''}${c.day === today ? ' now' : ''}${page.sheet && c.day === page.sheet.day ? ' picked' : ''}`,
        style: `grid-column:${c.week - from + 2};grid-row:${c.weekday + 2}`,
        type: past ? 'button' : null,
        'aria-label': past ? `${c.date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}, ${what}` : null,
        'data-date': `${c.date.getMonth() + 1}-${c.date.getDate()}`,
        onclick: past ? () => { page.sheet = { day: c.day }; page.pick = undefined; render(); } : null
      });
    };
    // one band of weeks: month names above, a few weekdays at the side
    const band = (from, to) => {
      const mine = cells.filter(c => c.week >= from && c.week < to);
      return h('div', { class: 'heat', style: `--weeks:${columns}` },
        mine.filter(c => c.date.getDate() === 1).map(c => h('button', {
          type: 'button', class: 'heat-month', style: `grid-column:${c.week - from + 2} / span 3`, disabled: c.date > now, onclick: () => openMonth(c.date.getMonth())
        }, c.date.toLocaleDateString('en-GB', { month: 'short' }))),
        ['M', 'W', 'F'].map((letter, i) => h('span', { class: 'heat-day', style: `grid-row:${i * 2 + 2}` }, letter)),
        mine.map(c => square(c, from)));
    };

    const pages = cells.reduce((sum, c) => sum + c.amount, 0);
    const read = cells.filter(c => c.done).length;
    const finished = booksFinished(d => d.getFullYear() === year);
    return [[h('section', { class: 'year' },
      h('div', { class: 'cal-head' },
        h('h2', {}, year),
        h('button', { type: 'button', 'aria-label': 'Year before', onclick: () => turn(-1) }, '‹'),
        h('button', { type: 'button', 'aria-label': 'Year after', disabled: year >= now.getFullYear(), onclick: () => turn(1) }, '›')),
      h('div', { class: 'heat-year' }, band(0, split), band(split, weeks)),
      h('div', { class: 'cal-key' },
        h('span', { class: 'key-fin' }, h('i', { class: 'fin' }), 'Finished a book'),
        'Fewer', [0, 1, 2, 3, 4].map(n => h('i', { class: `s${n}` })), 'More'),
      h('div', { class: 'figures four' },
        figure(pages, pages === 1 ? 'page' : 'pages', 'stat-pages'),
        figure(read, read === 1 ? 'day read' : 'days read', 'stat-days'),
        figure(finished, finished === 1 ? 'book' : 'books', 'stat-books'),
        figure(best, 'best streak', 'stat-best')),
      state.goals.books > 0 && year === now.getFullYear() && h('div', { class: 'goal-row-line year-goal' },
        h('p', {}, h('span', {}, `${year} goal`), h('b', {}, `${finished} of ${plural(state.goals.books, 'book')}`)),
        bar(finished / state.goals.books)))]];
  }

  // loved books count for more than ones you only finished
  const STAR_WEIGHT = { '-1': 0, 0: 1, 1: 0, 2: 0.25, 3: 1, 4: 2, 5: 3 };
  function favourites(books, key) {
    const groups = new Map();
    books.forEach(book => {
      const name = key(book);
      if (!name) return;
      const group = groups.get(name) || { name, books: [], score: 0, stars: [] };
      group.books.push(book);
      group.score += STAR_WEIGHT[book.rating || 0];
      if (book.rating > 0) group.stars.push(book.rating);
      groups.set(name, group);
    });
    return [...groups.values()].sort((a, b) => b.score - a.score || b.books.length - a.books.length);
  }
  const average = list => list.reduce((sum, n) => sum + n, 0) / list.length;
  const tenth = n => String(Math.round(n * 10) / 10);
  const inStars = group => `${plural(group.books.length, 'book')}${group.stars.length ? ` · ★ ${tenth(average(group.stars))}` : ''}`;
  const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  // What your reading says about you. Each part only shows once there is something to say.
  function aboutView(page) {
    const read = state.books.filter(b => b.status === 'read');
    const genres = favourites(read, b => b.genre);
    const authors = favourites(read, b => b.author);
    const rated = read.filter(b => b.rating);
    const lines = state.passages.filter(p => p.colour && findBook(p.bookId));
    const logged = state.log.filter(e => e.pages > 0 && findBook(e.bookId));
    const covers = books => h('div', { class: 'fav-covers' }, [...books].sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 4)
      .map(b => h('button', { type: 'button', 'aria-label': `Open ${b.title}`, onclick: () => openBook(b) }, miniCover(b))));
    const parts = [];

    if (genres.length) {
      parts.push(h('section', { class: 'fav genre-fav' },
        h('p', { class: 'soft small' }, 'Your favourite genre'),
        h('p', { class: 'fav-name' }, GENRES[genres[0].name]),
        h('p', { class: 'soft small' }, inStars(genres[0])),
        covers(genres[0].books)));
    }
    if (genres.length > 1) {
      const mix = [...genres].sort((a, b) => b.books.length - a.books.length);
      const total = mix.reduce((sum, g) => sum + g.books.length, 0);
      parts.push(h('section', { class: 'mix' },
        h('h2', {}, 'What you read'),
        h('div', { class: 'mix-bar', 'aria-hidden': 'true' }, mix.map((g, i) => h('i', { style: `flex:${g.books.length};background:${SLICES[i % SLICES.length]}` }))),
        mix.map((g, i) => h('p', { class: 'mix-row' },
          h('i', { style: `background:${SLICES[i % SLICES.length]}` }),
          h('b', {}, GENRES[g.name]),
          h('span', { class: 'soft' }, `${Math.round(g.books.length / total * 100)}%`),
          h('span', { class: 'mix-stars' }, g.stars.length ? `★ ${tenth(average(g.stars))}` : '')))));
    }
    if (authors.length) {
      parts.push(h('section', { class: 'author-fav' },
        h('h2', {}, 'Your favourite author'),
        h('p', { class: 'big-line' }, authors[0].name),
        h('p', { class: 'soft small' }, inStars(authors[0])),
        covers(authors[0].books)));
    }
    if (lines.length) {
      const groups = feelings(lines);
      const top = groups.reduce((best, g) => (g.lines.length > best.lines.length ? g : best));
      parts.push(h('section', { class: 'moves' },
        h('h2', {}, 'What moves you'),
        h('p', { class: 'say' }, `Most of the lines you keep are “${top.name}”.`),
        feelingFlags(groups, '', id => { page.feeling = id; switchView(page, 'passages'); })));
    }
    if (logged.length) {
      const week = WEEKDAYS.map((_, i) => logged.filter(e => (new Date(e.date).getDay() + 6) % 7 === i).reduce((sum, e) => sum + e.pages, 0));
      const most = Math.max(...week);
      const strongest = week.indexOf(most);
      const part = date => { const hour = new Date(date).getHours(); return hour < 5 || hour >= 23 ? 'late at night' : hour < 12 ? 'in the morning' : hour < 18 ? 'in the afternoon' : 'in the evening'; };
      const times = state.log.filter(e => e.pages >= 0).map(e => part(e.date));
      const usual = times.reduce((best, t) => (times.filter(x => x === t).length > times.filter(x => x === best).length ? t : best));
      const known = new Set(logged.map(e => dayNumber(e.date))).size;
      parts.push(h('section', { class: 'when' },
        h('h2', {}, 'When you read'),
        h('p', { class: 'say' }, `${WEEKDAYS[strongest]} is your strongest day, and you usually note your reading ${usual}.`),
        h('div', { class: 'week-bars', role: 'img', 'aria-label': week.map((n, i) => `${WEEKDAYS[i]} ${n} pages`).join(', ') },
          week.map((n, i) => h('span', { class: i === strongest ? 'top' : '' }, h('i', { style: `height:${Math.max(4, Math.round(n / most * 74))}px` }), h('b', {}, WEEKDAYS[i][0])))),
        known < 7 && h('p', { class: 'soft small' }, 'Early days: this gets truer each week.')));

      const spans = read.filter(b => b.finished).map(b => {
        const mine = logged.filter(e => e.bookId === b.id);
        return mine.length ? dayNumber(b.finished) - dayNumber(Math.min(...mine.map(e => e.date))) + 1 : 0;
      }).filter(n => n > 0);
      const longest = read.filter(b => b.pages).sort((a, b) => b.pages - a.pages)[0];
      parts.push(h('section', { class: 'pace' },
        h('h2', {}, 'Your pace'),
        h('div', { class: 'figures' },
          figure(Math.round(logged.reduce((sum, e) => sum + e.pages, 0) / known), 'pages on a reading day', 'stat-pace'),
          figure(spans.length ? Math.round(average(spans)) : '–', 'days a book takes you', 'stat-span'),
          figure(longest ? longest.pages : '–', 'pages in your longest book', 'stat-long'))));
    }
    if (rated.length) {
      const rows = STARS.filter(([v]) => v !== '-1' || rated.some(b => b.rating === -1));
      const count = v => rated.filter(b => String(b.rating) === v).length;
      const most = Math.max(...rows.map(([v]) => count(v)));
      const loved = rated.filter(b => b.rating > 0);
      parts.push(h('section', { class: 'rate' },
        h('h2', {}, 'How you rate'),
        loved.length > 0 && h('p', { class: 'say' }, `You give ${tenth(average(loved.map(b => b.rating)))} stars on average.`),
        rows.map(([v, label]) => h('p', { class: 'rate-row' },
          h('span', { class: 'rate-stars' }, label),
          h('span', { class: 'rate-track' }, h('i', { style: `width:${count(v) / most * 100}%` })),
          h('b', {}, count(v))))));
    }

    return [[h('div', { class: 'about' }, parts.length ? parts
      : h('p', { class: 'soft center-text' }, 'Finish and rate a few books, and this page starts telling you about yourself.'))]];
  }

  const PERIODS = [['month', 'Month'], ['year', 'Year'], ['you', 'About you']];

  // the streak, big and bright enough to push you along
  function streakCard() {
    const streak = streakOf(readingDays());
    const n = streak.current;
    return h('section', { class: `streak-card${streak.today ? ' lit' : ''}`, 'aria-label': `Reading streak: ${plural(n, 'day')}` },
      flame(),
      h('div', {},
        h('p', { class: 'streak-days' }, h('b', {}, n), ` ${n === 1 ? 'day' : 'days'} in a row`),
        h('p', {}, streak.today ? 'Today is done. Keep it going tomorrow!' : n ? `Read today to make it ${n + 1}.` : 'Read today to start your streak.')));
  }

  // a target with an arrow in it
  const GOAL_ICON = '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13.2 3.1A9 9 0 1 0 20.9 10.8M12.4 7.5a4.5 4.5 0 1 0 4.1 4.1M12 12l5-5M17 7V4l3-2v3h2.5L20 7z"/></g>';

  function statsView(page) {
    const period = page.period || 'month';
    const [nodes, sheet] = period === 'year' ? yearView(page) : period === 'you' ? aboutView(page) : monthView(page);
    return [
      h('div', { class: 'lib tracker' },
        h('header', { class: 'page-head' }, backButton(), h('h1', {}, 'Stats'),
          h('button', { type: 'button', class: 'round goals-button', 'aria-label': 'Reading goals', onclick: () => { page.sheet = 'goals'; render(); } }, svg(GOAL_ICON))),
        streakCard(),
        h('div', { class: 'seg', role: 'group', 'aria-label': 'What to look at' }, PERIODS.map(([id, label]) => h('button', {
          type: 'button', 'aria-pressed': String(period === id), onclick: () => { page.period = id; page.sheet = null; render(); }
        }, label))),
        nodes),
      page.sheet && page.sheet.day !== undefined ? dayWindow(page) : sheet
    ];
  }

  /* ---------- your shelves, all on one page ---------- */

  const surname = author => (author.trim().split(/\s+/).pop() || '').toLowerCase();
  const byAuthor = (a, b) => surname(a.author).localeCompare(surname(b.author)) || a.added - b.added;

  const SHELVES = [
    { id: 'reading', label: 'Currently reading', empty: 'You are not reading anything just now.' },
    { id: 'want', label: 'Next up', empty: 'Nothing waiting yet.' },
    { id: 'read', label: 'Finished', empty: 'Your first finished story will stand here.' }
  ];

  // The genre filter: '' is everything, 'other' is a book with no genre.
  const genreName = id => GENRES[id] || 'Other';
  const inGenre = (book, genre) => !genre || (book.genre || 'other') === genre;

  // The books on a shelf, in the order they stand.
  function booksOn(key, genre) {
    const books = (key === 'reading' ? readingNow() : state.books.filter(b => b.status === key)).filter(b => inGenre(b, genre));
    if (key !== 'read') return books;
    const stars = b => (b.rating === -1 ? -1 : b.rating || 0);
    return books.sort(state.corner.by === 'stars' ? (a, b) => stars(b) - stars(a) || byAuthor(a, b) : byAuthor);
  }

  // How a book stands, and what its card says when it comes out.
  function standing(b) {
    const line = passagesOf(b.id)[0];
    const share = b.status === 'reading' && b.pages > 0 ? Math.min(1, b.page / b.pages) : null;
    return {
      id: b.id, title: b.title, author: b.author, cover: b.cover, colour: colourOf(b), share,
      stars: b.status !== 'read' ? '' : b.rating === -1 ? 'Hated it' : b.rating ? '★'.repeat(b.rating) : '',
      line: line ? `“${line.text.length > 90 ? `${line.text.slice(0, 87)}…` : line.text}”` : '',
      lineColour: line && line.colour ? POSTITS[line.colour] : '',
      progress: share === null ? null : () => {
        const f = forecast(b);
        return [bar(share), h('p', { class: 'soft small' }, `Page ${b.page} of ${b.pages}${f && f.rate && f.away <= 365 ? ` · done ${finishDay(f.away)}` : ''}`)];
      }
    };
  }

  // Words as typed, without accents or punctuation, so "admiravel" finds "Admirável".
  const plain = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const matches = (book, typed) => plain(`${book.title} ${book.author}`).includes(plain(typed));

  function emptyWords(page, shelf) {
    const typed = (page.query || '').trim();
    if (typed) return `Nothing matches “${typed}” here.`;
    if (page.stars) return 'No finished books match.';
    if (page.genre && page.author) return 'Nothing here matches.';
    if (page.author) return `Nothing by ${page.author} here yet.`;
    if (page.genre) return page.genre === 'other' ? 'Nothing here yet.' : `No ${genreName(page.genre).toLowerCase()} books here yet.`;
    return shelf.empty;
  }

  // One shelf. Among the others it shows a single ledge; alone it shows every book on it.
  // `redraw` rebuilds the shelves under the top of the island, which stays as it is.
  function shelfSection(page, shelf, redraw) {
    // stars are only given to finished books, so that filter is only used on their shelf
    const books = booksOn(shelf.id, page.genre).filter(b => (!page.author || b.author === page.author) && (!page.stars || String(b.rating) === page.stars) && matches(b, page.query || ''));
    const alone = page.only === shelf.id;
    const byStars = state.corner.by === 'stars';
    const show = only => { page.only = only; page.out = ''; page.y = 0; redraw(); window.scrollTo(0, 0); };
    const arrow = path => svg(`<path d="${path}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`);
    const holder = h('div', { class: 'bs-shelves' });
    afterRender.push(() => Bookshelf.mount({
      holder,
      books: (alone ? books : books.slice(0, Bookshelf.perShelf)).map(standing),
      empty: emptyWords(page, shelf),
      out: page.out,
      onOut: id => { page.out = id; },
      open: id => push({ name: 'book', id })
    }));
    return h('section', { class: 'bs-section', 'data-shelf': shelf.id, 'aria-label': shelf.label },
      h('div', { class: 'bs-top' },
        h('h2', {}, shelf.label),
        alone && shelf.id === 'read' && books.length > 1 && h('button', {
          type: 'button', class: 'bs-sort', 'aria-label': `Arranged by ${byStars ? 'stars' : 'author'}. Press to arrange by ${byStars ? 'author' : 'stars'}`,
          onclick: () => { state.corner.by = byStars ? 'author' : 'stars'; page.out = ''; save(); redraw(); }
        }, byStars ? 'By stars' : 'By author'),
        alone
          ? h('button', { type: 'button', class: 'bs-full', onclick: () => show('') }, arrow('M19 12H6M11 6l-6 6l6 6'), 'All shelves')
          : books.length > Bookshelf.perShelf && h('button', { type: 'button', class: 'bs-full', 'aria-label': `Full shelf: ${shelf.label}`, onclick: () => show(shelf.id) }, 'Full shelf', arrow('M5 12h13M13 6l6 6l-6 6'))),
      holder);
  }

  const STARS = [['5', '★★★★★'], ['4', '★★★★'], ['3', '★★★'], ['2', '★★'], ['1', '★'], ['-1', 'Hated it']];

  const SHORT_GENRE = { scifi: 'Sci-fi', mystery: 'Mystery' };

  // A pill that opens the phone's own list to choose from.
  function filterPick(name, options, choose) {
    const text = h('span', {});
    const select = h('select', { 'aria-label': name, onchange: () => choose(select.value) },
      h('option', { value: '' }, `Any ${name.toLowerCase()}`),
      options.map(([value, label]) => h('option', { value }, label)));
    const pill = h('label', { class: 'lib-pick' }, text,
      svg('<path d="M6 9.5l6 6l6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'),
      select);
    const show = value => {
      select.value = value;
      const chosen = options.find(([v]) => v === value);
      text.textContent = chosen ? chosen[2] || chosen[1] : name;
      pill.classList.toggle('on', Boolean(value));
    };
    return { pill, show };
  }

  // All, or one genre, one author, a number of stars, or any of them together.
  // Each list holds only what is on your shelves.
  function filterBar(page, redraw, lens) {
    const kinds = [...Object.keys(GENRES), 'other'].filter(id => state.books.some(b => (b.genre || 'other') === id));
    const authors = [...new Set(state.books.map(b => b.author).filter(Boolean))].sort((a, b) => surname(a).localeCompare(surname(b)) || a.localeCompare(b));
    const given = STARS.filter(([v]) => state.books.some(b => b.status === 'read' && String(b.rating) === v));
    if (page.genre && !kinds.includes(page.genre)) page.genre = '';
    if (page.author && !authors.includes(page.author)) page.author = '';
    if (page.stars && !given.some(([v]) => v === page.stars)) page.stars = '';
    const set = change => {
      Object.assign(page, change, { out: '' });
      if (page.stars && page.only !== 'read') page.only = ''; // only finished books have stars
      mark();
      redraw();
    };
    const all = h('button', { type: 'button', class: 'lib-all', onclick: () => set({ genre: '', author: '', stars: '' }) }, 'All');
    const picks = [
      ['genre', kinds.length > 0 && filterPick('Genre', kinds.map(id => [id, genreName(id), SHORT_GENRE[id]]), value => set({ genre: value }))],
      ['author', authors.length > 0 && filterPick('Author', authors.map(a => [a, a, a.trim().split(/\s+/).pop()]), value => set({ author: value }))],
      ['stars', given.length > 0 && filterPick('Stars', given.map(([v, label]) => [v, label, v === '-1' ? 'Hated' : `★ ${v}`]), value => set({ stars: value }))]
    ].filter(([, pick]) => pick);
    function mark() {
      all.setAttribute('aria-pressed', String(!page.genre && !page.author && !page.stars));
      picks.forEach(([key, pick]) => pick.show(page[key] || ''));
    }
    mark();
    return h('div', { class: 'lib-filters', role: 'group', 'aria-label': 'Show' }, all, picks.map(([, pick]) => pick.pill), lens);
  }

  // Comes back to the same spot on a long page.
  function keepPlace(node, page) {
    const y = page.y;
    const scrolled = () => {
      if (!node.isConnected) window.removeEventListener('scroll', scrolled);
      else page.y = window.scrollY;
    };
    window.addEventListener('scroll', scrolled, { passive: true });
    if (y) requestAnimationFrame(() => window.scrollTo(0, y));
  }

  // With no books yet, the island asks for your first.
  const firstBooks = () => h('div', { class: 'empty-shelf' },
    bookFace({ title: 'Your first book', author: '', cover: '' }),
    h('p', { class: 'soft' }, 'Your shelves are empty. Add the books you have read and the ones you want to.'),
    h('button', { class: 'cta', onclick: () => push({ name: 'book', id: '' }) }, '+ Add a book'),
    h('button', { class: 'ghost', onclick: () => push({ name: 'addbooks' }) }, 'Paste a list'));

  /* ---------- every line you kept ---------- */

  // The lines you kept, gathered by what they made you feel, whatever colour each book used for it.
  const feelingOf = p => {
    const sense = p.colour && keyOf(findBook(p.bookId)).find(k => k.c === p.colour);
    return sense ? sense.name : p.colour ? capital(p.colour) : 'No flag';
  };

  function feelings(lines) {
    const groups = new Map();
    const group = name => {
      const id = name.toLowerCase();
      if (!groups.has(id)) groups.set(id, { id, name, colour: '', lines: [] });
      return groups.get(id);
    };
    // your usual ones first, in the order of the flags
    COLOUR_ORDER.forEach(c => {
      const sense = usualKey().find(k => k.c === c);
      if (sense) { const g = group(sense.name); g.colour = g.colour || c; }
    });
    lines.forEach(p => group(feelingOf(p)).lines.push(p));
    // one only some books have takes the colour they mostly gave it
    groups.forEach(g => {
      if (g.colour) return;
      const count = c => g.lines.filter(p => p.colour === c).length;
      g.colour = g.lines.map(p => p.colour).sort((a, b) => count(b) - count(a))[0] || '';
    });
    return [...groups.values()].sort((a, b) => Number(a.id === 'no flag') - Number(b.id === 'no flag')); // unflagged last
  }

  // A flag for each feeling. With more than five, the empty ones step aside, and the strip slides.
  function feelingFlags(groups, chosen, press) {
    const shown = groups.length > 5 ? groups.filter(g => g.lines.length) : groups;
    return h('div', { class: `flags${shown.length > 5 ? ' many' : ''}`, role: 'group', 'aria-label': 'Show one feeling' }, shown.map(g => h('button', {
      type: 'button', class: `flag${g.lines.length ? '' : ' none'}${g.colour ? '' : ' plain-flag'}`, 'data-feeling': g.id, disabled: !g.lines.length, 'aria-pressed': String(chosen === g.id),
      'aria-label': `${g.name}: ${plural(g.lines.length, 'passage')}`, style: g.colour ? `--postit:${POSTITS[g.colour]}` : '',
      onclick: () => press(g.id)
    }, h('i', {}, g.lines.length > 0 && h('em', {}, g.lines.length)), h('span', {}, g.name))));
  }

  function passagesView(page) {
    const all = state.passages.filter(p => findBook(p.bookId)).sort((a, b) => b.date - a.date);
    const groups = feelings(all);
    const chosen = groups.find(g => g.id === page.feeling && g.lines.length);
    if (!chosen) page.feeling = '';
    return [
      pageHead('Your passages'),
      h('div', { class: 'pad passages-view' },
        all.length > 0 && feelingFlags(groups, page.feeling, id => { page.feeling = page.feeling === id ? '' : id; render(); }),
        h('button', { type: 'button', class: 'link center edit-postits', onclick: () => editPostits(page, null) }, 'Edit post-its'),
        (chosen ? chosen.lines : all).map(p => {
          const book = findBook(p.bookId);
          return h('button', {
            type: 'button', class: 'kept', style: `--postit:${POSTITS[p.colour] || '#cbb894'}`,
            onclick: () => push({ name: 'book', id: book.id, flag: p.colour })
          },
            h('span', { class: 'kept-text' }, p.text),
            h('small', {}, [p.colour && feelingOf(p), book.title, p.page > 0 && `page ${p.page}`].filter(Boolean).join(' · ')));
        }),
        !all.length && h('p', { class: 'soft center-text' }, 'Lines you save in your books will be here.')),
      page.postits && postitEditor(page, null)
    ];
  }

  /* ---------- the bar at the bottom of the island ---------- */

  const BAR = {
    shelves: '<path d="M3.5 4h4.3v16H3.5zM9.6 4h4.3v16H9.6zM15.5 5.3l3.9-.9l3.2 14.7l-3.9.9z" fill="currentColor"/>',
    passages: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.200L5 21V4a1 1 0 0 1 1-1z" fill="currentColor"/>',
    log: '<path d="M4 20l1.300-5.200L15.600 4.500a2.200 2.200 0 0 1 3.100 0l.8.8a2.200 2.200 0 0 1 0 3.100L9.200 18.700z" fill="currentColor"/>',
    add: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
    stats: '<g fill="currentColor"><rect x="3.500" y="12" width="4.600" height="8.500" rx="1.200"/><rect x="9.700" y="3.500" width="4.600" height="17" rx="1.200"/><rect x="15.900" y="8.500" width="4.600" height="12" rx="1.200"/></g>'
  };

  function switchView(page, next) {
    Object.assign(page, { view: next, y: 0, out: '', only: '', sheet: null, day: undefined, postits: null });
    lastRoute = ''; // start the new view at its top
    render();
  }

  function islandBar(page, view) {
    const go = next => switchView(page, next);
    const tab = (id, label) => h('button', {
      type: 'button', class: `bar-${id}`, 'aria-current': view === id ? 'page' : null, onclick: () => go(id)
    }, svg(BAR[id]), h('span', {}, label));
    return h('nav', { class: 'island-bar', 'aria-label': 'Book Island' },
      tab('shelves', 'Shelves'),
      tab('passages', 'Passages'),
      // the one used every day: big, and in the middle
      h('button', { type: 'button', class: 'bar-log', onclick: () => { page.sheet = 'log'; render(); } }, h('i', {}, svg(BAR.log)), h('span', {}, 'Log')),
      h('button', { type: 'button', class: 'bar-add', 'aria-label': 'Add a book', onclick: () => push({ name: 'book', id: '' }) }, svg(BAR.add), h('span', {}, 'Add')),
      tab('stats', 'Stats'));
  }

  function nookPage(goal, page) {
    const view = page.view || 'shelves';
    const inside = view === 'stats' ? statsView(page) : view === 'passages' ? passagesView(page) : shelvesView(goal, page);
    const close = () => { page.sheet = null; render(); };
    return [inside, page.sheet === 'log' && logWindow(page), page.sheet === 'goals' && popUp('Reading goals', close, goalsForm(close)), islandBar(page, view)];
  }

  function shelvesView(goal, page) {
    const body = h('div', { class: 'lib-body' });
    const draw = () => {
      const typed = (page.query || '').trim();
      const shown = !state.books.length ? [firstBooks()] : [
        SHELVES.filter(s => (!page.only || s.id === page.only) && (!page.stars || s.id === 'read')).map(s => shelfSection(page, s, redraw)),
        // a book you do not have at all can be added from here
        typed && !state.books.some(b => matches(b, typed)) && h('button', { type: 'button', class: 'ghost wide', onclick: () => push({ name: 'book', id: '', title: typed }) }, `+ Add “${typed}”`)
      ];
      body.replaceChildren(...shown.flat(Infinity).filter(Boolean));
    };
    // only what is under the top changes, so the keyboard stays open and the buttons stay put
    const redraw = () => { draw(); afterRender.splice(0).forEach(run => run()); };
    draw();

    const search = h('input', { type: 'search', placeholder: 'Search your books', 'aria-label': 'Search your books', enterkeyhint: 'search' });
    search.value = page.query || '';
    search.addEventListener('input', () => { page.query = search.value; redraw(); });
    search.addEventListener('focus', () => { page.typing = true; });
    search.addEventListener('blur', () => { page.typing = false; });

    const finding = Boolean(page.searching || page.query);
    const searchForm = h('form', { class: 'lib-search', role: 'search', hidden: !finding, onsubmit: e => { e.preventDefault(); search.blur(); } }, search);
    const lens = h('button', {
      type: 'button', class: 'lib-lens', 'aria-label': 'Search', 'aria-pressed': String(finding),
      onclick: () => {
        const opening = searchForm.hidden;
        page.searching = opening;
        searchForm.hidden = !opening;
        lens.setAttribute('aria-pressed', String(opening));
        // focus straight from the press, so the iPhone brings up its keyboard
        if (opening) { search.focus(); return; }
        search.value = '';
        page.query = '';
        search.blur();
        redraw();
      }
    }, svg('<circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'));

    const lib = h('div', { class: 'lib' },
      h('header', { class: 'page-head' },
        // from a single shelf, back leads to all of them
        backButton('Back', () => {
          if (!page.only) { pop(); return; }
          page.only = '';
          page.out = '';
          page.y = 0;
          redraw();
          window.scrollTo(0, 0);
        }),
        h('h1', {}, 'Book Island')),
      state.books.length > 0 && todayStrip('Log your page', () => {
        page.sheet = state.goals.pages ? 'log' : 'goals'; // with no goal yet, ask for one
        page.pick = undefined;
        render();
      }),
      state.books.length > 0 && filterBar(page, redraw, lens),
      searchForm,
      // only ever seen if the island had been put away
      state.paused[goal.id] && h('button', { class: 'link center', onclick: () => { delete state.paused[goal.id]; save(); render(); } }, 'Bring this island back'),
      body);
    afterRender.push(() => keepPlace(lib, page));
    return [lib];
  }

  /* ---------- post-its: what to hunt for while you read ---------- */

  // A book can have its own meanings; until then it uses your usual ones.
  const COLOUR_ORDER = Object.keys(POSTITS);
  const capital = word => word.charAt(0).toUpperCase() + word.slice(1);
  const builtInKey = () => DEFAULT_KEY.map(([c, name, look]) => ({ c, name, look }));
  const usualKey = () => (state.postits.length ? state.postits : builtInKey());
  const keyOf = book => state.keys[Store.slug(book.title)] || usualKey();
  const sameKey = (a, b) => a.length === b.length && a.every(k => b.some(x => x.c === k.c && x.name === k.name && x.look === k.look));

  // One row a colour. `was` is the colour a meaning came from, so that its passages can follow it.
  const keyRows = key => COLOUR_ORDER.map(c => {
    const sense = key.find(k => k.c === c);
    return { c, was: c, name: sense ? sense.name : '', look: sense ? sense.look : '' };
  });

  function editPostits(page, book) {
    const own = book && state.keys[Store.slug(book.title)];
    page.postits = { scope: own ? 'book' : 'all', usual: keyRows(usualKey()), mine: own ? keyRows(own) : null, open: '', scroll: 0 };
    render();
  }

  // The window where you say what each colour means, and move a meaning from one colour to another.
  function postitEditor(page, book) {
    const draft = page.postits;
    const rows = draft.scope === 'book' && draft.mine ? draft.mine : draft.usual;
    const slug = book && Store.slug(book.title);
    const own = Boolean(book && state.keys[slug]);
    const close = () => { page.postits = null; render(); };

    // the passages that follow these meanings: one book's, or every book without its own
    const follows = passage => {
      const mine = findBook(passage.bookId);
      if (!mine) return false;
      return draft.scope === 'book' ? Store.slug(mine.title) === slug : !state.keys[Store.slug(mine.title)];
    };
    const moves = {};
    rows.forEach(r => { if (r.was !== r.c) moves[r.was] = r.c; });
    const moving = state.passages.filter(p => follows(p) && moves[p.colour]);

    const swap = (a, b) => {
      ['name', 'look', 'was'].forEach(k => { [a[k], b[k]] = [b[k], a[k]]; });
      draft.open = b.c; // show where it went
      render();
    };

    const row = r => {
      const open = draft.open === r.c;
      const also = h('p', { class: 'small accent' });
      const twice = () => {
        const other = r.name.trim() && rows.find(x => x !== r && x.name.trim().toLowerCase() === r.name.trim().toLowerCase());
        also.textContent = other ? `Also on ${other.c}. Tap a colour to move it instead.` : '';
        also.hidden = !other;
      };
      const name = h('input', { type: 'text', maxlength: 40, placeholder: 'Not used', 'aria-label': `What ${r.c} means` });
      name.value = r.name;
      name.addEventListener('input', () => { r.name = name.value; twice(); });
      const look = h('input', { type: 'text', maxlength: 160, 'aria-label': `What to hunt for with ${r.c}` });
      look.value = r.look;
      look.addEventListener('input', () => { r.look = look.value; });
      twice();
      return h('div', { class: 'meaning', 'data-c': r.c },
        h('button', {
          type: 'button', class: 'postit', style: `--postit:${POSTITS[r.c]}`, 'aria-expanded': String(open), 'aria-label': `${capital(r.c)}: move its meaning or add a note`,
          onclick: () => { draft.open = open ? '' : r.c; render(); }
        }),
        h('div', {},
          name,
          also,
          open && h('div', { class: 'meaning-more' },
            h('p', { class: 'small soft' }, r.name.trim() ? `Move “${r.name.trim()}” to another colour:` : 'Swap with another colour:'),
            h('div', { class: 'shade-pick' }, rows.filter(x => x !== r).map(x => h('button', {
              type: 'button', class: 'shade', style: `--postit:${POSTITS[x.c]}`, 'aria-label': `Move to ${x.c}`, onclick: () => swap(r, x)
            }))),
            h('label', {}, 'What to look for', look))));
    };

    const keep = () => {
      const key = rows.filter(r => r.name.trim()).map(r => ({ c: r.c, name: r.name.trim().slice(0, 40), look: r.look.trim().slice(0, 160) }));
      if (draft.scope === 'book') {
        if (!key.length || sameKey(key, usualKey())) delete state.keys[slug];
        else state.keys[slug] = key;
      } else state.postits = !key.length || sameKey(key, builtInKey()) ? [] : key;
      moving.forEach(p => { p.colour = moves[p.colour]; });
      if (page.flag && moves[page.flag]) page.flag = moves[page.flag];
      page.postits = null;
      save();
      render();
    };

    const others = state.books.filter(b => state.keys[Store.slug(b.title)] && Store.slug(b.title) !== slug).length;
    const layer = popUp('Post-its', close,
      book && h('div', { class: 'seg two', role: 'group', 'aria-label': 'Which books' }, [['all', 'All my books'], ['book', 'Only this book']].map(([id, label]) => h('button', {
        type: 'button', 'aria-pressed': String(draft.scope === id), onclick: () => { draft.scope = id; draft.open = ''; render(); }
      }, label))),
      h('p', { class: 'small soft' }, 'Change a name, or tap a colour to move its meaning to another one.'),
      draft.scope === 'all' && own && h('p', { class: 'small soft' }, 'This book has its own post-its, so it keeps them.'),
      draft.scope === 'all' && others > 0 && h('p', { class: 'small soft' }, `${plural(others, 'book')} with post-its of ${others === 1 ? 'its' : 'their'} own ${others === 1 ? 'keeps' : 'keep'} them.`),
      h('div', { class: 'meanings' }, rows.map(row)),
      moving.length > 0 && h('p', { class: 'small accent center-text', 'aria-live': 'polite' }, `${plural(moving.length, 'saved passage')} will move with ${moving.length === 1 ? 'its' : 'their'} meaning.`),
      h('button', { type: 'button', class: 'cta', onclick: keep }, 'Save'),
      draft.scope === 'book' && own && h('button', {
        type: 'button', class: 'link center', onclick: () => { delete state.keys[slug]; page.postits = null; save(); render(); }
      }, 'Use my usual post-its for this book'));
    // choosing a colour redraws the window: stay where you were in it
    layer.addEventListener('scroll', () => { draft.scroll = layer.scrollTop; });
    afterRender.push(() => { layer.scrollTop = draft.scroll; });
    return layer;
  }

  // One line per colour:  Book title | colour | sensation | what to look for
  function parseKeys(text) {
    const found = {};
    text.split('\n').slice(0, 400).forEach(row => {
      const [title = '', colour = '', name = '', ...look] = row.split('|').map(part => part.trim());
      const c = colour.toLowerCase();
      const id = Store.slug(title);
      if (!id || !Object.prototype.hasOwnProperty.call(POSTITS, c) || !name) return;
      found[id] = found[id] || [];
      if (!found[id].some(k => k.c === c)) found[id].push({ c, name: name.slice(0, 40), look: look.join(' | ').slice(0, 160) });
    });
    return found;
  }

  function keysPage() {
    const list = h('textarea', { class: 'list', 'aria-label': 'Your colour keys', placeholder: 'Book title | yellow | Wise | what to look for' });
    return [
      pageHead('Colour keys'),
      h('form', {
        class: 'pad',
        onsubmit: e => {
          e.preventDefault();
          const found = parseKeys(list.value);
          if (!Object.keys(found).length) { alert('No colour key found. Each line is: book title | colour | sensation | what to look for.'); return; }
          Object.assign(state.keys, found);
          save();
          pop();
        }
      },
        h('p', { class: 'soft' }, `One line for each colour: book title | colour | sensation | what to look for. Colours: ${Object.keys(POSTITS).join(', ')}.`),
        list,
        h('button', { type: 'submit', class: 'cta' }, 'Use these keys'))
    ];
  }

  /* ---------- reading by the fire ---------- */

  function endReading(book, reached, finished) {
    const minutes = Math.min(240, Math.max(1, Math.round((Date.now() - state.reading.start) / 60000)));
    state.reading = null;
    celebrating(() => {
      if (!pageProblem(book, reached)) turnTo(book, Number(reached));
      state.sessions.unshift({
        id: Store.uid(), date: Date.now(), goalId: 'reading', questId: 'read', title: `Read ${book.title}`,
        story: `You read ${book.title} for ${duration(minutes)}.`, minutes, note: '', feeling: '', bookId: book.id
      });
    });
    state.bounty += minutes * Store.PER_MINUTE;
    save();
    if (finished || (book.pages && book.page >= book.pages)) { finishBook(book); return; }
    nav.stack = [{ name: 'goal', id: 'reading' }];
    render();
  }

  function readPage(page) {
    const book = findBook(page.id);
    if (!book) { nav.stack = [{ name: 'goal', id: 'reading' }]; return goalPage(nav.stack[0]); }
    if (!state.reading || state.reading.bookId !== book.id) {
      state.reading = { bookId: book.id, start: Date.now() };
      save();
    }
    keepAwake();
    const { input: reached, hint: reachedHint, check: checkReached } = pageBox(book, 'Page you reached (optional)');
    reached.value = page.reached ?? '';
    reached.addEventListener('input', () => { page.reached = reached.value; checkReached(); });

    return [
      nookHeader(),
      h('div', { class: 'sheet nook center-text' },
        h('h1', {}, 'Put the phone down'),
        h('p', { class: 'soft' }, `Enjoy ${book.title}. I’ll keep the time.`),
        h('div', { class: 'center' }, bookFace(book)),
        page.ending
          ? [
            h('label', {}, 'Page you reached (optional)', reached),
            reachedHint,
            h('button', { class: 'cta', onclick: () => { if (reached.value === '' || !checkReached()) endReading(book, reached.value); } }, 'Save my reading'),
            h('button', { class: 'ghost wide', onclick: () => { if (confirm(`Finished “${book.title}”?`)) endReading(book, reached.value, true); } }, 'I finished the book'),
            h('button', { class: 'link center', onclick: () => { page.ending = false; render(); } }, 'Not done yet')
          ]
          : h('button', { class: 'cta', onclick: () => { page.ending = true; render(); } }, 'I’m done reading'),
        flagSection(book, page),
        h('button', { class: 'link center', onclick: () => { state.reading = null; save(); pop(); } }, 'Don’t count this time'))
    ];
  }

  // Fetches the real cover for any book that has none yet, one at a time.
  let fetching = false;
  async function fillCovers() {
    if (fetching) return;
    fetching = true;
    try {
      let book;
      while ((book = state.books.find(b => (!b.cover && !b.tried) || (!b.genre && !b.genreTried)))) {
        let picture = '';
        let genre = '';
        try {
          const found = await Covers.match(book.title, book.author);
          genre = found.genre;
          if (found.cover && !book.cover && !book.tried) picture = await coverFrom(await Covers.picture(found.cover));
        } catch (e) {
          if (e.message !== '404') break; // offline or busy: try again another time
        }
        const still = findBook(book.id);
        if (!still) continue;
        if (picture && !still.cover) { still.cover = picture; still.whole = true; }
        if (genre && !still.genre) still.genre = genre;
        still.tried = still.genreTried = true;
        save();
        const page = nav.stack.at(-1);
        if (page && page.name === 'goal' && !page.editing && !page.typing) render();
      }
      // covers saved earlier were trimmed to one shape: fetch those pictures again, whole
      while ((book = state.books.find(b => b.cover && !b.whole))) {
        const trimmed = book.cover;
        let picture = '';
        try {
          picture = await uncut(book);
        } catch (e) {
          if (e.message !== '404') break;
        }
        const still = findBook(book.id);
        if (!still) continue;
        const swapped = picture && still.cover === trimmed;
        if (swapped) still.cover = picture;
        still.whole = true;
        save();
        const page = nav.stack.at(-1);
        if (swapped && page && page.name === 'goal' && !page.editing && !page.typing) render();
      }
    } finally {
      fetching = false;
    }
  }

  async function coverFrom(blob) {
    const url = URL.createObjectURL(blob);
    const picture = await makeCover(url);
    URL.revokeObjectURL(url);
    return picture;
  }

  async function showCovers(page) {
    const d = page.draft;
    if (!d.title.trim()) { alert('Write the title first.'); return; }
    page.looking = true;
    render();
    try {
      page.covers = await Covers.choices(d.title.trim(), d.author.trim());
      if (!page.covers.length) alert('No cover found. You can add a photo of yours instead.');
    } catch (e) {
      alert('The covers could not be reached. Check your internet and try again.');
    }
    page.looking = false;
    if (nav.stack.at(-1) === page) render();
  }

  async function useCover(page, id) {
    try {
      const picture = await coverFrom(await Covers.picture(id));
      if (!picture) throw new Error('unreadable');
      page.draft.cover = picture;
      page.draft.whole = true;
      page.covers = null;
    } catch (e) {
      alert('That cover could not be fetched. Try another.');
    }
    if (nav.stack.at(-1) === page) render();
  }

  // The whole picture, only made smaller. `trim` cuts it as covers used to be saved, to recognise those.
  function makeCover(url, trim) {
    return new Promise(resolve => {
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement('canvas');
        const fit = Math.min(1, 480 / Math.max(image.naturalWidth, image.naturalHeight));
        canvas.width = trim ? 240 : Math.round(image.naturalWidth * fit);
        canvas.height = trim ? 360 : Math.round(image.naturalHeight * fit);
        const scale = trim ? Math.max(240 / image.naturalWidth, 360 / image.naturalHeight) : fit;
        const w = image.naturalWidth * scale;
        const ht = image.naturalHeight * scale;
        canvas.getContext('2d').drawImage(image, (canvas.width - w) / 2, (canvas.height - ht) / 2, w, ht);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      image.onerror = () => resolve('');
      image.src = url;
    });
  }

  // A picture boiled down to a few dots, to tell whether two are the same cover.
  function dots(url) {
    return new Promise(resolve => {
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 24;
        canvas.height = 36;
        const pen = canvas.getContext('2d', { willReadFrequently: true });
        pen.drawImage(image, 0, 0, 24, 36);
        resolve({ width: image.naturalWidth, height: image.naturalHeight, data: pen.getImageData(0, 0, 24, 36).data });
      };
      image.onerror = () => resolve(null);
      image.src = url;
    });
  }

  // The picture a trimmed cover was cut from, found again among the catalogue's covers.
  async function uncut(book) {
    const mine = await dots(book.cover);
    if (!mine || mine.width !== 240 || mine.height !== 360) return '';
    const found = await Covers.match(book.title, book.author);
    const ids = [...new Set([found.cover, ...await Covers.choices(book.title, book.author)].filter(Boolean))];
    let best = { apart: 14, picture: '' }; // further apart than this and it is another cover
    for (const id of ids) {
      let url = '';
      try {
        url = URL.createObjectURL(await Covers.picture(id));
      } catch (e) {
        if (e.message === '404') continue;
        throw e;
      }
      const theirs = await dots(await makeCover(url, true));
      if (theirs) {
        let sum = 0;
        for (let i = 0; i < mine.data.length; i += 4) for (let c = 0; c < 3; c++) sum += Math.abs(mine.data[i + c] - theirs.data[i + c]);
        const apart = sum / (mine.data.length / 4 * 3);
        if (apart < best.apart) best = { apart, picture: await makeCover(url) };
      }
      URL.revokeObjectURL(url);
    }
    return best.picture;
  }

  function pickCover(draft) {
    picker.onchange = async () => {
      const file = picker.files[0];
      picker.value = '';
      if (!file || !file.type.startsWith('image/')) return;
      const url = URL.createObjectURL(file);
      const picture = await makeCover(url);
      URL.revokeObjectURL(url);
      if (!picture) { alert('That picture could not be opened.'); return; }
      draft.cover = picture;
      draft.whole = true;
      render();
    };
    picker.click();
  }

  // The form behind "add a book" and "edit a book". `book` is null for a new one.
  function bookForm(book, page) {
    page.draft = page.draft || (book ? { ...book } : {
      title: page.title || '', author: '', status: 'want', page: 0, pages: 0, by: '',
      borrowed: false, returned: false, thoughts: '', cover: '', tried: false, rating: 0, genre: '', genreTried: false
    });
    const d = page.draft;
    const bind = (key, el) => {
      el.value = d[key] || '';
      el.addEventListener('input', () => { d[key] = el.type === 'number' ? Math.max(0, Number(el.value) || 0) : el.value; });
      return el;
    };
    const title = bind('title', h('input', { type: 'text', maxlength: 120 }));

    return h('form', {
      class: 'book-form',
      onsubmit: e => {
        e.preventDefault();
        if (!d.title.trim()) { title.focus(); return; }
        d.title = d.title.trim();
        if (d.pages && d.page > d.pages) d.page = d.pages;
        if (d.status === 'reading' && (!book || book.status !== 'reading')) d.started = Date.now();
        if (book) {
          // a renamed book is looked up again, and takes its colour key with it
          if (book.title !== d.title || book.author !== d.author) { if (!d.cover) d.tried = false; if (!d.genre) d.genreTried = false; }
          const was = Store.slug(book.title);
          const now = Store.slug(d.title);
          if (was !== now && state.keys[was] && !state.keys[now]) state.keys[now] = state.keys[was];
          const reached = book.status === 'reading' && d.status === 'reading' ? d.page : null;
          if (reached !== null) d.page = book.page;
          Object.assign(book, d);
          if (reached !== null) celebrating(() => turnTo(book, reached));
        } else state.books.push({ ...d, id: Store.uid(), added: Date.now(), finished: 0 });
        save();
        pop();
      }
    },
      h('div', { class: 'book-top' },
        bookFace(d.title ? d : { ...d, title: 'Your book' }),
        h('div', { class: 'row' },
          h('button', { type: 'button', class: 'ghost', disabled: page.looking, onclick: () => showCovers(page) }, page.looking ? 'Looking…' : 'Choose a cover'),
          h('button', { type: 'button', class: 'ghost', onclick: () => pickCover(d) }, 'Use my photo')),
        page.covers && page.covers.length > 0 && h('div', { class: 'cover-choices' }, page.covers.map((id, i) =>
          h('button', { type: 'button', class: 'plain', 'aria-label': `Cover ${i + 1}`, onclick: () => useCover(page, id) },
            h('img', { src: Covers.address(id, 'M'), alt: '', loading: 'lazy', referrerpolicy: 'no-referrer', onerror: e => e.target.parentElement.remove() }))))),
      h('label', {}, 'Title', title),
      h('label', {}, 'Author', bind('author', h('input', { type: 'text', maxlength: 80 }))),
      h('p', { class: 'label' }, 'Where is it?'),
      h('div', { class: 'choices' }, [['want', 'Want to read'], ['reading', 'Reading'], ['read', 'Read']].map(([value, label]) =>
        h('button', { type: 'button', 'aria-pressed': String(d.status === value), onclick: () => { d.status = value; render(); } }, label))),
      !book && d.status === 'read' && ratingPicker(d),
      d.status === 'reading' && [
        h('div', { class: 'row' },
          h('label', {}, 'Page I am on', bind('page', h('input', { type: 'number', inputmode: 'numeric', min: 0 }))),
          h('label', {}, 'Pages in it', bind('pages', h('input', { type: 'number', inputmode: 'numeric', min: 0 })))),
        h('label', {}, 'Hope to finish by (optional)', bind('by', h('input', { type: 'date' })))
      ],
      d.status !== 'reading' && h('label', {}, 'Pages in it', bind('pages', h('input', { type: 'number', inputmode: 'numeric', min: 0 }))),
      h('p', { class: 'label' }, 'What kind of story?'),
      h('div', { class: 'genres' }, Object.entries(GENRES).map(([id, label]) => h('button', {
        type: 'button', 'aria-pressed': String(d.genre === id),
        onclick: () => { d.genre = d.genre === id ? '' : id; d.genreTried = true; render(); }
      }, label))),
      h('label', {}, 'My thoughts (optional)', bind('thoughts', h('textarea', { maxlength: 2000 }))),
      h('button', { type: 'submit', class: 'cta' }, 'Save book'));
  }

  function editBookPage(page) {
    const book = findBook(page.id);
    if (!book) { nav.stack = [{ name: 'goal', id: 'reading' }]; return goalPage(nav.stack[0]); }
    return [
      pageHead('Edit'),
      h('div', { class: 'pad' },
        bookForm(book, page),
        h('button', { type: 'button', class: 'ghost wide edit-postits', onclick: () => editPostits(page, book) }, 'Edit post-its'),
        page.postits && postitEditor(page, book),
        h('button', { type: 'button', class: 'link center', onclick: () => push({ name: 'keys' }) }, 'Paste colour keys'),
        h('button', {
          type: 'button', class: 'link center',
          onclick: () => {
            if (!askToRemove(book)) return;
            removeBook(book);
            nav.stack.splice(-2); // back past the book that is gone
            render();
          }
        }, 'Remove from library'))
    ];
  }

  function bookPage(page) {
    if (!page.id) {
      return [
        pageHead('New book'),
        h('div', { class: 'pad' },
          bookForm(null, page),
          h('button', { class: 'link center', onclick: () => replace({ name: 'addbooks' }) }, 'Or paste a list of books'))
      ];
    }
    const book = findBook(page.id);
    if (!book) { nav.stack.pop(); return mapTab(); }
    const edit = () => push({ name: 'editbook', id: book.id });
    const finish = () => { if (confirm(`Finished “${book.title}”?`)) finishBook(book); };
    return [
      h('div', { class: 'page-head' }, backButton(), h('h1', {}, 'Book Island'),
        h('button', { class: 'round edit-book', 'aria-label': 'Edit this book', onclick: edit },
          svg('<path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'))),
      h('div', { class: 'pad book-view' },
        h('div', { class: 'book-hero' }, bookFace(book)),
        h('div', { class: 'book-heading' }, h('h2', { class: 'book-name' }, book.title), h('span', { class: 'book-author' }, book.author)),
        book.status === 'reading' && [
          book.pages > 0
            ? [bar(book.page / book.pages), h('p', { class: 'soft small center-text' }, `Page ${book.page} of ${book.pages}`)]
            : h('button', { class: 'link center', onclick: edit }, 'Add its pages to see how far you are'),
          forecastLine(book) && h('p', { class: 'small center-text forecast' }, forecastLine(book)),
          pageTurn(book),
          pace(book) && h('p', { class: 'soft small center-text' }, pace(book)),
          h('button', { class: 'cta', onclick: () => readBook(book) }, 'Read'),
          h('button', { class: 'link center', onclick: finish }, 'I finished it')
        ],
        book.status === 'want' && h('button', { class: 'cta', onclick: () => { book.status = 'reading'; book.started = Date.now(); save(); render(); } }, 'Start reading'),
        book.status === 'read' && ratingPicker(book),
        flagSection(book, page),
        h('button', { type: 'button', class: 'link center remove-book', onclick: () => { if (askToRemove(book)) { removeBook(book); pop(); } } }, 'Remove from library'))
    ];
  }

  // One book a line:  Title | Author | read, reading or want | 5 stars or hated | borrowed | by 2027-01-31
  function parseBooks(text) {
    return text.split('\n').slice(0, 200)
      .map(line => line.split('|').map(part => part.trim()))
      .filter(parts => parts[0] && !parts[0].startsWith('```'))
      .map(([title, author = '', status = '', ...more]) => {
        const by = more.map(x => /^by (\d{4}-\d{2}-\d{2})$/i.exec(x)).find(Boolean);
        const stars = more.map(x => /^([1-5]) ?stars?$/i.exec(x)).find(Boolean);
        return {
          id: Store.uid(), title: title.slice(0, 120), author: author.slice(0, 80),
          status: /^(read|finished|done)$/i.test(status) ? 'read' : /^(reading|current)$/i.test(status) ? 'reading' : 'want',
          page: 0, pages: 0, by: by ? by[1] : '', borrowed: more.some(x => /^(borrowed|lent)$/i.test(x)),
          rating: more.some(x => /^hated$/i.test(x)) ? -1 : stars ? Number(stars[1]) : 0,
          returned: false, thoughts: '', cover: '', tried: false, genre: '', genreTried: false, added: Date.now(), finished: 0
        };
      });
  }

  function addBooksPage() {
    const list = h('textarea', { class: 'list', 'aria-label': 'Your list of books', placeholder: 'Title | Author | read' });
    return [
      pageHead('Paste a list'),
      h('form', {
        class: 'pad',
        onsubmit: e => {
          e.preventDefault();
          const have = new Set(state.books.map(b => b.title.toLowerCase()));
          const fresh = parseBooks(list.value).filter(b => {
            const key = b.title.toLowerCase();
            if (have.has(key)) return false;
            have.add(key);
            return true;
          });
          if (!fresh.length) { alert('There are no new books in that list.'); return; }
          state.books = state.books.concat(fresh);
          save();
          pop();
        }
      },
        h('p', { class: 'soft' }, 'One book on each line: title | author | read, reading or want.'),
        list,
        h('button', { type: 'submit', class: 'cta' }, 'Add to my library'))
    ];
  }

  function finishedPage(page) {
    const book = findBook(page.id);
    if (!book) { nav.stack = []; return todayTab(); }
    return [
      nookHeader(),
      h('div', { class: 'sheet nook center-text' },
        h('h1', {}, 'You finished it!'),
        h('div', { class: 'center' }, bookFace(book)),
        h('p', {}, book.author ? `${book.title} by ${book.author}` : book.title),
        h('p', { class: 'reward' }, `+ ${money(BOOK_REWARD)} doubloons`),
        h('p', { class: 'label' }, 'How was it?'),
        ratingPicker(book),
        flagSection(book, page),
        h('button', {
          class: 'cta',
          onclick: () => { nav.tab = 'map'; nav.stack = [{ name: 'goal', id: 'reading' }]; lastRoute = ''; render(); }
        }, 'Put it on my shelf'))
    ];
  }

  /* ---------- journal ---------- */

  function weekChart() {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    const days = Array.from({ length: 7 }, (_, i) => {
      const from = new Date(start); from.setDate(start.getDate() + i);
      return minutesOf(state.sessions.filter(s => dayKey(s.date) === dayKey(from.getTime())));
    });
    const top = Math.max(30, ...days);
    const today = (new Date().getDay() + 6) % 7;
    const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    return h('div', { class: 'card' },
      h('div', { class: 'between' }, h('b', {}, 'Minutes of adventure this week'), h('b', { class: 'accent' }, days.reduce((a, b) => a + b, 0))),
      h('div', { class: 'chart', role: 'img', 'aria-label': days.map((m, i) => `${names[i]} ${m} minutes`).join(', ') },
        days.map((m, i) => h('span', { class: `${m ? '' : 'none'}${i === today ? ' today' : ''}`, style: `height:${m ? Math.max(12, Math.round((m / top) * 100)) : 6}px` }))),
      h('div', { class: 'chart-days', 'aria-hidden': 'true' }, names.map(n => h('span', {}, n[0]))));
  }

  function journalTab() {
    // Quests you finished, and memories you added on their own.
    const entries = state.sessions.map(s => ({ date: s.date, session: s }))
      .concat(memories.filter(m => !m.sessionId && !m.momentId).map(m => ({ date: m.date, memory: m })))
      .concat(state.moments.map(m => ({ date: m.date, moment: m })))
      .sort((a, b) => b.date - a.date);
    const shown = nav.shown || 20;

    const row = entry => {
      if (entry.moment) return polaroid(entry.moment);
      const s = entry.session;
      const memory = entry.memory || memories.find(m => m.sessionId === s.id);
      const goal = findGoal(s ? s.goalId : memory.goalId);
      return h('article', { class: 'entry' },
        memory && memory.thumb ? thumb(memory)
          : s && findBook(s.bookId) ? cover(findBook(s.bookId), 'mini')
          : goalPicture(goal, 'entry-art'),
        h('div', { class: 'goal-info' },
          h('span', { class: 'soft small' }, `${when(entry.date)}${goal ? ` · ${goal.name}` : ''}`),
          h('span', {}, s ? s.story || s.title : memory.caption || `You added a ${memory.type} to your journey.`),
          s && s.note && h('span', { class: 'note' }, s.note)),
        s && closeButton(`Remove: ${s.title}`, () => {
          if (!confirm('Remove this from your journal?')) return;
          state.sessions = state.sessions.filter(x => x.id !== s.id);
          save();
          render();
        }, 'remove'));
    };

    return [
      h('div', { class: 'top-title' }, h('h1', {}, 'Look what you did')),
      h('div', { class: 'pad' },
        weekChart(),
        memories.length > 0 && [
          h('h2', {}, 'Your memories'),
          h('div', { class: 'grid' },
            memories.slice(-3).reverse().map(thumb),
            h('button', { class: 'thumb all', onclick: () => push({ name: 'memories' }) }, 'All')),
          h('button', { class: 'cta', onclick: () => openFilm(memories, 'My voyage so far', true) }, 'Watch my voyage')
        ],
        h('div', { class: 'row' },
          h('button', { class: 'ghost', onclick: () => push({ name: 'facts' }) }, `Things you know (${state.facts.length})`),
          h('button', { class: 'ghost', onclick: () => push({ name: 'write' }) }, '+ My own memory')),
        entries.length === 0 && h('p', { class: 'soft center-text' }, 'This writes itself. Your first adventure will appear here.'),
        entries.slice(0, shown).map(row),
        entries.length > shown && h('button', { class: 'ghost wide', onclick: () => { nav.shown = shown + 30; render(); } }, 'Show older'))
    ];
  }

  function memoriesPage() {
    return [
      pageHead('Your memories'),
      h('div', { class: 'pad' },
        memories.length
          ? [
            h('button', { class: 'cta', onclick: () => openFilm(memories, 'My voyage so far', true) }, 'Watch my voyage'),
            h('div', { class: 'grid' }, memories.slice().reverse().map(thumb))
          ]
          : h('p', { class: 'soft' }, 'No memories yet.'))
    ];
  }

  function factsPage() {
    return [
      pageHead('Things you know'),
      h('div', { class: 'pad' },
        state.facts.length
          ? state.facts.map(f => h('article', { class: 'card' },
            h('b', {}, f.topic), h('p', {}, f.text),
            h('button', {
              class: 'link',
              onclick: () => {
                if (!confirm('Delete this fact?')) return;
                state.facts = state.facts.filter(x => x.id !== f.id);
                save();
                render();
              }
            }, 'Delete')))
          : h('p', { class: 'soft' }, 'Open Curiosity and ask for a fact.'))
    ];
  }

  function writePage() {
    const title = h('input', { type: 'text', maxlength: 160, required: true });
    const note = h('textarea', { maxlength: 2000 });
    return [
      pageHead('My own memory'),
      h('form', {
        class: 'pad',
        onsubmit: e => {
          e.preventDefault();
          if (!title.value.trim()) { title.focus(); return; }
          state.sessions.unshift({
            id: Store.uid(), date: Date.now(), goalId: '', questId: '', title: title.value.trim(),
            story: title.value.trim(), minutes: 0, note: note.value.trim(), feeling: ''
          });
          save();
          pop();
        }
      },
        h('label', {}, 'What happened?', title),
        h('label', {}, 'More (optional)', note),
        h('button', { type: 'submit', class: 'cta' }, 'Keep it'))
    ];
  }

  /* ---------- you ---------- */

  function setPhoto() {
    picker.onchange = async () => {
      const file = picker.files[0];
      picker.value = '';
      if (!file || !file.type.startsWith('image/')) return;
      const url = URL.createObjectURL(file);
      const photo = await makeThumb(url, 'photo');
      URL.revokeObjectURL(url);
      if (!photo) { alert('That picture could not be opened.'); return; }
      state.profile.photo = photo;
      save();
      render();
    };
    picker.click();
  }

  async function exportBackup() {
    const file = new File([JSON.stringify(state)], `set-sail-backup-${dayKey(Date.now())}.json`, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    const a = h('a', { href: URL.createObjectURL(file), download: file.name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }

  function meTab() {
    const p = state.profile;
    const quests = state.sessions.filter(s => s.questId).length;
    const restore = h('input', {
      type: 'file', accept: '.json,application/json', hidden: true,
      onchange: async e => {
        const file = e.target.files[0];
        if (!file) return;
        let data = null;
        try { data = Store.fromBackup(JSON.parse(await file.text())); } catch (err) { data = null; }
        if (!data) { alert('That file is not a Set Sail backup.'); return; }
        if (!confirm('Replace your journal and goals on this phone with the backup?')) return;
        state = data;
        // start afresh, so every part of the app reads the restored data
        if (save()) location.reload();
      }
    });
    const used = h('p', { class: 'soft small' });
    const bytes = memories.reduce((sum, m) => sum + (m.size || 0), 0);
    if (bytes) used.textContent = `Your videos and photos take ${(bytes / 1048576).toFixed(bytes < 10485760 ? 1 : 0)} MB.`;
    const standalone = window.navigator.standalone || window.matchMedia('(display-mode: standalone)').matches;

    return [
      h('div', { class: 'top-title' }, h('h1', {}, 'You')),
      h('div', { class: 'pad' },
        h('div', { class: 'poster' },
          h('p', { class: 'wanted' }, 'WANTED'),
          p.photo ? h('img', { class: 'portrait', src: p.photo, alt: 'Your portrait' }) : h('div', { class: 'portrait' }, avatar()),
          h('p', { class: 'poster-name' }, p.name),
          h('p', { class: 'bounty' }, `${money(state.bounty)} doubloons`),
          h('p', { class: 'dream' }, `“${p.dream}”`),
          h('p', { class: 'soft small' }, `${quests} ${quests === 1 ? 'adventure' : 'adventures'} so far`)),
        BADGES.some(earned) && h('div', { class: 'card' }, h('b', {}, 'Badges'), badgeRow(BADGES.filter(earned))),
        h('div', { class: 'row' },
          h('button', { class: 'ghost', onclick: setPhoto }, p.photo ? 'Change photo' : 'Add photo'),
          h('button', { class: 'ghost', onclick: () => push({ name: 'edit' }) }, 'Edit details')),
        h('div', { class: 'card' },
          h('b', {}, 'Keep it safe'),
          h('p', { class: 'soft small' }, 'What you save lives only on this phone. To find a book cover, its title and author are looked up on openlibrary.org. A backup saves your journal, goals and books, not your videos, so keep the originals in Photos.'),
          used,
          h('div', { class: 'row' },
            h('button', { class: 'ghost', onclick: exportBackup }, 'Save backup'),
            h('button', { class: 'ghost', onclick: () => restore.click() }, 'Restore'))),
        !standalone && h('p', { class: 'soft small center-text' }, 'On iPhone: open this in Safari, tap Share, then “Add to Home Screen”.'),
        restore)
    ];
  }

  function editPage() {
    const p = state.profile;
    const field = (value, max) => { const el = h('input', { type: 'text', maxlength: max }); el.value = value; return el; };
    const name = field(p.name, 40), dream = field(p.dream, 160);
    return [
      pageHead('Your details'),
      h('form', {
        class: 'pad',
        onsubmit: e => {
          e.preventDefault();
          Object.assign(p, { name: name.value.trim() || p.name, dream: dream.value.trim() || Store.DEFAULT_DREAM });
          save();
          pop();
        }
      },
        h('label', {}, 'Captain name', name),
        h('label', {}, 'Your great dream', dream),
        h('button', { type: 'submit', class: 'cta' }, 'Save'))
    ];
  }

  /* ---------- drawing the app ---------- */

  const kitchen = Kitchen.app({ h, svg, state, save, render, push, replace, pop, backButton, closeButton, keepAwake, avatar, popUp, namedIcon, uid: Store.uid });

  const TABS = { today: todayTab, map: mapTab, journal: journalTab, me: meTab };
  const PAGES = {
    quest: questPage, play: playPage, done: donePage, memory: memoryPage, memories: memoriesPage,
    goal: goalPage, category: p => kitchen.categoryPage(p), occasion: p => kitchen.occasionPage(p), recipe: p => kitchen.recipePage(p), newrecipe: p => kitchen.newRecipePage(p), shopping: p => kitchen.shoppingPage(p), newgoal: newGoalPage, facts: factsPage, write: writePage, edit: editPage,
    book: bookPage, addbooks: addBooksPage, finished: finishedPage, away: awayPage,
    read: readPage, trick: trickPage, editbook: editBookPage, keys: keysPage, voyage: voyagePage, moment: momentPage, adventure: adventurePage, item: itemPage, newitem: newItemPage, practise: practisePage, icons: iconsPage
  };

  function render() {
    clearInterval(ticker);
    const choosing = Boolean(state.profile) && !state.mine; // goals come before anything else
    const page = state.profile && !choosing ? nav.stack.at(-1) : null;
    const route = !state.profile ? 'welcome' : choosing ? 'choose'
      : page ? `${page.name}/${page.id || page.sessionId || page.goalId || ''}/${page.name === 'play' && state.active ? state.active.move : ''}/${nav.stack.length}` : nav.tab;
    const moved = route !== lastRoute;
    if (moved && (!page || page.name !== 'memory')) {
      pageUrls.forEach(u => URL.revokeObjectURL(u));
      pageUrls = [];
    }
    const scroll = window.scrollY;

    // The rain and fire play while you read, and as you celebrate a finished book.
    if (!page || !['read', 'finished'].includes(page.name)) Cozy.stop();
    if (!page || !['read', 'recipe'].includes(page.name)) letSleep();

    const content = !state.profile ? onboarding() : choosing ? choosePage() : page ? PAGES[page.name](page) : TABS[nav.tab]();
    view.className = !state.profile ? 'welcome' : choosing ? 'choosing' : page ? `page page-${page.name}` : `tab tab-${nav.tab}`;
    if (page || nav.tab !== 'today') Object.assign(nav, { editing: false, home: { sheet: null } });
    if (nav.editing) view.classList.add('editing-home');
    view.replaceChildren(...[content].flat(Infinity).filter(Boolean));
    afterRender.splice(0).forEach(run => run());
    // the phone's status bar takes the colour of the Cooking app while you are in it
    document.querySelector('meta[name="theme-color"]').content = view.querySelector('.ck, .ck-sheet') ? '#f4f5f7' : '#f9f2ee';

    tabs.hidden = !state.profile || choosing || nav.stack.length > 0;
    tabs.querySelectorAll('button').forEach(b => {
      if (b.dataset.tab === nav.tab) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    window.scrollTo(0, moved ? 0 : scroll);
    lastRoute = route;
    if (page && page.name === 'goal' && page.id === 'reading') fillCovers();
  }

  tabs.addEventListener('click', e => {
    const button = e.target.closest('button[data-tab]');
    if (button) goTab(button.dataset.tab);
  });

  // The app can stay open overnight on the phone: come back on a new day and today starts afresh.
  let shownOn = dayNumber(Date.now());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || dayNumber(Date.now()) === shownOn) return;
    shownOn = dayNumber(Date.now());
    const page = nav.stack.at(-1);
    // only where nothing half-written could be lost
    if (state.profile && !nav.home.sheet && (!page || (page.name === 'goal' && !page.sheet && !page.typing))) render();
  });

  HomeScreen.attach(view, {
    h,
    isEditing: () => nav.editing,
    setEditing,
    actionsFor: homeActions,
    reorder: order => {
      // goals put away keep their old places at the back
      state.home.order = [...order, ...state.home.order.filter(id => !order.includes(id))];
      save();
      render();
    }
  });

  // Keeps a log carried over from the first version. An empty journal is never written.
  if (state.profile) save();
  render();

  // Videos and photos load a moment after the screen appears. Only redraw a main tab,
  // and only if there are any, so nothing being typed is ever wiped.
  Store.media.all().then(list => {
    memories = list;
    if (list.length && state.profile && !nav.stack.length) render();
  }).catch(() => {});

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
