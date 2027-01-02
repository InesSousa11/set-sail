/* Your journal is kept in localStorage, your videos and photos in IndexedDB.
   Nothing is sent anywhere. */
const Store = (() => {
  'use strict';

  const KEY = 'setsail.v2';
  const OLD_KEY = 'setsail.v1';
  const DEFAULT_DREAM = 'Become the greatest version of myself';
  const PER_MINUTE = 100000; // doubloons

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  const blank = () => ({
    v: 2, profile: null, mine: null, custom: [], home: { order: [], icons: {}, names: {} }, kitchen: { recipes: [], favs: {}, list: {}, got: {}, done: {}, sent: {} }, items: [], dreams: {}, paused: {}, done: {}, skipped: {}, practice: null, ticks: {}, tasks: [], moments: [], keys: {}, postits: [], corner: { by: 'author', decor: {} },
    sessions: [], facts: [], books: [], passages: [], log: [], marked: {}, goals: { pages: 0, books: 0 }, reading: null, bounty: 0, mood: 'bored', page: 0, active: null, news: false
  });

  const text = (v, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '');
  const isObj = v => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
  // a book title as a plain name, so a colour key finds its book however the title is typed
  const slug = v => String(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  const safeKey = k => /^[\w-]{1,60}$/.test(k) && k !== '__proto__';
  const list = v => (Array.isArray(v) ? v.filter(isObj) : []);

  function pick(source, convert) {
    const out = {};
    if (isObj(source)) {
      Object.keys(source).filter(safeKey).forEach(k => {
        const v = convert(source[k]);
        if (v) out[k] = v;
      });
    }
    return out;
  }

  // Accepts only the shapes the app knows, so a damaged or edited backup cannot break it.
  function clean(raw) {
    const data = blank();
    if (!isObj(raw)) return data;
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
    data.custom = list(raw.custom)
      .filter(c => /^c_[a-z0-9]{1,30}$/.test(c.id) && text(c.name, 40))
      .map(c => ({
        id: c.id, name: text(c.name, 40), dream: text(c.dream, 160),
        art: ARTS.includes(c.art) ? c.art : 'summit',
        // a picture: only ever drawn as an image, so nothing in it can run
        icon: isObj(c.icon) && text(c.icon.b, 1) && c.icon.b.length < 60000 && Number(c.icon.s) > 0
          ? { c: text(c.icon.c, 16), b: c.icon.b, s: Number(c.icon.s) } : null,
        spot: Number.isInteger(c.spot) ? c.spot : -1,
        ...(c.own ? { own: true } : {}), // you chose its picture yourself
        sea: ['mind', 'creativity', 'hands', 'movement', 'line'].includes(c.sea) ? c.sea : 'line',
        steps: (Array.isArray(c.steps) ? c.steps : []).map(s => text(s, 80)).filter(Boolean).slice(0, 30)
      }));
    // the home screen as you arranged it
    const home = isObj(raw.home) ? raw.home : {};
    data.home = {
      order: (Array.isArray(home.order) ? home.order : []).map(id => text(id, 60)).filter(safeKey).slice(0, 80),
      icons: pick(home.icons, Boolean), // widgets you turned into icons
      names: pick(home.names, v => text(v, 20).trim())
    };
    // the Cooking app: recipes of your own, favourites, the shopping list and what you have ticked
    const kitchen = isObj(raw.kitchen) ? raw.kitchen : {};
    const lines = (v, most, long) => (Array.isArray(v) ? v : []).map(s => text(s, long).trim()).filter(Boolean).slice(0, most);
    data.kitchen = {
      recipes: list(kitchen.recipes).filter(r => safeKey(text(r.id, 40)) && text(r.name, 80)).map(r => ({
        id: text(r.id, 40), name: text(r.name, 80),
        cat: ['breakfast', 'lunch', 'dinner', 'snack', 'smoothies', 'dessert'].includes(r.cat) ? r.cat : 'dinner',
        occasion: ['newyear', 'birthday', 'sunday', 'friends'].includes(r.occasion) ? r.occasion : '',
        photo: typeof r.photo === 'string' && r.photo.startsWith('data:image/') ? r.photo : '',
        ingredients: lines(r.ingredients, 60, 120), steps: lines(r.steps, 40, 600), added: Number(r.added) || Date.now()
      })),
      favs: pick(kitchen.favs, Boolean),
      list: pick(kitchen.list, Boolean),
      got: pick(kitchen.got, Boolean),
      done: pick(kitchen.done, Boolean),
      sent: pick(kitchen.sent, Boolean)
    };
    data.dreams = pick(raw.dreams, v => text(v, 160));
    data.paused = pick(raw.paused, Boolean);
    data.done = pick(raw.done, v => (Number(v) > 0 ? Number(v) : 0));
    data.skipped = pick(raw.skipped, Boolean);
    // steps ticked on the way to a big aim, tasks of your own, and adventures
    data.ticks = pick(raw.ticks, v => (Number(v) > 0 ? Number(v) : 0));
    data.tasks = list(raw.tasks).filter(t => text(t.name, 100) && safeKey(text(t.voyage, 40))).map(t => ({
      id: safeKey(text(t.id, 60)) ? text(t.id, 60) : uid(), voyage: text(t.voyage, 40), name: text(t.name, 100),
      added: Number(t.added) || Date.now(), done: Number(t.done) || 0
    }));
    data.moments = list(raw.moments).filter(m => text(m.title, 80)).map(m => ({
      id: safeKey(text(m.id, 40)) ? text(m.id, 40) : uid(), goalId: text(m.goalId, 40), badge: text(m.badge, 40), title: text(m.title, 80),
      where: text(m.where, 80), who: text(m.who, 80), felt: text(m.felt), date: Number(m.date) || Date.now()
    }));
    // Which ready-made goals are yours. Null until you have been asked.
    data.mine = Array.isArray(raw.mine) ? raw.mine.filter(id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(KIT, id)) : null;
    data.items = list(raw.items).filter(i => text(i.name, 80) && safeKey(text(i.goalId, 40))).map(i => ({
      id: safeKey(text(i.id, 60)) ? text(i.id, 60) : uid(), goalId: text(i.goalId, 40), name: text(i.name, 80),
      from: text(i.from, 500), note: text(i.note), status: ['someday', 'doing', 'done'].includes(i.status) ? i.status : 'doing',
      added: Number(i.added) || Date.now(), done: Number(i.done) || 0
    }));
    // Steps you wrote for your own goals are now things on their boards.
    data.custom.forEach(c => {
      c.steps.forEach((name, n) => {
        const id = `${c.id}-s${n}`;
        if (!data.items.some(i => i.id === id)) {
          data.items.push({ id, goalId: c.id, name, from: '', note: '', status: data.done[id] ? 'done' : 'someday', added: Date.now(), done: 0 });
        }
      });
      c.steps = [];
    });
    if (isObj(raw.practice) && text(raw.practice.goalId, 40)) {
      data.practice = { goalId: text(raw.practice.goalId, 40), itemId: text(raw.practice.itemId, 60), start: Number(raw.practice.start) || Date.now() };
    }
    data.sessions = list(raw.sessions).map(s => ({
      id: text(s.id, 40) || uid(), date: Number(s.date) || Date.now(), goalId: text(s.goalId, 40),
      questId: text(s.questId, 60), title: text(s.title, 160), story: text(s.story, 240),
      minutes: Math.max(0, Number(s.minutes) || 0), note: text(s.note), feeling: text(s.feeling, 20), ...(s.bookId ? { bookId: text(s.bookId, 40) } : {}), ...(s.itemId ? { itemId: text(s.itemId, 60) } : {})
    }));
    data.facts = list(raw.facts).filter(f => text(f.text)).map(f => ({
      id: text(f.id, 40) || uid(), date: Number(f.date) || Date.now(), topic: text(f.topic, 60), text: text(f.text)
    }));
    data.books = list(raw.books).filter(b => text(b.title, 120)).map(b => ({
      id: safeKey(text(b.id, 40)) ? text(b.id, 40) : uid(), title: text(b.title, 120), author: text(b.author, 80),
      status: ['want', 'reading', 'read'].includes(b.status) ? b.status : 'want',
      page: Math.max(0, Number(b.page) || 0), pages: Math.max(0, Number(b.pages) || 0),
      by: /^\d{4}-\d{2}-\d{2}$/.test(b.by) ? b.by : '', borrowed: Boolean(b.borrowed), returned: Boolean(b.returned),
      thoughts: text(b.thoughts), cover: typeof b.cover === 'string' && b.cover.startsWith('data:image/') ? b.cover : '', whole: Boolean(b.whole),
      added: Number(b.added) || Date.now(), ...(Number(b.started) ? { started: Number(b.started) } : {}), finished: Number(b.finished) || 0, tried: Boolean(b.tried),
      genre: Object.prototype.hasOwnProperty.call(GENRES, b.genre) ? b.genre : '', genreTried: Boolean(b.genreTried),
      rating: [-1, 1, 2, 3, 4, 5].includes(b.rating) ? b.rating : 0 // -1 is "hated it"
    }));
    data.passages = list(raw.passages).filter(p => text(p.text)).map(p => ({
      id: text(p.id, 40) || uid(), bookId: text(p.bookId, 40), text: text(p.text, 3000),
      page: Math.max(0, Number(p.page) || 0), date: Number(p.date) || Date.now(),
      colour: Object.prototype.hasOwnProperty.call(POSTITS, p.colour) ? p.colour : ''
    }));
    // pages read, day by day, and days you marked as read yourself
    // (0 pages means "I read this that day")
    data.log = list(raw.log).filter(e => text(e.bookId, 40) && Number.isFinite(e.pages)).slice(-4000)
      .map(e => ({ date: Number(e.date) || Date.now(), bookId: text(e.bookId, 40), pages: Math.round(e.pages) }));
    data.marked = pick(raw.marked, v => (v ? 1 : 0));
    if (isObj(raw.goals)) data.goals = { pages: Math.min(2000, Math.max(0, Math.round(Number(raw.goals.pages) || 0))), books: Math.min(1000, Math.max(0, Math.round(Number(raw.goals.books) || 0))) };
    // how your corner is arranged and the little things you put on its shelves
    if (isObj(raw.corner)) data.corner = { by: raw.corner.by === 'stars' ? 'stars' : 'author', decor: pick(raw.corner.decor, v => text(v, 20)) };
    // what each post-it colour means: your usual set, and the books that have their own
    const meanings = v => list(v).filter(k => Object.prototype.hasOwnProperty.call(POSTITS, k.c) && text(k.name, 40))
      .map(k => ({ c: k.c, name: text(k.name, 40), look: text(k.look, 160) })).slice(0, 7);
    data.postits = meanings(raw.postits);
    data.keys = pick(raw.keys, v => {
      const key = meanings(v);
      // a book that was only given the built-in meanings follows your usual ones
      const builtIn = key.length === DEFAULT_KEY.length && key.every(k => DEFAULT_KEY.some(([c, name, look]) => k.c === c && k.name === name && k.look === look));
      return key.length && !builtIn ? key : null;
    });
    if (isObj(raw.reading) && text(raw.reading.bookId, 40)) {
      data.reading = { bookId: text(raw.reading.bookId, 40), start: Number(raw.reading.start) || Date.now() };
    }
    data.bounty = Math.max(0, Number(raw.bounty) || 0);
    if (MOODS.includes(raw.mood)) data.mood = raw.mood;
    data.page = Math.max(0, Number(raw.page) || 0);
    if (isObj(raw.active) && text(raw.active.questId, 60)) {
      data.active = { questId: text(raw.active.questId, 60), move: Math.max(0, Number(raw.active.move) || 0) };
    }
    data.news = Boolean(raw.news);
    return data;
  }

  // The first version of the app: carry its log over to the new one.
  function fromV1(old) {
    if (!isObj(old)) return null;
    const goals = { piano: 'piano', story: 'reading', magic: 'magic', workshop: 'sewing', sea: 'explore', unknown: 'curiosity' };
    const minutes = reward => (!reward ? 0 : reward >= 20000000 ? 180 : reward === 10000000 ? 180 : reward >= 3000000 ? 60 : 15);
    return {
      profile: old.profile,
      done: old.done,
      skipped: old.skipped,
      facts: old.facts,
      bounty: old.bounty,
      sessions: list(old.log).map(e => ({
        id: e.id, date: e.date, goalId: goals[e.islandId] || '', title: e.title, story: e.title,
        note: e.note, minutes: minutes(Number(e.reward))
      })),
      news: true
    };
  }

  const read = key => {
    try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
  };

  function load() {
    const current = read(KEY);
    if (current) return clean(current);
    try {
      // Keep anything unreadable instead of writing over it.
      const raw = localStorage.getItem(KEY);
      if (raw) localStorage.setItem(KEY + '.broken', raw);
    } catch (e) { /* storage blocked */ }
    const old = fromV1(read(OLD_KEY));
    return old ? clean(old) : blank();
  }

  // Reads a backup file made by either version.
  function fromBackup(raw) {
    const data = clean(raw && raw.v === 2 ? raw : fromV1(raw));
    return data.profile ? data : null;
  }

  /* ---------- videos and photos ---------- */

  let opening = null;

  function open() {
    opening = opening || new Promise((resolve, reject) => {
      const request = indexedDB.open('setsail', 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('meta', { keyPath: 'id' });
        request.result.createObjectStore('files');
      };
      request.onsuccess = () => {
        request.result.onclose = () => { opening = null; };
        resolve(request.result);
      };
      request.onerror = () => { opening = null; reject(request.error); };
    });
    return opening;
  }

  function run(stores, mode, work) {
    return open().then(db => new Promise((resolve, reject) => {
      const tx = db.transaction(stores, mode);
      const request = work(tx);
      const fail = () => {
        const error = tx.error || (request && request.error);
        try { tx.abort(); } catch (e) { /* already closed */ }
        reject(error);
      };
      tx.oncomplete = () => resolve(request && request.result);
      tx.onerror = tx.onabort = fail;
    }));
  }

  const putFile = (id, value) => run(['files'], 'readwrite', tx => tx.objectStore('files').put(value, id));

  const media = {
    async all() {
      const metas = await run(['meta'], 'readonly', tx => tx.objectStore('meta').getAll());
      return (metas || []).sort((a, b) => a.date - b.date);
    },
    // The file first, then its details, so a memory is never listed without its file.
    async add(meta, file) {
      try {
        await putFile(meta.id, file);
      } catch (e) {
        if (e && e.name === 'QuotaExceededError') throw e;
        // Some browsers cannot store the picked file itself, so store its bytes.
        await putFile(meta.id, { buffer: await file.arrayBuffer(), type: file.type });
      }
      await run(['meta'], 'readwrite', tx => tx.objectStore('meta').put(meta));
    },
    async file(id) {
      const value = await run(['files'], 'readonly', tx => tx.objectStore('files').get(id));
      if (!value) return null;
      // Not a property test: every Blob has methods such as bytes() and arrayBuffer().
      return value instanceof Blob ? value : new Blob([value.buffer], { type: value.type });
    },
    remove(id) {
      return run(['meta', 'files'], 'readwrite', tx => {
        tx.objectStore('meta').delete(id);
        tx.objectStore('files').delete(id);
      });
    }
  };

  return { KEY, DEFAULT_DREAM, PER_MINUTE, uid, slug, load, fromBackup, media };
})();
