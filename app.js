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
    .replaceAll('{song}', () => (state.profile && state.profile.song) || 'your dream song');

  function when(ms) {
    const midnight = x => new Date(x).setHours(0, 0, 0, 0);
    const days = Math.round((midnight(Date.now()) - midnight(ms)) / 86400000);
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days > 1 && days < 7) return new Date(ms).toLocaleDateString('en-GB', { weekday: 'long' });
    return Film.niceDate(ms);
  }

  /* ---------- goals and quests ---------- */

  function customGoal(c) {
    const lessons = c.steps.map((step, i) => q(`${c.id}-s${i}`, step, 30, 'bored restless curious creative', 'Time and focus', [
      ['Set it up', `Get what you need for: ${step}.`],
      ['Do it', 'Work on it with your phone out of reach.', 25],
      ['Look back', 'What got easier? What comes next?']
    ], `${c.name}: ${step}.`));
    const practice = [
      q(`${c.id}-p15`, `A short round of ${c.name}`, 15, 'bored tired curious creative', 'Whatever you need', [
        ['Begin small', 'Pick one tiny thing to improve.'], ['Practise', 'Phone away.', 15]
      ], `You practised ${c.name}.`),
      q(`${c.id}-p60`, `A deep hour of ${c.name}`, 60, 'restless curious creative', 'An hour to yourself', [
        ['Choose', 'Pick something slightly too hard.'], ['Stay with it', 'Phone away.', 50], ['Note', 'What did you learn?']
      ], `You gave ${c.name} a deep hour.`)
    ];
    return { id: c.id, name: c.name, art: c.art, dream: c.dream || 'Become really good at this', custom: true, lessons, practice };
  }

  const allGoals = () => GOALS.map(g => ({ ...g, dream: state.dreams[g.id] || g.dream }))
    .concat(state.custom.map(customGoal));
  const findGoal = id => allGoals().find(g => g.id === id);

  function findQuest(id) {
    for (const goal of allGoals()) {
      const quest = goal.lessons.concat(goal.practice).find(x => x.id === id);
      if (quest) return { ...quest, goal };
    }
    return null;
  }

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

  /* ---------- three suggestions for a mood ---------- */

  // The same day and mood give the same three, so there is nothing to keep refreshing.
  function chance(text) {
    let n = 2166136261;
    for (let i = 0; i < text.length; i++) n = Math.imul(n ^ text.charCodeAt(i), 16777619);
    n = Math.imul(n ^ (n >>> 13), 0x5bd1e995);
    return (((n ^ (n >>> 15)) >>> 0) + 1) / 4294967297;
  }

  function needsCheckIn(goal) {
    if (!goalSessions(goal.id).length) return false;
    const last = goalMemories(goal.id).at(-1);
    return !last || Date.now() - last.date > 14 * 86400000;
  }

  function suggestions(mood) {
    const day = dayKey(Date.now());
    const doneToday = new Set(state.sessions.filter(s => dayKey(s.date) === day).map(s => s.questId));
    const pool = [];
    allGoals().filter(g => !state.paused[g.id]).forEach(goal => {
      const next = nextLesson(goal);
      if (next) pool.push({ quest: next, goal, weight: 3 });
      const ready = quest => !quest.after ||
        (quest.after === 'any' ? goal.lessons.some(l => state.done[l.id]) : Boolean(state.done[quest.after]));
      goal.practice.filter(ready).forEach(quest => {
        const book = goal.id === 'reading' && quest.page && currentBook();
        const weight = quest.id.endsWith('checkin') && needsCheckIn(goal) ? 6 : book && book.by ? 3 : 1;
        pool.push({ quest, goal, weight });
      });
    });
    const ranked = pool.filter(c => !doneToday.has(c.quest.id))
      .map(c => ({ ...c, rank: Math.pow(chance(`${day}|${mood}|${c.quest.id}`), 1 / c.weight) }))
      .sort((a, b) => b.rank - a.rank);
    const chosen = [];
    const take = test => ranked.forEach(c => {
      if (chosen.length < 3 && !chosen.includes(c) && test(c)) chosen.push(c);
    });
    const fits = c => c.quest.moods.includes(mood);
    const newGoal = c => !chosen.some(x => x.goal.id === c.goal.id);
    take(c => fits(c) && newGoal(c));
    take(fits);
    take(newGoal);
    return chosen;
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

  /* ---------- welcome ---------- */

  function onboarding() {
    const name = h('input', { type: 'text', maxlength: 40, autocomplete: 'nickname', required: true });
    const dream = h('input', { type: 'text', maxlength: 160 });
    dream.value = Store.DEFAULT_DREAM;
    const book = h('input', { type: 'text', maxlength: 80 });
    const song = h('input', { type: 'text', maxlength: 80 });
    return [
      artImage('summit', 'welcome-art'),
      h('form', {
        class: 'sheet',
        onsubmit: e => {
          e.preventDefault();
          if (!name.value.trim()) { name.focus(); return; }
          state.profile = {
            name: name.value.trim(), dream: dream.value.trim() || Store.DEFAULT_DREAM,
            book: book.value.trim(), song: song.value.trim(), photo: '', since: Date.now()
          };
          save();
          render();
        }
      },
        h('h1', {}, 'Set Sail'),
        h('p', { class: 'soft' }, 'Become the greatest version of yourself, one adventure at a time.'),
        h('label', {}, 'What should your crew call you?', name),
        h('label', {}, 'Your great dream', dream),
        h('label', {}, 'What are you reading? (optional)', book),
        h('label', {}, 'A song you dream of playing (optional)', song),
        h('button', { type: 'submit', class: 'cta' }, 'Raise the sails'))
    ];
  }

  /* ---------- today ---------- */

  function adventureCard({ quest, goal }) {
    const art = ART[goal.art];
    const open = () => push({ name: 'quest', id: quest.id });
    return h('article', { class: `adventure${art.dark ? ' dark' : ''}`, style: `background:linear-gradient(${art.sky} 50%, ${art.floor} 50%)` },
      h('img', { src: `art/${goal.art}.svg`, alt: '', style: `object-position:${art.focus}`, onclick: open }),
      h('div', { class: 'adventure-text' }, h('h3', {}, fill(quest.title)), h('p', {}, `${goal.name} · ${duration(quest.min)}`)),
      h('button', { class: 'adventure-start', onclick: open }, 'Start'));
  }

  function todayTab() {
    const active = state.active && findQuest(state.active.questId);
    const picks = suggestions(state.mood);
    return [
      h('header', { class: 'hello' },
        h('h1', {}, 'Hello, ', h('b', {}, state.profile.name)),
        h('button', { class: 'avatar', 'aria-label': 'Your wanted poster', onclick: () => goTab('me') }, avatar())),
      state.news && h('div', { class: 'banner' },
        h('span', {}, 'A new look! What you logged before is in your Journal.'),
        h('button', { class: 'link', onclick: () => { state.news = false; save(); render(); } }, 'OK')),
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
        ? h('div', { class: 'carousel' }, picks.map(adventureCard))
        : h('p', { class: 'soft pad' }, 'You have done everything for today. Rest is part of the voyage.')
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
      artImage(goal ? goal.art : 'summit', 'done-art'),
      h('div', { class: 'sheet center-text' },
        h('h1', {}, 'You did it!'),
        h('p', {}, session.story),
        h('p', { class: 'reward' }, `+ ${money(session.minutes * Store.PER_MINUTE)} doubloons`),
        h('div', { class: 'keep' },
          h('h2', {}, quest && quest.record ? 'Add your video' : 'Keep this moment'),
          attached.length > 0 && h('div', { class: 'grid' }, attached.map(thumb)),
          h('button', { class: quest && quest.record && !attached.length ? 'cta' : 'ghost', onclick: () => addMemory(session.goalId, session.id) },
            attached.length ? 'Add another' : 'Add a video or photo')),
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

  function addMemory(goalId, sessionId) {
    picker.onchange = () => {
      const file = picker.files[0];
      picker.value = '';
      if (!file) return;
      if (!/^(video|image)\//.test(file.type)) { alert('Please choose a video or a photo.'); return; }
      push({ name: 'memory', file, goalId, sessionId });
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
            id: Store.uid(), goalId: page.goalId || goal.value, sessionId: page.sessionId || '',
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

  function goalRow(goal) {
    const minutes = minutesOf(goalSessions(goal.id));
    const count = goalMemories(goal.id).length;
    const total = goal.lessons.length;
    return h('button', { class: `goal-row${state.paused[goal.id] ? ' paused' : ''}`, onclick: () => push({ name: 'goal', id: goal.id }) },
      artImage(goal.art, ''),
      h('span', { class: 'goal-info' },
        h('b', {}, goal.name),
        h('span', { class: 'soft small' },
          [level(minutes).name, minutes && duration(minutes), count && `${count} ${count === 1 ? 'memory' : 'memories'}`].filter(Boolean).join(' · ')),
        total > 0 && bar(lessonsDone(goal) / total)));
  }

  // Where each goal sits on the sea. Your own goals take the place of a hidden island.
  function seaPlaces() {
    const taken = new Set();
    const places = {};
    const free = () => SeaMap.UNKNOWN.findIndex((_, i) => !taken.has(i));
    allGoals().forEach(goal => {
      if (!goal.custom) { places[goal.id] = SeaMap.KNOWN[goal.id]; return; }
      const chosen = state.custom.find(c => c.id === goal.id).spot;
      let spot = chosen >= 0 && chosen < SeaMap.UNKNOWN.length && !taken.has(chosen) ? chosen : free();
      if (spot < 0) spot = 0;
      taken.add(spot);
      places[goal.id] = SeaMap.UNKNOWN[spot];
    });
    return { places, hidden: SeaMap.UNKNOWN.map((_, i) => i).filter(i => !taken.has(i)) };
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
    const paused = goals.filter(g => state.paused[g.id]);
    const last = state.sessions.find(s => active.some(g => g.id === s.goalId));
    const { places, hidden } = seaPlaces();

    const islands = active.map(goal => {
      const done = lessonsDone(goal);
      const total = goal.id === 'curiosity' ? 0 : goal.lessons.length;
      const rank = level(minutesOf(goalSessions(goal.id))).name;
      const stage = total && done === total ? 3 : total && done * 2 >= total ? 2 : done || goalSessions(goal.id).length ? 1 : 0;
      return {
        id: goal.id, art: goal.art, stage, name: goal.place || `${goal.name} Isle`, ...places[goal.id],
        sub: goal.id === 'reading' && state.books.length
          ? `${state.books.filter(b => b.status === 'read').length} books read`
          : total ? `${rank} · ${done}/${total}` : rank
      };
    });

    const holder = h('div', { class: 'map-wrap' });
    let controls = null;
    const tool = (label, icon, action) => h('button', { class: 'round', 'aria-label': label, onclick: () => controls && action() }, svg(icon));
    const line = d => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
    holder.append(h('div', { class: 'map-tools' },
      tool('Zoom in', line('M12 5v14M5 12h14'), () => controls.zoomIn()),
      tool('Zoom out', line('M5 12h14'), () => controls.zoomOut()),
      tool('Back to my islands', line('M4 11l8-7l8 7v9H4z'), () => controls.recentre())));

    // The map measures itself, so it is drawn once it is on the screen.
    afterRender.push(() => {
      controls = SeaMap.mount(holder, { islands, hidden, shipAt: last && last.goalId, bottle: bottleNote() }, mapView, {
        island: id => push({ name: 'goal', id }),
        mystery: spot => push({ name: 'mystery', spot })
      });
    });

    return [
      h('div', { class: 'top-title' },
        h('h1', {}, 'Your sea map'),
        h('p', { class: 'soft small' }, 'Drag and pinch to explore. Tap a dashed island to discover it.'),
        paused.length > 0 && h('button', { class: 'link', onclick: () => push({ name: 'away' }) }, `Put away (${paused.length})`)),
      holder
    ];
  }

  function mysteryPage(page) {
    return [
      h('div', { class: 'hero' }, artImage('summit', 'hero-art'), backButton()),
      h('div', { class: 'sheet center-text' },
        h('h1', {}, 'An uncharted island'),
        h('p', {}, 'You have not discovered this one yet. One day something will catch your eye, and it will have a name.'),
        h('p', { class: 'soft' }, 'No rush. Not knowing is part of the voyage.'),
        h('button', { class: 'cta', onclick: () => replace({ name: 'newgoal', spot: page.spot }) }, 'I know what this is'),
        h('button', { class: 'link center', onclick: pop }, 'Leave it uncharted'))
    ];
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
      list.length >= 2 && h('div', { class: 'then-now' },
        h('div', {}, thumb(list[0]), h('span', { class: 'small' }, `Then · ${Film.niceDate(list[0].date)}`)),
        h('div', {}, thumb(list.at(-1)), h('span', { class: 'small' }, `Now · ${Film.niceDate(list.at(-1).date)}`))),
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
    const list = goalMemories(goal.id);
    const next = nextLesson(goal);
    const facts = goal.id === 'curiosity';
    const dream = h('input', { type: 'text', maxlength: 160, 'aria-label': 'What does great look like?' });
    dream.value = goal.dream;

    return [
      h('div', { class: 'hero short' }, artImage(goal.art, 'hero-art'), backButton()),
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
        h('div', { class: 'card' },
          h('div', { class: 'between' }, h('b', {}, rank.name), h('span', { class: 'soft' }, `${duration(minutes)} so far`)),
          bar(rank.share),
          h('p', { class: 'soft small' }, rank.next ? `${duration(rank.left)} to ${rank.next}` : 'You reached the top rank.')),

        filmSection(goal),

        facts
          ? [
            h('h2', {}, 'Facts to tell'),
            next
              ? h('button', { class: 'cta', onclick: () => push({ name: 'quest', id: next.id }) }, 'Learn a new one')
              : h('p', { class: 'soft' }, 'You know them all.'),
            h('button', { class: 'ghost wide', onclick: () => push({ name: 'facts' }) }, `Things you know (${state.facts.length})`)
          ]
          : goal.lessons.length > 0 && [
            h('h2', {}, `The path · ${lessonsDone(goal)} of ${goal.lessons.length}`),
            goal.lessons.map((l, i) => pathRow(goal, l, state.done[l.id] ? '✓' : i + 1,
              state.done[l.id] ? 'done' : next && next.id === l.id ? 'next' : ''))
          ],
        goal.lessons.some(l => state.skipped[l.id]) && h('button', {
          class: 'link',
          onclick: () => {
            goal.lessons.filter(l => state.skipped[l.id]).forEach(l => { delete state.done[l.id]; delete state.skipped[l.id]; });
            save();
            render();
          }
        }, 'Untick lessons I marked as known'),
        goal.practice.length > 0 && [h('h2', {}, 'Any day'), goal.practice.map(p => pathRow(goal, p, '↻', ''))],

        h('div', { class: 'between foot' },
          h('button', {
            class: 'link',
            onclick: () => {
              if (state.paused[goal.id]) delete state.paused[goal.id]; else state.paused[goal.id] = true;
              save();
              render();
            }
          }, state.paused[goal.id] ? 'Bring this goal back' : 'Put this goal away'),
          goal.custom && h('button', {
            class: 'link',
            onclick: () => {
              if (!confirm(`Delete the goal “${goal.name}”? Your journal entries and memories stay.`)) return;
              state.custom = state.custom.filter(c => c.id !== goal.id);
              save();
              pop();
            }
          }, 'Delete goal')))
    ];
  }

  function newGoalPage(page) {
    page.art = page.art || 'summit';
    page.values = page.values || { name: '', dream: '', steps: '' };
    const field = (key, el) => {
      el.value = page.values[key];
      el.addEventListener('input', () => { page.values[key] = el.value; });
      return el;
    };
    const name = field('name', h('input', { type: 'text', maxlength: 40, placeholder: 'Cooking, dancing, history…' }));
    const dream = field('dream', h('input', { type: 'text', maxlength: 160 }));
    const steps = field('steps', h('textarea', { maxlength: 2000, placeholder: 'One step per line' }));
    return [
      pageHead('New goal'),
      h('form', {
        class: 'pad',
        onsubmit: e => {
          e.preventDefault();
          if (!name.value.trim()) { name.focus(); return; }
          const id = `c_${Store.uid()}`;
          state.custom.push({
            id, name: name.value.trim(), dream: dream.value.trim(), art: page.art, spot: page.spot ?? -1,
            steps: steps.value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 30)
          });
          save();
          replace({ name: 'goal', id });
        }
      },
        h('label', {}, 'What do you want to be great at?', name),
        h('label', {}, 'What does great look like?', dream),
        h('p', { class: 'label' }, 'Pick a picture'),
        h('div', { class: 'art-choices' }, ARTS.map(art => h('button', {
          type: 'button', 'aria-pressed': String(page.art === art), 'aria-label': art,
          onclick: () => { page.art = art; render(); }
        }, artImage(art, '')))),
        h('label', {}, 'Steps on the way (optional)', steps),
        h('button', { type: 'submit', class: 'cta' }, 'Add my goal'))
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
  function passageForm(book, page) {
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
        save();
        render();
      }
    },
      text,
      h('label', {}, 'Page (optional)', number),
      h('p', { class: 'soft small' }, 'On iPhone you can tap in the box and choose “Scan Text” to capture it from the page.'),
      h('button', { type: 'submit', class: 'ghost' }, 'Keep this passage'));
  }

  const onShelf = book => h('button', {
    class: 'plain on-shelf', 'aria-label': `${book.title}, ${book.author}`, onclick: () => openBook(book)
  }, cover(book, 'shelved'));

  function bookRow(book) {
    return h('div', { class: 'path-row' },
      h('button', { class: 'plain', 'aria-label': `Open ${book.title}`, onclick: () => openBook(book) }, cover(book, 'mini')),
      h('button', { class: 'plain goal-info', onclick: () => openBook(book) },
        h('b', {}, book.title), h('span', { class: 'soft small' }, book.author),
        toReturn(book) && h('span', { class: 'tag' }, 'Borrowed: give it back')),
      h('button', { class: 'link', onclick: () => { book.status = 'reading'; save(); render(); } }, 'Start'));
  }

  function bookNow(book) {
    return h('article', { class: 'card' },
      h('div', { class: 'book-now' },
        h('button', { class: 'plain', 'aria-label': `Open ${book.title}`, onclick: () => openBook(book) }, cover(book)),
        h('div', { class: 'goal-info' },
          h('span', { class: 'soft small' }, 'On the armchair'),
          h('b', {}, book.title),
          h('span', { class: 'soft small' }, book.author),
          toReturn(book) && h('span', { class: 'tag' }, 'Borrowed: give it back'),
          book.pages > 0 && [bar(book.page / book.pages), h('span', { class: 'soft small' }, `Page ${book.page} of ${book.pages}`)],
          pace(book) && h('span', { class: 'small' }, pace(book)))),
      h('button', { class: 'cta', onclick: () => readBook(book) }, 'Read by the fire'),
      h('div', { class: 'row' },
        h('button', { class: 'ghost', onclick: () => openBook(book, true) }, 'Update'),
        h('button', { class: 'ghost', onclick: () => finishBook(book) }, 'Finished it')));
  }

  function nookPage(goal, page) {
    const now = readingNow();
    const want = state.books.filter(b => b.status === 'want');
    const read = state.books.filter(b => b.status === 'read');
    const unrated = read.filter(b => !b.rating);
    const rated = RATINGS.map(([value, label]) => ({ value, label, books: read.filter(b => b.rating === value) }));
    const reading = state.reading && findBook(state.reading.bookId);
    const count = state.passages.length;
    const passage = count ? state.passages[(Math.floor(chance(dayKey(Date.now())) * count) + (page.turn || 0)) % count] : null;
    const shelf = (title, books) => [h('h3', { class: 'shelf-title' }, title), h('div', { class: 'shelf' }, books.map(onShelf))];
    const tally = (number, words) => h('div', {}, h('b', {}, number), h('span', {}, words));
    const next = nextLesson(goal);

    return [
      nookHeader(),
      h('div', { class: 'nook' },
        h('h1', {}, 'Book Island'),
        h('div', { class: 'tally' },
          tally(read.length, read.length === 1 ? 'book read' : 'books read'),
          tally(count, count === 1 ? 'passage kept' : 'passages kept'),
          tally(duration(minutesOf(goalSessions('reading'))), 'by the fire')),
        reading && h('button', { class: 'cta', onclick: () => readBook(reading) }, `Back to ${reading.title}`),
        now.map(bookNow),
        !state.books.length && h('p', { class: 'soft' }, 'Your shelf is empty. Add the books you have read and the ones you want to.'),
        passage && h('div', { class: 'card' },
          h('b', { class: 'accent' }, 'From your shelf'),
          quote(passage, true),
          count > 1 && h('button', { class: 'link center', onclick: () => { page.turn = (page.turn || 0) + 1; render(); } }, 'Another one')),

        read.length > 0 && [
          h('h2', {}, 'My bookshelf'),
          h('div', { class: 'stars-summary' }, rated.map(r => h('span', { class: r.books.length ? '' : 'none' },
            h('b', {}, r.value === -1 ? 'Hated' : `${r.value}★`), r.books.length))),
          rated.filter(r => r.books.length).map(r => shelf(r.value === -1 ? r.label : `${'★'.repeat(r.value)}  ${r.label}`, r.books)),
          unrated.length > 0 && shelf('Not rated yet: tap a book to rate it', unrated)
        ],
        want.length > 0 && [h('h2', {}, 'Waiting for you'), want.map(bookRow)],
        read.filter(toReturn).map(book => h('p', { class: 'tag' }, `${book.title} is borrowed. Remember to give it back.`)),
        h('div', { class: 'row' },
          h('button', { class: 'ghost', onclick: () => push({ name: 'book', id: '' }) }, '+ Add a book'),
          h('button', { class: 'ghost', onclick: () => push({ name: 'addbooks' }) }, 'Paste a list')),
        count > 0 && h('button', { class: 'ghost wide', onclick: () => push({ name: 'passages' }) }, `All my passages (${count})`),

        h('details', { class: 'card' }, h('summary', {}, 'Reading quests'),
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
        }, state.paused[goal.id] ? 'Bring this island back' : 'Put this island away'))
    ];
  }

  /* ---------- reading by the fire ---------- */

  function endReading(book, reached) {
    const minutes = Math.min(240, Math.max(1, Math.round((Date.now() - state.reading.start) / 60000)));
    state.reading = null;
    if (Number(reached) > 0) book.page = book.pages ? Math.min(Number(reached), book.pages) : Number(reached);
    state.sessions.unshift({
      id: Store.uid(), date: Date.now(), goalId: 'reading', questId: 'read', title: `Read ${book.title}`,
      story: `You read ${book.title} for ${duration(minutes)}.`, minutes, note: '', feeling: '', bookId: book.id
    });
    state.bounty += minutes * Store.PER_MINUTE;
    save();
    if (book.pages && book.page >= book.pages) { finishBook(book); return; }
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
      h('div', { class: 'nook center-text' },
        h('h1', {}, 'Put the phone down'),
        h('p', { class: 'soft' }, `Enjoy ${book.title}. I’ll keep the time.`),
        h('div', { class: 'center' }, cover(book, 'big')),
        page.ending
          ? [
            h('label', {}, 'Page you reached (optional)', reached),
            h('button', { class: 'cta', onclick: () => endReading(book, reached.value) }, 'Save my reading'),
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
        if (page && page.name === 'goal' && !page.editing) render();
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
      title: '', author: '', status: 'want', page: 0, pages: 0, by: '',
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
        !book && cover(d.title ? d : { ...d, title: 'Your book' }, 'big'),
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

    return [
      pageHead(book ? 'Your book' : 'New book'),
      h('div', { class: 'pad' },
        book && [
          h('div', { class: 'book-top' }, cover({ ...book, cover: d.cover }, 'big'), h('b', { class: 'book-name' }, book.title), h('span', { class: 'soft' }, book.author)),
          h('p', { class: 'label center-text' }, 'What did you think of it?'),
          ratingPicker(book, d),
          h('h2', {}, 'Passages worth keeping'),
          passagesOf(book.id).map(p => quote(p, false)),
          passageForm(book, page)
        ],
        book
          ? h('details', { class: 'card', open: page.edit, ontoggle: e => { page.edit = e.target.open; } },
            h('summary', {}, 'Details, pages and cover'), form)
          : form)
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
      h('div', { class: 'nook center-text' },
        h('h1', {}, 'You finished it!'),
        h('div', { class: 'center' }, cover(book, 'big')),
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
          onclick: () => { nav.tab = 'map'; nav.stack = [{ name: 'goal', id: 'reading' }]; render(); }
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
          : artImage(goal ? goal.art : 'summit', 'entry-art'),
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
          : h('p', { class: 'soft' }, 'Pick the Curious mood and your first story will appear.'))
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
          h('p', { class: 'soft small' }, `${quests} ${quests === 1 ? 'quest' : 'quests'} completed`)),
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
    const name = field(p.name, 40), dream = field(p.dream, 160), book = field(p.book, 80), song = field(p.song, 80);
    return [
      pageHead('Your details'),
      h('form', {
        class: 'pad',
        onsubmit: e => {
          e.preventDefault();
          Object.assign(p, {
            name: name.value.trim() || p.name, dream: dream.value.trim() || Store.DEFAULT_DREAM,
            book: book.value.trim(), song: song.value.trim()
          });
          save();
          pop();
        }
      },
        h('label', {}, 'Captain name', name),
        h('label', {}, 'Your great dream', dream),
        h('label', {}, 'What you are reading', book),
        h('label', {}, 'The song you dream of playing', song),
        h('button', { type: 'submit', class: 'cta' }, 'Save'))
    ];
  }

  /* ---------- drawing the app ---------- */

  const TABS = { today: todayTab, map: mapTab, journal: journalTab, me: meTab };
  const PAGES = {
    quest: questPage, play: playPage, done: donePage, memory: memoryPage, memories: memoriesPage,
    goal: goalPage, newgoal: newGoalPage, facts: factsPage, write: writePage, edit: editPage,
    book: bookPage, addbooks: addBooksPage, finished: finishedPage, mystery: mysteryPage, away: awayPage,
    read: readPage, passages: passagesPage
  };

  function render() {
    clearInterval(ticker);
    const page = state.profile ? nav.stack.at(-1) : null;
    const route = !state.profile ? 'welcome'
      : page ? `${page.name}/${page.id || page.sessionId || ''}/${page.name === 'play' && state.active ? state.active.move : ''}/${nav.stack.length}` : nav.tab;
    const moved = route !== lastRoute;
    if (moved && (!page || page.name !== 'memory')) {
      pageUrls.forEach(u => URL.revokeObjectURL(u));
      pageUrls = [];
    }
    const scroll = window.scrollY;

    // Book Island has its own warm, lamp-lit look.
    const cozy = Boolean(page) && (['read', 'book', 'passages', 'finished', 'addbooks'].includes(page.name) ||
      (page.name === 'goal' && page.id === 'reading'));
    document.body.classList.toggle('cozy', cozy);
    if (!cozy) Cozy.stop();
    if (!page || page.name !== 'read') letSleep();

    const content = !state.profile ? onboarding() : page ? PAGES[page.name](page) : TABS[nav.tab]();
    view.className = !state.profile ? 'welcome' : page ? `page page-${page.name}` : `tab tab-${nav.tab}`;
    view.replaceChildren(...[content].flat(Infinity).filter(Boolean));
    afterRender.splice(0).forEach(run => run());

    tabs.hidden = !state.profile || nav.stack.length > 0;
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
