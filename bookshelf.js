/* The books you have read, on a shelf. Press one, or scroll: it steps off, turns to show its
   cover and its card appears. Only your own books stand on it. */
const Bookshelf = (() => {
  'use strict';

  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const smooth = v => { const t = clamp(v); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;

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

  // The plant and the sleeping cat of the cosy look.
  const PLANT = '<svg viewBox="0 0 60 70"><path d="M18 70l-4-24h32l-4 24z" fill="#c9774a"/><rect x="12" y="43" width="36" height="7" rx="2" fill="#e8916a"/><path d="M30 43q-20-2-22-22q18 2 22 22zM30 43q0-24 16-32q8 20-16 32zM30 43q-8-18 0-34q10 16 0 34z" fill="#6f9c6a"/></svg>';
  const CAT = '<svg viewBox="0 0 90 46"><path d="M70 42q18 0 16-14q-8 6-18 4z" fill="#f08a4b"/><ellipse cx="46" cy="33" rx="30" ry="13" fill="#f79a5c"/><circle cx="20" cy="27" r="13" fill="#f79a5c"/><path d="M9 21l1-12l10 6zM23 14l9-6l1 12z" fill="#f79a5c"/><path d="M13 27q3 3 6 0M23 27q3 3 6 0" stroke="#3b2b39" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M40 21q4 6 3 12M52 20q4 6 3 12M63 23q3 5 2 10" stroke="#e07a3c" stroke-width="3" fill="none" stroke-linecap="round"/></svg>';
  const picture = (svg, name, left, top) => {
    const node = el('span', { class: `bs-decor ${name}`, style: `left:${left}px;top:${top}px`, 'aria-hidden': 'true' });
    node.innerHTML = svg;
    return node;
  };

  /* opts: { holder, scene, books: [{ id, title, author, cover, pages, stars, line, lineColour }],
             look: 1 | 2 | 3, paint(element, book), open(id), onScroll(y), y } */
  function mount(opts) {
    const { holder, scene, books } = opts;
    const side = opts.look === 3; // the card stands beside the book instead of under it
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const width = scene.clientWidth || 350;
    const height = scene.clientHeight || 480;
    const head = 48; // room for the heading above
    const plankY = Math.round(side ? height - 34 : height * 0.68);
    const sideCover = Math.round(clamp(Math.min(250, width * 0.63, height * 0.5), 180, 250));
    const bookHeight = Math.round(side
      ? clamp(plankY - head - sideCover - 14, 180, 230)
      : clamp(plankY - head - 26, 150, 240));

    /* ---- the shelf ---- */
    const row = el('div', { class: 'bs-row' });
    let x = 0;
    const slots = books.map((book, i) => {
      const thick = Math.round(clamp(40 + (book.pages || 320) / 900 * 22, 40, 66));
      const cover = Math.round(bookHeight * 2 / 3);
      const spine = el('button', { type: 'button', class: 'bs-face bs-spine spine', 'aria-label': `${book.title}, ${book.author}`, onclick: () => press(i) },
        el('span', { class: `bs-title${book.title.length > 18 ? ' long' : ''}` }, book.title),
        el('span', { class: 'bs-author' }, book.author));
      const image = book.cover && el('img', { alt: '' });
      const front = el('button', { type: 'button', class: 'bs-face bs-front', tabindex: '-1', 'aria-hidden': 'true', style: `left:${thick}px;width:${cover}px`, onclick: () => opts.open(book.id) },
        image || el('span', {}, el('b', {}, book.title), el('small', {}, book.author)));
      // spine and cover turn separately about the edge they share: a true 3D box is flattened by some browsers
      const node = el('div', { class: 'bs-book', style: `left:${x}px;top:${plankY - bookHeight}px;width:${thick}px;height:${bookHeight}px;transform-origin:${thick}px 50%` }, spine, front);
      const slot = { book, node, spine, front, thick, tall: bookHeight, cover, at: x };
      if (image) {
        // the cover keeps its own shape, so nothing of it is trimmed
        image.addEventListener('load', () => {
          slot.cover = Math.round(bookHeight * clamp(image.naturalWidth / image.naturalHeight || 2 / 3, 0.55, 0.85));
          front.style.width = `${slot.cover}px`;
        });
        image.src = book.cover;
      }
      opts.paint(node, book);
      row.append(node);
      x += thick + 3;
      return slot;
    });
    const total = Math.max(0, x - 3);
    const fits = total <= width - 40;
    const panFor = i => (fits || i < 0 ? (width - total) / 2 : width / 2 - (slots[i].at + slots[i].thick / 2));
    if (opts.look === 2) {
      row.append(picture(PLANT, 'bs-plant', -66, plankY - 70), picture(CAT, 'bs-cat', total + 10, plankY - 45));
    }

    /* ---- the card ---- */
    const card = el('article', { class: 'bs-card', 'aria-live': 'polite' });
    let written = -1;
    function write(i) {
      const b = books[i];
      card.replaceChildren(...[
        el('h3', {}, b.title),
        el('p', { class: 'bs-by' }, b.author),
        b.line && el('p', { class: 'bs-line', style: `--postit:${b.lineColour || '#eaded7'}` }, b.line),
        el('div', { class: 'bs-actions' },
          el('button', { type: 'button', class: 'bs-open', onclick: () => opts.open(b.id) }, 'Open book'),
          b.stars && el('span', { class: 'bs-stars' }, b.stars))
      ].filter(Boolean));
      written = i;
    }

    const plank = el('div', { class: 'bs-plank', style: `top:${plankY}px` });
    scene.append(plank, row, card);

    // a long title gets smaller lettering rather than being cut off
    const fitTitles = () => slots.forEach(slot => {
      const title = slot.spine.querySelector('.bs-title');
      const author = slot.spine.querySelector('.bs-author');
      const clipped = () => title.scrollHeight > title.clientHeight || title.scrollWidth > title.clientWidth;
      title.style.fontSize = '';
      author.textContent = slot.book.author;
      let size = parseFloat(getComputedStyle(title).fontSize);
      const shrink = smallest => { while (size > smallest && clipped()) title.style.fontSize = `${--size}px`; };
      shrink(13);
      // on a short spine the surname is enough
      if (clipped()) author.textContent = slot.book.author.trim().split(/\s+/).pop();
      shrink(10);
    });
    fitTitles();
    if (document.fonts) document.fonts.ready.then(fitTitles);

    /* ---- one moment of the movement ---- */
    let shown = { i: 0, lift: 0, turn: 0, pan: panFor(fits ? -1 : 0) };
    function show(i, lift, turn, up, pan) {
      shown = { i, lift, turn, pan };
      row.style.transform = `translateX(${pan.toFixed(1)}px)`;
      if ((lift > 0.001 || turn > 0.001) && written !== i) write(i); // its height sets the cover's size
      slots.forEach((slot, j) => {
        const active = j === i && (lift > 0.001 || turn > 0.001);
        slot.node.classList.toggle('out', active && turn > 0.5);
        slot.front.style.visibility = active && turn > 0.02 ? 'visible' : 'hidden';
        slot.node.style.zIndex = active ? '5' : '1';
        if (!active) {
          slot.node.style.transform = slot.spine.style.transform = slot.front.style.transform = '';
          slot.node.style.opacity = (1 - (side ? 0.65 : 1) * turn).toFixed(2); // the others step back
          slot.node.style.pointerEvents = !side && turn > 0.5 ? 'none' : ''; // hidden ones catch no taps
          return;
        }
        slot.node.style.opacity = '1';
        slot.node.style.pointerEvents = '';
        const room = side ? sideCover : clamp(height - head - card.offsetHeight - 16, 160, 310);
        const tallOut = Math.min(room, (side ? width * 0.45 : width * 0.72) * slot.tall / slot.cover);
        const size = tallOut / slot.tall;
        const scale = lerp(1, size, turn);
        const left = side ? 14 : (width - size * slot.cover) / 2;
        const dx = turn * (left - (pan + slot.at + slot.thick));
        const dy = lerp(-28 * lift, head + tallOut / 2 - (plankY - slot.tall / 2), turn);
        slot.node.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${scale.toFixed(3)})`;
        slot.spine.style.transform = `perspective(1100px) rotateY(${(-90 * turn).toFixed(1)}deg)`;
        slot.front.style.transform = `perspective(1100px) rotateY(${(90 - 90 * turn).toFixed(1)}deg)`;
        if (side) {
          card.style.left = `${Math.round(14 + size * slot.cover + 12)}px`;
          card.style.minHeight = `${Math.round(tallOut)}px`;
        }
      });
      card.style.opacity = up.toFixed(2);
      card.style.transform = side ? `translateX(${((1 - up) * 40).toFixed(0)}px)` : `translateY(${((1 - up) * 60).toFixed(0)}px)`;
      card.style.visibility = up > 0.02 ? 'visible' : 'hidden';
    }

    /* ---- scrolling scrubs through it ---- */
    const screen = holder.firstElementChild.offsetHeight || window.innerHeight;
    const step = Math.round(screen * 0.7);
    holder.style.height = `${screen + step * slots.length}px`;
    const top = () => holder.getBoundingClientRect().top + window.scrollY;

    function fromScroll() {
      if (!slots.length) return;
      const p = clamp((window.scrollY - top()) / step, 0, slots.length);
      const i = Math.min(slots.length - 1, Math.floor(p));
      const t = p - i;
      const last = i === slots.length - 1;
      let lift = smooth(t / 0.14) * (last ? 1 : 1 - smooth((t - 0.9) / 0.1));
      let turn = smooth((t - 0.12) / 0.3) * (last ? 1 : 1 - smooth((t - 0.74) / 0.18));
      if (still) { turn = t > 0.2 && (last || t < 0.85) ? 1 : 0; lift = turn; }
      let pan = panFor(fits ? -1 : i);
      if (!fits && !last && t > 0.86) pan = lerp(panFor(i), panFor(i + 1), smooth((t - 0.86) / 0.14));
      show(i, lift, turn, smooth((turn - 0.55) / 0.45), pan);
    }

    /* ---- a press plays it in its own time ---- */
    let playing = 0;
    function stop() {
      if (playing) cancelAnimationFrame(playing);
      playing = 0;
    }
    function play(duration, frame, done) {
      stop();
      if (still) { frame(1); done(); return; }
      let began = 0;
      const tick = now => {
        began = began || now;
        const u = clamp((now - began) / duration);
        frame(u);
        if (u < 1 && scene.isConnected) playing = requestAnimationFrame(tick);
        else { playing = 0; done(); }
      };
      playing = requestAnimationFrame(tick);
    }

    function takeOut(i) {
      const from = shown.pan;
      const to = panFor(fits ? -1 : i);
      write(i);
      play(1300, u => {
        show(i, smooth(u / 0.25), smooth((u - 0.16) / 0.62), smooth((u - 0.68) / 0.32), lerp(from, to, smooth(u / 0.3)));
      }, () => show(i, 1, 1, 1, to));
      window.scrollTo(0, top() + step * (i + 0.56)); // so that scrolling carries on from here
    }

    function putBack(then) {
      const { i, lift, turn, pan } = shown;
      play(750, u => {
        const v = 1 - u;
        show(i, lift * smooth(v / 0.3), turn * smooth((v - 0.15) / 0.85), turn * smooth((v - 0.7) / 0.3), pan);
      }, () => {
        show(i, 0, 0, 0, pan);
        if (then) then();
        else window.scrollTo(0, top() + step * i);
      });
    }

    function press(i) {
      if (shown.turn > 0.5 && shown.i === i) { opts.open(books[i].id); return; }
      if (shown.turn > 0.05 || shown.lift > 0.05) putBack(() => takeOut(i));
      else takeOut(i);
    }

    // pressing the shelf or the space around it puts the book back
    scene.addEventListener('click', e => {
      if (!e.target.closest('button, .bs-card') && shown.turn > 0.5) putBack();
    });

    let waiting = false;
    const scrolled = () => {
      if (!scene.isConnected) { window.removeEventListener('scroll', scrolled); return; }
      opts.onScroll(window.scrollY);
      if (waiting || playing) return;
      waiting = true;
      requestAnimationFrame(() => { waiting = false; if (scene.isConnected && !playing) fromScroll(); });
    };
    window.addEventListener('scroll', scrolled, { passive: true });
    // a finger or wheel takes over from a book that is still moving
    const takeOver = () => { if (playing) { stop(); fromScroll(); } };
    let startY = 0;
    scene.addEventListener('touchstart', e => { startY = e.touches[0].clientY; }, { passive: true });
    scene.addEventListener('touchmove', e => { if (Math.abs(e.touches[0].clientY - startY) > 12) takeOver(); }, { passive: true });
    scene.addEventListener('wheel', takeOver, { passive: true });

    show(0, 0, 0, 0, panFor(fits ? -1 : 0));
    // come back to where you were
    requestAnimationFrame(() => { if (opts.y) window.scrollTo(0, opts.y); if (!playing) fromScroll(); });
  }

  return { mount };
})();
