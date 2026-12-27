/* The sea map: a wide sea you can drag and pinch. No path and no order.
   Your goals are islands you know. The fog hides islands you have not discovered yet.
   The last island is deliberately never drawn. */
const SeaMap = (() => {
  'use strict';

  const WIDTH = 1200;
  const HEIGHT = 1600;
  const HOME = { x: 600, y: 860 };
  // Fixed places, scattered by hand with room around each, so the sea always looks the same.
  const KNOWN = {
    piano: { x: 360, y: 700 }, reading: { x: 835, y: 735 }, magic: { x: 245, y: 990 }, watercolour: { x: 645, y: 1115 },
    sewing: { x: 950, y: 1005 }, explore: { x: 560, y: 490 }, curiosity: { x: 910, y: 465 }
  };
  const UNKNOWN = [
    [765, 245], [130, 620], [1085, 660], [405, 1345], [175, 360], [835, 1340], [430, 215],
    [1055, 290], [120, 1255], [1080, 1215], [265, 1510], [650, 1490], [1045, 1485]
  ].map(([x, y]) => ({ x, y }));

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const short = (s, max) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);
  // The same "random" number for the same seed, every time.
  const roll = seed => { const n = Math.sin(seed * 127.1) * 43758.5453; return n - Math.floor(n); };

  // Landmarks, drawn around 0,0 with their base near y = 6.
  const MARKS = {
    piano: '<rect x="-21" y="-28" width="42" height="34" rx="3" fill="#3b3a5a"/><rect x="-24" y="-31" width="48" height="6" rx="3" fill="#2f2e4a"/><rect x="-23" y="-10" width="46" height="8" rx="1" fill="#fff8ef"/><path d="M-17-10v5M-11-10v5M-1-10v5M5-10v5M15-10v5" stroke="#2f2e4a" stroke-width="3.2"/><rect x="-12" y="-23" width="24" height="9" rx="1" fill="#fff8ef"/>',
    reading: '<rect x="-23" y="-5" width="46" height="10" rx="2" fill="#c4553c"/><rect x="-19" y="-15" width="40" height="10" rx="2" fill="#f5b335"/><rect x="-21" y="-24" width="38" height="9" rx="2" fill="#3b6e91"/><path d="M-2-28c-6-7-14-6-20-4v-12c7-3 14-2 20 3c6-5 13-6 20-3v12c-6-2-14-3-20 4z" fill="#fff8ef" stroke="#8c5a3c" stroke-width="1.5" stroke-linejoin="round"/><path d="M-2-41v13" stroke="#8c5a3c" stroke-width="1.5"/>',
    magic: '<path d="M-20 3v-28h30v28z" fill="#2a2940"/><ellipse cx="-5" cy="3" rx="23" ry="5" fill="#24233a"/><path d="M-20-10h30v6h-30z" fill="#f26b4e"/><g transform="rotate(14 14 -20)"><rect x="6" y="-32" width="17" height="24" rx="3" fill="#fff8ef" stroke="#c9c1b4"/><path d="M14.5-26l5 6l-5 6l-5-6z" fill="#e4503f"/></g>',
    beach: '<path d="M0-12l-17 20M0-12l17 20M0-10v18" stroke="#8c5a3c" stroke-width="3.5" stroke-linecap="round"/><rect x="-21" y="-38" width="42" height="30" rx="2" fill="#fffdf8" stroke="#8c5a3c" stroke-width="2.5"/><path d="M-18-35h36v13h-36z" fill="#ffd9c3"/><circle cx="8" cy="-23" r="5" fill="#f8935c"/><path d="M-18-22h36v7h-36z" fill="#57a0ba"/><path d="M-18-15h36v4h-36z" fill="#f4cd92"/>',
    sewing: '<rect x="-18" y="-33" width="30" height="7" rx="3" fill="#a9763f"/><rect x="-18" y="-2" width="30" height="7" rx="3" fill="#a9763f"/><rect x="-13" y="-26" width="20" height="24" fill="#f26b4e"/><path d="M-13-19h20M-13-13h20M-13-7h20" stroke="#ffd2c4" stroke-width="1.6"/><path d="M14 4l12-36" stroke="#6a6876" stroke-width="3" stroke-linecap="round"/><path d="M7-12q14 4 17-15" fill="none" stroke="#f26b4e" stroke-width="2"/>',
    walk: '<path d="M-10 6l3-32h14l3 32z" fill="#fff8ef"/><path d="M-8-13h16l1 8h-18z" fill="#e4694c"/><rect x="-7" y="-35" width="14" height="9" fill="#ffe59a"/><path d="M-10-35q10-14 20 0z" fill="#e4694c"/><path d="M-10-26h20" stroke="#3b3a5a" stroke-width="3"/><path d="M-26 6v-12l8-7l8 7v12z" fill="#f4a98b"/>',
    curious: '<path d="M0-8l-13 16M0-8l13 16M0-8v15" stroke="#8c5a3c" stroke-width="3" stroke-linecap="round"/><g transform="rotate(-30 0 -18)"><rect x="-20" y="-25" width="34" height="13" rx="3" fill="#f5b335"/><rect x="12" y="-28" width="10" height="19" rx="2" fill="#e59e22"/><rect x="-25" y="-22" width="7" height="7" rx="1" fill="#3b3a5a"/></g><path d="M19-37l2.5 6l6 2.5l-6 2.5l-2.5 6l-2.5-6l-6-2.5l6-2.5z" fill="#ffd66b"/>',
    summit: '<path d="M-28 6l24-38l12 17l6-8l16 29z" fill="#e58f75"/><path d="M-11-21l7-11l7 10l-5-2l-4 4z" fill="#fff6ee"/><path d="M14-13v-27" stroke="#8c5a3c" stroke-width="2.5" stroke-linecap="round"/><path d="M15-40l16 5l-16 7z" fill="#f5b335"/>'
  };

  const PALM = '<path d="M0 6c-1-11 1-19 5-26" fill="none" stroke="#9a6a4a" stroke-width="3.5" stroke-linecap="round"/><path d="M5-20c-8-7-15-4-17 2c6-2 12 0 17-2zM5-20c-3-10 2-15 9-15c-4 4-6 9-9 15zM5-20c6-8 13-7 16-2c-5-1-11 3-16 2zM5-20c8 0 12 6 11 12c-3-6-7-8-11-12z" fill="#3f7a58"/>';
  const FLAG = '<path d="M0 6v-34" stroke="#8c5a3c" stroke-width="2.5" stroke-linecap="round"/><path d="M1-28q10-5 20 2q-10 1-20 10z" fill="#f5b335"/>';
  const SHIP = '<g class="ship"><path d="M1-34v32H-20z" fill="#fff8ef"/><path d="M5-28v26h17z" fill="#ffe6da"/><path d="M3-38v38" stroke="#8c5a3c" stroke-width="2"/><path d="M4-38l11 4l-11 4z" fill="#f26b4e"/><path d="M-24 0h50l-9 12h-32z" fill="#a4583f"/></g><path d="M-30 15q7-5 14 0t14 0t14 0t14 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>';
  const WHALE = '<path d="M0 8c2-16 34-18 46-4c6-2 8-8 14-10c-2 6-2 10 0 14c-6 0-9-1-13 1c-8 14-45 16-47-1z" fill="#5f8fb5"/><circle cx="12" cy="6" r="1.8" fill="#1f2233"/><path d="M20-10q-2-9-9-10M20-10q2-9 9-10" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>';
  const SAND = 'M-58 8c-2-14 24-22 50-18c22-8 66 0 66 16c0 14-34 20-62 16c-30 4-52-2-54-14z';
  const GRASS = 'M-44 5c2-11 24-15 42-11c18-6 44 0 44 11c-4 10-26 11-44 9c-22 3-40 0-42-9z';

  function knownIsland(d) {
    const palms = d.stage >= 2 ? [-40, 36] : d.stage === 1 ? [-40] : [];
    return `<g class="island" data-island="${esc(d.id)}" tabindex="0" role="button" aria-label="${esc(`${d.name}, ${d.sub}`)}" transform="translate(${d.x} ${d.y})">
      <g transform="scale(1.45)">
        <ellipse cy="9" rx="68" ry="25" fill="#c5eaf1"/><path d="${SAND}" fill="#f6d9a8"/><path d="${GRASS}" fill="#8dc08a"/>
        ${palms.map(px => `<g transform="translate(${px} 4)">${PALM}</g>`).join('')}
        <g transform="translate(0 2)">${MARKS[d.art] || MARKS.summit}</g>
        ${d.stage === 3 ? `<g transform="translate(28 2)">${FLAG}</g>` : ''}
      </g>
      <g transform="translate(0 36)"><g class="tag">
        <rect x="-70" y="0" width="140" height="38" rx="13" fill="#fff"/>
        <text y="16" text-anchor="middle" font-size="13.5" font-weight="700" fill="#1f2233">${esc(short(d.name, 17))}</text>
        <text class="sub" y="30" text-anchor="middle" font-size="10.5" fill="#6a6876">${esc(d.sub)}</text>
      </g></g>
    </g>`;
  }

  function hiddenIsland(slot) {
    const { x, y } = UNKNOWN[slot];
    const size = (1.05 + roll(slot + 3) * 0.4).toFixed(2);
    const flip = roll(slot + 9) > 0.5 ? -1 : 1;
    return `<g class="mystery" data-mystery="${slot}" tabindex="0" role="button" aria-label="An island you have not discovered yet" transform="translate(${x} ${y}) scale(${size})">
      <g transform="scale(${flip} 1)">
        <ellipse cy="9" rx="70" ry="26" fill="#bfe4ee" opacity=".75"/><path d="${SAND}" fill="#d5dcd6"/><path d="${GRASS}" fill="#a9bfb8"/>
        <g fill="#fff" opacity=".94"><circle cx="-30" cy="-4" r="21"/><circle cx="-2" cy="-17" r="28"/><circle cx="30" cy="-5" r="19"/><ellipse cx="0" cy="5" rx="52" ry="14"/></g>
      </g>
      <text y="-7" text-anchor="middle" font-size="28" font-weight="700" fill="#8fadb8">?</text>
    </g>`;
  }

  function scenery() {
    let waves = '';
    for (let i = 0; i < 110; i++) {
      const x = Math.round(roll(i + 1) * (WIDTH - 40) + 10);
      const y = Math.round((i / 110) * HEIGHT + roll(i + 200) * 40);
      waves += `M${x} ${y}q7-6 14 0t14 0`;
    }
    const clouds = [[40, 120, 1.6], [330, 40, 1.2], [960, 90, 1.5], [1180, 420, 1.3], [10, 800, 1.4], [1190, 920, 1.2], [20, 1440, 1.5], [1170, 1580, 1.6], [520, 1590, 1.3]]
      .map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity=".75"><ellipse rx="86" ry="30"/><circle cx="-24" cy="-18" r="30"/><circle cx="26" cy="-12" r="24"/></g>`).join('');
    return `<path d="${waves}" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".6"/>
      <g transform="translate(110 830) scale(1.4)">${WHALE}</g>
      <g transform="translate(930 1350)">${WHALE}</g>
      <g fill="none" stroke="#4f7d8c" stroke-width="3" stroke-linecap="round"><path d="M250 540q9-9 18 0q9-9 18 0M296 566q6-6 12 0q6-6 12 0M890 880q9-9 18 0q9-9 18 0"/></g>
      ${clouds}`;
  }

  function markup(world) {
    const ship = world.islands.find(i => i.id === world.shipAt);
    const at = ship ? { x: ship.x - 122, y: ship.y + 30 } : { x: HOME.x + 82, y: HOME.y + 6 };
    const edge = (x, y, w, h, gradient) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${gradient})"/>`;
    const fade = (id, x1, y1, x2, y2) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
    return `<svg class="sea-map" xmlns="http://www.w3.org/2000/svg">
      <defs>${fade('north', 0, 0, 0, 1)}${fade('south', 0, 1, 0, 0)}${fade('west', 0, 0, 1, 0)}${fade('east', 1, 0, 0, 0)}</defs>
      <rect x="-3000" y="-3000" width="${WIDTH + 6000}" height="${HEIGHT + 6000}" fill="#9fd6e6"/>
      ${edge(-600, -600, WIDTH + 1200, 760, 'north')}${edge(-600, HEIGHT - 120, WIDTH + 1200, 720, 'south')}
      ${edge(-600, -600, 690, HEIGHT + 1200, 'west')}${edge(WIDTH - 90, -600, 690, HEIGHT + 1200, 'east')}
      ${scenery()}
      <text x="600" y="90" text-anchor="middle" font-size="22" font-style="italic" fill="#4a6470">Somewhere past the mist is the last island.</text>
      <g transform="translate(${HOME.x} ${HOME.y}) scale(1.35)">
        <ellipse cy="8" rx="50" ry="17" fill="#c5eaf1"/><ellipse cy="7" rx="42" ry="12" fill="#f6d9a8"/>
        <path d="M-13 6v-18l13-11l13 11v18z" fill="#fff8ef"/><path d="M-17-11l17-15l17 15z" fill="#e4694c"/><rect x="-4" y="-5" width="8" height="11" fill="#4c6e8c"/>
        <text y="32" text-anchor="middle" font-size="12" font-weight="700" fill="#1f2233">Home</text>
      </g>
      ${world.hidden.map(hiddenIsland).join('')}
      ${world.islands.map(knownIsland).join('')}
      <g transform="translate(${at.x} ${at.y}) scale(1.3)" aria-hidden="true">${SHIP}</g>
    </svg>`;
  }

  /* ---------- dragging and pinching ---------- */

  let current = null; // the map on screen, redrawn when the window changes size
  window.addEventListener('resize', () => current && current.apply());

  /* world: { islands: [{ id, name, sub, art, stage, x, y }], hidden: [slot], shipAt }
     view:  an object kept by the app, so the map reopens where you left it */
  function mount(holder, world, view, open) {
    holder.insertAdjacentHTML('afterbegin', markup(world)); // names are escaped inside
    const svg = holder.querySelector('svg');
    const size = () => ({ w: holder.clientWidth || 390, h: holder.clientHeight || 600 });
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const minZoom = () => { const { w, h } = size(); return Math.min(w / WIDTH, h / HEIGHT) * 0.95; };

    function apply() {
      const { w, h } = size();
      view.k = clamp(view.k, minZoom(), 2.4);
      // Never drift off the edge. Zoomed right out, the whole sea sits in the middle.
      const keep = (v, seen, total) => (seen >= total ? total / 2 : clamp(v, seen / 2, total - seen / 2));
      view.x = keep(view.x, w / view.k, WIDTH);
      view.y = keep(view.y, h / view.k, HEIGHT);
      svg.setAttribute('viewBox', `${view.x - w / 2 / view.k} ${view.y - h / 2 / view.k} ${w / view.k} ${h / view.k}`);
      // Names stay readable however far you zoom out.
      const grow = clamp(0.72 / view.k, 1, 2);
      svg.querySelectorAll('.tag').forEach(t => t.setAttribute('transform', `scale(${grow})`));
      svg.classList.toggle('far', view.k < 0.38);
    }

    // Start where your own islands are.
    function recentre() {
      const points = world.islands.concat(HOME);
      const xs = points.map(p => p.x);
      const ys = points.map(p => p.y);
      const { w, h } = size();
      view.k = clamp(Math.min(w / (Math.max(...xs) - Math.min(...xs) + 210), h / (Math.max(...ys) - Math.min(...ys) + 170)), 0.4, 0.9);
      view.x = (Math.max(...xs) + Math.min(...xs)) / 2;
      view.y = (Math.max(...ys) + Math.min(...ys)) / 2;
      apply();
    }

    // Zooms while the spot under your fingers stays put.
    function zoom(factor, point) {
      const box = svg.getBoundingClientRect();
      const dx = point ? point.x - box.left - box.width / 2 : 0;
      const dy = point ? point.y - box.top - box.height / 2 : 0;
      const x = view.x + dx / view.k;
      const y = view.y + dy / view.k;
      view.k = clamp(view.k * factor, minZoom(), 2.4);
      view.x = x - dx / view.k;
      view.y = y - dy / view.k;
      apply();
    }

    const fingers = new Map();
    let travelled = 0;
    let pressed = null;
    let lastTap = 0;
    const place = e => ({ x: e.clientX, y: e.clientY });
    const between = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const middle = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

    function activate(target) {
      const island = target.closest('[data-island]');
      const mystery = target.closest('[data-mystery]');
      if (island) open.island(island.dataset.island);
      else if (mystery) open.mystery(Number(mystery.dataset.mystery));
      return Boolean(island || mystery);
    }

    svg.addEventListener('pointerdown', e => {
      if (!fingers.size) { travelled = 0; pressed = e.target; }
      fingers.set(e.pointerId, place(e));
      try { svg.setPointerCapture(e.pointerId); } catch (err) { /* already gone */ }
    });
    svg.addEventListener('pointermove', e => {
      const before = fingers.get(e.pointerId);
      if (!before) return;
      const now = place(e);
      fingers.set(e.pointerId, now);
      if (fingers.size === 1) {
        travelled += between(before, now);
        view.x -= (now.x - before.x) / view.k;
        view.y -= (now.y - before.y) / view.k;
        apply();
      } else if (fingers.size === 2) {
        travelled = 100; // a pinch is never a tap
        const other = [...fingers].find(([id]) => id !== e.pointerId)[1];
        const from = middle(before, other);
        const to = middle(now, other);
        view.x -= (to.x - from.x) / view.k;
        view.y -= (to.y - from.y) / view.k;
        zoom(between(now, other) / Math.max(1, between(before, other)), to);
      }
    });
    const lift = e => {
      if (!fingers.delete(e.pointerId) || fingers.size || e.type !== 'pointerup' || travelled > 10) return;
      if (activate(pressed)) return;
      if (Date.now() - lastTap < 320) zoom(1.7, place(e)); // double tap on open sea
      lastTap = Date.now();
    };
    svg.addEventListener('pointerup', lift);
    svg.addEventListener('pointercancel', lift);
    svg.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.0016), place(e)); }, { passive: false });
    svg.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && activate(e.target)) e.preventDefault();
    });
    svg.addEventListener('click', e => { if (e.detail === 0) activate(e.target); }); // screen readers
    svg.addEventListener('gesturestart', e => e.preventDefault()); // stop Safari zooming the whole page

    current = { apply };
    if (view.k) apply(); else recentre();
    return { zoomIn: () => zoom(1.4), zoomOut: () => zoom(1 / 1.4), recentre };
  }

  return { mount, KNOWN, UNKNOWN };
})();
