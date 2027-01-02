/* The world map, used like any maps app: drag, fling, pinch, search. It has no edges east or west:
   sail far enough and you come round again.

   The layout follows the world of One Piece (the Red Line, Reverse Mountain, the Grand Line between
   two Calm Belts, and four Blues), with this app's own coastlines. The islands are yours.
   The last island is deliberately never drawn. */
const SeaMap = (() => {
  'use strict';

  // Places are written on a 4000 × 2400 chart and spread out by S. Drawings keep their size,
  // so a bigger S means more open water between them.
  const S = 1.7;
  const W = 4000 * S; // once round the world
  const H = 2400 * S; // pole to pole
  const spot = ([x, y]) => ({ x: x * S, y: y * S });
  const HOME = spot([2330, 790]);

  const SEAS = {
    mind: { sea: 'North Blue', kind: 'Mind', colour: '#3b6e91', name: [980, 640] },
    creativity: { sea: 'East Blue', kind: 'Creativity', colour: '#e4572e', name: [3020, 650] },
    hands: { sea: 'West Blue', kind: 'Hands', colour: '#c2730c', name: [920, 1990] },
    movement: { sea: 'South Blue', kind: 'Movement', colour: '#3f7a52', name: [3110, 2090] },
    line: { sea: 'Grand Line', kind: 'Adventure', colour: '#6f5f9c', name: [3200, 1110] }
  };

  // Where your built-in islands lie, each in the sea of its kind.
  const KNOWN = Object.fromEntries(Object.entries({
    reading: [1430, 500], curiosity: [1240, 770], piano: [2540, 480], watercolour: [2720, 740],
    magic: [1490, 1720], sewing: [1230, 1990], explore: [2640, 1720]
  }).map(([id, place]) => [id, spot(place)]));

  // Islands you have not discovered yet. A goal you add takes one of these places.
  const UNKNOWN = [
    ['mind', 870, 400], ['mind', 640, 700], ['mind', 1440, 200],
    ['creativity', 3060, 390], ['creativity', 3360, 720], ['creativity', 2510, 210],
    ['hands', 880, 1700], ['hands', 600, 2060], ['hands', 1520, 2220],
    ['movement', 2420, 2100], ['movement', 2860, 1960], ['movement', 3170, 1680],
    ['line', 1480, 1195], ['line', 2940, 1200], ['line', 560, 1200]
  ].map(([sea, x, y]) => ({ sea, ...spot([x, y]) }));

  const FACTS = {
    redline: ['Red Line', 'A wall of red mountains that runs right round the world, from pole to pole and back.'],
    reverse: ['Reverse Mountain', 'Where the currents of the four Blues climb a mountain and pour down into the Grand Line. The only welcome way in.'],
    capes: ['Twin Capes', 'The first shore on the Grand Line. Catch your breath, and check your compass.'],
    geoise: ['Mary Geoise', 'The other place where the Grand Line meets the Red Line, high on top of the wall. Beyond it, the New World.'],
    calm: ['Calm Belt', 'No wind, no current, and very large sleepers underneath. A small quest is enough to catch a breeze again.'],
    kings: ['Sea King', 'It has slept in the Calm Belt for a thousand years. Some say it opens one eye whenever somebody begins something new.'],
    home: ['Home', 'Every voyage starts here, and you can always come back to rest.']
  };

  const INK = '#1f2233';
  const STILL = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const roll = seed => { const n = Math.sin(seed * 127.1 + 0.7) * 43758.5453; return n - Math.floor(n); };
  const num = v => v.toFixed(1);
  const at = (x, y, inner, scale = 1) => `<g transform="translate(${num(x)} ${num(y)})${scale === 1 ? '' : ` scale(${scale})`}">${inner}</g>`;
  const delay = s => `style="animation-delay:-${s}s"`;
  const wrapX = x => ((x % W) + W) % W;
  const shortest = dx => wrapX(dx + W / 2) - W / 2;

  /* ---------- coastlines ---------- */

  // Breaks each straight edge into a ragged one.
  function roughen(points, seed, depth = 4, rough = 0.3) {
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
    return ring;
  }
  const outline = ring => `${ring.map(([x, y], i) => `${i ? 'L' : 'M'}${num(x)} ${num(y)}`).join('')}Z`;
  const ragged = (...shape) => outline(roughen(...shape));

  // An island with bays and headlands: the distance from its middle wanders a lot, then the coast is roughened.
  function coast(cx, cy, rx, ry, seed, { corners = 12, depth = 3, rough = 0.34 } = {}) {
    const turn = roll(seed + 91) * Math.PI * 2;
    const bay = Math.floor(roll(seed + 5) * corners);
    const head = (bay + Math.floor(corners / 2)) % corners;
    const ring = roughen(Array.from({ length: corners }, (_, i) => {
      const t = turn + ((i + (roll(seed + i * 7) - 0.5) * 0.7) / corners) * Math.PI * 2;
      const r = i === bay ? 0.5 : i === head ? 1.45 : 0.68 + roll(seed + i * 3 + 1) * 0.6;
      return [cx + Math.cos(t) * rx * r, cy + Math.sin(t) * ry * r];
    }), seed, depth, rough);
    return {
      d: outline(ring),
      reach: Math.max(...ring.map(([x, y]) => Math.hypot(x - cx, y - cy))),
      bottom: Math.max(...ring.map(p => p[1]))
    };
  }

  // The land under one of your islands. It comes from the place, so an island keeps its shape once discovered.
  const shapes = new Map();
  function landAt(p) {
    const key = `${p.x} ${p.y}`;
    if (!shapes.has(key)) {
      const seed = Math.round(p.x * 3 + p.y * 7) % 9973;
      const small = p.y > 1050 * S && p.y < 1350 * S; // there is less room on the Grand Line
      const rx = small ? 122 : 152;
      const ry = small ? 76 : 104;
      const main = coast(0, 0, rx, ry, seed);
      // two little islets off the shore
      const islets = [Math.PI + 0.1 + roll(seed) * 0.7, -0.1 - roll(seed + 1) * 0.7].map((t, i) => {
        const x = Math.cos(t) * rx * 1.55;
        const y = Math.sin(t) * ry * 1.55;
        return { x, y, ...coast(x, y, 16 + roll(seed + i + 2) * 14, 11 + roll(seed + i + 4) * 9, seed + 100 + i, { corners: 7, depth: 2 }) };
      });
      shapes.set(key, {
        main,
        islets,
        inner: coast(0, -4, rx * 0.6, ry * 0.52, seed + 3, { depth: 2 }).d,
        reach: Math.max(main.reach, ...islets.map(i => Math.hypot(i.x, i.y) + i.reach))
      });
    }
    return shapes.get(key);
  }
  const homeLand = coast(0, 0, 96, 66, 23);

  // Surf, a cliff and sand.
  const shore = (d, cliff = '#d99a62', sand = '#f9dfae') => `<path d="${d}" fill="none" stroke="#c5eaf1" stroke-width="30" stroke-linejoin="round"/><path d="${d}" transform="translate(0 14)" fill="${cliff}"/><path class="land" d="${d}" fill="${sand}"/>`;

  /* ---------- drawings ---------- */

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
  const HOUSE = '<path d="M-20 4v-24l20-16l20 16V4z" fill="#fff8ef" stroke="#8c5a3c" stroke-width="2.5" stroke-linejoin="round"/><path d="M-27-17L0-39l27 22" fill="none" stroke="#e4694c" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><rect x="-6" y="-12" width="12" height="16" rx="2" fill="#c9a06a"/>';
  const PALM = '<path d="M0 6c-1-11 1-19 5-26" fill="none" stroke="#9a6a4a" stroke-width="3.5" stroke-linecap="round"/><path d="M5-20c-8-7-15-4-17 2c6-2 12 0 17-2zM5-20c-3-10 2-15 9-15c-4 4-6 9-9 15zM5-20c6-8 13-7 16-2c-5-1-11 3-16 2zM5-20c8 0 12 6 11 12c-3-6-7-8-11-12z" fill="#3f7a58"/>';
  // (held still: anything moving on this layer would repaint the whole map every frame)
  const CLOUD = '<path d="M-62-18q-26-2-21-25q4-19 27-14q5-27 34-25q26 1 30 22q26-7 30 16q3 24-23 26z" fill="#fffdf8" fill-opacity=".92"/>';

  // A flat mountain: a lit side, a shaded side and a cap of snow.
  const mountain = (x, y, s, lit = '#d98e6c', shade = '#b96d52') => `<g transform="translate(${num(x)} ${num(y)}) scale(${s})"><path d="M-30 0l30-48l30 48z" fill="${lit}"/><path d="M0-48l30 48H0z" fill="${shade}"/><path d="M-10-32l10-16l10 16l-6-4l-4 5l-4-5z" fill="#fff8f0"/></g>`;
  const tree = (x, y, s, leaf = '#5e9470', light = '#7fae8f') => `<g transform="translate(${num(x)} ${num(y)}) scale(${s})"><path d="M0 0v-14" stroke="#8c5a3c" stroke-width="5" stroke-linecap="round"/><circle cy="-22" r="14" fill="${leaf}"/><circle cx="-4" cy="-26" r="7" fill="${light}"/></g>`;

  /* ---------- the Red Line ---------- */

  // Its half-widths at each latitude (chart units), before it is made ragged.
  const NORTH = [[-1300, 320, 300], [-640, 190, 250], [-200, 290, 240], [120, 250, 290], [260, 150, 160], [390, 300, 250], [520, 140, 130], [690, 200, 260], [850, 115, 120], [950, 130, 135], [1045, 120, 125]];
  const SOUTH = [[1355, 125, 120], [1450, 135, 130], [1590, 240, 210], [1740, 125, 140], [1930, 290, 310], [2090, 165, 150], [2240, 270, 230], [2420, 180, 200], [2800, 300, 260], [3200, 170, 220], [3700, 320, 300]];

  const peaks = (seed, count, place) => {
    const spots = [];
    for (let i = 0; i < count; i += 2) spots.push(place(roll(seed + i), roll(seed + i + 500), i));
    return spots.sort((a, b) => a[1] - b[1]).map(([x, y], i) => mountain(x + 13, y + 14, (1 + roll(seed + i) * 0.6) / S)).join('');
  };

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
    return `${pieces.map(d => shore(d)).join('')}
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

  // Whether a spot, with some room round it, touches the Red Line on either side of the world.
  function onWall(x, y, margin) {
    if (Math.abs(shortest(x)) < 290 * S + margin) return true; // the far side, where the map joins
    const u = x / S;
    const v = y / S;
    const pad = margin / S + 40;
    if (Math.abs(v - 1200) < 150 + pad && Math.abs(u - 2000) < 340 + pad) return true; // Reverse Mountain
    const rows = v < 1200 ? NORTH : SOUTH;
    return rows.some((row, i) => {
      const next = rows[i + 1] || row;
      return v > row[0] - pad && v < next[0] + pad && u > 2000 - Math.max(row[1], next[1]) - pad && u < 2000 + Math.max(row[2], next[2]) + pad;
    });
  }

  /* ---------- the other islands of the world, unnamed ---------- */

  const spots = [...Object.values(KNOWN), ...UNKNOWN];
  const writing = [...Object.values(SEAS).map(s => s.name), [800, 1100]].map(spot);
  const apart = (a, x, y) => Math.hypot(a.x - x, a.y - y);
  // Keeps the unnamed islands clear of yours and of the names of the seas.
  const crowds = (x, y, reach) => spots.some(p => apart(p, x, y) < reach + 215) || apart(HOME, x, y) < reach + 190 || writing.some(p => apart(p, x, y) < reach + 190);

  const WILD = [
    // North Blue
    [300, 230, 120, 70], [620, 190, 70, 46], [1080, 190, 90, 60], [350, 470, 150, 75], [330, 720, 80, 60], [1160, 330, 90, 62], [1700, 640, 60, 90], [700, 880, 55, 36], [1600, 870, 45, 30], [380, 880, 50, 34],
    // East Blue
    [2250, 200, 70, 46], [2880, 130, 150, 85], [3240, 190, 90, 60], [3580, 320, 150, 110], [3700, 580, 70, 60], [2300, 520, 60, 46], [3560, 860, 85, 55], [2220, 890, 40, 28], [3720, 870, 45, 32], [2980, 890, 50, 34],
    // West Blue
    [340, 1600, 150, 110], [360, 1850, 80, 130], [330, 2250, 130, 80], [820, 2250, 110, 70], [1140, 1560, 70, 50], [1100, 2270, 90, 55], [1600, 1960, 55, 75], [1720, 1520, 60, 44], [620, 1540, 45, 32],
    // South Blue
    [2200, 1900, 75, 110], [2360, 1520, 90, 55], [2640, 2250, 130, 80], [2960, 1540, 60, 45], [3420, 1900, 150, 100], [3620, 1560, 70, 50], [3560, 2220, 110, 75], [2240, 2240, 55, 40], [3720, 2040, 55, 44]
  ];
  const ON_LINE = [
    [330, 1150, 36, 28], [430, 1280, 26, 20], [690, 1130, 36, 30], [1010, 1290, 30, 22], [1040, 1130, 30, 24], [1340, 1290, 52, 40], [1620, 1290, 28, 20],
    [2420, 1100, 24, 18], [2660, 1270, 64, 42], [2740, 1120, 40, 30], [3190, 1270, 34, 34], [3340, 1290, 30, 22], [3650, 1140, 30, 24]
  ];
  const scatter = (list, seed, options) => list.map(([cx, cy, rx, ry], i) => {
    const p = spot([cx, cy]);
    return { ...p, rx, ry, ...coast(p.x, p.y, rx, ry, seed + i * 7, options) };
  }).filter(p => !crowds(p.x, p.y, p.reach));
  const wild = scatter(WILD, 700, { depth: 2 });
  const small = scatter(ON_LINE, 2100, { corners: 9, depth: 2 });

  const specks = [];
  for (let i = 0; i < 80; i++) {
    const x = (180 + roll(i + 6000) * 3650) * S;
    const y = (i % 4 === 3 ? 1085 + roll(i + 7000) * 230 : 120 + roll(i + 7000) * 2160) * S;
    if (Math.abs(x - 2000 * S) < 380 * S || (y > 900 * S && y < 1500 * S && i % 4 !== 3)) continue;
    if (!crowds(x, y, 70) && ![...wild, ...small].some(p => apart(p, x, y) < p.reach + 40)) specks.push({ x, y, ...coast(x, y, 10 + roll(i) * 15, 8 + roll(i + 3) * 10, 4000 + i, { corners: 6, depth: 1 }) });
  }

  // A ring of little islands, an island inside rings, a round walled one and one on a cloud.
  const ODD = { ring: spot([830, 1200]), rings: spot([1180, 1210]), walled: spot([3430, 1200]), cloud: spot([3250, 1200]) };
  function oddities() {
    const { ring, rings, walled, cloud } = ODD;
    let d = coast(ring.x, ring.y, 34, 25, 5300, { depth: 2 }).d;
    for (let i = 0; i < 16; i++) {
      const t = (i / 16) * Math.PI * 2;
      d += coast(ring.x + Math.cos(t) * 92, ring.y + Math.sin(t) * 66, 13, 11, 5200 + i, { corners: 6, depth: 1 }).d;
    }
    const round = [104, 74, 44].map((r, i) => `<ellipse cx="${rings.x}" cy="${rings.y}" rx="${r}" ry="${r * 0.78}" fill="${i % 2 ? '#68b6c9' : '#f9dfae'}" stroke="#d99a62" stroke-width="4"/>`).join('');
    const wall = `<circle r="62" fill="#f9dfae" stroke="#d99a62" stroke-width="4"/><circle r="38" fill="none" stroke="#d99a62" stroke-width="4"/><circle r="12" fill="#68b6c9" stroke="#d99a62" stroke-width="3"/>`;
    const sky = '<path d="M0 0q-30-4-24-30q4-24 32-18q4-30 38-28q30 2 34 26q30-6 34 20q4 26-26 30z" transform="translate(-50 20)" fill="#fffdf6" stroke="#b8cfd6" stroke-width="2.5"/>';
    const aloft = `<ellipse cx="-4" cy="-30" rx="42" ry="15" fill="#d99a62"/><ellipse cx="-4" cy="-36" rx="42" ry="15" fill="#f9dfae"/><ellipse cx="-4" cy="-39" rx="28" ry="9" fill="#9dcb8a"/>${tree(-14, -38, 0.8)}${tree(10, -36, 0.65)}`;
    return `<path class="land" d="${d}" fill="#f9dfae" stroke="#d99a62" stroke-width="3" stroke-linejoin="round"/>${round}${at(walled.x, walled.y, wall)}${at(cloud.x, cloud.y, sky + aloft)}`;
  }

  // Drawn as one shape for all of them: far quicker to paint than one apiece.
  function wildIslands() {
    const greens = wild.map((w, i) => coast(w.x, w.y - 2, w.rx * 0.55, w.ry * 0.5, 1700 + i, { depth: 2 }).d).join('');
    return `${shore([...wild, ...small].map(w => w.d).join(''))}<path d="${greens}" fill="#9dcb8a"/>${wild.map(w => tree(w.x - w.rx * 0.16, w.y + 6, 1)).join('')}<path class="land" d="${specks.map(p => p.d).join('')}" fill="#f9dfae" stroke="#d99a62" stroke-width="2" stroke-linejoin="round"/>${oddities()}`;
  }

  /* ---------- the still sea ---------- */

  const words = (text, size, fill, { dy = 0, spacing = 0, halo = '#eaf7f8', face = '' } = {}) =>
    `<text y="${dy}" text-anchor="middle" font-size="${size}" letter-spacing="${spacing}" fill="${fill}" stroke="${halo}" stroke-width="${size / 7}" stroke-opacity=".85" stroke-linejoin="round" paint-order="stroke"${face ? ` style="font-family:${face}"` : ''}>${text}</text>`;
  // Writing on the map that keeps the same size on screen as you zoom.
  const name = (place, inner) => { const p = spot(place); return at(p.x, p.y, `<g class="place">${inner}</g>`); };
  const fact = (id, inner) => `<g data-lore="${id}" class="lore-spot">${inner}</g>`;

  const blueName = id => {
    const s = SEAS[id];
    const [first, second] = s.sea.split(' ');
    return name(s.name, `${words(first, 84, INK)}${words(second, 62, INK, { dy: 52 })}${words(s.kind, 32, s.colour, { dy: 92, spacing: 1 })}`);
  };
  const calm = place => fact('calm', name(place, words('Calm Belt', 40, '#1f5c70', { spacing: 14 })));
  const onLand = { halo: '#f4ebcf' };
  // The wall's name, one letter under another, as on a chart.
  const upright = (text, y) => name([2000, y], [...text].map((letter, i) =>
    words(letter, 80, '#7a2f18', { dy: (i - (text.length - 1) / 2) * 78 + 28, ...onLand })).join(''));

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
    const sea = (place, title, part) => name(place, `${words(title, 50, '#7a2f18')}${words(part, 34, '#7a2f18', { dy: 36 })}`);
    const capes = spot([2318, 1176]);
    const mountainTop = spot([2000, 1090]);
    return `<g id="geography">
      <path d="${swirls}" fill="none" stroke="#d5f0f2" stroke-width="3" stroke-linecap="round" opacity=".55"/>
      ${fact('redline', `<g transform="scale(${S})">${redLine()}${farRedLine()}</g>`)}
      ${wildIslands()}
      ${['mind', 'creativity', 'hands', 'movement'].map(blueName).join('')}
      ${[[520, 990], [1300, 1410], [2580, 990], [3360, 1410]].map(calm).join('')}
      ${sea(SEAS.line.name, 'Grand Line', 'Paradise')}${sea([800, 1100], 'Grand Line', 'New World')}
      ${fact('redline', `${upright('Red', 620)}${upright('Line', 1830)}`)}
      ${fact('reverse', `<circle cx="${mountainTop.x}" cy="${mountainTop.y}" r="140" fill="#fff" opacity="0"/>${name([2000, 1085], `${words('Reverse', 34, INK, onLand)}${words('Mountain', 34, INK, { dy: 30, ...onLand })}`)}`)}
      ${fact('capes', `${at(capes.x, capes.y, '<path d="M-9 20l4-38h10l4 38z" fill="#fff8ec" stroke="#6d5332" stroke-width="3"/><path d="M-11-18h22l-11-14z" fill="#c4492f" stroke="#6d5332" stroke-width="2.5"/>')}${name([2250, 1300], words('Twin Capes', 34, INK, onLand))}`)}
      ${fact('geoise', name([0, 1262], words('Mary Geoise', 36, INK, onLand)))}
    </g>`;
  }

  /* ---------- your islands ---------- */

  // A name written under its island, the same size on screen at every zoom.
  const tag = (y, inner) => `<g class="tag" data-y="${num(y)}" transform="translate(0 ${num(y)})">${inner}</g>`;
  const isles = land => land.islets.map(i => i.d);

  function island(d, main) {
    const land = landAt(d);
    return `<g class="island" data-island="${esc(d.id)}"${main ? ` tabindex="0" role="button" aria-label="${esc(`${d.name}, ${d.sub}`)}"` : ' aria-hidden="true"'} transform="translate(${d.x} ${d.y})">
      ${[land.main.d, ...isles(land)].map(path => shore(path)).join('')}
      <path d="${land.inner}" fill="#9dcb8a"/>
      ${at(-70, 8, PALM, 1.5)}${at(66, 14, PALM, 1.3)}
      <g class="mark">${d.picture ? `<image href="${esc(d.picture)}" x="-60" y="-102" width="120" height="120"/>` : at(0, 0, MARKS[d.art] || MARKS.summit, 2.3)}</g>
      ${tag(land.main.bottom + 6, `${words(esc(d.name), 44, INK, { dy: 40 })}<g class="sub">${words(esc(d.sub), 25, SEAS[d.sea].colour, { dy: 72, face: 'Poppins,sans-serif' })}</g>`)}
    </g>`;
  }

  // Real land, still pale and half under cloud.
  function hidden(p, slot, main) {
    const land = landAt(p);
    return `<g class="mystery" data-mystery="${slot}"${main ? ' tabindex="0" role="button" aria-label="An island you have not discovered yet"' : ' aria-hidden="true"'} transform="translate(${p.x} ${p.y})">
      ${[land.main.d, ...isles(land)].map(path => shore(path, '#b7a88f', '#e8e2ce')).join('')}
      <path d="${land.inner}" fill="#aebfac"/>
      ${mountain(-6, 16, 1.5, '#b9aea4', '#9e948d')}${tree(52, 20, 1.1, '#839b8a', '#a1b5a5')}${tree(-58, 28, 0.9, '#839b8a', '#a1b5a5')}
      ${at(22, -6, CLOUD)}
    </g>`;
  }

  const home = main => `<g data-lore="home" class="lore-spot"${main ? ' tabindex="0" role="button" aria-label="Home"' : ' aria-hidden="true"'} transform="translate(${HOME.x} ${HOME.y})">
    ${shore(homeLand.d)}<path d="${coast(0, -2, 56, 34, 24, { depth: 2 }).d}" fill="#9dcb8a"/>
    <g class="mark">${at(0, 0, HOUSE, 1.6)}</g>
    ${tag(homeLand.bottom + 6, words('Home', 44, INK, { dy: 40 }))}</g>`;

  const unseen = x => (x ? ' style="display:none"' : '');

  function base(world) {
    const band = (y, height, colour) => `<rect x="${-3 * W}" y="${y * S}" width="${7 * W}" height="${height * S}" fill="${colour}"/>`;
    const rule = y => `<path d="M${-3 * W} ${y * S}H${4 * W}" stroke="#d5f0f2" stroke-width="3" stroke-dasharray="4 12"/>`;
    const copies = [-W, 0, W];
    return `<svg class="sea-map sea-base" xmlns="http://www.w3.org/2000/svg">
      <defs>${geography()}</defs>
      <rect x="${-3 * W}" y="${-3 * H}" width="${7 * W}" height="${7 * H}" fill="#7ec6d3"/>
      ${band(930, 120, '#a5dade')}${band(1050, 300, '#68b6c9')}${band(1350, 120, '#a5dade')}
      ${rule(930)}${rule(1050)}${rule(1350)}${rule(1470)}
      ${copies.map(x => `<use data-copy="${x}"${unseen(x)} href="#geography" x="${x}"/>`).join('')}
      ${copies.map(x => `<g data-copy="${x}"${x ? unseen(x) : ' class="world-mid"'} transform="translate(${x} 0)">${world.hidden.map((p, i) => hidden(p, i, !x)).join('')}${home(!x)}${world.islands.map(d => island(d, !x)).join('')}</g>`).join('')}
    </svg>`;
  }

  /* ---------- everything that moves ---------- */

  const FISH = '<path d="M13 0c-6-8-16-8-22-2l-9-7v18l9-7c6 6 16 6 22-2z"/>';
  const school = colour => `<g fill="${colour}">${[[0, 0], [-30, -15], [-28, 17], [-58, 0]].map(([x, y], i) => at(x, y, `<g class="wiggle" ${delay(i * 0.23)}>${FISH}</g>`)).join('')}</g>`;
  const WHALE = '<path d="M62 0c0-30-40-40-76-28c-22 8-36 20-52 24l-26-22c2 12 4 20 10 26c-6 6-8 14-10 26l26-22c16 4 30 16 52 24c36 12 76 2 76-28z" fill="#5c86a8"/><circle cx="40" cy="-11" r="3.5" fill="#1f2233"/><circle cx="40" cy="11" r="3.5" fill="#1f2233"/>';
  const SEA_KING = colour => `<path d="M-86 4a26 26 0 0 1 52 0M-12 6a32 30 0 0 1 64 0" fill="none" stroke="${colour}" stroke-width="20" stroke-linecap="round"/>
    <path d="M78 10c-4-34 20-52 44-44c14 6 24 16 34 20c8 4 4 16-8 18c-22 4-34-4-46 8z" fill="${colour}"/>
    <circle cx="120" cy="-20" r="6" fill="#ffe59a"/><circle cx="121" cy="-20" r="2.5" fill="#1f2233"/>
    <path d="M96-36l4-18l10 14" fill="#f4ebcf"/>`;
  const RIPPLE = '<path d="M-108 14q14-8 28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0" fill="none" stroke="#eaf8f8" stroke-width="5" stroke-linecap="round"/>';
  const SHIP = '<g class="bob"><g transform="scale(1.5)"><path d="M1-36v32H-22z" fill="#fff" stroke="#3d2e1f" stroke-width="2"/><path d="M5-30v26h19z" fill="#ffd9c3" stroke="#3d2e1f" stroke-width="2"/><path d="M3-40v40" stroke="#3d2e1f" stroke-width="2.4"/><path d="M4-40l12 4l-12 5z" fill="#d6483c"/><path d="M-26 0h54l-10 14h-34z" fill="#8f4a2a" stroke="#3d2e1f" stroke-width="2"/></g></g><path d="M-48 26q12-8 24 0t24 0t24 0t24 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>';
  const BOTTLE = '<g class="bob"><circle r="40" fill="#fff" opacity="0"/><g transform="rotate(-24)" stroke="#3d2e1f" stroke-width="3"><rect x="-26" y="-13" width="44" height="26" rx="12" fill="#dff3e6"/><rect x="16" y="-7" width="17" height="14" rx="3" fill="#dff3e6"/><rect x="32" y="-6" width="9" height="12" rx="2" fill="#a9763f"/><rect x="-16" y="-5" width="24" height="10" rx="3" fill="#fff8ec"/></g></g>';

  // Everything dry, as circles, so that the creatures know where not to go.
  const dry = [
    ...spots.map(p => [p.x, p.y, landAt(p).reach]),
    [HOME.x, HOME.y, homeLand.reach],
    ...[...wild, ...small, ...specks].map(p => [p.x, p.y, p.reach]),
    ...writing.map(p => [p.x, p.y, 170]),
    [ODD.ring.x, ODD.ring.y, 108], [ODD.rings.x, ODD.rings.y, 106], [ODD.walled.x, ODD.walled.y, 64], [ODD.cloud.x, ODD.cloud.y, 100]
  ].map(([x, y, r]) => [x, y, r + 16]); // the surf counts as shore

  // An oval of open water, as close as possible to where a creature would like to be.
  function openWater(wish, a, b, body) {
    const home = spot(wish);
    const clear = (x, y) => !onWall(x, y, body) && dry.every(([lx, ly, r]) => Math.hypot(shortest(x - lx), y - ly) > r + body);
    const turnsRound = Array.from({ length: 48 }, (_, i) => (i / 48) * Math.PI * 2);
    for (let size = 1; size > 0.3; size -= 0.17) {
      for (let away = 0; away <= 750; away += 50) {
        const tries = Math.max(1, Math.ceil(away / 25));
        for (let i = 0; i < tries; i++) {
          const x = home.x + Math.cos((i / tries) * Math.PI * 2) * away;
          const y = home.y + Math.sin((i / tries) * Math.PI * 2) * away;
          if (turnsRound.every(t => clear(x + Math.cos(t) * a * size, y + Math.sin(t) * b * size))) return { x, y, a: a * size, b: b * size };
        }
      }
    }
    return null; // no room: better not to draw it at all
  }

  let waters = null; // found once, the first time the map is opened
  const findWaters = () => waters || (waters = {
    swimmers: [
      { water: openWater([680, 430], 210, 100, 105), seconds: 46, begin: 0, art: WHALE },
      { water: openWater([2900, 1800], 180, 90, 75), seconds: 34, begin: 0, art: school('#e2774a') },
      { water: openWater([2330, 640], 120, 70, 75), seconds: 24, begin: 7, art: school('#f0b33c') },
      { water: openWater([760, 1880], 150, 80, 75), seconds: 30, begin: 11, art: school('#f6f0da') }
    ].filter(s => s.water),
    kings: [[760, 990, '#4f8a78'], [3300, 996, '#7a6aa8'], [2860, 1412, '#4f8a78'], [1050, 1415, '#a3705c']]
      .map(([x, y, colour]) => ({ water: openWater([x, y], 1, 1, 135), colour })).filter(k => k.water),
    bottle: openWater([2200, 700], 1, 1, 60) || spot([2200, 700])
  });

  const loop = ({ x, y, a, b }) => `M${num(x - a)} ${num(y)}a${num(a)} ${num(b)} 0 1 1 ${num(2 * a)} 0a${num(a)} ${num(b)} 0 1 1 ${num(-2 * a)} 0Z`;
  const swim = ({ water, seconds, begin, art }) => (STILL ? '' : `<g>${art}<animateMotion dur="${seconds}s" begin="-${begin}s" repeatCount="indefinite" rotate="auto" path="${loop(water)}"/></g>`);
  const seaKing = ({ water, colour }, order) => at(water.x, water.y, `<g data-lore="kings" class="lore-spot"><g class="breathe" ${delay(order * 1.3)}>${SEA_KING(colour)}</g>${RIPPLE}</g>`, 0.82);

  function life() {
    const { swimmers, kings, bottle } = findWaters();
    return `<svg class="sea-map sea-life" xmlns="http://www.w3.org/2000/svg">
      ${[-W, 0, W].map(x => `<g data-copy="${x}"${x ? ` aria-hidden="true"${unseen(x)}` : ' class="world-mid"'} transform="translate(${x} 0)">${kings.map(seaKing).join('')}${swimmers.map(swim).join('')}
        <g class="lore-spot" data-lore="bottle"${x ? '' : ' tabindex="0" role="button" aria-label="A message in a bottle"'} transform="translate(${num(bottle.x)} ${num(bottle.y)})">${BOTTLE}</g>
        <g class="my-ship" aria-hidden="true">${SHIP}</g></g>`).join('')}
    </svg>`;
  }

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

  /* world: { islands: [{ id, name, about, sub, art, picture, sea, x, y }], hidden: [{ x, y, sea, spot }], shipAt, bottle, away }
     view:  an object kept by the app, so the map reopens where you left it
     open:  { island(id), mystery(land), away(), add() } */
  function mount(holder, world, view, open) {
    holder.insertAdjacentHTML('afterbegin', base(world) + life()); // names are escaped inside
    const layers = [...holder.querySelectorAll('svg.sea-map')];
    const worlds = [...holder.querySelectorAll('[data-copy]')];
    const ships = [...holder.querySelectorAll('.my-ship')];
    const tags = [...holder.querySelectorAll('.tag')];
    const marks = [...holder.querySelectorAll('.mark')];
    const places = [...holder.querySelectorAll('.place')];
    holder.querySelectorAll('.world-mid [data-lore="kings"]').forEach(n => {
      n.setAttribute('tabindex', '0');
      n.setAttribute('role', 'button');
      n.setAttribute('aria-label', FACTS.kings[0]);
    });
    const size = () => ({ w: holder.clientWidth || 390, h: holder.clientHeight || 700 });
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const minZoom = () => Math.max(size().w / W, size().h / (4600 * S), 0.1);
    const MAX = 1.8;
    const BUTTONS = 150; // the height the search and the sea buttons cover
    let sized = 0; // the zoom the writing was last sized for

    function apply() {
      const { w, h } = size();
      view.k = clamp(view.k, minZoom(), MAX);
      view.x = wrapX(view.x); // no east or west edge
      // North and south you can pull well past the end, so nothing stays stuck under the buttons.
      const half = h / 2 / view.k;
      const spare = Math.min(260 / view.k, 1200);
      view.y = clamp(view.y, Math.min(half, H / 2) - spare, Math.max(H - half, H / 2) + spare);
      const box = `${view.x - w / 2 / view.k} ${view.y - half} ${w / view.k} ${h / view.k}`;
      layers.forEach(l => l.setAttribute('viewBox', box));
      // The world is repeated to make it endless: only draw the copies you can see.
      const reach = w / 2 / view.k + 320;
      worlds.forEach(n => {
        const left = Number(n.dataset.copy);
        const seen = left < view.x + reach && left + W > view.x - reach;
        if ((n.style.display !== 'none') !== seen) n.style.display = seen ? '' : 'none';
      });
      if (sized === view.k) return;
      sized = view.k;
      // Names stay the same size on screen, as they do in a maps app; drawings grow a little when you are far.
      const writing = clamp(0.42 / view.k, 0.75, 3.4);
      tags.forEach(t => t.setAttribute('transform', `translate(0 ${t.dataset.y}) scale(${writing})`));
      marks.forEach(m => m.setAttribute('transform', `scale(${clamp(0.2 / view.k, 1, 1.7)})`));
      places.forEach(p => p.setAttribute('transform', `scale(${clamp(0.42 / view.k, 0.7, 2.4)})`));
      holder.classList.toggle('far', view.k < 0.27);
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
        const t = clamp((now - began) / 550, 0, 1);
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
      const near = last || { x: HOME.x + 270, y: HOME.y - 160 };
      return { x: near.x, y: near.y, k: clamp(size().w / 1100, 0.3, 0.6) };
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
    const beside = p => ({ x: p.x - (p === HOME ? homeLand.reach : landAt(p).reach) - 60, y: p.y + 20 });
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
        const t = clamp((now - began) / 700, 0, 1);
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
      const close = el('button', { class: 'round close card-close', 'aria-label': 'Close', onclick: closeCard });
      close.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${CROSS}</svg>`;
      const go = action && el('button', { class: 'cta', onclick: action[1] }, action[0]);
      holder.append(el('div', { class: 'place-card', role: 'dialog', 'aria-label': title }, close, el('b', {}, title), lines.map(([text, colour]) => el('p', colour ? { style: `color:${colour}` } : {}, text)), go));
      return go || close;
    }

    function showIsland(d) {
      const s = SEAS[d.sea];
      sail(beside(d));
      return card(d.name, [[`${s.sea} · ${s.kind}`, s.colour], [d.sub]], ['Explore', () => open.island(d.id)]);
    }
    function showHidden(index) {
      const land = world.hidden[index];
      const s = SEAS[land.sea];
      sail(beside(land));
      return card('Uncharted island', [[`${s.sea} · ${s.kind}`, s.colour], ['You have not discovered this one yet. No rush.']], ['I know what this is', () => open.mystery(land)]);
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
      fly(d.x, d.y + 40, Math.max(view.k, 0.45));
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

    // Shows a sea's name and all your islands in it, below the buttons.
    const toSea = id => {
      closeCard();
      const all = [spot(SEAS[id].name), ...world.islands.filter(i => i.sea === id)];
      const xs = all.map(p => p.x);
      const ys = all.map(p => p.y);
      const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const { w, h } = size();
      const k = clamp(Math.min(w / (right - left + 450), (h - BUTTONS) / (bottom - top + 500)), 0.2, 0.45);
      fly((left + right) / 2, (top + bottom) / 2 - BUTTONS / 2 / k, k);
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
        const ms = clamp(now - before, 0, 40);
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
