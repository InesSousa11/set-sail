/* Set Sail: pick a mood, follow one adventure, and watch yourself grow. */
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
  const nav = { tab: 'today', stack: [] };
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
  const templates = () => GOALS.map(g => ({ ...g, dream: state.dreams[g.id] || g.dream }));
  // A goal of your own has no lessons: what goes on its board is up to you.
  const customGoal = c => ({ id: c.id, name: c.name, art: c.art, icon: c.icon, dream: c.dream || 'Become really good at this', custom: true, lessons: [], practice: [] });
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
  function goTab(tab) { nav.tab = tab; nav.stack = []; render(); }

  const backButton = (label = 'Back') => h('button', { class: 'round back', 'aria-label': label, onclick: pop },
    svg('<path d="M15 4l-8 8l8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'));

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
  async function makeGoal({ name, icon, sea, spot }) {
    const picture = icon || await findIcon(name);
    const id = `c_${Store.uid()}`;
    state.custom.push({ id, name: (name.charAt(0).toUpperCase() + name.slice(1)).slice(0, 40), dream: '', art: 'summit', icon: picture ? Icons.keep(picture) : null, spot: spot ?? -1, sea: sea || 'line', steps: [] });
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

  /* ---------- today ---------- */

  // Only the goal is suggested. What to do in it is yours to choose.
  function goalCard(goal) {
    const item = doing(goal.id)[0];
    const book = goal.id === 'reading' && currentBook();
    const title = KIT[goal.id] ? KIT[goal.id].verb : goal.name;
    const sub = book ? book.title : item ? `Working on: ${item.name}` : 'You choose what';
    const open = () => push({ name: 'goal', id: goal.id });
    const art = !goal.icon && ART[goal.art];
    return h('article', {
      class: `adventure${art && art.dark ? ' dark' : ''}${art ? '' : ' own'}`,
      style: art ? `background:linear-gradient(${art.sky} 50%, ${art.floor} 50%)` : ''
    },
      art ? h('img', { src: `art/${goal.art}.svg`, alt: '', style: `object-position:${art.focus}`, onclick: open })
        : h('button', { class: 'plain own-picture', 'aria-label': `Open ${goal.name}`, onclick: open }, goalPicture(goal, 'own-icon')),
      h('div', { class: 'adventure-text' }, h('h3', {}, title), h('p', {}, sub)),
      h('button', { class: 'adventure-start', onclick: open }, 'Let’s go'));
  }

  function todayTab() {
    const active = state.active && findQuest(state.active.questId);
    const practising = state.practice && findGoal(state.practice.goalId);
    const picks = suggestions(state.mood);
    return [
      h('header', { class: 'hello' },
        h('h1', {}, 'Hello, ', h('b', {}, state.profile.name)),
        h('button', { class: 'avatar', 'aria-label': 'Your wanted poster', onclick: () => goTab('me') }, avatar())),
      state.news && h('div', { class: 'banner' },
        h('span', {}, 'A new look! What you logged before is in your Journal.'),
        h('button', { class: 'link', onclick: () => { state.news = false; save(); render(); } }, 'OK')),
      practising && h('button', { class: 'banner continue', onclick: () => push({ name: 'practise' }) },
        h('span', {}, `Still practising: ${practising.name}`), h('b', {}, '›')),
      active && h('button', { class: 'banner continue', onclick: () => push({ name: 'quest', id: active.id }) },
        h('span', {}, `Continue: ${fill(active.title)}`), h('b', {}, '›')),
      h('h2', { class: 'small-title' }, 'How do you feel?'),
      h('div', { class: 'moods', role: 'group', 'aria-label': 'How do you feel?' }, MOODS.map(mood =>
        h('button', {
          class: 'mood', 'aria-pressed': String(state.mood === mood),
          onclick: () => { state.mood = mood; save(); render(); }
        }, h('span', {}, svg(MOOD_ICONS[mood], '0 0 30 30')), MOOD_NAMES[mood]))),
      h('div', { class: 'row-title' },
        h('h2', {}, 'Your adventure now'),
        picks.length > 1 && h('span', { class: 'soft' }, `swipe for ${picks.length - 1} more`)),
      picks.length
        ? h('div', { class: 'carousel' }, picks.map(goalCard))
        : h('p', { class: 'soft pad' }, 'Add a goal below and your first adventure appears here.'),
      h('div', { class: 'row-title' }, h('h2', {}, 'My goals')),
      h('div', { class: 'tiles mine' },
        allGoals().filter(g => !state.paused[g.id]).map(goal => h('button', { class: 'tile', onclick: () => push({ name: 'goal', id: goal.id }) },
          badge(goal, 'tile-icon'), h('span', {}, goal.name))),
        h('button', { class: 'tile add', onclick: () => push({ name: 'newgoal' }) }, h('b', { 'aria-hidden': 'true' }, '+'), h('span', {}, 'New goal')))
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
        h('button', { class: 'film-button', onclick: close }, 'Close')),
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

        board(goal),
        facts && h('div', { class: 'row' },
          next && h('button', { class: 'ghost', onclick: () => push({ name: 'quest', id: next.id }) }, 'Tell me a fact'),
          h('button', { class: 'ghost', onclick: () => push({ name: 'facts' }) }, `Things I know (${state.facts.length})`)),

        h('div', { class: 'card' },
          h('div', { class: 'between' }, h('b', {}, rank.name), h('span', { class: 'soft' }, `${duration(minutes)} so far`)),
          bar(rank.share),
          h('p', { class: 'soft small' }, rank.next ? `${duration(rank.left)} to ${rank.next}` : 'You reached the top rank.')),

        filmSection(goal),

        // Lessons written in advance stay out of the way unless you look for them.
        !facts && goal.lessons.length > 0 && h('details', { class: 'card', open: page.ideas, ontoggle: e => { page.ideas = e.target.open; } },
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
          } else id = await makeGoal({ name: typed, icon: page.icon, sea: page.sea, spot: page.spot });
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
        state.custom.find(c => c.id === page.goalId).icon = Icons.keep(icon);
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
  const toReturn = book => book.borrowed && !book.returned;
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
    if (book.pages) book.page = book.pages;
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

  function quote(passage, showBook) {
    const book = findBook(passage.bookId);
    return h('blockquote', { class: 'quote' },
      h('p', {}, passage.text),
      h('footer', {},
        h('span', {}, [showBook && book && book.title, passage.page && `page ${passage.page}`].filter(Boolean).join(' · ')),
        h('button', {
          class: 'link',
          onclick: () => {
            if (!confirm('Delete this passage?')) return;
            state.passages = state.passages.filter(p => p.id !== passage.id);
            save();
            render();
          }
        }, 'Delete')));
  }

  // What you type is remembered on the page, so nothing is lost if it redraws.
  function passageForm(book, page, kept) {
    const text = h('textarea', { maxlength: 3000, 'aria-label': 'Passage', placeholder: 'The words you want to keep…' });
    const number = h('input', { type: 'number', inputmode: 'numeric', min: 0 });
    text.value = page.passage || '';
    number.value = page.passagePage || '';
    text.addEventListener('input', () => { page.passage = text.value; });
    number.addEventListener('input', () => { page.passagePage = number.value; });
    return h('form', {
      class: 'passage-form',
      onsubmit: e => {
        e.preventDefault();
        if (!text.value.trim()) { text.focus(); return; }
        state.passages.unshift({
          id: Store.uid(), bookId: book.id, text: text.value.trim(),
          page: Math.max(0, Number(number.value) || 0), date: Date.now()
        });
        page.passage = page.passagePage = '';
        if (kept) kept();
        save();
        render();
      }
    },
      text,
      h('label', {}, 'Page (optional)', number),
      h('p', { class: 'soft small' }, 'On iPhone you can tap in the box and choose “Scan Text” to capture it from the page.'),
      h('button', { type: 'submit', class: 'ghost' }, 'Keep this passage'));
  }

  // A book you can almost pick up: its spine takes the colour of the cover's edge.
  const tints = new Map();
  function tintFrom(image) {
    const canvas = document.createElement('canvas');
    canvas.width = 20;
    canvas.height = 30;
    const pen = canvas.getContext('2d', { willReadFrequently: true });
    pen.drawImage(image, 0, 0, 20, 30);
    const data = pen.getImageData(0, 0, 4, 30).data;
    const sum = [0, 0, 0];
    for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) sum[c] += data[i + c];
    let rgb = sum.map(v => v / (data.length / 4));
    const light = (rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114) / 255;
    // never so pale that it melts into the page, never pitch black
    if (light > 0.62) rgb = rgb.map(v => v * (0.62 / light));
    if (light < 0.14) rgb = rgb.map(v => v + 36);
    return `rgb(${rgb.map(Math.round).join(',')})`;
  }

  function book3d(book, size = '') {
    const holder = h('span', { class: `b3 ${size}`, style: `--spine:${tints.get(book.cover) || colourOf(book)}` });
    let face;
    if (book.cover) {
      face = h('img', {
        class: 'b3-cover cover', src: book.cover, alt: `Cover of ${book.title}`,
        onload: e => {
          if (!tints.has(book.cover)) tints.set(book.cover, tintFrom(e.target));
          holder.style.setProperty('--spine', tints.get(book.cover));
        }
      });
    } else face = h('span', { class: 'b3-cover cover blank' }, h('b', {}, book.title), h('span', {}, book.author));
    holder.append(h('span', { class: 'b3-spine' }), face, h('span', { class: 'b3-fold' }), h('span', { class: 'b3-pages' }), h('span', { class: 'b3-ribbon' }));
    return holder;
  }

  /* The shelves, each with its own little book. */
  const STAR = '<path d="M26 11l2.6 5.4l5.9.8l-4.3 4.1l1 5.9l-5.2-2.8l-5.2 2.8l1-5.9l-4.3-4.1l5.9-.8z" fill="#fff"/>';
  const number = n => `<text x="26" y="36" text-anchor="middle" font-size="10" font-weight="700" fill="#fff" font-family="Poppins, sans-serif">${n}</text>`;
  const SHELF_ART = {
    reading: ['#2f8f8a', '<g fill="none" stroke="#fff" stroke-width="2.2"><circle cx="20" cy="21" r="5"/><circle cx="33" cy="21" r="5"/><path d="M25 20.5h3"/></g>'],
    want: ['#e4664e', '<g fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><circle cx="26" cy="21" r="8.5"/><path d="M26 16v5l4 2.5"/></g>'],
    read: ['#4f8a62', '<path d="M18 21l5.5 6l11-12" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>'],
    5: ['#d4901c', STAR + number(5)],
    4: ['#b9772a', STAR + number(4)],
    3: ['#3b6e91', STAR + number(3)],
    2: ['#6f5f9c', STAR + number(2)],
    1: ['#8c5a3c', STAR + number(1)],
    '-1': ['#8d3b33', '<path d="M20 15l12 12M32 15l-12 12" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/>'],
    unrated: ['#9b8578', STAR.replace('fill="#fff"', 'fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"')],
    borrowed: ['#c2730c', '<path d="M23 14l-6 6l6 6M18 20h10a6 6 0 0 1 6 6v3" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'],
    passages: ['#514c85', '<path d="M17 26q0-9 8-11l1 3q-4 1.5-4.5 4.5h3.5v7h-8zM29 26q0-9 8-11l1 3q-4 1.5-4.5 4.5h3.5v7h-8z" fill="#fff"/>']
  };
  const STACK = '<ellipse cx="23" cy="52" rx="20" ry="3.5" fill="#eadbd0"/>' +
    [['#3b6e91', 6, 36], ['#4f8a62', 9, 24], ['#e4664e', 4, 12]].map(([c, x, y]) =>
      `<rect x="${x}" y="${y}" width="34" height="12" rx="4" fill="${c}"/><rect x="${x + 5}" y="${y + 3}" width="29" height="6" fill="#fbf5ec"/><path d="M${x + 27} ${y}h4v9l-2-2l-2 2z" fill="#f5a742"/>`).join('');
  const shelfIcon = id => {
    if (id === 'all') return svg(STACK, '0 0 46 56', 'shelf-art');
    const [colour, mark] = SHELF_ART[id];
    return svg(`<ellipse cx="23" cy="52" rx="19" ry="3.5" fill="#eadbd0"/><rect x="6" y="3" width="34" height="45" rx="5" fill="${colour}"/><path d="M12 4v36" stroke="#000" stroke-opacity=".14" stroke-width="2"/><path d="M10 40h30v5H11a2.5 2.5 0 0 1-1-5z" fill="#fbf5ec"/><path d="M31 40h6v11l-3-3l-3 3z" fill="#f5a742"/>${mark}`, '0 0 46 56', 'shelf-art');
  };

  const SHELF_TITLES = { reading: 'Reading now', want: 'To read', read: 'Read', unrated: 'Not rated yet', borrowed: 'Borrowed', passages: 'Passages I kept', 5: 'Loved', 4: 'Really liked', 3: 'Good', 2: 'Not for me', 1: 'A struggle', '-1': 'Hated it' };
  const starsFor = value => (value > 0 ? '★'.repeat(value) : '');

  function shelves() {
    const read = state.books.filter(b => b.status === 'read');
    const unrated = read.filter(b => !b.rating);
    const borrowed = state.books.filter(toReturn);
    return [
      { id: 'all', label: 'All', books: state.books },
      { id: 'reading', label: 'Reading', books: readingNow() },
      { id: 'want', label: 'To read', books: state.books.filter(b => b.status === 'want') },
      { id: 'read', label: 'Read', books: read },
      ...[5, 4, 3, 2, 1, -1].map(v => ({ id: String(v), label: v === -1 ? 'Hated' : `${v} star${v > 1 ? 's' : ''}`, books: read.filter(b => b.rating === v) })),
      unrated.length > 0 && { id: 'unrated', label: 'Not rated', books: unrated },
      borrowed.length > 0 && { id: 'borrowed', label: 'Borrowed', books: borrowed },
      { id: 'passages', label: 'Passages', books: state.passages }
    ].filter(Boolean);
  }

  const bookCard = book => h('button', { class: 'book-card', 'aria-label': `${book.title}, ${book.author}`, onclick: () => openBook(book) },
    book3d(book),
    h('b', { class: 'book-title' }, book.title),
    h('span', { class: 'book-author' }, book.author),
    toReturn(book) && h('span', { class: 'tag' }, 'Give it back'));

  const chevron = way => svg(`<path d="${way === 'left' ? 'M14.5 5l-7 7l7 7' : 'M9.5 5l7 7l-7 7'}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`);

  // One shelf as a row you can swipe, or step through with the arrows.
  function rowSection(id, books, page) {
    const row = h('div', { class: 'book-row' }, books.map(bookCard));
    const step = way => row.scrollBy({ left: way * 160, behavior: 'smooth' });
    const title = SHELF_TITLES[id];
    return h('section', { class: 'lib-section' },
      h('div', { class: 'lib-head' },
        h('h2', {}, starsFor(Number(id)) && h('span', { class: 'lib-stars' }, starsFor(Number(id))), title),
        books.length > 2 && [
          h('button', { class: 'view-all', 'aria-label': `View all: ${title}`, onclick: () => { page.shelf = id; render(); } }, 'View all'),
          h('button', { class: 'arrow', 'aria-label': `Back along ${title}`, onclick: () => step(-1) }, chevron('left')),
          h('button', { class: 'arrow', 'aria-label': `Further along ${title}`, onclick: () => step(1) }, chevron('right'))
        ]),
      row);
  }

  // The books in your hands: cover, name and how far you are. Tap one for the rest.
  function readingCard(book) {
    return h('button', { class: 'now-card', 'aria-label': `${book.title}, ${book.author}`, onclick: () => openBook(book) },
      book3d(book, 'small'),
      h('span', { class: 'now-info' },
        h('b', { class: 'book-title' }, book.title),
        h('span', { class: 'book-author' }, book.author),
        toReturn(book) && h('span', { class: 'tag' }, 'Borrowed: give it back'),
        book.pages > 0 && [bar(book.page / book.pages), h('span', { class: 'soft small' }, `Page ${book.page} of ${book.pages}`)]));
  }

  function libraryBody(page) {
    const all = shelves();
    const addNew = title => h('button', { class: 'ghost wide', onclick: () => push({ name: 'book', id: '', title }) }, title ? `+ Add “${title}”` : '+ Add a book');
    const grid = books => h('div', { class: 'book-grid' }, books.map(bookCard));

    const typed = (page.query || '').trim();
    if (typed) {
      const found = state.books.filter(b => `${b.title} ${b.author}`.toLowerCase().includes(typed.toLowerCase()));
      return [
        h('div', { class: 'lib-head' }, h('h2', {}, found.length ? `Found ${found.length}` : 'Not on your shelves yet')),
        found.length > 0 && grid(found),
        addNew(typed)
      ];
    }

    const chosen = page.shelf || 'reading';
    const emptyShelves = () => h('div', { class: 'empty-shelf' },
      book3d({ title: 'Your first book', author: '', cover: '' }),
      h('p', { class: 'soft' }, 'Your shelves are empty. Add the books you have read and the ones you want to.'),
      h('button', { class: 'cta', onclick: () => push({ name: 'book', id: '' }) }, '+ Add a book'),
      h('button', { class: 'ghost', onclick: () => push({ name: 'addbooks' }) }, 'Paste a list'));

    if (chosen === 'reading') {
      const now = readingNow();
      if (!state.books.length) return [emptyShelves()];
      return [
        h('div', { class: 'lib-head' }, h('h2', {}, SHELF_TITLES.reading)),
        now.map(readingCard),
        !now.length && h('p', { class: 'soft' }, 'You are not reading anything just now.'),
        !now.length && state.books.some(b => b.status === 'want') && h('button', { class: 'cta', onclick: () => { page.shelf = 'want'; render(); } }, 'Pick your next one')
      ];
    }

    if (chosen !== 'all') {
      const shelf = all.find(s => s.id === chosen) || all[0];
      const title = SHELF_TITLES[shelf.id];
      return [
        h('div', { class: 'lib-head' }, h('h2', {}, starsFor(Number(shelf.id)) && h('span', { class: 'lib-stars' }, starsFor(Number(shelf.id))), title)),
        shelf.id === 'passages'
          ? (state.passages.length ? state.passages.map(p => quote(p, true)) : h('p', { class: 'soft' }, 'Nothing kept yet. Open a book and keep the words you love.'))
          : shelf.books.length ? grid(shelf.books) : h('p', { class: 'soft' }, 'Nothing on this shelf yet.'),
        shelf.id !== 'passages' && addNew('')
      ];
    }

    const books = id => (all.find(s => s.id === id) || { books: [] }).books;
    const count = state.passages.length;
    const passage = count ? state.passages[(Math.floor(chance(dayKey(Date.now())) * count) + (page.turn || 0)) % count] : null;
    return [
      !state.books.length && emptyShelves(),
      books('reading').length > 0 && h('section', { class: 'lib-section' },
        h('div', { class: 'lib-head' }, h('h2', {}, 'Reading now')),
        books('reading').map(readingCard)),
      ['want', '5', '4', '3', '2', '1', '-1', 'unrated'].filter(id => books(id).length).map(id => rowSection(id, books(id), page)),
      passage && h('section', { class: 'lib-section' },
        h('div', { class: 'lib-head' }, h('h2', {}, 'A line you kept'),
          count > 1 && h('button', { class: 'view-all', onclick: () => { page.turn = (page.turn || 0) + 1; render(); } }, 'Another one')),
        quote(passage, true))
    ];
  }

  function nookPage(goal, page) {
    const read = state.books.filter(b => b.status === 'read').length;
    const count = state.passages.length;
    const minutes = minutesOf(goalSessions('reading'));
    const next = nextLesson(goal);
    const body = h('div', { class: 'lib-body' });
    const draw = () => body.replaceChildren(...[libraryBody(page)].flat(Infinity).filter(Boolean));
    draw();

    const search = h('input', { type: 'search', placeholder: 'Search your books', 'aria-label': 'Search your books', enterkeyhint: 'search' });
    search.value = page.query || '';
    // typing only redraws the shelves, so the keyboard stays open
    search.addEventListener('input', () => { page.query = search.value; draw(); });
    search.addEventListener('focus', () => { page.typing = true; });
    search.addEventListener('blur', () => { page.typing = false; });

    return [
      h('div', { class: 'lib' },
        h('header', { class: 'lib-top' },
          backButton(),
          h('div', { class: 'lib-name' },
            h('h1', {}, 'Book Island'),
            h('p', { class: 'soft small' }, [`${read} ${read === 1 ? 'book' : 'books'} read`, count && `${count} kept`, minutes && `${duration(minutes)} by the fire`].filter(Boolean).join(' · '))),
          h('button', { class: 'round add-book', 'aria-label': 'Add a book', onclick: () => push({ name: 'book', id: '' }) },
            svg('<path d="M5 4h9a2 2 0 0 1 2 2v3M5 4a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6M5 4v13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M17.5 13v8M13.5 17h8" stroke="#d8632a" stroke-width="2.6" stroke-linecap="round"/>'))),
        h('form', { class: 'lib-search', role: 'search', onsubmit: e => { e.preventDefault(); search.blur(); } },
          search,
          h('button', { type: 'button', class: 'search-go', 'aria-label': 'Search', onclick: () => search.focus() },
            svg('<circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'))),
        h('div', { class: 'shelf-picks', role: 'group', 'aria-label': 'Shelves' }, shelves().map(shelf => h('button', {
          class: `shelf-pick${shelf.books.length || shelf.id === 'all' ? '' : ' none'}`, 'data-shelf': shelf.id,
          'aria-pressed': String((page.shelf || 'reading') === shelf.id),
          onclick: () => { page.shelf = shelf.id; page.query = ''; page.strip = document.querySelector('.shelf-picks').scrollLeft; render(); }
        }, shelfIcon(shelf.id), shelf.id !== 'all' && shelf.books.length > 0 && h('i', { class: 'count' }, shelf.books.length), h('span', {}, shelf.label)))),
        body,

        page.shelf === 'all' && h('div', { class: 'lib-more' },
          state.books.length > 0 && h('button', { class: 'ghost wide', onclick: () => push({ name: 'addbooks' }) }, 'Paste a list of books'),
          h('details', { class: 'card' }, h('summary', {}, 'Ideas, if you want them'),
            goal.lessons.map((l, i) => pathRow(goal, l, state.done[l.id] ? '✓' : i + 1,
              state.done[l.id] ? 'done' : next && next.id === l.id ? 'next' : '')),
            goal.practice.map(p => pathRow(goal, p, '↻', ''))),
          h('details', { class: 'card' }, h('summary', {}, 'Photos and videos'), filmSection(goal)),
          h('button', {
            class: 'link center',
            onclick: () => {
              if (state.paused[goal.id]) delete state.paused[goal.id]; else state.paused[goal.id] = true;
              save();
              render();
            }
          }, state.paused[goal.id] ? 'Bring this island back' : 'Put this island away')))
    ];
  }

  /* ---------- reading by the fire ---------- */

  function endReading(book, reached, finished) {
    const minutes = Math.min(240, Math.max(1, Math.round((Date.now() - state.reading.start) / 60000)));
    state.reading = null;
    if (Number(reached) > 0) book.page = book.pages ? Math.min(Number(reached), book.pages) : Number(reached);
    state.sessions.unshift({
      id: Store.uid(), date: Date.now(), goalId: 'reading', questId: 'read', title: `Read ${book.title}`,
      story: `You read ${book.title} for ${duration(minutes)}.`, minutes, note: '', feeling: '', bookId: book.id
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
    const reached = h('input', { type: 'number', inputmode: 'numeric', min: 0 });
    reached.value = page.reached ?? (book.page || '');
    reached.addEventListener('input', () => { page.reached = reached.value; });

    return [
      nookHeader(),
      h('div', { class: 'sheet nook center-text' },
        h('h1', {}, 'Put the phone down'),
        h('p', { class: 'soft' }, `Enjoy ${book.title}. I’ll keep the time.`),
        h('div', { class: 'center' }, book3d(book)),
        page.ending
          ? [
            h('label', {}, 'Page you reached (optional)', reached),
            h('button', { class: 'cta', onclick: () => endReading(book, reached.value) }, 'Save my reading'),
            h('button', { class: 'ghost wide', onclick: () => { if (confirm(`Finished “${book.title}”?`)) endReading(book, reached.value, true); } }, 'I finished the book'),
            h('button', { class: 'link center', onclick: () => { page.ending = false; render(); } }, 'Not done yet')
          ]
          : h('button', { class: 'cta', onclick: () => { page.ending = true; render(); } }, 'I’m done reading'),
        h('details', { class: 'card', open: page.adding, ontoggle: e => { page.adding = e.target.open; } },
          h('summary', {}, 'Keep a passage'), passageForm(book, page)),
        passagesOf(book.id).slice(0, 1).map(p => quote(p, false)),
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
      while ((book = state.books.find(b => !b.cover && !b.tried))) {
        let picture = '';
        try {
          const id = await Covers.best(book.title, book.author);
          if (id) picture = await coverFrom(await Covers.picture(id));
        } catch (e) {
          if (e.message !== '404') break; // offline or busy: try again another time
        }
        const still = findBook(book.id);
        if (!still) continue;
        if (picture && !still.cover) still.cover = picture;
        still.tried = true;
        save();
        const page = nav.stack.at(-1);
        if (page && page.name === 'goal' && !page.editing && !page.typing) render();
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
      page.covers = null;
    } catch (e) {
      alert('That cover could not be fetched. Try another.');
    }
    if (nav.stack.at(-1) === page) render();
  }

  // A tall crop, the shape of a book.
  function makeCover(url) {
    return new Promise(resolve => {
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 240;
        canvas.height = 360;
        const scale = Math.max(240 / image.naturalWidth, 360 / image.naturalHeight);
        const w = image.naturalWidth * scale;
        const ht = image.naturalHeight * scale;
        canvas.getContext('2d').drawImage(image, (240 - w) / 2, (360 - ht) / 2, w, ht);
        resolve(canvas.toDataURL('image/jpeg', 0.75));
      };
      image.onerror = () => resolve('');
      image.src = url;
    });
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
      render();
    };
    picker.click();
  }

  function bookPage(page) {
    const book = page.id ? findBook(page.id) : null;
    if (page.id && !book) { nav.stack.pop(); return mapTab(); }
    page.draft = page.draft || (book ? { ...book } : {
      title: page.title || '', author: '', status: 'want', page: 0, pages: 0, by: '',
      borrowed: false, returned: false, thoughts: '', cover: '', tried: false, rating: 0
    });
    const d = page.draft;
    const bind = (key, el) => {
      el.value = d[key] || '';
      el.addEventListener('input', () => { d[key] = el.type === 'number' ? Math.max(0, Number(el.value) || 0) : el.value; });
      return el;
    };
    const tick = (key, label) => {
      const box = h('input', { type: 'checkbox' });
      box.checked = d[key];
      box.addEventListener('change', () => { d[key] = box.checked; render(); });
      return h('label', { class: 'tick' }, box, label);
    };
    const title = bind('title', h('input', { type: 'text', maxlength: 120 }));

    const form = h('form', {
      class: 'book-form',
      onsubmit: e => {
        e.preventDefault();
        if (!d.title.trim()) { title.focus(); return; }
        d.title = d.title.trim();
        if (d.pages && d.page > d.pages) d.page = d.pages;
        if (book && (book.title !== d.title || book.author !== d.author) && !d.cover) d.tried = false;
        if (book) Object.assign(book, d);
        else state.books.push({ ...d, id: Store.uid(), added: Date.now(), finished: 0 });
        save();
        pop();
      }
    },
      h('div', { class: 'book-top' },
        !book && book3d(d.title ? d : { ...d, title: 'Your book' }),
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
      tick('borrowed', 'Borrowed: I need to give it back'),
      d.borrowed && d.status === 'read' && tick('returned', 'I gave it back'),
      h('label', {}, 'My thoughts (optional)', bind('thoughts', h('textarea', { maxlength: 2000 }))),
      h('button', { type: 'submit', class: 'cta' }, 'Save book'),
      book && h('button', {
        type: 'button', class: 'link center',
        onclick: () => {
          if (!confirm(`Remove “${book.title}” and its passages from your library?`)) return;
          state.books = state.books.filter(b => b.id !== book.id);
          state.passages = state.passages.filter(p => p.bookId !== book.id);
          if (state.reading && state.reading.bookId === book.id) state.reading = null;
          save();
          pop();
        }
      }, 'Remove from library'));

    if (!book) {
      return [
        pageHead('New book'),
        h('div', { class: 'pad' },
          form,
          h('button', { class: 'link center', onclick: () => replace({ name: 'addbooks' }) }, 'Or paste a list of books'))
      ];
    }

    const lines = passagesOf(book.id);
    const finish = () => { if (confirm(`Finished “${book.title}”?`)) finishBook(book); };
    return [
      pageHead('Book Island'),
      h('div', { class: 'pad book-view' },
        h('div', { class: 'book-hero' }, book3d({ ...book, cover: d.cover })),
        h('div', { class: 'book-heading' }, h('h2', { class: 'book-name' }, book.title), h('span', { class: 'book-author' }, book.author)),
        toReturn(book) && h('p', { class: 'tag center-text' }, 'Borrowed: give it back'),
        book.status === 'reading' && [
          book.pages > 0
            ? [bar(book.page / book.pages), h('p', { class: 'soft small center-text' }, `Page ${book.page} of ${book.pages}`)]
            : h('button', { class: 'link center', onclick: () => { page.edit = true; render(); } }, 'Add its pages to see how far you are'),
          pace(book) && h('p', { class: 'small center-text' }, pace(book)),
          h('button', { class: 'cta', onclick: () => readBook(book) }, 'Read'),
          h('button', { class: 'link center', onclick: finish }, 'I finished it')
        ],
        book.status === 'want' && h('button', {
          class: 'cta',
          onclick: () => { book.status = 'reading'; page.draft = null; save(); render(); }
        }, 'Start reading'),
        book.status === 'read' && [h('p', { class: 'label center-text' }, 'What did you think of it?'), ratingPicker(book, d)],
        h('h2', {}, 'Lines you kept'),
        lines.length
          ? h('div', { class: 'lines' }, lines.map(x => quote(x, false)))
          : h('p', { class: 'soft' }, 'Keep a line you love. Reading it again will pull you back in.'),
        page.adding
          ? passageForm(book, page, () => { page.adding = false; })
          : h('button', { class: 'ghost wide', onclick: () => { page.adding = true; render(); } }, '+ Keep a line'),
        h('details', { class: 'card', open: page.edit, ontoggle: e => { page.edit = e.target.open; } },
          h('summary', {}, 'Details, pages and cover'), form))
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
          returned: false, thoughts: '', cover: '', tried: false, added: Date.now(), finished: 0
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
        h('div', { class: 'center' }, book3d(book)),
        h('p', {}, book.author ? `${book.title} by ${book.author}` : book.title),
        h('p', { class: 'reward' }, `+ ${money(BOOK_REWARD)} doubloons`),
        toReturn(book) && h('div', { class: 'need' },
          h('b', {}, 'Time to give it back'),
          h('button', { class: 'ghost', onclick: () => { book.returned = true; save(); render(); } }, 'I gave it back')),
        h('p', { class: 'label' }, 'How was it?'),
        ratingPicker(book),
        h('details', { class: 'card', open: page.adding, ontoggle: e => { page.adding = e.target.open; } },
          h('summary', {}, 'Keep a passage from it'), passageForm(book, page)),
        h('button', {
          class: 'cta',
          onclick: () => { nav.tab = 'map'; nav.stack = [{ name: 'goal', id: 'reading', shelf: 'read' }]; render(); }
        }, 'Put it on my shelf'))
    ];
  }

  function passagesPage() {
    return [
      pageHead('My passages'),
      h('div', { class: 'pad' },
        state.passages.length
          ? state.passages.map(p => quote(p, true))
          : h('p', { class: 'soft' }, 'Nothing kept yet. Open a book and keep the words you love.'))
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
      .concat(memories.filter(m => !m.sessionId).map(m => ({ date: m.date, memory: m })))
      .sort((a, b) => b.date - a.date);
    const shown = nav.shown || 20;

    const row = entry => {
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
        s && h('button', {
          class: 'remove', 'aria-label': `Remove: ${s.title}`,
          onclick: () => {
            if (!confirm('Remove this from your journal?')) return;
            state.sessions = state.sessions.filter(x => x.id !== s.id);
            save();
            render();
          }
        }, '×'));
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
        save();
        render();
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

  const TABS = { today: todayTab, map: mapTab, journal: journalTab, me: meTab };
  const PAGES = {
    quest: questPage, play: playPage, done: donePage, memory: memoryPage, memories: memoriesPage,
    goal: goalPage, newgoal: newGoalPage, facts: factsPage, write: writePage, edit: editPage,
    book: bookPage, addbooks: addBooksPage, finished: finishedPage, away: awayPage,
    read: readPage, passages: passagesPage, item: itemPage, newitem: newItemPage, practise: practisePage, icons: iconsPage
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
    if (!page || page.name !== 'read') letSleep();

    const content = !state.profile ? onboarding() : choosing ? choosePage() : page ? PAGES[page.name](page) : TABS[nav.tab]();
    view.className = !state.profile ? 'welcome' : choosing ? 'choosing' : page ? `page page-${page.name}` : `tab tab-${nav.tab}`;
    view.replaceChildren(...[content].flat(Infinity).filter(Boolean));
    afterRender.splice(0).forEach(run => run());
    // keep the row of shelves where you had swiped it
    const strip = view.querySelector('.shelf-picks');
    if (strip && page && page.strip) strip.scrollLeft = page.strip;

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
