/* The Sea of Becoming, drawn as an old sea chart: torn parchment, a great spine of land down the
   middle, a band of current across it, and four seas. All the geography is this app's own.

   Your goals are islands with names. Dashed coasts are islands you have not discovered yet.
   The last island is deliberately never drawn.

   Two layers: the still chart underneath, and everything that moves on top. */
const SeaMap = (() => {
  'use strict';

  const WIDTH = 2400;
  const HEIGHT = 1600;
  const HOME = { x: 980, y: 1190 };
  const MIDDLE = 800; // the current runs across here
  const KNOWN = {
    piano: { x: 760, y: 1075 }, reading: { x: 1635, y: 1095 }, magic: { x: 730, y: 1345 }, watercolour: { x: 1615, y: 1360 },
    sewing: { x: 1630, y: 345 }, explore: { x: 880, y: 800 }, curiosity: { x: 765, y: 345 }
  };
  const UNKNOWN = [
    [560, 620], [330, 610], [975, 485], [1455, 560], [1860, 505], [2140, 500], [1465, 265],
    [505, 795], [1520, 800], [1860, 805], [1455, 990], [1900, 1030], [1435, 1240], [960, 1420], [300, 985]
  ].map(([x, y]) => ({ x, y }));

  const LORE = {
    sleeper: ['The Sleeper', 'A sea serpent that has dozed for a thousand years. Some say it opens one eye whenever somebody begins something new.'],
    keyhole: ['The Keyhole', 'The only way through the Great Spine. The current squeezes into a round, quiet lake, and every sailor stops there to look up.'],
    doldrums: ['The Doldrums', 'No wind here at all. Everyone drifts in them now and then. A small quest is enough to catch a breeze again.'],
    whale: ['Old Barnaby', 'A whale who has seen every corner of this chart, and says the slow voyages were the best ones.'],
    kraken: ['Inkwell', 'A shy kraken who loves stories. She waves at anyone carrying a book.'],
    volcano: ['Old Grumbler', 'It blows a smoke ring each time someone tries something difficult. It has been very busy lately.'],
    sky: ['Cloudrest', 'An island that floats. Nobody has found the stairs yet.'],
    frost: ['The Frost Teeth', 'Cold, sharp and beautiful. Painters who sail here run out of blue.'],
    wreck: ['The Patience', 'A ship that was in too much of a hurry. Its cargo of dreams is still down there, waiting.'],
    home: ['Home Harbour', 'Every voyage starts here, and you can always come back to rest.']
  };

  const INK = '#3d2e1f';
  const RED = '#8f4128';
  const STILL = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const short = (s, max) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);
  // The same "random" number for the same seed, every time.
  const roll = seed => { const n = Math.sin(seed * 127.1 + 0.7) * 43758.5453; return n - Math.floor(n); };
  const num = v => v.toFixed(1);
  const at = (x, y, inner, scale = 1) => `<g transform="translate(${x} ${y})${scale === 1 ? '' : ` scale(${scale})`}">${inner}</g>`;
  const lore = (id, inner) => `<g data-lore="${id}" class="lore-spot" tabindex="0" role="button" aria-label="${LORE[id][0]}">${inner}</g>`;
  const delay = s => `style="animation-delay:-${s}s"`;
  const swim = (path, seconds, inner, begin = 0) => {
    if (STILL) {
      const [, x, y] = /M\s*(-?\d+)[ ,]+(-?\d+)/.exec(path);
      return at(x, y, inner);
    }
    return `<g>${inner}<animateMotion dur="${seconds}s" begin="-${begin}s" repeatCount="indefinite" rotate="auto" path="${path}"/></g>`;
  };

  /* ---------- drawing land and lettering ---------- */

  // A hand-drawn coastline: a wobbly ring round a centre.
  function coast(cx, cy, rx, ry, seed, points = 70, wild = 1) {
    const a = roll(seed) * 6.28;
    const b = roll(seed + 1) * 6.28;
    const c = roll(seed + 2) * 6.28;
    let d = '';
    for (let i = 0; i < points; i++) {
      const t = (i / points) * Math.PI * 2;
      const r = 1 + wild * (0.2 * Math.sin(3 * t + a) + 0.14 * Math.sin(5 * t + b) + 0.07 * Math.sin(11 * t + c) + 0.13 * (roll(seed * 13 + i) - 0.5));
      d += `${i ? 'L' : 'M'}${num(cx + Math.cos(t) * rx * r)} ${num(cy + Math.sin(t) * ry * r)}`;
    }
    return `${d}Z`;
  }

  // Cream land with a shadow and two rings of surf.
  const land = d => `<path d="${d}" fill="none" stroke="#fff" stroke-width="22" stroke-linejoin="round" opacity=".32"/>
    <path d="${d}" fill="none" stroke="#3f7f8a" stroke-width="11" stroke-linejoin="round" opacity=".2"/>
    <path d="${d}" transform="translate(5 8)" fill="#4a6c70" opacity=".34"/>
    <path d="${d}" fill="url(#cream)" stroke="#7a6445" stroke-width="2.6" stroke-linejoin="round"/>`;

  const words = (x, y, text, size, { fill = INK, spacing = 0, opacity = 1, halo = true, face = '' } = {}) =>
    `<text${face ? ` style="font-family:${face}"` : ''} x="${x}" y="${y}" text-anchor="middle" font-size="${size}" letter-spacing="${spacing}" fill="${fill}" opacity="${opacity}"${halo ? ' stroke="#f3ecd6" stroke-width="5" stroke-opacity=".75" paint-order="stroke"' : ''}>${text}</text>`;

  // The big name of a sea, the way old charts set it.
  const seaName = (x, y, name) => `${words(x, y, name, 118, { spacing: 2 })}${words(x, y + 70, 'SEA', 62, { spacing: 10 })}`;

  /* ---------- your islands ---------- */

  const line = `fill="#f8f1dc" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
  const bare = `fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"`;
  // Small ink drawings, sitting on the islands.
  const SKETCH = {
    piano: `<path d="M-24-20h48v34h-48z" ${line}/><path d="M-28-26h56v7h-56zM-28 0h56v9h-56z" ${line}/><path d="M-18 0v9M-8 0v9M2 0v9M12 0v9M22 0v9M-22 14v8M22 14v8" ${bare}/>`,
    reading: `<path d="M0-8c-8-10-20-10-28-6v26c9-4 20-3 28 5c8-8 19-9 28-5v-26c-8-4-20-4-28 6z" ${line}/><path d="M0-8v25M-21-5l13 2M-21 3l13 2M21-5l-13 2M21 3l-13 2" ${bare}/>`,
    magic: `<path d="M-18-20h28v32h-28z" ${line}/><ellipse cx="-4" cy="13" rx="24" ry="6" ${line}/><path d="M-18-2h28" ${bare}/><path d="M16-30l6 8l-6 8l-6-8z" fill="${RED}"/>`,
    beach: `<path d="M0 0l-18 24M0 0l18 24M0 2v20" ${bare}/><path d="M-24-32h48v34h-48z" ${line}/><path d="M-19-8q10-8 20 0t18 0" ${bare}/><circle cx="8" cy="-20" r="6" ${bare}/>`,
    sewing: `<path d="M-20-26h30v7h-30zM-20 9h30v7h-30z" ${line}/><path d="M-15-19h20v28h-20z" ${line}/><path d="M-15-11l20-4M-15-2l20-4M-15 7l20-4M14 14l14-42M5 2q12 6 17-8" ${bare}/>`,
    walk: `<path d="M-12 18l4-38h16l4 38z" ${line}/><path d="M-10-20h20v-11h-20zM-13-31q13-14 26 0z" ${line}/><path d="M-9-6h18M-10 6h20M16-25l12-5M16-18l13 1M-16-25l-12-5M-16-18l-13 1" ${bare}/>`,
    curious: `<g transform="rotate(-28)"><path d="M-26-14h34v14h-34zM8-18h14v22h-14z" ${line}/></g><path d="M-2 0l-14 24M-2 0l14 24M-2 0v22" ${bare}/><path d="M22-34l3 7l7 3l-7 3l-3 7l-3-7l-7-3l7-3z" fill="${RED}"/>`,
    summit: `<path d="M-34 18l26-44l14 20l8-9l20 33z" ${line}/><path d="M-16-12l8-14l8 12M14-15v-24" ${bare}/><path d="M14-39l18 6l-18 7z" fill="${RED}"/>`
  };
  const flag = colour => `<path d="M0 0v-40" ${bare}/><path d="M1-40q12-5 24 3q-12 1-24 11z" fill="${colour}" stroke="${INK}" stroke-width="2"/>`;

  const trees = (seed, rx, ry, count) => Array.from({ length: count }, (_, i) => {
    const x = (roll(seed + i) - 0.5) * rx * 1.5;
    const y = (roll(seed + i + 50) - 0.5) * ry * 1.2;
    return `M${num(x)} ${num(y)}l6-14l6 14zM${num(x + 6)} ${num(y)}v5`;
  }).join('');

  function knownIsland(d, index) {
    const seed = 40 + index * 7;
    return `<g class="island" data-island="${esc(d.id)}" tabindex="0" role="button" aria-label="${esc(`${d.name}, ${d.sub}`)}" transform="translate(${d.x} ${d.y})">
      <circle r="112" fill="#fff" opacity="0"/>
      ${land(coast(0, 0, 104, 66, seed))}
      <path d="${coast(96, 34, 20, 13, seed + 3, 24)}" fill="url(#cream)" stroke="#7a6445" stroke-width="2"/>
      <path d="${coast(-98, -30, 13, 9, seed + 4, 20)}" fill="url(#cream)" stroke="#7a6445" stroke-width="2"/>
      <path d="${trees(seed, 100, 60, 9)}" fill="none" stroke="#6f7f55" stroke-width="2.2" stroke-linejoin="round"/>
      ${at(0, -12, SKETCH[d.art] || SKETCH.summit, 1.15)}
      ${d.stage ? at(58, 4, flag(d.stage === 3 ? '#e0a21a' : '#c4492f')) : ''}
      <g transform="translate(0 78)"><g class="tag">
        ${words(0, 20, esc(short(d.name, 18)), 40)}
        <g class="sub">${words(0, 46, esc(d.sub), 24, { fill: RED })}</g>
      </g></g>
    </g>`;
  }

  function hiddenIsland(slot) {
    const { x, y } = UNKNOWN[slot];
    const d = coast(0, 0, 58, 40, 200 + slot * 5, 46);
    return `<g class="mystery" data-mystery="${slot}" tabindex="0" role="button" aria-label="An island you have not discovered yet" transform="translate(${x} ${y})">
      <circle r="66" fill="#fff" opacity="0"/>
      <path d="${d}" fill="#efe6cb" fill-opacity=".62" stroke="#7a6445" stroke-width="2.6" stroke-dasharray="7 7" stroke-linejoin="round"/>
      ${words(0, 15, '?', 46, { fill: '#7a6445', halo: false })}
    </g>`;
  }

  /* ---------- the chart itself ---------- */

  // A torn edge running round a rectangle.
  function torn(left, top, right, bottom, rough, seed, step = 46) {
    const points = [];
    const jag = (i, size) => (roll(seed + i) - 0.5) * size + Math.sin(i / 3.3 + seed) * size * 0.35;
    let i = 0;
    for (let x = left; x < right; x += step) points.push([x, top + jag(i++, rough)]);
    for (let y = top; y < bottom; y += step) points.push([right + jag(i++, rough), y]);
    for (let x = right; x > left; x -= step) points.push([x, bottom + jag(i++, rough)]);
    for (let y = bottom; y > top; y -= step) points.push([left + jag(i++, rough), y]);
    return `${points.map(([x, y], n) => `${n ? 'L' : 'M'}${num(x)} ${num(y)}`).join('')}Z`;
  }

  // The spine of the world: its two coasts, from the top of the chart to the bottom.
  const bump = (y, centre, width, size) => size * Math.exp(-(((y - centre) / width) ** 2));
  const spineWidth = (y, side) => 92
    + 38 * Math.sin(y / 97 + side * 2.1) + 24 * Math.sin(y / 41 + side * 4.4) + 26 * (roll(Math.round(y) + side * 911) - 0.5)
    + bump(y, 190, 90, 150) + bump(y, MIDDLE, 120, 90) + bump(y, 1420, 110, 140)
    + bump(y, side ? 520 : 480, 45, 70) + bump(y, side ? 1090 : 1190, 40, 62);

  function spine() {
    const left = [];
    const right = [];
    for (let y = 165; y <= 1470; y += 15) {
      left.push(`${num(1200 - spineWidth(y, 0))} ${y}`);
      right.unshift(`${num(1200 + spineWidth(y, 1))} ${y}`);
    }
    const shape = `M${left.join('L')}L${right.join('L')}Z`;
    let peaks = '';
    for (let i = 0; i < 260; i++) {
      const y = 190 + roll(i + 3000) * 1250;
      const x = 1200 - spineWidth(y, 0) + 22 + roll(i + 4000) * (spineWidth(y, 0) + spineWidth(y, 1) - 58);
      if (Math.hypot(x - 1200, y - MIDDLE) < 130 || Math.abs(y - MIDDLE) < 36) continue;
      peaks += `M${num(x)} ${num(y)}l11-17l11 17M${num(x + 11)} ${num(y - 17)}l3 12`;
    }
    // the strait and the round lake where the current squeezes through
    const strait = `M${num(1200 - spineWidth(MIDDLE, 0) - 12)} ${MIDDLE + 8}C1070 ${MIDDLE - 34} 1120 ${MIDDLE + 30} 1200 ${MIDDLE}S1330 ${MIDDLE - 30} ${num(1200 + spineWidth(MIDDLE, 1) + 12)} ${MIDDLE + 4}`;
    return `${land(shape)}
      <path d="${peaks}" fill="none" stroke="#8a7350" stroke-width="2.2" stroke-linejoin="round" opacity=".8"/>
      ${lore('keyhole', `<path d="${strait}" fill="none" stroke="#7a6445" stroke-width="40"/><circle cx="1200" cy="${MIDDLE}" r="80" fill="#a7d2d4" stroke="#7a6445" stroke-width="4"/>
        <path d="${strait}" fill="none" stroke="#a7d2d4" stroke-width="34"/>
        <path d="${coast(1200, MIDDLE, 30, 22, 77, 30)}" fill="url(#cream)" stroke="#7a6445" stroke-width="2.4"/>
        ${at(1200, MIDDLE - 8, '<path d="M-7 14l3-30h8l3 30z" fill="#f8f1dc" stroke="#3d2e1f" stroke-width="2.4"/><path d="M-9-16h18l-9-12z" fill="#c4492f" stroke="#3d2e1f" stroke-width="2"/>')}
        ${words(1200, MIDDLE - 98, 'The Keyhole', 34)}`)}`;
  }

  // Little unnamed islands, clear of everything that matters.
  function islets() {
    const keep = Object.values(KNOWN).map(p => [p.x, p.y + 30, 185]).concat(
      UNKNOWN.map(p => [p.x, p.y, 105]),
      [[HOME.x, HOME.y, 120], [430, 440, 205], [2030, 330, 200], [430, 1150, 190], [2075, 1190, 190], [330, 1345, 185],
        [1815, 250, 110], [390, 225, 110], [560, 235, 120], [2070, 600, 190], [1990, 1420, 110], [2090, 830, 100], [2100, 1060, 130], [870, 1275, 70]]);
    let out = '';
    let placed = 0;
    for (let i = 0; placed < 96 && i < 900; i++) {
      const x = 210 + roll(i + 6000) * 1980;
      const y = 185 + roll(i + 7000) * 1230;
      if (Math.abs(x - 1200) < spineWidth(y, x > 1200 ? 1 : 0) + 45) continue;
      if (keep.some(([kx, ky, r]) => Math.hypot(x - kx, y - ky) < r)) continue;
      const inBand = Math.abs(y - MIDDLE) < 75;
      if (Math.abs(Math.abs(y - MIDDLE) - 100) < 34) continue; // leave the doldrums empty
      const size = inBand ? 7 + roll(i) * 14 : 9 + roll(i) ** 2 * 34;
      keep.push([x, y, size + 26]);
      out += `<path d="${coast(x, y, size, size * 0.68, 500 + i, 22)}" />`;
      placed++;
    }
    return `<g fill="url(#cream)" stroke="#7a6445" stroke-width="2" stroke-linejoin="round">${out}</g>`;
  }

  // Scrollwork: a curling line drawn thick, then lit.
  const curl = (d, width = 30) => `<path d="${d}" fill="none" stroke="#6b3f1d" stroke-width="${width + 9}" stroke-linecap="round"/>
    <path d="${d}" fill="none" stroke="#dd8a33" stroke-width="${width}" stroke-linecap="round"/>
    <path d="${d}" fill="none" stroke="#f6c47a" stroke-width="${width / 4}" stroke-linecap="round" stroke-dasharray="22 12"/>`;
  const scroll = 'M0 0C70-8 112 30 108 76C104 116 52 124 40 92C30 66 58 48 76 62';
  const mirrored = (x, y, d, sx, sy, width) => `<g transform="translate(${x} ${y}) scale(${sx} ${sy})">${curl(d, width)}</g>`;

  // A little sailing ship inside a ship's wheel: this voyage's own emblem.
  const emblem = `<circle r="70" fill="#f3e4bd" stroke="#6b3f1d" stroke-width="7"/><circle r="54" fill="none" stroke="#dd8a33" stroke-width="9"/>
    <path d="M0-92v30M0 62v30M-92 0h30M62 0h30M-65-65l20 20M45 45l20 20M65-65l-20 20M-45 45l-20 20" stroke="#6b3f1d" stroke-width="11" stroke-linecap="round"/>
    <path d="M2-36v40h-30z" fill="#fff8ec" stroke="#3d2e1f" stroke-width="3"/><path d="M8-28v32h24z" fill="#e9b48c" stroke="#3d2e1f" stroke-width="3"/><path d="M-34 10h68l-14 20h-40z" fill="#8f4a2a" stroke="#3d2e1f" stroke-width="3"/>
    <path d="M-36 40q12-9 24 0t24 0t24 0" fill="none" stroke="#3f7f8a" stroke-width="5" stroke-linecap="round"/>`;

  function ornaments() {
    return `${mirrored(785, 58, scroll, -1, 1, 34)}${mirrored(1615, 58, scroll, 1, 1, 34)}
      <path d="M760 44H1640V104Q1500 118 1430 170Q1330 218 1200 214Q1070 218 970 170Q900 118 760 104Z" fill="#f4e6c0" stroke="#6b3f1d" stroke-width="7" stroke-linejoin="round"/>
      ${curl('M790 108Q900 122 968 172Q1070 232 1200 228Q1330 232 1432 172Q1500 122 1610 108', 24)}
      <circle cx="1200" cy="228" r="30" fill="#f3c15a" stroke="#6b3f1d" stroke-width="7"/><circle cx="1200" cy="228" r="11" fill="#3f7f8a"/>
      ${words(1200, 134, 'The Sea of Becoming', 86, { halo: false })}
      ${mirrored(1085, 1545, scroll, -1, -1, 30)}${mirrored(1315, 1545, scroll, 1, -1, 30)}
      ${at(1200, 1510, emblem)}
      ${mirrored(62, 800, scroll, 1, 1, 26)}${mirrored(62, 800, scroll, 1, -1, 26)}<circle cx="86" cy="800" r="30" fill="#e9a08a" stroke="#6b3f1d" stroke-width="7"/>
      ${mirrored(2338, 800, scroll, -1, 1, 26)}${mirrored(2338, 800, scroll, -1, -1, 26)}<circle cx="2314" cy="800" r="30" fill="#e9a08a" stroke="#6b3f1d" stroke-width="7"/>`;
  }

  function compass(x, y) {
    let rays = '';
    for (let i = 0; i < 32; i++) {
      const t = (i / 32) * Math.PI * 2;
      const r = i % 8 === 0 ? 128 : i % 4 === 0 ? 100 : 74;
      rays += `M0 0L${num(Math.sin(t) * r)} ${num(-Math.cos(t) * r)}`;
    }
    const star = (long, waist) => Array.from({ length: 8 }, (_, i) => {
      const t = (i / 8) * Math.PI * 2;
      const r = i % 2 ? waist : long;
      return `${i ? 'L' : 'M'}${num(Math.sin(t) * r)} ${num(-Math.cos(t) * r)}`;
    }).join('') + 'Z';
    const names = [['N', 0, -142], ['E', 148, 14], ['S', 0, 168], ['W', -150, 14], ['NE', 102, -90], ['SE', 102, 116], ['SW', -102, 116], ['NW', -102, -90]]
      .map(([n, dx, dy]) => words(dx, dy, n, n.length > 1 ? 30 : 44, { halo: false })).join('');
    return at(x, y, `<path d="${rays}" stroke="${INK}" stroke-width="1.4" opacity=".65"/><circle r="66" fill="none" stroke="${INK}" stroke-width="2"/><circle r="52" fill="none" stroke="${INK}" stroke-width="1.2" stroke-dasharray="4 6"/>
      <g transform="rotate(45)"><path d="${star(78, 16)}" fill="#d9c79a" stroke="${INK}" stroke-width="2"/></g>
      <path d="${star(118, 18)}" fill="#f3e4bd" stroke="${INK}" stroke-width="2.6"/><path d="M0 0L0-118L13-13ZM0 0L118 0L13 13ZM0 0L0 118L-13 13ZM0 0L-118 0L-13-13Z" fill="${INK}"/>
      <circle r="11" fill="#c4492f" stroke="${INK}" stroke-width="2"/>${names}`);
  }

  const FROST = '<path d="M-86 30l28-70l22 26l26-60l30 46l18-22l34 80z" fill="#fdfbf2" stroke="#7a6445" stroke-width="2.6" stroke-linejoin="round"/><path d="M-30-74l6 104M32-28l-6 58" fill="none" stroke="#7fb2bd" stroke-width="3"/>';

  function still(world) {
    const parchment = torn(62, 40, WIDTH - 62, HEIGHT - 40, 30, 11);
    const water = torn(185, 150, WIDTH - 185, HEIGHT - 150, 74, 53, 38);
    let stains = '';
    for (let i = 0; i < 70; i++) {
      stains += `<ellipse cx="${num(70 + roll(i + 100) * (WIDTH - 140))}" cy="${num(50 + roll(i + 200) * (HEIGHT - 100))}" rx="${num(8 + roll(i + 300) ** 3 * 90)}" ry="${num(6 + roll(i + 400) ** 3 * 60)}"/>`;
    }
    const belt = (y, height, colour, opacity) => `<rect x="150" y="${y}" width="${WIDTH - 300}" height="${height}" fill="${colour}" opacity="${opacity}"/>`;
    const rule = y => `<path d="M190 ${y}H${WIDTH - 190}" stroke="#4f8c96" stroke-width="3" stroke-dasharray="3 9" stroke-linecap="round"/>`;
    return `<svg class="sea-map sea-base" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="paper" cx=".5" cy=".5" r=".62"><stop offset="0" stop-color="#f6e3ad"/><stop offset=".7" stop-color="#e6c27c"/><stop offset="1" stop-color="#b9813f"/></radialGradient>
        <radialGradient id="water" cx=".5" cy=".5" r=".65"><stop offset="0" stop-color="#c3e0db"/><stop offset=".65" stop-color="#a6d1d3"/><stop offset="1" stop-color="#84bac3"/></radialGradient>
        <pattern id="ripples" width="74" height="30" patternUnits="userSpaceOnUse"><path d="M4 8q9-5 18 0t18 0M40 23q7-4 14 0t14 0" fill="none" stroke="#5f9ca6" stroke-width="1.5" opacity=".55"/></pattern>
        <pattern id="cream" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="#f3ead0"/><g fill="#b69c6c"><circle cx="4" cy="5" r="1.1"/><circle cx="17" cy="11" r=".8"/><circle cx="9" cy="20" r=".9"/><circle cx="23" cy="23" r=".7"/></g></pattern>
      </defs>
      <rect x="-3000" y="-3000" width="${WIDTH + 6000}" height="${HEIGHT + 6000}" fill="#4a3d42"/>
      <path d="${parchment}" transform="translate(10 14)" fill="#000" opacity=".3"/>
      <path d="${parchment}" fill="url(#paper)" stroke="#8a5a26" stroke-width="4"/>
      <g fill="#8a5a1e" opacity=".07">${stains}</g>
      <rect x="118" y="88" width="${WIDTH - 236}" height="${HEIGHT - 176}" fill="none" stroke="#3d2e1f" stroke-width="4"/>
      <rect x="132" y="102" width="${WIDTH - 264}" height="${HEIGHT - 204}" fill="none" stroke="#8f3a26" stroke-width="14" stroke-dasharray="34 22" opacity=".8"/>
      <rect x="146" y="116" width="${WIDTH - 292}" height="${HEIGHT - 232}" fill="none" stroke="#3d2e1f" stroke-width="2.5"/>
      <path d="${water}" fill="none" stroke="#7a5a30" stroke-width="12" opacity=".4"/>
      <path d="${water}" fill="url(#water)" stroke="#6d5a42" stroke-width="3" stroke-linejoin="round"/>
      <path d="${water}" fill="url(#ripples)"/>
      <g>${belt(670, 62, '#f4f8ee', 0.66)}${belt(868, 62, '#f4f8ee', 0.66)}${belt(732, 136, '#dcefea', 0.34)}
        ${rule(670)}${rule(732)}${rule(868)}${rule(930)}</g>
      ${lore('doldrums', [[530, 714], [1870, 714], [530, 912], [1870, 912]].map(([x, y]) => words(x, y, 'DOLDRUMS', 36, { spacing: 24, halo: false, face: 'Georgia, serif' })).join(''))}
      ${words(330, 762, 'The Current: Far Reach', 30, { fill: RED })}${words(2050, 766, 'The Current: Gentle Reach', 30, { fill: RED })}
      ${seaName(430, 440, 'Wonder')}${seaName(2030, 330, 'Dawn')}${seaName(430, 1140, 'Hearth')}${seaName(2075, 1180, 'Dusk')}
      ${islets()}
      ${lore('frost', `${at(390, 235, FROST)}${words(390, 312, 'Frost Teeth', 30, { fill: RED })}`)}
      ${lore('volcano', `${land(coast(2095, 832, 72, 34, 91, 34))}${at(2095, 822, '<path d="M-44 16l30-54h28l32 54z" fill="#c08a68" stroke="#3d2e1f" stroke-width="2.6" stroke-linejoin="round"/><path d="M-14-38l8 16l8-10l8 12l4-18z" fill="#d9542f" stroke="#3d2e1f" stroke-width="2"/>')}${words(2095, 896, 'Old Grumbler', 30, { fill: RED })}`)}
      ${lore('wreck', `${at(1990, 1425, '<g transform="rotate(-18)"><path d="M-52 4h100l-20 24h-62z" fill="#9a6b45" stroke="#3d2e1f" stroke-width="2.6"/><path d="M-4 4v-56M22 4v-36" stroke="#3d2e1f" stroke-width="5"/><path d="M-2-48l28 20l-9 5l13 15h-32z" fill="#f4ecd0" stroke="#3d2e1f" stroke-width="2"/></g>')}${words(1990, 1482, 'The Patience', 28, { fill: RED })}`)}
      ${spine()}
      ${lore('home', `${land(coast(HOME.x, HOME.y, 66, 40, 23, 40))}${at(HOME.x, HOME.y - 6, '<path d="M-24 14v-24l20-16l20 16v24z" fill="#f8f1dc" stroke="#3d2e1f" stroke-width="2.6"/><path d="M-30-8l26-22l26 22z" fill="#c4492f" stroke="#3d2e1f" stroke-width="2.4"/><path d="M-10 14v-14h12v14" fill="#7aa9b4" stroke="#3d2e1f" stroke-width="2"/><path d="M24 16l4-44h10l4 44z" fill="#f8f1dc" stroke="#3d2e1f" stroke-width="2.4"/><path d="M26-28h14l-7-10z" fill="#c4492f"/>')}${words(HOME.x, HOME.y + 74, 'Home', 34)}`)}
      ${at(350, 1382, compass(0, 0), 0.84)}
      ${world.hidden.map(hiddenIsland).join('')}
      ${world.islands.map(knownIsland).join('')}
      ${words(2040, 1330, 'past the edge of every chart', 26, { fill: RED, opacity: 0.85 })}${words(2040, 1360, 'lies the last island', 26, { fill: RED, opacity: 0.85 })}
      ${ornaments()}
    </svg>`;
  }

  /* ---------- everything that moves, drawn in the same ink ---------- */

  function swirls() {
    let out = '';
    for (let i = 0; i < 74; i++) {
      const x = 230 + (i % 37) * 53 + roll(i + 800) * 30;
      const y = 752 + Math.floor(i / 37) * 62 + roll(i + 900) * 34;
      if (Math.abs(x - 1200) < 215 || Object.values(KNOWN).concat(UNKNOWN).some(p => Math.hypot(p.x - x, p.y - y) < 100)) continue;
      const flip = i % 2 ? -1 : 1;
      out += `M${num(x)} ${num(y)}c${18 * flip}-20 ${42 * flip}-4 ${32 * flip} 8c${-7 * flip} 9 ${-20 * flip} 1 ${-13 * flip}-6`;
    }
    return `<g class="current"><path d="${out}" fill="none" stroke="#4f8c96" stroke-width="3" stroke-linecap="round" opacity=".7"/></g>`;
  }

  const sleeperInk = () => {
    const hump = (x, order) => at(x, 600, `<g class="breathe" ${delay(order * 0.9)}><path d="M-34 4A34 34 0 0 1 34 4" fill="none" stroke="#3d2e1f" stroke-width="27" stroke-linecap="round"/><path d="M-34 4A34 34 0 0 1 34 4" fill="none" stroke="#7fa58a" stroke-width="21" stroke-linecap="round"/><path d="M-20-32l8-18l8 14M6-36l10-16l6 18" fill="#d9822b" stroke="#3d2e1f" stroke-width="2"/></g><path d="M-52 10q14-8 28 0t28 0t28 0t20 0" fill="none" stroke="#4f8c96" stroke-width="3.5" stroke-linecap="round"/>`);
    const head = at(1930, 586, `<g class="breathe"><path d="M-34 22c-8-46 24-70 56-62c24 6 40 24 52 30c10 8 4 24-12 26c-30 6-42-6-58 12z" fill="#7fa58a" stroke="#3d2e1f" stroke-width="3" stroke-linejoin="round"/><path d="M-6-38c-4-22 6-32 16-34c-4 12 0 22 6 32M-26-22c-14-12-14-26-8-34c4 12 10 20 22 26" fill="#f3e4bd" stroke="#3d2e1f" stroke-width="2.4"/><g class="blink"><circle cx="24" cy="-14" r="8" fill="#f3c15a" stroke="#3d2e1f" stroke-width="2"/><circle cx="25" cy="-14" r="3" fill="#3d2e1f"/></g><path d="M20 8q22 8 48-4" fill="none" stroke="#3d2e1f" stroke-width="3"/></g><path d="M-52 26q14-8 28 0t28 0t28 0t28 0t28 0" fill="none" stroke="#4f8c96" stroke-width="3.5" stroke-linecap="round"/>`);
    return lore('sleeper', `${head}${hump(2045, 1)}${hump(2120, 2)}${hump(2188, 3)}${words(2070, 656, 'The Sleeper', 30, { fill: RED })}`);
  };

  const whaleInk = `<g class="bob"><path d="M-70 4c0-34 56-46 98-26c16 8 24 18 34 20l22-24c2 14-2 24-8 30c6 8 10 18 8 30l-22-22c-14 2-30 22-70 22c-38 0-62-10-62-30z" fill="#7f9fb0" stroke="#3d2e1f" stroke-width="3" stroke-linejoin="round"/><path d="M-66 14q34 10 70 4M-52 22q24 6 46 4" fill="none" stroke="#3d2e1f" stroke-width="1.6"/><circle cx="-42" cy="-2" r="4" fill="#3d2e1f"/></g>
    <g class="spout" fill="none" stroke="#f8f6ea" stroke-width="6" stroke-linecap="round"><path d="M-30-30q-4-24-24-26M-30-30q8-26 28-24M-30-30v-32"/></g>`;

  const tentacle = (x, y, turn, order, size) => at(x, y, `<g transform="rotate(${turn})"><g class="sway" ${delay(order)}><path d="M-13 2c-4-34 22-46 16-70c-3-14-18-18-23-8c-3 6 2 14 8 10c-2 8-18 6-19-6c-2-18 20-32 38-24c22 10 24 38 11 58c-8 14-5 28-5 40z" fill="#a9849a" stroke="#3d2e1f" stroke-width="3" stroke-linejoin="round"/></g></g><path d="M-26 6q10-7 20 0t20 0t18 0" fill="none" stroke="#4f8c96" stroke-width="3.5" stroke-linecap="round"/>`, size);

  const FISH = '<path d="M13 0c-6-8-16-8-22-2l-9-7v18l9-7c6 6 16 6 22-2z"/>';
  const school = `<g fill="#a5603a" stroke="#3d2e1f" stroke-width="1.4">${[[0, 0], [-30, -15], [-28, 17], [-58, 0]].map(([x, y], i) => at(x, y, `<g class="wiggle" ${delay(i * 0.23)}>${FISH}</g>`)).join('')}</g>`;

  const SHIP = '<g transform="scale(1.6)"><path d="M1-36v32H-22z" fill="#fff8ec" stroke="#3d2e1f" stroke-width="2"/><path d="M5-30v26h19z" fill="#e9b48c" stroke="#3d2e1f" stroke-width="2"/><path d="M3-40v40" stroke="#3d2e1f" stroke-width="2.4"/><path d="M4-40l12 4l-12 5z" fill="#c4492f"/><path d="M-26 0h54l-10 14h-34z" fill="#8f4a2a" stroke="#3d2e1f" stroke-width="2"/></g>';

  function life(world) {
    const puff = i => `<circle class="puff" ${delay(i * 1.6)} r="15" fill="#f8f1dc" stroke="#7a6445" stroke-width="2" opacity="0"/>`;
    const sky = at(1815, 232, `<ellipse cy="74" rx="56" ry="12" fill="#3f6c73" opacity=".3"/><g class="float">${lore('sky', `<path d="M-62 0c14 30 34 24 40 46c8-12 16-12 22 8c8-24 22-16 30-30c10-6 22-14 30-24z" fill="#c9a679" stroke="#3d2e1f" stroke-width="2.6" stroke-linejoin="round"/><ellipse rx="64" ry="17" fill="#f3ead0" stroke="#3d2e1f" stroke-width="2.6"/><path d="M-30-4l8-22l8 22zM-10-8l10-30l10 30zM20-2l8-20l8 20z" fill="#8fa577" stroke="#3d2e1f" stroke-width="2"/>${words(0, 96, 'Cloudrest', 30, { fill: RED })}`)}</g>`);
    const bottle = `<g class="lore-spot" data-lore="bottle" tabindex="0" role="button" aria-label="A message in a bottle" transform="translate(870 1275)"><g class="bob"><circle r="40" fill="#fff" opacity="0"/><g transform="rotate(-24)" stroke="#3d2e1f" stroke-width="3"><rect x="-26" y="-13" width="44" height="26" rx="12" fill="#cfe6d6"/><rect x="16" y="-7" width="17" height="14" rx="3" fill="#cfe6d6"/><rect x="32" y="-6" width="9" height="12" rx="2" fill="#a9763f"/><rect x="-16" y="-5" width="24" height="10" rx="3" fill="#f8f1dc"/></g></g></g>`;
    return `<svg class="sea-map sea-life" xmlns="http://www.w3.org/2000/svg">
      ${swirls()}
      ${sleeperInk()}
      ${lore('whale', `${at(580, 232, whaleInk)}${words(580, 302, 'Old Barnaby', 28, { fill: RED })}`)}
      ${lore('kraken', `${tentacle(2140, 1045, 12, 0, 1.05)}${tentacle(2075, 1062, -16, 1.2, 0.8)}${tentacle(2196, 1070, 26, 2.1, 0.66)}${words(2130, 1105, 'Inkwell', 28, { fill: RED })}`)}
      ${at(2095, 772, `${puff(0)}${puff(1)}${puff(2)}`)}
      ${sky}
      <g opacity=".85">${swim('M520 1225 C 640 1180 700 1260 590 1280 C 470 1300 420 1260 520 1225 Z', 24, school)}${swim('M1820 1230 C 1930 1190 1980 1270 1870 1285 C 1760 1300 1720 1260 1820 1230 Z', 28, school, 8)}</g>
      ${bottle}
      <g class="my-ship" aria-hidden="true"><g class="bob">${SHIP}</g><path d="M-52 28q12-8 24 0t24 0t24 0t24 0" fill="none" stroke="#3f7f8a" stroke-width="4" stroke-linecap="round"/></g>
    </svg>`;
  }

  /* ---------- dragging, pinching and sailing ---------- */

  let current = null; // the map on screen, redrawn when the window changes size
  window.addEventListener('resize', () => current && current.apply());

  /* world: { islands: [{ id, name, sub, art, stage, x, y }], hidden: [slot], shipAt, bottle }
     view:  an object kept by the app, so the map reopens where you left it */
  function mount(holder, world, view, open) {
    holder.insertAdjacentHTML('afterbegin', still(world) + life(world)); // names are escaped inside
    const layers = [...holder.querySelectorAll('svg.sea-map')];
    const ship = holder.querySelector('.my-ship');
    const size = () => ({ w: holder.clientWidth || 390, h: holder.clientHeight || 600 });
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const minZoom = () => { const { w, h } = size(); return Math.min(w / WIDTH, h / HEIGHT) * 0.98; };

    function apply() {
      const { w, h } = size();
      view.k = clamp(view.k, minZoom(), 2);
      // Never drift off the chart. Zoomed right out, the whole of it sits in the middle.
      const keep = (v, seen, total) => (seen >= total ? total / 2 : clamp(v, seen / 2, total - seen / 2));
      view.x = keep(view.x, w / view.k, WIDTH);
      view.y = keep(view.y, h / view.k, HEIGHT);
      const box = `${view.x - w / 2 / view.k} ${view.y - h / 2 / view.k} ${w / view.k} ${h / view.k}`;
      layers.forEach(l => l.setAttribute('viewBox', box));
      // Your islands' names stay readable however far you zoom out.
      const grow = clamp(0.44 / view.k, 1, 1.9);
      holder.querySelectorAll('.tag').forEach(t => t.setAttribute('transform', `scale(${grow})`));
      holder.classList.toggle('far', view.k < 0.27);
    }

    // Start where your own islands are.
    function recentre() {
      const points = world.islands.concat(HOME);
      const xs = points.map(p => p.x);
      const ys = points.map(p => p.y);
      const { w, h } = size();
      view.k = clamp(Math.min(w / (Math.max(...xs) - Math.min(...xs) + 340), h / (Math.max(...ys) - Math.min(...ys) + 270)), 0.29, 0.9);
      view.x = (Math.max(...xs) + Math.min(...xs)) / 2;
      view.y = (Math.max(...ys) + Math.min(...ys)) / 2;
      apply();
    }

    // Zooms while the spot under your fingers stays put.
    function zoom(factor, point) {
      const box = holder.getBoundingClientRect();
      const dx = point ? point.x - box.left - box.width / 2 : 0;
      const dy = point ? point.y - box.top - box.height / 2 : 0;
      const x = view.x + dx / view.k;
      const y = view.y + dy / view.k;
      view.k = clamp(view.k * factor, minZoom(), 2);
      view.x = x - dx / view.k;
      view.y = y - dy / view.k;
      apply();
    }

    /* Your ship waits by the island you visited last, and sails to the one you tap. */
    const beside = island => (island ? { x: island.x - 138, y: island.y + 26 } : { x: HOME.x - 112, y: HOME.y + 40 });
    let shipAt = beside(world.islands.find(i => i.id === world.shipAt));
    const place = p => ship.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
    place(shipAt);
    let sailing = false;
    function sail(to, then) {
      if (STILL) { then(); return; }
      if (sailing) return;
      sailing = true;
      const from = shipAt;
      const began = performance.now();
      const step = now => {
        if (!holder.isConnected) return;
        const t = Math.min(1, (now - began) / 650);
        const eased = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
        shipAt = { x: from.x + (to.x - from.x) * eased, y: from.y + (to.y - from.y) * eased };
        place(shipAt);
        if (t < 1) requestAnimationFrame(step);
        else { sailing = false; then(); }
      };
      requestAnimationFrame(step);
    }

    /* A story about whatever you tapped. */
    function tell(id) {
      const [title, story] = id === 'bottle'
        ? ['A bottle washes up', world.bottle || 'The paper inside says: “Go gently. The sea is not going anywhere.”']
        : LORE[id];
      holder.querySelector('.lore')?.remove();
      const card = document.createElement('div');
      card.className = 'lore';
      card.setAttribute('role', 'status');
      const heading = document.createElement('b');
      heading.textContent = title;
      const text = document.createElement('p');
      text.textContent = story;
      const close = document.createElement('button');
      close.className = 'link';
      close.textContent = 'Sail on';
      close.addEventListener('click', () => card.remove());
      card.append(heading, text, close);
      holder.append(card);
    }

    function activate(target) {
      if (!target || !target.closest) return false;
      const island = target.closest('[data-island]');
      const mystery = target.closest('[data-mystery]');
      const story = target.closest('[data-lore]');
      if (island) {
        const goal = world.islands.find(i => i.id === island.dataset.island);
        sail(beside(goal), () => open.island(goal.id));
      } else if (mystery) {
        const spot = Number(mystery.dataset.mystery);
        sail(beside(UNKNOWN[spot]), () => open.mystery(spot));
      } else if (story) tell(story.dataset.lore);
      return Boolean(island || mystery || story);
    }

    // Creatures hold still while the chart is being moved, so dragging stays smooth.
    const moving = on => {
      holder.classList.toggle('moving', on);
      const creatures = layers[1];
      if (on) creatures.pauseAnimations(); else creatures.unpauseAnimations();
    };

    const fingers = new Map();
    let travelled = 0;
    let pressed = null;
    let lastTap = 0;
    const where = e => ({ x: e.clientX, y: e.clientY });
    const between = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const middle = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    const onSea = e => !e.target.closest('.map-tools, .lore'); // buttons are not the sea

    holder.addEventListener('pointerdown', e => {
      if (!onSea(e)) return;
      if (!fingers.size) { travelled = 0; pressed = e.target; }
      fingers.set(e.pointerId, where(e));
      try { holder.setPointerCapture(e.pointerId); } catch (err) { /* already gone */ }
    });
    holder.addEventListener('pointermove', e => {
      const before = fingers.get(e.pointerId);
      if (!before) return;
      const now = where(e);
      fingers.set(e.pointerId, now);
      if (travelled > 10 || fingers.size > 1) moving(true);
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
      if (!fingers.delete(e.pointerId) || fingers.size) return;
      moving(false);
      if (e.type !== 'pointerup' || travelled > 10) return;
      if (activate(pressed)) return;
      holder.querySelector('.lore')?.remove();
      if (Date.now() - lastTap < 320) zoom(1.7, where(e)); // double tap on open sea
      lastTap = Date.now();
    };
    holder.addEventListener('pointerup', lift);
    holder.addEventListener('pointercancel', lift);
    holder.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.0016), where(e)); }, { passive: false });
    holder.addEventListener('keydown', e => {
      if (onSea(e) && (e.key === 'Enter' || e.key === ' ') && activate(e.target)) e.preventDefault();
    });
    holder.addEventListener('click', e => { if (e.detail === 0 && onSea(e)) activate(e.target); }); // screen readers
    holder.addEventListener('gesturestart', e => e.preventDefault()); // stop Safari zooming the whole page

    current = { apply };
    if (view.k) apply(); else recentre();
    return { zoomIn: () => zoom(1.4), zoomOut: () => zoom(1 / 1.4), recentre };
  }

  return { mount, KNOWN, UNKNOWN };
})();
