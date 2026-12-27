/* The world map, used like any maps app: drag, fling, pinch, search. It has no edges:
   sail far enough east and you come round from the west.

   The layout follows the world of One Piece (the Red Line, Reverse Mountain, the Grand Line between
   two Calm Belts, and four Blues), with this app's own coastlines. The islands are yours.
   The last island is deliberately never drawn. */
const SeaMap = (() => {
  'use strict';

  // How far apart things lie. Positions below are multiplied by this; drawings keep their size.
  const S = 1.7;
  const W = 4000 * S; // once round the world
  const H = 2400 * S; // pole to pole
  const HOME = { x: 2330 * S, y: 790 * S };

  const SEAS = {
    mind: { sea: 'North Blue', kind: 'Mind', colour: '#3b6e91', centre: [1250, 560] },
    creativity: { sea: 'East Blue', kind: 'Creativity', colour: '#e4572e', centre: [2760, 560] },
    hands: { sea: 'West Blue', kind: 'Hands', colour: '#d98312', centre: [1250, 1860] },
    movement: { sea: 'South Blue', kind: 'Movement', colour: '#4f8a62', centre: [2760, 1860] },
    line: { sea: 'Grand Line', kind: 'Adventure', colour: '#6f5f9c', centre: [2560, 1200] }
  };

  Object.values(SEAS).forEach(s => { s.centre = s.centre.map(v => v * S); });

  // Where your built-in islands lie, each in the sea of its kind.
  const KNOWN = {
    reading: { x: 1430, y: 500 }, curiosity: { x: 1240, y: 770 },
    piano: { x: 2540, y: 480 }, watercolour: { x: 2720, y: 740 },
    magic: { x: 1490, y: 1720 }, sewing: { x: 1230, y: 1990 },
    explore: { x: 2540, y: 1190 }
  };
  Object.values(KNOWN).forEach(p => { p.x *= S; p.y *= S; });
  // Islands you have not discovered yet. A goal you add takes one of these places.
  const UNKNOWN = [
    ['mind', 870, 400], ['mind', 640, 700], ['mind', 1610, 260],
    ['creativity', 3060, 390], ['creativity', 3330, 700], ['creativity', 2510, 230],
    ['hands', 880, 1720], ['hands', 620, 2050], ['hands', 1640, 2200],
    ['movement', 2420, 1750], ['movement', 2790, 1980], ['movement', 3170, 1700],
    ['line', 1480, 1195], ['line', 3040, 1215], ['line', 560, 1200]
  ].map(([sea, x, y]) => ({ sea, x: x * S, y: y * S }));

  const FACTS = {
    redline: ['Red Line', 'A wall of red mountains that runs right round the world, from pole to pole and back.'],
    reverse: ['Reverse Mountain', 'Where the currents of the four Blues climb a mountain and pour down into the Grand Line. The only welcome way in.'],
    capes: ['Twin Capes', 'The first shore on the Grand Line. Catch your breath, and check your compass.'],
    geoise: ['Mary Geoise', 'The other place where the Grand Line meets the Red Line, high on top of the wall. Beyond it, the New World.'],
    calm: ['Calm Belt', 'No wind, no current, and very large sleepers underneath. A small quest is enough to catch a breeze again.'],
    kings: ['Sea King', 'It has slept in the Calm Belt for a thousand years. Some say it opens one eye whenever somebody begins something new.'],
    home: ['Home', 'Every voyage starts here, and you can always come back to rest.']
  };

  const STILL = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const roll = seed => { const n = Math.sin(seed * 127.1 + 0.7) * 43758.5453; return n - Math.floor(n); };
  const num = v => v.toFixed(1);
  const at = (x, y, inner, scale = 1) => `<g transform="translate(${x} ${y})${scale === 1 ? '' : ` scale(${scale})`}">${inner}</g>`;
  const delay = s => `style="animation-delay:-${s}s"`;
  const wrapX = x => ((x % W) + W) % W;
  const shortest = dx => wrapX(dx + W / 2) - W / 2;

  /* ---------- coastlines ---------- */

  // Breaks each straight edge into a ragged one.
  function ragged(points, seed, depth = 4, rough = 0.3) {
    let ring = points;
    for (let level = 0; level < depth; level++) {
      const next = [];
      for (let i = 0; i < ring.length; i++) {
        const [ax, ay] = ring[i];
        const [bx, by] = ring[(i + 1) % ring.length];
        const shift = (roll(seed + level * 977 + i * 13) - 0.5) * rough;
        next.push(ring[i], [(ax + bx) / 2 - (by - ay) * shift, (ay + by) / 2 + (bx - ax) * shift]);
      }
      ring = next;
    }
    return `${ring.map(([x, y], i) => `${i ? 'L' : 'M'}${num(x)} ${num(y)}`).join('')}Z`;
  }

  const blob = (cx, cy, rx, ry, seed, depth = 3) => ragged(Array.from({ length: 9 }, (_, i) => {
    const t = (i / 9) * Math.PI * 2;
    const r = 0.72 + roll(seed + i) * 0.55;
    return [cx + Math.cos(t) * rx * r, cy + Math.sin(t) * ry * r];
  }), seed, depth, 0.42);

  const shore = d => `<path d="${d}" fill="none" stroke="#c5eaf1" stroke-width="30" stroke-linejoin="round"/><path d="${d}" transform="translate(0 14)" fill="#d99a62"/><path d="${d}" fill="#f9dfae"/>`;  const MARKS = {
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

  // A flat mountain: a lit side, a shaded side and a cap of snow.
  const mountain = (x, y, s) => `<g transform="translate(${num(x)} ${num(y)}) scale(${s})"><path d="M-30 0l30-48l30 48z" fill="#d98e6c"/><path d="M0-48l30 48H0z" fill="#b96d52"/><path d="M-10-32l10-16l10 16l-6-4l-4 5l-4-5z" fill="#fff8f0"/></g>`;
  const tree = (x, y, s) => `<g transform="translate(${num(x)} ${num(y)}) scale(${s})"><path d="M0 0v-14" stroke="#8c5a3c" stroke-width="5" stroke-linecap="round"/><circle cy="-22" r="14" fill="#5e9470"/><circle cx="-4" cy="-26" r="7" fill="#7fae8f"/></g>`;

  const green = (cx, cy, rx, ry, seed) => `<path d="${blob(cx, cy, rx, ry, seed, 2)}" fill="#9dcb8a"/>`;
  const peaks = (seed, count, place) => {
    let d = '';
    for (let i = 0; i < count; i++) {
      const [x, y] = place(roll(seed + i), roll(seed + i + 500), i);
      d += `M${num(x)} ${num(y)}l13-19l13 19M${num(x + 13)} ${num(y - 19)}l4 13`;
    }
    const spots = [];
    for (let i = 0; i < count; i += 2) spots.push(place(roll(seed + i), roll(seed + i + 500), i));
    return spots.sort((a, b) => a[1] - b[1]).map(([x, y], i) => mountain(x + 13, y + 14, (1 + roll(seed + i) * 0.6) / S)).join('');
  };

  // The half-widths of the Red Line at each latitude, before it is made ragged.
  const NORTH = [[-1300, 320, 300], [-640, 190, 250], [-200, 290, 240], [120, 250, 290], [260, 150, 160], [390, 300, 250], [520, 140, 130], [690, 200, 260], [850, 115, 120], [950, 130, 135], [1045, 120, 125]];
  const SOUTH = [[1355, 125, 120], [1450, 135, 130], [1590, 240, 210], [1740, 125, 140], [1930, 290, 310], [2090, 165, 150], [2240, 270, 230], [2420, 180, 200], [2800, 300, 260], [3200, 170, 220], [3700, 320, 300]];

  function redLine() {
    const side = (rows, sign, column) => rows.map(row => [2000 + sign * row[column], row[0]]);
    const north = [...side(NORTH, -1, 1), [1988, 1172], [2012, 1172], ...side(NORTH, 1, 2).reverse()];
    const south = [[1988, 1228], ...side(SOUTH, -1, 1), ...side(SOUTH, 1, 2).reverse(), [2012, 1228]];
    // The two side capes of Reverse Mountain, with canals left between all four pieces.
    const west = [[1978, 1198], [1884, 1086], [1790, 1062], [1742, 1132], [1668, 1198], [1738, 1268], [1794, 1340], [1884, 1314], [1978, 1204]];
    const east = [[2022, 1198], [2116, 1086], [2214, 1058], [2262, 1136], [2338, 1204], [2258, 1270], [2208, 1342], [2116, 1314], [2022, 1204]];
    const pieces = [ragged(north, 11, 4, 0.26), ragged(south, 23, 4, 0.26), ragged(west, 31, 3, 0.13), ragged(east, 47, 3, 0.13)];
    const inside = (rows, seed, count) => peaks(seed, count, (u, v) => {
      const y = rows[0][0] + v * (rows[rows.length - 1][0] - rows[0][0]);
      const i = Math.max(0, rows.findIndex(r => r[0] >= y) - 1);
      const [y0, a0, b0] = rows[i];
      const [y1, a1, b1] = rows[i + 1] || rows[i];
      const t = y1 === y0 ? 0 : (y - y0) / (y1 - y0);
      const left = (a0 + (a1 - a0) * t) * 0.72;
      const right = (b0 + (b1 - b0) * t) * 0.72;
      return [2000 - left + u * (left + right) - 13, y];
    });
    return `${pieces.map(shore).join('')}
      ${inside(NORTH, 100, 96)}${inside(SOUTH, 900, 96)}
      ${peaks(300, 8, (u, v) => [1700 + u * 170, 1150 + v * 110])}${peaks(330, 8, (u, v) => [2120 + u * 170, 1150 + v * 110])}
      <circle cx="2000" cy="1200" r="17" fill="#68b6c9"/>`;
  }

  // The same wall on the far side of the world, where the map joins up.
  function farRedLine() {
    const wall = [[-240, -1300], [-150, -600], [-260, 0], [-170, 200], [-240, 420], [-110, 640], [-175, 900], [-140, 1200], [-185, 1500], [-105, 1760], [-250, 2000], [-150, 2200], [-270, 2400], [-140, 3000], [-240, 3700],
      [250, 3700], [130, 3000], [260, 2400], [160, 2150], [260, 1950], [110, 1720], [190, 1480], [150, 1200], [180, 940], [105, 680], [250, 430], [160, 210], [270, 0], [140, -600], [250, -1300]];
    return `${shore(ragged(wall, 61, 4, 0.26))}${peaks(1500, 130, (u, v) => [-95 + u * 165, -1100 + v * 4600])}
      ${at(0, 1190, '<path d="M-52 26v-44l16-16l12 14v-30l24-20l24 20v30l12-14l16 16v44z" fill="#fff8ec" stroke="#6d5332" stroke-width="3" stroke-linejoin="round"/><path d="M-10 26v-20a10 10 0 0 1 20 0v20" fill="#c9a06a" stroke="#6d5332" stroke-width="3"/>')}`;
  }

  /* ---------- the other islands of the world, unnamed ---------- */

  const WILD = [
    // North Blue
    [300, 230, 120, 70], [620, 200, 70, 46], [950, 180, 90, 60], [420, 480, 150, 75], [330, 720, 80, 60], [820, 620, 75, 55], [1120, 330, 100, 62], [1700, 640, 60, 90], [700, 860, 55, 36], [1560, 850, 45, 30], [1000, 540, 40, 30],
    // East Blue
    [2280, 260, 70, 46], [2860, 190, 150, 85], [3240, 230, 90, 60], [3560, 330, 170, 120], [3700, 560, 70, 60], [2320, 540, 60, 46], [3000, 560, 95, 70], [3130, 640, 80, 55], [3520, 790, 85, 55], [2220, 880, 40, 28], [3720, 850, 45, 32], [2950, 880, 50, 34],
    // West Blue
    [340, 1660, 150, 110], [520, 1850, 80, 150], [330, 2200, 130, 80], [760, 2230, 110, 70], [1020, 1590, 70, 50], [1010, 2240, 90, 55], [1420, 2100, 75, 55], [1640, 1900, 55, 75], [1700, 1570, 60, 44], [720, 1560, 45, 32],
    // South Blue
    [2300, 2050, 75, 120], [2560, 1580, 90, 55], [2640, 2200, 130, 90], [3010, 1620, 60, 45], [3060, 2080, 70, 140], [3420, 1880, 160, 100], [3620, 1620, 70, 50], [3560, 2200, 110, 75], [2240, 1560, 55, 40], [3720, 2040, 55, 44]
  ];
  const spread = ([x, y, rx, ry]) => [x * S, y * S, rx, ry];
  const ON_LINE = [
    [330, 1150, 36, 28], [430, 1280, 26, 20], [690, 1130, 36, 30], [1010, 1290, 30, 22], [1040, 1120, 30, 24], [1340, 1285, 52, 40], [1600, 1290, 28, 20],
    [2420, 1100, 24, 18], [2720, 1270, 64, 42], [2860, 1130, 40, 30], [3190, 1110, 34, 34], [3320, 1280, 30, 22], [3650, 1140, 30, 24]
  ];

  function wildIslands() {
    const big = WILD.map(spread).map(([x, y, rx, ry], i) => `${shore(blob(x, y, rx, ry, 700 + i * 7))}${green(x, y, rx * 0.68, ry * 0.62, 1700 + i)}${tree(x - rx * 0.24, y + 6, 1)}`).join('');
    const small = ON_LINE.map(spread).map(([x, y, rx, ry], i) => shore(blob(x, y, rx, ry, 2100 + i * 9, 2))).join('');
    let dots = '';
    for (let i = 0; i < 80; i++) {
      const x = (180 + roll(i + 6000) * 3650) * S;
      const y = (i % 4 === 3 ? 1085 + roll(i + 7000) * 230 : 120 + roll(i + 7000) * 2160) * S;
      if (Math.abs(x - 2000 * S) < 380 * S || (y > 900 * S && y < 1500 * S && i % 4 !== 3)) continue;
      if (Object.values(KNOWN).concat(UNKNOWN, HOME).some(p => Math.hypot(p.x - x, p.y - y) < 300)) continue;
      dots += blob(x, y, 9 + roll(i) * 14, 7 + roll(i + 3) * 10, 4000 + i, 1);
    }
    // a ring of little islands, an island inside rings, a round walled one and one on a cloud
    let ring = '';
    for (let i = 0; i < 16; i++) {
      const t = (i / 16) * Math.PI * 2;
      ring += blob(830 * S + Math.cos(t) * 92, 1200 * S + Math.sin(t) * 66, 13, 11, 5200 + i, 1);
    }
    ring += blob(830 * S, 1200 * S, 34, 25, 5300, 2);
    const rings = [104, 74, 44].map((r, i) => `<ellipse cx="${1180 * S}" cy="${1210 * S}" rx="${r}" ry="${r * 0.78}" fill="${i % 2 ? '#68b6c9' : '#f4ebcf'}" stroke="#b39a66" stroke-width="3"/>`).join('');
    const walled = '<circle cx="3430" cy="1200" r="62" fill="#f4ebcf" stroke="#b39a66" stroke-width="3"/><circle cx="3430" cy="1200" r="38" fill="none" stroke="#b39a66" stroke-width="3"/><circle cx="3430" cy="1200" r="12" fill="#68b6c9" stroke="#b39a66" stroke-width="3"/>';
    const cloud = '<path d="M2925 1215q-30-4-24-30q4-24 32-18q4-30 38-28q30 2 34 26q30-6 34 20q4 26-26 30z" fill="#fffdf6" stroke="#b39a66" stroke-width="2.5"/>';
    return `${big}${small}<path d="${dots}${ring}" fill="#f9dfae" stroke="#d99a62" stroke-width="2" stroke-linejoin="round"/>${rings}<g transform="translate(${3430 * (S - 1)} ${1200 * (S - 1)})">${walled}</g><g transform="translate(${2925 * (S - 1)} ${1215 * (S - 1)})">${cloud}</g>`;
  }

  /* ---------- the still sea ---------- */

  const serif = 'font-family:Poppins,sans-serif;font-weight:700';
  const sans = weight => `font-family:Poppins,sans-serif;font-weight:${weight}`;
  // Names that keep the same size on screen however far you zoom.
  const name = (x, y, inner) => at(x * S, y * S, `<g class="place">${inner}</g>`);
  const words = (text, size, fill, { dy = 0, spacing = 0, face = serif, halo = '#ffffff' } = {}) =>
    `<text y="${dy}" text-anchor="middle" font-size="${size}" letter-spacing="${spacing}" fill="${fill}" stroke="${halo}" stroke-width="${size / 8}" stroke-opacity=".8" paint-order="stroke" style="${face}">${text}</text>`;
  const fact = (id, inner) => `<g data-lore="${id}" class="lore-spot">${inner}</g>`;

  const blueName = (x, y, seaId) => {
    const s = SEAS[seaId];
    return name(x, y, `${words(s.sea.toUpperCase(), 44, '#1f2233', { spacing: 4 })}${words(s.kind, 28, s.colour, { dy: 34, spacing: 1 })}`);
  };
  const calm = (x, y) => fact('calm', name(x, y, words('CALM BELT', 22, '#1f5c70', { spacing: 10, face: sans(600) })));

  // Everything that never changes, drawn once and repeated round the world.
  function geography() {
    let swirls = '';
    for (let i = 0; i < 130; i++) {
      const x = 40 + (i % 65) * 61 + roll(i + 800) * 24;
      const y = 1082 + Math.floor(i / 65) * 150 + roll(i + 900) * 70;
      if (Math.abs(x - 2000) < 420 || x < 250 || x > 3750) continue;
      const f = i % 2 ? -1 : 1;
      swirls += `M${num(x * S)} ${num(y * S)}c${16 * f}-18 ${38 * f}-4 ${29 * f} 7c${-6 * f} 8 ${-18 * f} 1 ${-12 * f}-5`;
    }
    const upright = y => name(2000, y, `<g transform="rotate(-90)">${words('RED LINE', 40, '#9c4431', { spacing: 14, halo: '#f4ebcf' })}</g>`);
    return `<g id="geography">
      <path d="${swirls}" fill="none" stroke="#d5f0f2" stroke-width="3" stroke-linecap="round" opacity=".55"/>
      ${fact('redline', `<g transform="scale(${S})">${redLine()}${farRedLine()}</g>`)}
      ${wildIslands()}
      ${blueName(980, 250, 'mind')}${blueName(3010, 270, 'creativity')}${blueName(930, 2030, 'hands')}${blueName(3000, 2180, 'movement')}
      ${calm(520, 993)}${calm(1300, 1413)}${calm(2580, 993)}${calm(3360, 1413)}
      ${name(3120, 1180, words('GRAND LINE · Paradise', 30, '#7a2f18', { spacing: 2 }))}${name(1000, 1100, words('GRAND LINE · New World', 30, '#7a2f18', { spacing: 2 }))}
      ${fact('redline', `${upright(640)}${upright(1800)}`)}
      ${fact('reverse', `<circle cx="${2000 * S}" cy="${1090 * S}" r="140" fill="#fff" opacity="0"/>${name(2000, 1085, `${words('Reverse', 26, '#3d2e1f', { halo: '#f4ebcf' })}${words('Mountain', 26, '#3d2e1f', { dy: 24, halo: '#f4ebcf' })}`)}`)}
      ${fact('capes', `${at(2318 * S, 1176 * S, '<path d="M-9 20l4-38h10l4 38z" fill="#fff8ec" stroke="#6d5332" stroke-width="3"/><path d="M-11-18h22l-11-14z" fill="#c4492f" stroke="#6d5332" stroke-width="2.5"/>')}${name(2250, 1300, words('Twin Capes', 24, '#3d2e1f', { halo: '#f4ebcf' }))}`)}
      ${fact('geoise', name(0, 1262, words('Mary Geoise', 26, '#3d2e1f', { halo: '#f4ebcf' })))}
    </g>`;
  }

  /* ---------- your islands, as map pins ---------- */

  // White symbols inside the pins.
  const ICON = {
    piano: 'M-7 5a4 3.4 0 1 0 8 0v-12l8-2v10a4 3.4 0 1 0 2 3v-18l-12 3v13a5 4 0 0 0-6 3z',
    reading: 'M-12-8q6-3 11 2v15q-5-4-11-2zM12-8q-6-3-11 2v15q5-4 11-2z',
    magic: 'M0-12l3 8l8 1l-6 6l2 8l-7-4l-7 4l2-8l-6-6l8-1z',
    beach: 'M0-12c-8 0-13 5-13 11s6 12 12 12c4 0 1-5 4-6s10 2 10-6S8-12 0-12zM-6-5a2.4 2.4 0 1 0 .1 0zM2-7a2.4 2.4 0 1 0 .1 0zM-7 3a2.4 2.4 0 1 0 .1 0z',
    sewing: 'M-9-12h18v4h-3v16h3v4h-18v-4h3v-16h-3zM-6-4h12v2h-12zM-6 2h12v2h-12z',
    walk: 'M0-13l5 12l-5 14l-5-14zM-13 0l13-4l13 4l-13 4z',
    curious: 'M-3-11a9 9 0 1 0 .1 0zM-3-7a5 5 0 1 1-.1 0zM3 3l4-3l7 9l-4 4z',
    summit: 'M-9 12v-25h3v2h15l-5 7l5 7h-15v9z',
    home: 'M-11 0l11-11l11 11h-3v11h-6v-7h-4v7h-6v-11z'
  };
  const pin = (art, colour) => `<path d="M0 0C-4-14-25-26-25-46a25 25 0 0 1 50 0C25-26 4-14 0 0z" fill="${colour}" stroke="#fff" stroke-width="3.5"/><path transform="translate(0 -46) scale(1.15)" d="${ICON[art] || ICON.summit}" fill="#fff" fill-rule="evenodd"/>`;
  const label = (title, sub, colour) => `${words(title, 31, '#1f2233', { dy: 34, face: sans(700), halo: '#fff' })}
    <g class="sub">${words(sub, 23, colour, { dy: 62, face: sans(600), halo: '#fff' })}</g>`;

  const nameCard = (title, sub, colour) => `<g class="card" transform="translate(0 26)"><rect x="-120" y="0" width="240" height="76" rx="24" fill="#fff"/>
    <text y="34" text-anchor="middle" font-size="30" fill="#1f2233" style="font-family:Poppins,sans-serif;font-weight:700">${title}</text>
    <g class="sub"><text y="62" text-anchor="middle" font-size="22" fill="${colour}" style="font-family:Poppins,sans-serif;font-weight:600">${sub}</text></g></g>`;

  function island(d, index, main) {
    const colour = SEAS[d.sea].colour;
    return `<g class="island" data-island="${esc(d.id)}"${main ? ` tabindex="0" role="button" aria-label="${esc(`${d.name}, ${d.sub}`)}"` : ' aria-hidden="true"'} transform="translate(${d.x} ${d.y})">
      <g class="pin">
        <ellipse cy="14" rx="104" ry="40" fill="#c5eaf1"/><ellipse cy="12" rx="88" ry="30" fill="#d99a62"/><ellipse cy="4" rx="88" ry="30" fill="#f9dfae"/><ellipse cy="0" rx="66" ry="21" fill="#8dc08a"/>
        ${at(-66, 6, PALM, 1.5)}${at(62, 8, PALM, 1.3)}
        ${at(0, -8, MARKS[d.art] || MARKS.summit, 2)}
        ${nameCard(esc(d.name), esc(d.sub), colour)}
      </g>
    </g>`;
  }

  function hidden(slot, main) {
    const p = UNKNOWN[slot];
    return `<g class="mystery" data-mystery="${slot}"${main ? ' tabindex="0" role="button" aria-label="An island you have not discovered yet"' : ' aria-hidden="true"'} transform="translate(${p.x} ${p.y})">
      <path d="${blob(0, 4, 62, 42, 200 + slot * 5)}" fill="#e9ecdf" fill-opacity=".8" stroke="#8d9a94" stroke-width="3" stroke-dasharray="8 8" stroke-linejoin="round"/>
      <g class="pin"><circle cy="-4" r="19" fill="#fff" stroke="#8d9a94" stroke-width="3"/><text y="5" text-anchor="middle" font-size="26" font-weight="700" fill="#6d7a75">?</text></g>
    </g>`;
  }

  const home = main => `<g data-lore="home" class="lore-spot"${main ? ' tabindex="0" role="button" aria-label="Home"' : ' aria-hidden="true"'} transform="translate(${HOME.x} ${HOME.y})">
    ${shore(blob(0, 6, 60, 40, 23))}<g class="pin">${pin('home', '#1f2233')}${words('Home', 27, '#1f2233', { dy: 32, face: sans(700), halo: '#fff' })}</g></g>`;

  function base(world) {
    const band = (y, height, colour) => `<rect x="${-3 * W}" y="${y * S}" width="${7 * W}" height="${height * S}" fill="${colour}"/>`;
    const rule = y => `<path d="M${-3 * W} ${y * S}H${4 * W}" stroke="#d5f0f2" stroke-width="3" stroke-dasharray="4 12"/>`;
    const copies = [-W, 0, W];
    return `<svg class="sea-map sea-base" xmlns="http://www.w3.org/2000/svg">
      <defs>${geography()}</defs>
      <rect x="${-3 * W}" y="${-3 * H}" width="${7 * W}" height="${7 * H}" fill="#7ec6d3"/>
      ${band(930, 120, '#a5dade')}${band(1050, 300, '#68b6c9')}${band(1350, 120, '#a5dade')}
      ${rule(930)}${rule(1050)}${rule(1350)}${rule(1470)}
      ${copies.map(x => `<use data-copy="${x}" href="#geography" x="${x}"/>`).join('')}
      ${copies.map(x => `<g data-copy="${x}"${x ? '' : ' class="world-mid"'} transform="translate(${x} 0)">${world.hidden.map(s => hidden(s, !x)).join('')}${home(!x)}${world.islands.map((d, i) => island(d, i, !x)).join('')}</g>`).join('')}
    </svg>`;
  }

  /* ---------- everything that moves ---------- */

  const swim = (path, seconds, inner, begin = 0) => (STILL ? '' : `<g transform="scale(${S})"><g><g transform="scale(${1 / S})">${inner}</g><animateMotion dur="${seconds}s" begin="-${begin}s" repeatCount="indefinite" rotate="auto" path="${path}"/></g></g>`);

  const seaKing = (x, y, order, colour) => at(x * S, y * S, `<g data-lore="kings" class="lore-spot">
    <g class="breathe" ${delay(order)}>
      <path d="M-86 4a26 26 0 0 1 52 0M-12 6a32 30 0 0 1 64 0" fill="none" stroke="${colour}" stroke-width="20" stroke-linecap="round"/>
      <path d="M78 10c-4-34 20-52 44-44c14 6 24 16 34 20c8 4 4 16-8 18c-22 4-34-4-46 8z" fill="${colour}"/>
      <circle cx="120" cy="-20" r="6" fill="#ffe59a"/><circle cx="121" cy="-20" r="2.5" fill="#1f2233"/>
      <path d="M96-36l4-18l10 14" fill="#f4ebcf"/>
    </g>
    <path d="M-108 14q14-8 28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0" fill="none" stroke="#eaf8f8" stroke-width="5" stroke-linecap="round"/>
  </g>`, 0.82);

  const FISH = '<path d="M13 0c-6-8-16-8-22-2l-9-7v18l9-7c6 6 16 6 22-2z"/>';
  const school = colour => `<g fill="${colour}">${[[0, 0], [-30, -15], [-28, 17], [-58, 0]].map(([x, y], i) => at(x, y, `<g class="wiggle" ${delay(i * 0.23)}>${FISH}</g>`)).join('')}</g>`;
  const WHALE = '<path d="M62 0c0-30-40-40-76-28c-22 8-36 20-52 24l-26-22c2 12 4 20 10 26c-6 6-8 14-10 26l26-22c16 4 30 16 52 24c36 12 76 2 76-28z" fill="#5c86a8"/><circle cx="40" cy="-11" r="3.5" fill="#1f2233"/><circle cx="40" cy="11" r="3.5" fill="#1f2233"/>';

  const creatures = () => `${seaKing(760, 990, 0, '#4f8a78')}${seaKing(3300, 996, 1.4, '#7a6aa8')}${seaKing(2860, 1412, 2.6, '#4f8a78')}${seaKing(1050, 1415, 3.3, '#a3705c')}
    ${swim('M520 330 C 760 230 960 420 760 480 C 520 540 350 420 520 330 Z', 46, WHALE)}
    ${swim('M2760 1760 C 3000 1660 3200 1860 2980 1900 C 2740 1940 2600 1840 2760 1760 Z', 34, school('#e2774a'))}
    ${swim('M2280 640 C 2420 590 2460 700 2350 700 C 2230 710 2180 670 2280 640 Z', 24, school('#f0b33c'), 7)}
    ${swim('M700 1920 C 850 1840 980 1980 840 2030 C 690 2070 590 1980 700 1920 Z', 30, school('#f6f0da'), 11)}`;

  const SHIP = '<g class="bob"><g transform="scale(1.5)"><path d="M1-36v32H-22z" fill="#fff" stroke="#3d2e1f" stroke-width="2"/><path d="M5-30v26h19z" fill="#ffd9c3" stroke="#3d2e1f" stroke-width="2"/><path d="M3-40v40" stroke="#3d2e1f" stroke-width="2.4"/><path d="M4-40l12 4l-12 5z" fill="#d6483c"/><path d="M-26 0h54l-10 14h-34z" fill="#8f4a2a" stroke="#3d2e1f" stroke-width="2"/></g></g><path d="M-48 26q12-8 24 0t24 0t24 0t24 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>';
  const BOTTLE = '<g class="bob"><circle r="40" fill="#fff" opacity="0"/><g transform="rotate(-24)" stroke="#3d2e1f" stroke-width="3"><rect x="-26" y="-13" width="44" height="26" rx="12" fill="#dff3e6"/><rect x="16" y="-7" width="17" height="14" rx="3" fill="#dff3e6"/><rect x="32" y="-6" width="9" height="12" rx="2" fill="#a9763f"/><rect x="-16" y="-5" width="24" height="10" rx="3" fill="#fff8ec"/></g></g>';

  const life = () => `<svg class="sea-map sea-life" xmlns="http://www.w3.org/2000/svg">
    ${[-W, 0, W].map(x => `<g data-copy="${x}"${x ? ' aria-hidden="true"' : ' class="world-mid"'} transform="translate(${x} 0)">${creatures()}
      <g class="lore-spot" data-lore="bottle"${x ? '' : ' tabindex="0" role="button" aria-label="A message in a bottle"'} transform="translate(${2200 * S} ${700 * S})">${BOTTLE}</g>
      <g class="my-ship" aria-hidden="true">${SHIP}</g></g>`).join('')}
  </svg>`;

  /* ---------- using it like a maps app ---------- */

  let current = null; // the map on screen, redrawn when the window changes size
  window.addEventListener('resize', () => current && current.apply());

  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (k === 'class') node.className = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else if (v !== false && v !== undefined) node.setAttribute(k, v);
    });
    children.flat().filter(c => c !== null && c !== undefined && c !== false).forEach(c => node.append(c));
    return node;
  }

  /* world: { islands: [{ id, name, about, sub, art, stage, sea, x, y }], hidden: [slot], shipAt, bottle, away }
     view:  an object kept by the app, so the map reopens where you left it
     open:  { island(id), mystery(slot), away(), add() } */
  function mount(holder, world, view, open) {
    holder.insertAdjacentHTML('afterbegin', base(world) + life()); // names are escaped inside
    const layers = [...holder.querySelectorAll('svg.sea-map')];
    const worlds = [...holder.querySelectorAll('[data-copy]')];
    const ships = [...holder.querySelectorAll('.my-ship')];
    holder.querySelectorAll('.world-mid [data-lore="kings"]').forEach(n => {
      n.setAttribute('tabindex', '0');
      n.setAttribute('role', 'button');
      n.setAttribute('aria-label', FACTS.kings[0]);
    });
    const size = () => ({ w: holder.clientWidth || 390, h: holder.clientHeight || 700 });
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const minZoom = () => Math.max(size().w / W, size().h / (4600 * S), 0.1);
    const MAX = 1.8;

    function apply() {
      const { w, h } = size();
      view.k = clamp(view.k, minZoom(), MAX);
      view.x = wrapX(view.x); // no east or west edge
      const half = h / 2 / view.k;
      view.y = half * 2 >= H ? H / 2 : clamp(view.y, half, H - half);
      const box = `${view.x - w / 2 / view.k} ${view.y - half} ${w / view.k} ${h / view.k}`;
      layers.forEach(l => l.setAttribute('viewBox', box));
      // The world is repeated to make it endless: only draw the copies you can see.
      const reach = w / 2 / view.k + 320;
      worlds.forEach(n => {
        const left = Number(n.dataset.copy);
        const seen = left < view.x + reach && left + W > view.x - reach;
        if ((n.style.display !== 'none') !== seen) n.style.display = seen ? '' : 'none';
      });
      // Pins and names stay the same size on screen, as they do in a maps app.
      // zoomed far out, the name cards go and the drawings stay big enough to see
      const grow = view.k < 0.2 ? clamp(0.36 / view.k, 1.8, 3) : clamp(0.42 / view.k, 0.75, 1.6);
      holder.querySelectorAll('.pin').forEach(p => p.setAttribute('transform', `scale(${grow})`));
      holder.querySelectorAll('.place').forEach(p => p.setAttribute('transform', `scale(${clamp(0.42 / view.k, 0.7, 2.2)})`));
      holder.classList.toggle('far', view.k < 0.2);
    }

    let motion = 0;
    const halt = () => cancelAnimationFrame(motion);

    // Glides to a place, the short way round.
    function fly(x, y, k = view.k) {
      halt();
      if (STILL) { Object.assign(view, { x, y, k }); apply(); return; }
      const from = { ...view };
      const dx = shortest(x - from.x);
      const began = performance.now();
      const step = now => {
        if (!holder.isConnected) return;
        const t = Math.min(1, (now - began) / 550);
        const e = 1 - (1 - t) ** 3;
        view.x = from.x + dx * e;
        view.y = from.y + (y - from.y) * e;
        view.k = from.k * (k / from.k) ** e;
        apply();
        if (t < 1) motion = requestAnimationFrame(step);
      };
      motion = requestAnimationFrame(step);
    }

    // Where your ship is: by the island you visited last, or else near home.
    function atShip() {
      const last = world.islands.find(i => i.id === world.shipAt);
      const spot = last || { x: HOME.x + 270, y: HOME.y - 160 };
      return { x: spot.x, y: spot.y, k: clamp(size().w / 1100, 0.3, 0.6) };
    }
    const recentre = () => { const to = atShip(); fly(to.x, to.y, to.k); };

    // Zooms while the spot under your fingers stays put.
    function zoom(factor, point) {
      const box = holder.getBoundingClientRect();
      const dx = point ? point.x - box.left - box.width / 2 : 0;
      const dy = point ? point.y - box.top - box.height / 2 : 0;
      const x = view.x + dx / view.k;
      const y = view.y + dy / view.k;
      view.k = clamp(view.k * factor, minZoom(), MAX);
      view.x = x - dx / view.k;
      view.y = y - dy / view.k;
      apply();
    }

    /* ---- your ship ---- */
    const beside = p => ({ x: p.x - 215, y: p.y - 30 });
    let shipAt = beside(world.islands.find(i => i.id === world.shipAt) || HOME);
    const place = () => ships.forEach(s => s.setAttribute('transform', `translate(${num(wrapX(shipAt.x))} ${num(shipAt.y)})`));
    place();
    function sail(to) {
      if (STILL) { shipAt = to; place(); return; }
      const from = shipAt;
      const dx = shortest(to.x - from.x);
      const began = performance.now();
      const step = now => {
        if (!holder.isConnected) return;
        const t = Math.min(1, (now - began) / 700);
        const e = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
        shipAt = { x: from.x + dx * e, y: from.y + (to.y - from.y) * e };
        place();
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }

    /* ---- the card at the bottom ---- */
    const closeCard = () => holder.querySelector('.place-card')?.remove();
    function card(title, lines, action) {
      closeCard();
      const close = el('button', { class: 'card-close', 'aria-label': 'Close', onclick: closeCard }, '×');
      const go = action && el('button', { class: 'cta', onclick: action[1] }, action[0]);
      holder.append(el('div', { class: 'place-card', role: 'dialog', 'aria-label': title }, close, el('b', {}, title), lines.map(([text, colour]) => el('p', colour ? { style: `color:${colour}` } : {}, text)), go));
      return go || close;
    }

    function showIsland(d) {
      const s = SEAS[d.sea];
      sail(beside(d));
      return card(d.name, [[`${s.sea} · ${s.kind}`, s.colour], [d.sub]], ['Explore', () => open.island(d.id)]);
    }
    function showHidden(slot) {
      const s = SEAS[UNKNOWN[slot].sea];
      sail(beside(UNKNOWN[slot]));
      return card('Uncharted island', [[`${s.sea} · ${s.kind}`, s.colour], ['You have not discovered this one yet. No rush.']], ['I know what this is', () => open.mystery(slot)]);
    }
    function showFact(id) {
      if (id === 'bottle') return card('A bottle washes up', [[world.bottle || 'The paper inside says: “Go gently. The sea is not going anywhere.”']]);
      const [title, story] = FACTS[id];
      return card(title, [[story]]);
    }

    function activate(target, keyboard) {
      if (!target || !target.closest) return false;
      const isle = target.closest('[data-island]');
      const fog = target.closest('[data-mystery]');
      const story = target.closest('[data-lore]');
      let button = null;
      if (isle) button = showIsland(world.islands.find(i => i.id === isle.dataset.island));
      else if (fog) button = showHidden(Number(fog.dataset.mystery));
      else if (story) button = showFact(story.dataset.lore);
      if (button && keyboard) button.focus();
      return Boolean(button);
    }

    /* ---- search, the sea buttons and the zoom buttons ---- */
    const results = el('div', { class: 'results', hidden: '' });
    const search = el('input', { type: 'search', placeholder: 'Search your islands', 'aria-label': 'Search your islands', autocomplete: 'off', enterkeyhint: 'search' });
    const visit = d => {
      results.hidden = true;
      search.blur();
      fly(d.x, d.y + 40, Math.max(view.k, 0.55));
      showIsland(d);
    };
    function list() {
      const q = search.value.trim().toLowerCase();
      const found = world.islands.filter(d => `${d.name} ${d.about} ${SEAS[d.sea].sea} ${SEAS[d.sea].kind}`.toLowerCase().includes(q));
      results.replaceChildren(
        ...found.map(d => el('button', { onclick: () => visit(d) }, el('i', { style: `background:${SEAS[d.sea].colour}` }), el('span', {}, d.name, el('small', {}, `${d.about} · ${SEAS[d.sea].sea}`)))),
        ...(found.length ? [] : [el('p', {}, 'No island by that name yet.')]),
        el('button', { class: 'extra', onclick: open.add }, '+ Add a new island'),
        ...(world.away ? [el('button', { class: 'extra', onclick: open.away }, `Put away (${world.away})`)] : []));
      results.hidden = false;
    }
    search.addEventListener('focus', list);
    search.addEventListener('input', list);
    search.addEventListener('keydown', e => { if (e.key === 'Escape') { results.hidden = true; search.blur(); } });

    const toSea = id => {
      closeCard();
      const here = world.islands.filter(i => i.sea === id);
      const middle = here.length
        ? [here.reduce((sum, i) => sum + i.x, 0) / here.length, here.reduce((sum, i) => sum + i.y, 0) / here.length]
        : SEAS[id].centre;
      fly(middle[0], middle[1], Math.max(size().w / 1300, 0.26));
    };
    const chips = el('div', { class: 'sea-chips' }, Object.entries(SEAS).map(([id, s]) =>
      el('button', { onclick: () => toSea(id) }, el('i', { style: `background:${s.colour}` }), s.kind)));

    const svgIcon = d => { const t = document.createElement('template'); t.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`; return t.content.firstChild; };
    const tool = (text, d, action) => el('button', { class: 'round', 'aria-label': text, onclick: action }, svgIcon(d));
    holder.append(
      el('div', { class: 'map-top' }, el('div', { class: 'search' }, search), results, chips),
      el('div', { class: 'map-tools' },
        tool('Zoom in', 'M12 5v14M5 12h14', () => { halt(); zoom(1.5); }),
        tool('Zoom out', 'M5 12h14', () => { halt(); zoom(1 / 1.5); }),
        tool('Find my ship', 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 2v4M12 18v4M2 12h4M18 12h4', recentre)));

    /* ---- fingers ---- */
    // Creatures hold still while the map is being moved, so dragging stays smooth.
    const moving = on => {
      holder.classList.toggle('moving', on);
      if (on) layers[1].pauseAnimations(); else layers[1].unpauseAnimations();
    };
    const fingers = new Map();
    let travelled = 0;
    let pressed = null;
    let lastTap = 0;
    let trail = [];
    const where = e => ({ x: e.clientX, y: e.clientY });
    const between = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const middle = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    const onSea = e => !e.target.closest('.map-tools, .map-top, .place-card'); // buttons are not the sea

    holder.addEventListener('pointerdown', e => {
      if (!onSea(e)) return;
      halt();
      results.hidden = true;
      search.blur();
      if (!fingers.size) { travelled = 0; pressed = e.target; trail = []; }
      fingers.set(e.pointerId, where(e));
      try { holder.setPointerCapture(e.pointerId); } catch (err) { /* already gone */ }
    });
    holder.addEventListener('pointermove', e => {
      const before = fingers.get(e.pointerId);
      if (!before) return;
      const now = where(e);
      fingers.set(e.pointerId, now);
      if (fingers.size === 1) {
        travelled += between(before, now);
        if (travelled > 8) moving(true);
        view.x -= (now.x - before.x) / view.k;
        view.y -= (now.y - before.y) / view.k;
        trail.push({ ...now, t: performance.now() });
        if (trail.length > 5) trail.shift();
        apply();
      } else if (fingers.size === 2) {
        travelled = 100; // a pinch is never a tap
        moving(true);
        trail = [];
        const other = [...fingers].find(([id]) => id !== e.pointerId)[1];
        const from = middle(before, other);
        const to = middle(now, other);
        view.x -= (to.x - from.x) / view.k;
        view.y -= (to.y - from.y) / view.k;
        zoom(between(now, other) / Math.max(1, between(before, other)), to);
      }
    });
    // A flick keeps the sea gliding.
    function fling() {
      const first = trail[0];
      const last = trail[trail.length - 1];
      if (STILL || !first || first === last || performance.now() - last.t > 80) { moving(false); return; }
      const dt = Math.max(1, last.t - first.t);
      let vx = (last.x - first.x) / dt;
      let vy = (last.y - first.y) / dt;
      let before = performance.now();
      const step = now => {
        const ms = Math.max(0, Math.min(40, now - before));
        before = now;
        view.x -= (vx * ms) / view.k;
        view.y -= (vy * ms) / view.k;
        const slow = 0.994 ** ms;
        vx *= slow;
        vy *= slow;
        apply();
        if (holder.isConnected && Math.hypot(vx, vy) > 0.03) motion = requestAnimationFrame(step);
        else moving(false);
      };
      motion = requestAnimationFrame(step);
    }
    const lift = e => {
      if (!fingers.delete(e.pointerId) || fingers.size) return;
      if (e.type !== 'pointerup' || travelled > 10) { fling(); return; }
      moving(false);
      if (activate(pressed)) return;
      closeCard();
      if (Date.now() - lastTap < 320) zoom(1.8, where(e)); // double tap on open sea
      lastTap = Date.now();
    };
    holder.addEventListener('pointerup', lift);
    holder.addEventListener('pointercancel', lift);
    holder.addEventListener('wheel', e => { if (!onSea(e)) return; e.preventDefault(); halt(); zoom(Math.exp(-e.deltaY * 0.0016), where(e)); }, { passive: false });
    holder.addEventListener('keydown', e => {
      if (onSea(e) && (e.key === 'Enter' || e.key === ' ') && activate(e.target, true)) e.preventDefault();
    });
    holder.addEventListener('click', e => { if (e.detail === 0 && onSea(e)) activate(e.target, true); }); // screen readers
    holder.addEventListener('gesturestart', e => e.preventDefault()); // stop Safari zooming the whole page

    current = { apply };
    if (!view.k) Object.assign(view, atShip());
    apply();
  }

  return { mount, KNOWN, UNKNOWN, SEAS };
})();
