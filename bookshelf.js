/* Your books, face out on their shelves. Press one: it comes off the shelf towards you and its
   card slides up. Press beside it and it goes back to its place. */
const Bookshelf = (() => {
  'use strict';

  const PER_SHELF = 3;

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

  // The front of a book: its cover, or its name on a plain one.
  const front = book => el('span', { class: 'bs-cover', style: `--c:${book.colour}` },
    book.cover ? el('img', { src: book.cover, alt: '' })
      : el('span', { class: 'bs-blank' }, el('b', {}, book.title), el('small', {}, book.author)));

  /* opts: { holder, books: [{ id, title, author, cover, colour, share, stars, line, lineColour, progress() }],
             out: the book already off the shelf, onOut(id), open(id), onScroll(y), y } */
  function mount(opts) {
    const { holder, books } = opts;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const places = new Map();
    let held = null; // the book that is off the shelf

    for (let i = 0; i < Math.max(1, books.length); i += PER_SHELF) {
      const row = books.slice(i, i + PER_SHELF);
      const standing = row.map(book => {
        const button = el('button', { type: 'button', class: 'shelf-book', 'aria-label': `${book.title}, ${book.author}`, onclick: () => takeOut(book, !still) }, front(book));
        places.set(book.id, button);
        return el('div', { class: 'bs-place' }, button);
      });
      holder.append(el('div', { class: 'bs-row' }, standing), el('div', { class: 'bs-plank', 'aria-hidden': 'true' }));
      // how far along you are, under each book being read
      if (row.some(b => b.share !== null)) {
        holder.append(el('div', { class: 'bs-marks', 'aria-hidden': 'true' },
          row.map(b => (b.share === null ? el('span') : el('div', { class: 'progress' }, el('span', { style: `width:${Math.round(b.share * 100)}%` }))))));
      }
    }

    // where the big book has to be drawn to sit exactly over its place on the shelf
    function over(big, place) {
      const a = place.getBoundingClientRect();
      const b = big.getBoundingClientRect();
      return { x: a.left + a.width / 2 - (b.left + b.width / 2), y: a.top + a.height / 2 - (b.top + b.height / 2), size: a.width / b.width };
    }
    const pose = (x, y, size, turn) => `translate(${x}px, ${y}px) scale(${size}) perspective(900px) rotateY(${turn}deg)`;

    function takeOut(book, animate) {
      if (held && !held.leaving) return;
      if (held) finish(); // the last one was still on its way back
      const place = places.get(book.id);
      const big = el('button', { type: 'button', class: 'bs-big', 'aria-label': `Open ${book.title}`, onclick: () => leaveFor(book) }, front(book));
      const card = el('article', { class: 'bs-card' },
        el('h3', {}, book.title),
        el('p', { class: 'bs-by' }, book.author),
        book.progress ? book.progress() : null,
        book.line ? el('p', { class: 'bs-line', style: `--postit:${book.lineColour || '#eaded7'}` }, book.line) : null,
        el('div', { class: 'bs-actions' },
          el('button', { type: 'button', class: 'bs-open', onclick: () => leaveFor(book) }, 'Open book'),
          book.stars ? el('span', { class: 'bs-stars' }, book.stars) : null));
      const veil = el('div', { class: 'bs-veil', onclick: putBack });
      const stage = el('div', { class: 'bs-stage', onclick: e => { if (e.target === stage) putBack(); } }, big);
      const layer = el('div', { class: 'bs-out', role: 'dialog', 'aria-label': book.title }, veil,
        el('button', { type: 'button', class: 'round bs-close', 'aria-label': 'Put it back', onclick: putBack }, '✕'),
        stage, card);
      const keep = e => e.preventDefault(); // the shelf behind stays where it is
      layer.addEventListener('touchmove', keep, { passive: false });
      layer.addEventListener('wheel', keep, { passive: false });
      holder.append(layer);

      // as big as the room allows, in the picture's own shape
      const picture = place.querySelector('img');
      const size = () => {
        const shape = picture && picture.naturalWidth ? picture.naturalWidth / picture.naturalHeight : 2 / 3;
        const room = stage.getBoundingClientRect();
        const tall = Math.max(120, Math.min(room.height, 340, room.width * 0.75 / shape));
        big.style.width = `${Math.round(tall * shape)}px`;
        big.style.height = `${Math.round(tall)}px`;
      };
      size();
      if (picture && !picture.naturalWidth) picture.addEventListener('load', size, { once: true });

      held = { place, layer, big, card, veil, leaving: false };
      opts.onOut(book.id);
      if (animate) {
        const from = over(big, place);
        big.animate([
          { transform: pose(from.x, from.y, from.size, 0) },
          { transform: pose(from.x * 0.4, from.y * 0.4, (from.size + 1) / 2, -32), offset: 0.55 },
          { transform: pose(0, 0, 1, 0) }
        ], { duration: 900, easing: 'cubic-bezier(.35, .1, .25, 1)' });
        card.animate([{ opacity: 0, transform: 'translateY(70px)' }, { opacity: 1, transform: 'none' }], { duration: 450, delay: 450, easing: 'ease-out', fill: 'backwards' });
        veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 });
      }
      place.style.visibility = 'hidden';
    }

    function putBack() {
      if (!held || held.leaving) return;
      const leaving = held;
      leaving.leaving = true;
      leaving.layer.style.pointerEvents = 'none'; // the next book can be pressed straight away
      opts.onOut('');
      if (still) { finish(); return; }
      const { big, card, veil, place } = leaving;
      const now = getComputedStyle(big).transform;
      big.getAnimations().forEach(a => a.cancel());
      const to = over(big, place);
      big.animate([{ transform: now }, { transform: pose(to.x, to.y, to.size, 0) }], { duration: 650, easing: 'cubic-bezier(.45, .05, .3, 1)', fill: 'forwards' })
        .onfinish = () => { if (held === leaving) finish(); };
      card.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(40px)' }], { duration: 250, fill: 'forwards' });
      veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650, fill: 'forwards' });
    }

    function finish() {
      if (!held) return;
      held.layer.remove();
      held.place.style.visibility = '';
      held = null;
    }

    function leaveFor(book) {
      opts.onOut('');
      opts.open(book.id);
    }

    const already = books.find(b => b.id === opts.out);
    if (already) takeOut(already, false);

    const scrolled = () => {
      if (!holder.isConnected) { window.removeEventListener('scroll', scrolled); return; }
      opts.onScroll(window.scrollY);
    };
    window.addEventListener('scroll', scrolled, { passive: true });
    // come back to where you were
    if (opts.y) requestAnimationFrame(() => window.scrollTo(0, opts.y));
  }

  return { mount };
})();
