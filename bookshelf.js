/* A bookshelf you scroll through: each book you have read steps off the shelf, turns to show its
   cover, and a card slides up beside it; then it goes back and the next one comes out. */
const Bookshelf = (() => {
  'use strict';

  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const smooth = v => { const t = clamp(v); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const roll = seed => { const n = Math.sin(seed * 91.7 + 3.1) * 43758.5453; return n - Math.floor(n); };

  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (k === 'class') node.className = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else if (v !== false && v !== null && v !== undefined) node.setAttribute(k, v);
    });
    children.flat(Infinity).filter(c => c !== null && c !== undefined && c !== false).forEach(c => node.append(c.nodeType ? c : String(c)));
    return node;
  }

  // Old books that fill the rest of the shelf. They have gold bands and no names.
  const ANTIQUE = ['#c9b083', '#ded0b2', '#8b6a4a', '#5d3b2a', '#3f5b4b', '#6e3029', '#ae936a', '#d5c6a8', '#4a4f63', '#7b5b73'];
  function filler(seed, height) {
    const colour = ANTIQUE[Math.floor(roll(seed) * ANTIQUE.length)];
    const width = Math.round(17 + roll(seed + 1) * 21);
    const tall = Math.round(height * (0.82 + roll(seed + 2) * 0.42));
    const label = roll(seed + 3) > 0.68;
    return { width, node: el('i', { class: `bs-old${label ? ' label' : ''}`, style: `width:${width}px;height:${tall}px;--c:${colour}`, 'aria-hidden': 'true' }) };
  }

  /* books: [{ id, title, author, number, cover, pages, stars, line, lineColour, kind }]
     opts:  { title, subtitle, paint(element, book), open(id), onScroll(y), y } */
  function mount(holder, books, opts) {
    const width = holder.clientWidth || 390;
    const height = window.innerHeight || 760;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = Math.round(height * 0.95);
    const plankTop = Math.round(height * 0.75);
    const plankStart = Math.round(height * 0.89); // lower while the title is up, rising as you begin
    const bookHeight = Math.round(clamp(Math.min(width * 0.76, height * 0.4), 220, 320));
    const coverHeight = Math.min(height * 0.56, width * 0.74 * 1.5); // when it is out
    const coverMiddle = height * 0.085 + coverHeight / 2;

    /* ---- the shelf ---- */
    const row = el('div', { class: 'bs-row', style: `height:${plankTop}px` });
    let x = 0;
    const put = (node, w) => {
      node.style.left = `${x}px`;
      row.append(node);
      x += w + 2;
    };
    const fill = (from, atLeast) => {
      const start = x;
      let n = from;
      while (x - start < atLeast) { const old = filler(n, bookHeight); put(old.node, old.width); n += 7; }
    };
    fill(11, width * 0.62);
    x += 8;
    const slots = books.map((book, i) => {
      const thick = Math.round(36 + Math.min(900, book.pages || 320) / 900 * 22);
      const tall = bookHeight + Math.round(roll(i + 40) * 20 - 6);
      const cover = Math.round(tall * 2 / 3);
      const spine = el('button', { type: 'button', class: 'bs-face bs-spine spine', 'aria-label': `${book.title}, ${book.author}`, onclick: () => goTo(i) },
        el('span', { class: 'bs-art', style: book.cover ? `background-image:url("${book.cover}")` : '' }),
        el('span', { class: 'bs-author' }, book.author),
        el('span', { class: `bs-title${book.title.length > 18 ? ' long' : ''}` }, book.title),
        el('span', { class: 'bs-number' }, book.number));
      const front = el('button', { type: 'button', class: 'bs-face bs-front', tabindex: '-1', 'aria-hidden': 'true', style: `left:${thick}px;width:${cover}px`, onclick: () => opts.open(book.id) },
        book.cover ? el('img', { src: book.cover, alt: '' }) : el('span', {}, el('b', {}, book.title), el('small', {}, book.author)));
      // spine and cover turn separately about the edge they share: a true 3D box is flattened by some browsers
      const node = el('div', { class: 'bs-book', style: `width:${thick}px;height:${tall}px;transform-origin:${thick}px 50%` }, spine, front);
      opts.paint(node, book);
      const at = x;
      put(node, thick);
      return { book, node, spine, front, at, thick, tall, cover };
    });
    x += 8;
    fill(211, width * 0.7);

    // the shelf slides so that the book about to come out stands in the middle
    const middleOf = slot => width / 2 - (slot.at + slot.thick / 2);
    const rest = slots.length ? width / 2 - (slots[0].at + slots[slots.length - 1].at + slots[slots.length - 1].thick) / 2 : (width - x) / 2;

    /* ---- the words ---- */
    const intro = el('div', { class: 'bs-intro', style: `height:${plankStart - bookHeight - 28}px` },
      el('h1', {}, opts.title),
      el('p', {}, opts.subtitle),
      books.length > 0 && el('p', { class: 'bs-hint' }, 'Scroll to take a book off the shelf'));
    const card = el('article', { class: 'bs-card', 'aria-live': 'polite' });
    let shown = -1;
    function write(i) {
      const b = books[i];
      card.replaceChildren(
        el('p', { class: 'bs-kicker' }, [`Book ${i + 1} of ${books.length}`, b.kind].filter(Boolean).join(' · ')),
        el('h2', {}, b.title),
        el('p', { class: 'bs-by' }, b.author),
        b.line && el('p', { class: 'bs-line', style: `--postit:${b.lineColour || '#cbb894'}` }, b.line),
        el('div', { class: 'bs-actions' },
          el('button', { type: 'button', class: 'bs-open', onclick: () => opts.open(b.id) }, 'Open book'),
          el('span', { class: 'bs-stars' }, b.stars)));
      shown = i;
    }

    const plank = el('div', { class: 'bs-plank', style: `top:${plankTop}px` });
    const under = el('div', { class: 'bs-under', style: `top:${plankTop + 34}px` });
    const stage = el('div', { class: 'bs-stage', style: `height:${height}px` }, intro, row, plank, under, card);
    const snaps = slots.map((s, i) => el('i', { class: 'bs-snap', style: `top:${Math.round(step * (i + 0.56))}px`, 'aria-hidden': 'true' }));
    holder.append(stage, ...snaps, el('i', { class: 'bs-snap', style: 'top:0', 'aria-hidden': 'true' }));
    holder.style.height = `${height + step * slots.length}px`;

    /* ---- the movement ---- */
    const top = () => holder.getBoundingClientRect().top + window.scrollY;

    function draw() {
      const p = clamp((window.scrollY - top()) / step, 0, slots.length);
      const i = Math.min(slots.length - 1, Math.floor(p));
      const t = p - i;
      const last = i === slots.length - 1;
      let lift = 0;
      let turn = 0;
      if (slots.length) {
        lift = smooth(t / 0.14) * (last ? 1 : 1 - smooth((t - 0.9) / 0.1));
        turn = smooth((t - 0.12) / 0.3) * (last ? 1 : 1 - smooth((t - 0.74) / 0.18));
        if (still) { turn = t > 0.2 && (last || t < 0.85) ? 1 : 0; lift = turn; }
      }
      // the shelf: centred on the whole set at first, then on each book in turn
      let pan = rest;
      if (slots.length) {
        const here = middleOf(slots[i]);
        const from = i === 0 ? lerp(rest, here, smooth(p / 0.12)) : here;
        pan = !last && t > 0.86 ? lerp(here, middleOf(slots[i + 1]), smooth((t - 0.86) / 0.14)) : from;
      }
      const low = (plankStart - plankTop) * (1 - smooth(p / 0.12));
      row.style.transform = `translate(${pan.toFixed(1)}px, ${low.toFixed(1)}px)`;
      plank.style.transform = under.style.transform = `translateY(${low.toFixed(1)}px)`;

      slots.forEach((slot, j) => {
        const active = j === i && (lift > 0.001 || turn > 0.001);
        slot.node.classList.toggle('out', active && turn > 0.5);
        slot.front.style.visibility = active && turn > 0.02 ? 'visible' : 'hidden';
        slot.node.style.zIndex = active ? '5' : '1';
        if (!active) { slot.node.style.transform = slot.spine.style.transform = slot.front.style.transform = ''; return; }
        const size = coverHeight / slot.tall;
        const scale = lerp(1, size, turn);
        const dx = turn * (width / 2 - size * slot.cover / 2 - (slot.at + pan + slot.thick));
        const dy = lerp(-34 * lift, coverMiddle - (plankTop + low - slot.tall / 2), turn);
        slot.node.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${scale.toFixed(3)})`;
        slot.spine.style.transform = `perspective(1100px) rotateY(${(-90 * turn).toFixed(1)}deg)`;
        slot.front.style.transform = `perspective(1100px) rotateY(${(90 - 90 * turn).toFixed(1)}deg)`;
      });

      const up = smooth((turn - 0.55) / 0.45);
      if (up > 0 && shown !== i) write(i);
      card.style.opacity = up.toFixed(2);
      card.style.transform = `translateY(${((1 - up) * 70).toFixed(0)}px)`;
      card.style.visibility = up > 0.02 ? 'visible' : 'hidden';
      intro.style.opacity = (1 - smooth(p / 0.14)).toFixed(2);
    }

    function goTo(i) {
      const y = top() + step * (i + 0.56);
      // pressing the book that is already out opens it
      if (Math.abs(window.scrollY - y) < step * 0.12) { opts.open(books[i].id); return; }
      window.scrollTo({ top: y, behavior: still ? 'auto' : 'smooth' });
    }

    let waiting = false;
    const scrolled = () => {
      if (!holder.isConnected) { window.removeEventListener('scroll', scrolled); return; }
      opts.onScroll(window.scrollY);
      if (waiting) return;
      waiting = true;
      requestAnimationFrame(() => { waiting = false; if (holder.isConnected) draw(); });
    };
    window.addEventListener('scroll', scrolled, { passive: true });
    // come back to where you were
    requestAnimationFrame(() => { if (opts.y) window.scrollTo(0, opts.y); draw(); });
    draw();
  }

  return { mount };
})();
