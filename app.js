/* Set Sail: one quest at a time, then put the phone down.
   Everything you write is kept in this browser's storage, on this device only. */
(function () {
  'use strict';

  const KEY = 'setsail.v1';
  const SWAPS_PER_DAY = 2;
  const DEFAULT_DREAM = 'Become someone I find fascinating';

  const view = document.getElementById('view');
  const tabs = document.getElementById('tabs');

  const QUESTS = new Map();
  ISLANDS.forEach(island => {
    island.steps.forEach(q => QUESTS.set(q.id, { ...q, island, isStep: true }));
    island.repeats.forEach(q => QUESTS.set(q.id, { ...q, island, isStep: false }));
  });

  // What is on screen right now (not saved).
  const ui = { tab: 'quest', island: null, logView: 'stories', screen: null, lastReward: 0, factOffset: 0 };

  /* ---------- saved data ---------- */

  function blank() {
    return {
      version: 1, profile: null, bounty: 0, done: {}, skipped: {}, log: [], facts: [],
      swaps: { day: '', used: 0 }, current: null, recent: [], favourite: null,
      choice: { time: 15, energy: 'low' }
    };
  }

  // Accepts only the shapes the app knows, so a damaged or edited backup cannot break it.
  function clean(raw) {
    const data = blank();
    if (!raw || typeof raw !== 'object') return data;
    const text = (v, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '');
    const isObj = v => v && typeof v === 'object' && !Array.isArray(v);

    if (isObj(raw.profile)) {
      const p = raw.profile;
      data.profile = {
        name: text(p.name, 40) || 'Captain',
        dream: text(p.dream, 160) || DEFAULT_DREAM,
        book: text(p.book, 80),
        song: text(p.song, 80),
        photo: typeof p.photo === 'string' && p.photo.startsWith('data:image/') ? p.photo : '',
        since: Number(p.since) || Date.now()
      };
    }
    data.bounty = Math.max(0, Number(raw.bounty) || 0);
    if (isObj(raw.done)) {
      Object.entries(raw.done).forEach(([id, n]) => { if (QUESTS.has(id) && Number(n) > 0) data.done[id] = Number(n); });
    }
    if (isObj(raw.skipped)) {
      Object.keys(raw.skipped).forEach(id => { if (QUESTS.has(id) && raw.skipped[id]) data.skipped[id] = true; });
    }
    if (Array.isArray(raw.log)) {
      data.log = raw.log.filter(isObj).map(e => ({
        id: text(e.id, 40) || uid(), date: Number(e.date) || Date.now(), islandId: text(e.islandId, 20),
        title: text(e.title, 160), note: text(e.note), reward: Number(e.reward) || 0
      }));
    }
    if (Array.isArray(raw.facts)) {
      data.facts = raw.facts.filter(isObj).filter(f => text(f.text)).map(f => ({
        id: text(f.id, 40) || uid(), date: Number(f.date) || Date.now(), topic: text(f.topic, 60), text: text(f.text)
      }));
    }
    if (isObj(raw.swaps)) data.swaps = { day: text(raw.swaps.day, 12), used: Number(raw.swaps.used) || 0 };
    if (isObj(raw.current) && QUESTS.has(raw.current.id)) {
      data.current = {
        id: raw.current.id,
        status: raw.current.status === 'sailing' ? 'sailing' : 'offered',
        day: text(raw.current.day, 12),
        startedAt: Number(raw.current.startedAt) || 0
      };
    }
    if (Array.isArray(raw.recent)) data.recent = raw.recent.filter(id => QUESTS.has(id)).slice(-5);
    if (TOPICS.includes(raw.favourite)) data.favourite = raw.favourite;
    if (isObj(raw.choice)) {
      data.choice = {
        time: [15, 60, 180].includes(raw.choice.time) ? raw.choice.time : 15,
        energy: raw.choice.energy === 'high' ? 'high' : 'low'
      };
    }
    return data;
  }

  function load() {
    try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return blank(); }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      alert('This device could not save your progress. Its storage may be full or blocked (private browsing).');
      return false;
    }
  }

  let state = load();

  /* ---------- helpers ---------- */

  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  function today() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  function niceDate(ms) {
    return new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    children.flat().forEach(c => {
      if (c === null || c === undefined || c === false) return;
      el.append(c.nodeType ? c : String(c));
    });
    return el;
  }

  function fromMarkup(markup) {
    const t = document.createElement('template');
    t.innerHTML = markup.trim();
    return t.content.firstChild;
  }

  const coin = () => fromMarkup('<svg class="coin" viewBox="0 0 20 20" aria-label="doubloons"><circle cx="10" cy="10" r="9" fill="#d9a93a" stroke="#7a5510" stroke-width="1.5"/><path d="M10 4l1.6 4.4L16 10l-4.4 1.6L10 16l-1.6-4.4L4 10l4.4-1.6z" fill="#7a5510"/></svg>');
  const money = n => n.toLocaleString('en-US');

  function weeklyTopic() {
    const since = state.profile ? state.profile.since : Date.now();
    const week = Math.max(0, Math.floor((Date.now() - since) / (7 * 24 * 3600 * 1000)));
    return TOPICS[week % TOPICS.length];
  }

  function fill(text) {
    const p = state.profile || {};
    return text
      .replaceAll('{book}', () => p.book || 'your book')
      .replaceAll('{song}', () => p.song || 'your showstopper song')
      .replaceAll('{topic}', () => state.favourite || weeklyTopic());
  }

  const rewardFor = q => q.reward || (q.treasure ? REWARDS.treasure : REWARDS[q.time]);
  const timeLabel = t => ({ 15: '15 min or so', 60: 'About an hour', 180: 'An afternoon' })[t];
  const isDone = q => Boolean(state.done[q.id]);
  const nextStep = island => island.steps.find(q => !isDone(q));
  const stepsDone = island => island.steps.filter(isDone).length;
  const blockedBy = q => (q.need ? q.need(state) : null);

  /* ---------- choosing a quest ---------- */

  function weighted(items, weight) {
    const weights = items.map(weight);
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < items.length; i++) {
      r -= weights[i];
      if (r <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  function candidates(time, energy, exclude) {
    return ISLANDS.map(island => {
      const step = nextStep(island);
      const list = (step && !blockedBy(step) ? [step] : []).concat(island.repeats)
        .filter(q => q.time <= time && (energy === 'high' || q.energy === 'low') && !exclude.includes(q.id))
        .map(q => QUESTS.get(q.id));
      return { island, list };
    }).filter(c => c.list.length);
  }

  // First pick an island (ones not visited lately are likelier), then a quest on it.
  function pickQuest(time, energy, avoid) {
    let pool = candidates(time, energy, state.recent.concat(avoid || []));
    if (!pool.length) pool = candidates(time, energy, avoid || []);
    if (!pool.length) return null;
    const lately = state.log.slice(0, 3).map(e => e.islandId);
    const chosen = weighted(pool, c => (lately.includes(c.island.id) ? 1 : 3));
    return weighted(chosen.list, q => (q.isStep ? 3 : 1) * (q.time === time ? 3 : 1));
  }

  function offer(q) {
    state.current = { id: q.id, status: 'offered', day: today(), startedAt: 0 };
    state.recent = state.recent.concat(q.id).slice(-5);
  }

  function swapsLeft() {
    return SWAPS_PER_DAY - (state.swaps.day === today() ? state.swaps.used : 0);
  }

  function swap() {
    if (swapsLeft() <= 0) return;
    const q = pickQuest(state.choice.time, state.choice.energy, [state.current.id]);
    if (!q) { alert('No other quest fits that time and energy today.'); return; }
    state.swaps = { day: today(), used: SWAPS_PER_DAY - swapsLeft() + 1 };
    offer(q);
    save();
    render();
  }

  function setSail(id) {
    state.current = { id, status: 'sailing', day: today(), startedAt: Date.now() };
    ui.tab = 'quest';
    ui.screen = null;
    save();
    render();
  }

  function completeQuest(note, subject) {
    if (!state.current) return;
    const q = QUESTS.get(state.current.id);
    const title = fill(q.title);
    const topic = state.favourite || weeklyTopic();
    if (q.kind === 'choose' && subject) state.favourite = subject;
    if (q.kind === 'fact' && note) state.facts.unshift({ id: uid(), date: Date.now(), topic, text: note });
    const reward = rewardFor(q);
    state.done[q.id] = (state.done[q.id] || 0) + 1;
    delete state.skipped[q.id];
    state.bounty += reward;
    state.log.unshift({
      id: uid(), date: Date.now(), islandId: q.island.id, reward,
      title: q.kind === 'choose' && subject ? `Chose a subject: ${subject}` : title,
      note
    });
    state.current = null;
    ui.lastReward = reward;
    ui.screen = 'farewell';
    save();
    render();
  }

  /* ---------- screens ---------- */

  function onboarding() {
    const name = h('input', { type: 'text', maxlength: 40, autocomplete: 'nickname', required: true });
    const dream = h('input', { type: 'text', maxlength: 160 });
    dream.value = DEFAULT_DREAM;
    const book = h('input', { type: 'text', maxlength: 80 });
    const song = h('input', { type: 'text', maxlength: 80 });
    const form = h('form', {
      onsubmit: e => {
        e.preventDefault();
        if (!name.value.trim()) { name.focus(); return; }
        state.profile = {
          name: name.value.trim(), dream: dream.value.trim() || DEFAULT_DREAM,
          book: book.value.trim(), song: song.value.trim(), photo: '', since: Date.now()
        };
        save();
        ui.screen = 'welcome';
        render();
      }
    },
      h('label', {}, 'What should your crew call you?', name),
      h('label', {}, 'Your great dream', dream),
      h('label', {}, 'What are you reading?', h('span', { class: 'small' }, 'A book or series. You can skip this.'), book),
      h('label', {}, 'A song you dream of playing', h('span', { class: 'small' }, 'You can skip this and decide later.'), song),
      h('button', { type: 'submit', class: 'primary wide' }, 'Raise the sails')
    );
    return [h('h1', {}, 'Set Sail'), h('p', { class: 'soft' }, 'Life is an adventure. Let’s start yours.'), form];
  }

  function welcome() {
    return [
      h('h1', {}, `Welcome aboard, ${state.profile.name}`),
      h('div', { class: 'card' },
        h('p', {}, 'On a boring day, ask for a quest. Then put the phone down and go do it.'),
        h('p', {}, 'Already partway somewhere, like the piano? Open the Map and mark the steps you have done.')),
      h('button', { class: 'primary wide', onclick: () => { ui.screen = null; render(); } }, 'Ask for my first quest'),
      h('button', { class: 'wide', onclick: () => go('map') }, 'Look at the map')
    ];
  }

  function choiceRow(label, key, options) {
    return [
      h('h3', {}, label),
      h('div', { class: 'choices', role: 'group', 'aria-label': label }, options.map(([value, name]) =>
        h('button', {
          'aria-pressed': String(state.choice[key] === value),
          onclick: () => { state.choice[key] = value; save(); render(); }
        }, name)))
    ];
  }

  function askScreen() {
    return [
      h('h1', {}, `Ahoy, ${state.profile.name}`),
      h('p', { class: 'soft' }, state.profile.dream),
      h('div', { class: 'card' },
        choiceRow('How much time do you have?', 'time', [[15, '15 min'], [60, '1 hour'], [180, 'Afternoon']]),
        choiceRow('How is your energy?', 'energy', [['low', 'Calm'], ['high', 'Lively']]),
        h('button', {
          class: 'primary wide',
          onclick: () => {
            const q = pickQuest(state.choice.time, state.choice.energy);
            if (!q) { alert('No quest fits that right now. Try more time or more energy.'); return; }
            offer(q);
            save();
            render();
          }
        }, 'Give me a quest'))
    ];
  }

  const howList = q => h('ol', { class: 'how' }, q.how.map(line => h('li', {}, fill(line))));

  function offeredScreen() {
    const q = QUESTS.get(state.current.id);
    const left = swapsLeft();
    return [
      h('h1', {}, 'Your quest'),
      h('article', { class: 'card' },
        h('p', { class: 'tag' }, q.island.name),
        h('h2', {}, fill(q.title)),
        h('p', { class: 'soft small' }, `${timeLabel(q.time)} · `, h('span', { class: 'reward' }, coin(), money(rewardFor(q)))),
        howList(q),
        h('button', { class: 'primary wide', onclick: () => setSail(q.id) }, 'Set sail'),
        h('button', { class: 'wide', disabled: left <= 0, onclick: swap },
          left > 0 ? `Swap quest (${left} left today)` : 'No swaps left today')),
      left <= 0 && h('p', { class: 'center soft small' }, 'Can’t do this one today? Pick from the Map, or just rest.')
    ];
  }

  function sailingScreen() {
    const q = QUESTS.get(state.current.id);
    const moon = fromMarkup('<svg class="moon" viewBox="0 0 140 110" aria-hidden="true"><circle cx="96" cy="30" r="18" fill="#f0e2ae"/><circle cx="104" cy="24" r="16" fill="#0e1b27"/><path d="M62 72V24l30 42H62zM58 72V38L38 68z" fill="#e9dfc4"/><path d="M30 76h78l-12 14H44z" fill="#a9763f"/><path d="M8 98q12-9 24 0t24 0 24 0 24 0 24 0" fill="none" stroke="#4d87a8" stroke-width="3" stroke-linecap="round"/></svg>');
    const started = new Date(state.current.startedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    return [
      moon,
      h('div', { class: 'center' },
        h('h1', {}, 'Put the phone down'),
        h('p', { class: 'soft' }, 'Your adventure is out there, not in here.')),
      h('div', { class: 'card' },
        h('p', { class: 'tag' }, q.island.name),
        h('h2', {}, fill(q.title)),
        h('details', {}, h('summary', {}, 'How to do it'), howList(q)),
        h('p', { class: 'soft small' }, `Set sail at ${started}`)),
      h('button', { class: 'primary wide', onclick: () => { ui.screen = 'report'; render(); } }, 'I’m back, I did it'),
      h('p', { class: 'center' }, h('button', {
        class: 'link',
        onclick: () => { state.current.status = 'offered'; state.current.day = today(); save(); render(); }
      }, 'Turn back'))
    ];
  }

  function reportScreen() {
    const q = QUESTS.get(state.current.id);
    const isFact = q.kind === 'fact';
    const note = h('textarea', { maxlength: 2000 });
    const subject = q.kind === 'choose'
      ? h('select', { required: true },
        h('option', { value: '' }, 'Pick one…'),
        TOPICS.map(t => h('option', { value: t }, t)))
      : null;
    return [
      h('h1', {}, 'Welcome back!'),
      h('p', { class: 'soft' }, fill(q.title)),
      h('form', {
        onsubmit: e => {
          e.preventDefault();
          if (isFact && !note.value.trim()) { note.focus(); return; }
          completeQuest(note.value.trim(), subject && subject.value);
        }
      },
        subject && h('label', {}, 'My subject is', subject),
        h('label', {}, isFact ? 'The fact you found' : 'One line for your log',
          h('span', { class: 'small' }, isFact ? 'It goes into your treasure chest.' : 'Optional. What will you want to remember?'),
          note),
        h('button', { type: 'submit', class: 'primary wide' }, 'Write it in the log')),
      h('p', { class: 'center' }, h('button', { class: 'link', onclick: () => { ui.screen = null; render(); } }, 'Not finished yet'))
    ];
  }

  function farewellScreen() {
    return [
      h('div', { class: 'card center' },
        h('h1', {}, 'Logged!'),
        h('p', { class: 'reward' }, '+ ', coin(), money(ui.lastReward)),
        h('p', {}, 'That’s a real thing you did today.'),
        h('p', { class: 'soft' }, 'You can close the app now. Go enjoy your day.')),
      h('p', { class: 'center' }, h('button', { class: 'link', onclick: () => { ui.screen = null; render(); } }, 'Back to deck'))
    ];
  }

  /* ---------- map ---------- */

  const SPOTS = { piano: [92, 84], story: [262, 140], magic: [98, 232], workshop: [260, 306], sea: [96, 398], unknown: [258, 458] };

  const GLYPHS = {
    piano: '<rect x="-17" y="-11" width="34" height="22" rx="2" fill="#fffaf0" stroke="#2b2418" stroke-width="2"/><path d="M-8.5-11v22M0-11v22M8.5-11v22" stroke="#2b2418"/><path d="M-11-11h5v13h-5zM-2.5-11h5v13h-5zM6-11h5v13h-5z" fill="#2b2418"/>',
    story: '<path d="M0-9C-6-14-13-13-18-11v20c5-2 12-3 18 2 6-5 13-4 18-2v-20c-5-2-12-3-18 2z" fill="#fffaf0" stroke="#2b2418" stroke-width="2" stroke-linejoin="round"/><path d="M0-9v20" stroke="#2b2418" stroke-width="2"/>',
    magic: '<rect x="-12" y="-16" width="24" height="32" rx="3" fill="#fffaf0" stroke="#2b2418" stroke-width="2"/><path d="M0-9l7 9-7 9-7-9z" fill="#a33a27"/>',
    workshop: '<rect x="-12" y="-16" width="24" height="6" rx="2" fill="#a9763f" stroke="#2b2418" stroke-width="1.5"/><rect x="-12" y="10" width="24" height="6" rx="2" fill="#a9763f" stroke="#2b2418" stroke-width="1.5"/><rect x="-8" y="-10" width="16" height="20" fill="#a33a27"/><path d="M-8-5h16M-8 0h16M-8 5h16" stroke="#f4d2c4"/><path d="M8 4q12 0 9-14" fill="none" stroke="#a33a27" stroke-width="2"/>',
    sea: '<path d="M2-18v24H20zM-2-12v18h-13z" fill="#fffaf0" stroke="#2b2418" stroke-width="1.5" stroke-linejoin="round"/><path d="M-19 9h38l-7 8h-24z" fill="#a9763f" stroke="#2b2418" stroke-width="1.5" stroke-linejoin="round"/>',
    unknown: '<text x="0" y="12" text-anchor="middle" font-size="36" font-weight="bold" style="stroke:none">?</text>'
  };

  function mapSvg() {
    const route = ISLANDS.map((island, i) => `${i ? 'L' : 'M'}${SPOTS[island.id].join(' ')}`).join(' ');
    const waves = [[40, 160], [200, 60], [180, 220], [320, 220], [50, 320], [170, 370], [320, 390], [150, 490], [30, 480]]
      .map(([x, y]) => `<path d="M${x} ${y}q6-6 12 0t12 0" fill="none" stroke="#8fb9c0" stroke-width="2" stroke-linecap="round"/>`).join('');
    const islands = ISLANDS.map(island => {
      const [x, y] = SPOTS[island.id];
      const done = stepsDone(island);
      const fog = (1 - done / island.steps.length) * 0.75;
      return `<g class="island" data-island="${island.id}" tabindex="0" role="button" aria-label="${island.name}, ${done} of ${island.steps.length} steps">
        <g transform="translate(${x} ${y})">
          <path d="M-58 8C-62-18-30-38-4-34c22-10 58 4 56 28 12 20-14 38-38 34-24 12-70 0-72-20z" fill="#e8cf8e" stroke="#8c6a35" stroke-width="2"/>
          <path d="M-40 2c-2-20 20-30 36-26 18-8 42 4 40 20 6 16-14 24-30 20-18 10-46 0-46-14z" fill="#9dbb6c"/>
          ${GLYPHS[island.id]}
          <g fill="#f7f4ea" opacity="${fog.toFixed(2)}" pointer-events="none">
            <circle cx="-44" cy="-14" r="18"/><circle cx="-24" cy="-22" r="14"/><circle cx="40" cy="8" r="19"/><circle cx="22" cy="17" r="13"/>
          </g>
          <text y="48" text-anchor="middle" font-size="15" font-weight="bold">${island.name}</text>
          <text y="65" text-anchor="middle" font-size="13">${done === island.steps.length ? '★ treasure found' : `${done} of ${island.steps.length}`}</text>
        </g>
      </g>`;
    }).join('');
    return fromMarkup(`<svg class="map" viewBox="0 0 360 540" aria-label="Your sea map">
      <rect width="360" height="540" fill="#cfe3e4"/>${waves}
      <path d="${route}" fill="none" stroke="#8c6a35" stroke-width="2.5" stroke-dasharray="3 8" stroke-linecap="round"/>
      <g transform="translate(316 46)"><circle r="24" fill="#fdf7e8" stroke="#8c6a35" stroke-width="2"/><path d="M0-20l5 15 15 5-15 5-5 15-5-15-15-5 15-5z" fill="#1f5573"/><path d="M0-20l5 15H-5z" fill="#a33a27"/></g>
      ${islands}</svg>`);
  }

  function mapScreen() {
    if (ui.island) return islandScreen(ISLANDS.find(i => i.id === ui.island));
    const svg = mapSvg();
    svg.querySelectorAll('.island').forEach(g => {
      const open = () => { ui.island = g.dataset.island; render(); window.scrollTo(0, 0); };
      g.addEventListener('click', open);
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
    return [h('h1', {}, 'Your sea map'), h('p', { class: 'soft' }, 'Tap an island. The fog lifts as you go.'), svg];
  }

  function startFromMap(q) {
    if (state.current && state.current.status === 'sailing' && !confirm('You are already on a quest. Leave it for this one?')) return;
    setSail(q.id);
  }

  function islandScreen(island) {
    const next = nextStep(island);
    const steps = island.steps.map((q, i) => {
      const done = isDone(q);
      const current = q === next;
      const blocked = current && blockedBy(q);
      return h('div', { class: `card step ${done ? 'done' : current ? 'next' : 'locked'}` },
        h('div', { class: 'mark' }, done ? '✓' : q.treasure ? '★' : i + 1),
        h('div', {},
          h('h3', {}, fill(q.title)),
          h('p', { class: 'soft small' }, `${timeLabel(q.time)} · `, coin(), money(rewardFor(q))),
          blocked && h('p', { class: 'small' }, blocked),
          current && !blocked && [
            h('details', {}, h('summary', {}, 'How to do it'), howList(q)),
            h('div', { class: 'row' },
              h('button', { class: 'primary', onclick: () => startFromMap(q) }, 'Do this now'),
              q.kind !== 'choose' && !q.need && h('button', {
                onclick: () => {
                  if (!confirm(`Mark “${fill(q.title)}” as already done? No doubloons for past deeds.`)) return;
                  state.done[q.id] = 1;
                  state.skipped[q.id] = true;
                  if (state.current && state.current.id === q.id) state.current = null;
                  save();
                  render();
                }
              }, 'Already done'))
          ],
          done && state.skipped[q.id] && h('button', {
            class: 'link',
            onclick: () => { delete state.done[q.id]; delete state.skipped[q.id]; save(); render(); }
          }, 'Undo')));
    });
    return [
      h('button', { class: 'link', onclick: () => { ui.island = null; render(); } }, '‹ Back to the map'),
      h('h1', {}, island.name),
      h('p', { class: 'soft' }, `Treasure: ${island.treasure}`),
      h('div', { class: 'progress' }, h('span', { style: `width:${(100 * stepsDone(island)) / island.steps.length}%` })),
      steps,
      h('h2', {}, 'Any day'),
      island.repeats.map(q => h('div', { class: 'card' },
        h('h3', {}, fill(q.title)),
        h('p', { class: 'soft small' }, `${timeLabel(q.time)} · `, coin(), money(rewardFor(q))),
        h('details', {}, h('summary', {}, 'How to do it'), howList(q)),
        h('button', { class: 'wide', onclick: () => startFromMap(q) }, 'Do this now')))
    ];
  }

  /* ---------- log ---------- */

  function writeScreen(kind) {
    const isFact = kind === 'fact';
    const title = h('input', { type: 'text', maxlength: 160 });
    const topic = h('select', {}, TOPICS.concat('Something else').map(t => h('option', { value: t }, t)));
    topic.value = state.favourite || weeklyTopic();
    const note = h('textarea', { maxlength: 2000 });
    const close = () => { ui.screen = null; render(); };
    return [
      h('h1', {}, isFact ? 'New fact' : 'New story'),
      h('form', {
        onsubmit: e => {
          e.preventDefault();
          if (isFact) {
            if (!note.value.trim()) { note.focus(); return; }
            state.facts.unshift({ id: uid(), date: Date.now(), topic: topic.value, text: note.value.trim() });
          } else {
            if (!title.value.trim()) { title.focus(); return; }
            state.log.unshift({ id: uid(), date: Date.now(), islandId: '', title: title.value.trim(), note: note.value.trim(), reward: 0 });
          }
          save();
          close();
        }
      },
        isFact ? h('label', {}, 'Topic', topic) : h('label', {}, 'What happened?', title),
        h('label', {}, isFact ? 'The fact, in your own words' : 'The story (optional)', note),
        h('button', { type: 'submit', class: 'primary wide' }, 'Save')),
      h('p', { class: 'center' }, h('button', { class: 'link', onclick: close }, 'Cancel'))
    ];
  }

  function removeFrom(listName, id, what) {
    if (!confirm(`Delete this ${what}? It cannot be brought back.`)) return;
    state[listName] = state[listName].filter(x => x.id !== id);
    save();
    render();
  }

  function logScreen() {
    const stories = ui.logView === 'stories';
    const pick = (id, label) => h('button', {
      'aria-pressed': String(ui.logView === id),
      onclick: () => { ui.logView = id; render(); }
    }, label);

    let body;
    if (stories) {
      body = state.log.length
        ? state.log.map(e => {
          const island = ISLANDS.find(i => i.id === e.islandId);
          return h('article', { class: 'card entry' },
            h('p', { class: 'tag' }, `${niceDate(e.date)}${island ? ` · ${island.name}` : ''}`),
            h('h3', {}, e.title),
            e.note && h('p', {}, e.note),
            h('button', { class: 'link small', onclick: () => removeFrom('log', e.id, 'story') }, 'Delete'));
        })
        : h('p', { class: 'soft' }, 'No stories yet. Your first quest will write one.');
    } else if (state.facts.length) {
      // Bring back an older fact each day so it stays in your head.
      const day = Math.floor(Date.now() / 86400000);
      const recall = state.facts[(day + ui.factOffset) % state.facts.length];
      body = [
        h('div', { class: 'card' },
          h('p', { class: 'tag' }, 'Remember this one?'),
          h('details', {}, h('summary', {}, `Something about: ${recall.topic}`), h('p', {}, recall.text)),
          state.facts.length > 1 && h('button', { class: 'link', onclick: () => { ui.factOffset++; render(); } }, 'Another one')),
        state.facts.map(f => h('article', { class: 'card entry' },
          h('p', { class: 'tag' }, f.topic),
          h('p', {}, f.text),
          h('button', { class: 'link small', onclick: () => removeFrom('facts', f.id, 'fact') }, 'Delete')))
      ];
    } else {
      body = h('p', { class: 'soft' }, 'Your chest is empty. Unknown Island will help you fill it.');
    }

    return [
      h('h1', {}, 'Captain’s log'),
      h('div', { class: 'choices' }, pick('stories', 'Stories'), pick('facts', 'Treasure chest')),
      h('button', { class: 'wide', onclick: () => { ui.screen = stories ? 'story' : 'fact'; render(); } },
        stories ? '+ Write a story' : '+ Add a fact'),
      h('p', {}),
      body
    ];
  }

  /* ---------- poster, photo and backup ---------- */

  function setPhoto(file) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 700 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const before = state.profile.photo;
      state.profile.photo = canvas.toDataURL('image/jpeg', 0.8);
      if (!save()) state.profile.photo = before;
      render();
    };
    img.onerror = () => { URL.revokeObjectURL(url); alert('That picture could not be opened.'); };
    img.src = url;
  }

  async function exportBackup() {
    const name = `set-sail-backup-${today()}.json`;
    const file = new File([JSON.stringify(state)], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    const a = h('a', { href: URL.createObjectURL(file), download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }

  async function importBackup(file) {
    let data;
    try { data = clean(JSON.parse(await file.text())); } catch (e) { data = null; }
    if (!data || !data.profile) { alert('That file is not a Set Sail backup.'); return; }
    if (!confirm('Replace everything on this device with the backup?')) return;
    state = data;
    save();
    render();
  }

  function editScreen() {
    const p = state.profile;
    const field = (value, max) => { const el = h('input', { type: 'text', maxlength: max }); el.value = value; return el; };
    const name = field(p.name, 40), dream = field(p.dream, 160), book = field(p.book, 80), song = field(p.song, 80);
    const close = () => { ui.screen = null; render(); };
    return [
      h('h1', {}, 'Your details'),
      h('form', {
        onsubmit: e => {
          e.preventDefault();
          Object.assign(p, {
            name: name.value.trim() || p.name, dream: dream.value.trim() || DEFAULT_DREAM,
            book: book.value.trim(), song: song.value.trim()
          });
          save();
          close();
        }
      },
        h('label', {}, 'Captain name', name),
        h('label', {}, 'Your great dream', dream),
        h('label', {}, 'What you are reading', book),
        h('label', {}, 'Your showstopper song', song),
        h('button', { type: 'submit', class: 'primary wide' }, 'Save')),
      h('p', { class: 'center' }, h('button', { class: 'link', onclick: close }, 'Cancel'))
    ];
  }

  function posterScreen() {
    const p = state.profile;
    const portrait = p.photo
      ? h('img', { class: 'portrait', src: p.photo, alt: 'Your portrait' })
      : fromMarkup('<svg class="portrait" viewBox="0 0 200 150" aria-label="Captain silhouette"><g fill="#6e5430"><circle cx="100" cy="78" r="30"/><path d="M45 150c4-32 28-44 55-44s51 12 55 44z"/><path d="M48 62c18-6 26-38 52-38s34 32 52 38c-30 8-74 8-104 0z"/></g><circle cx="100" cy="45" r="7" fill="#e2c98f"/></svg>');
    const photoInput = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: e => e.target.files[0] && setPhoto(e.target.files[0]) });
    const backupInput = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: e => e.target.files[0] && importBackup(e.target.files[0]) });
    const quests = Object.entries(state.done).reduce((sum, [id, n]) => sum + (state.skipped[id] ? 0 : n), 0);
    const standalone = window.navigator.standalone || window.matchMedia('(display-mode: standalone)').matches;

    return [
      h('div', { class: 'poster' },
        h('p', { class: 'wanted' }, 'WANTED'),
        portrait,
        h('p', { class: 'name' }, p.name),
        h('p', {}, 'Adventurer at large'),
        h('p', { class: 'bounty' }, coin(), money(state.bounty)),
        h('p', { class: 'dream' }, `“${p.dream}”`)),
      h('p', { class: 'center soft' }, `${quests} ${quests === 1 ? 'quest' : 'quests'} completed`),
      h('div', { class: 'row' },
        h('button', { onclick: () => photoInput.click() }, p.photo ? 'Change photo' : 'Add photo'),
        h('button', { onclick: () => { ui.screen = 'edit'; render(); } }, 'Edit details')),
      h('div', { class: 'card', style: 'margin-top:14px' },
        h('h3', {}, 'Keep your log safe'),
        h('p', { class: 'small soft' }, 'Everything lives only on this device. Save a backup now and then (to Files or iCloud).'),
        h('div', { class: 'row' },
          h('button', { onclick: exportBackup }, 'Save backup'),
          h('button', { onclick: () => backupInput.click() }, 'Restore'))),
      !standalone && h('p', { class: 'small soft center' }, 'On iPhone: open this in Safari, tap Share, then “Add to Home Screen”. Do this before you start your log.'),
      photoInput, backupInput
    ];
  }

  /* ---------- drawing the app ---------- */

  function questTab() {
    if (state.current && state.current.status === 'offered' && state.current.day !== today()) state.current = null;
    if (!state.current) return askScreen();
    return state.current.status === 'sailing' ? sailingScreen() : offeredScreen();
  }

  const SCREENS = {
    welcome, report: reportScreen, farewell: farewellScreen, edit: editScreen,
    story: () => writeScreen('story'), fact: () => writeScreen('fact')
  };
  const TABS = { quest: questTab, map: mapScreen, log: logScreen, poster: posterScreen };

  let lastPage = '';

  function render() {
    if (ui.screen === 'report' && !state.current) ui.screen = null;
    const build = !state.profile ? onboarding : SCREENS[ui.screen] || TABS[ui.tab];
    view.replaceChildren(...[build()].flat(Infinity).filter(Boolean));

    const sailing = Boolean(state.profile && !ui.screen && ui.tab === 'quest' && state.current && state.current.status === 'sailing');
    document.body.classList.toggle('sailing', sailing);
    tabs.hidden = !state.profile || sailing || Boolean(ui.screen);
    tabs.querySelectorAll('button').forEach(b => {
      if (b.dataset.tab === ui.tab) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });

    const page = `${ui.tab}/${ui.screen}/${ui.island}/${state.current && state.current.status}`;
    if (page !== lastPage) window.scrollTo(0, 0);
    lastPage = page;
  }

  function go(tab) {
    ui.tab = tab;
    ui.screen = null;
    ui.island = null;
    render();
  }

  tabs.addEventListener('click', e => {
    const button = e.target.closest('button[data-tab]');
    if (button) go(button.dataset.tab);
  });

  render();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  // Ask the browser not to clear the log when space runs low.
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
})();
