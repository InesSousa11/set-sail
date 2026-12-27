/* The Sea of Becoming: your own world, to drag and pinch.
   A sleeping serpent splits it into the Hearth Sea (south) and the Uncharted Wilds (north).
   Your goals are islands you know. The fog hides islands you have not discovered yet.
   The last island is deliberately never drawn.

   Two layers: the still sea underneath, and everything that moves on top. */
const SeaMap = (() => {
  'use strict';

  const WIDTH = 1800;
  const HEIGHT = 2600;
  const HOME = { x: 880, y: 1760 };
  // Fixed places, scattered by hand, so your world always looks the same.
  const KNOWN = {
    piano: { x: 560, y: 1560 }, reading: { x: 1180, y: 1520 }, magic: { x: 500, y: 1990 }, watercolour: { x: 1070, y: 2060 },
    explore: { x: 810, y: 1270 }, sewing: { x: 1270, y: 640 }, curiosity: { x: 540, y: 580 }
  };
  const UNKNOWN = [
    [900, 330], [205, 1120], [1630, 760], [880, 2390], [270, 700], [1310, 1995], [700, 190],
    [1580, 520], [250, 1760], [1640, 1600], [1190, 2450], [430, 2400], [1530, 1120], [900, 650], [1690, 2470]
  ].map(([x, y]) => ({ x, y }));

  const LORE = {
    sleeper: ['The Sleeper', 'A serpent so long that it splits the world in two. It has slept for a thousand years. Some say it opens one eye whenever somebody begins something new.'],
    gate: ['The Whale Gate', 'The only calm crossing to the Wilds. The whales guard it, and they let curious sailors through.'],
    whirl: ['The Spinning Sisters', 'Three whirlpools. Go round with them long enough and you will find a story at the bottom.'],
    volcano: ['Old Grumbler', 'It blows a smoke ring each time someone tries something difficult. It has been very busy lately.'],
    deep: ['The Glimmering Deep', 'Jellyfish light these waters at night. One of them, they say, never grows old.'],
    kraken: ['Inkwell', 'A shy kraken who loves stories. She waves at anyone carrying a book.'],
    sky: ['Cloudrest', 'An island that floats. Nobody has found the stairs yet.'],
    frost: ['The Frost Teeth', 'Cold, sharp and beautiful. Painters who sail here run out of blue.'],
    wreck: ['The Patience', 'A ship that was in too much of a hurry. Its cargo of dreams is still down there, waiting.'],
    coral: ['The Coral Gardens', 'Slow to grow and worth the wait, like anything you practise.'],
    home: ['Home Harbour', 'Every voyage starts here, and you can always come back to rest.']
  };

  const STILL = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const short = (s, max) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);
  // The same "random" number for the same seed, every time.
  const roll = seed => { const n = Math.sin(seed * 127.1) * 43758.5453; return n - Math.floor(n); };
  const at = (x, y, inner, scale = 1) => `<g transform="translate(${x} ${y})${scale === 1 ? '' : ` scale(${scale})`}">${inner}</g>`;
  const lore = (id, inner, label = LORE[id][0]) => `<g data-lore="${id}" class="lore-spot" tabindex="0" role="button" aria-label="${label}">${inner}</g>`;
  // Something that swims round a loop, facing where it goes.
  const swim = (path, seconds, inner, begin = 0) => {
    if (STILL) {
      const [, x, y] = /M\s*(-?\d+)[ ,]+(-?\d+)/.exec(path);
      return at(x, y, inner);
    }
    return `<g>${inner}<animateMotion dur="${seconds}s" begin="-${begin}s" repeatCount="indefinite" rotate="auto" path="${path}"/></g>`;
  };
  const delay = s => `style="animation-delay:-${s}s"`;

  /* ---------- islands ---------- */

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
  const SAND = 'M-58 8c-2-14 24-22 50-18c22-8 66 0 66 16c0 14-34 20-62 16c-30 4-52-2-54-14z';
  const GRASS = 'M-44 5c2-11 24-15 42-11c18-6 44 0 44 11c-4 10-26 11-44 9c-22 3-40 0-42-9z';

  function knownIsland(d) {
    const palms = d.stage >= 2 ? [-40, 36] : d.stage === 1 ? [-40] : [];
    return `<g class="island" data-island="${esc(d.id)}" tabindex="0" role="button" aria-label="${esc(`${d.name}, ${d.sub}`)}" transform="translate(${d.x} ${d.y})">
      <g transform="scale(1.6)">
        <ellipse cy="11" rx="80" ry="31" fill="#c9eee9" opacity=".65"/><ellipse cy="9" rx="68" ry="25" fill="#e4f7f4"/>
        <path d="${SAND}" fill="#f6d9a8"/><path d="${GRASS}" fill="#8dc08a"/>
        ${palms.map(px => at(px, 4, PALM)).join('')}
        ${at(0, 2, MARKS[d.art] || MARKS.summit)}
        ${d.stage === 3 ? at(28, 2, FLAG) : ''}
      </g>
      <g transform="translate(0 40)"><g class="tag">
        <rect x="-70" y="0" width="140" height="38" rx="13" fill="#fff"/>
        <text y="16" text-anchor="middle" font-size="13.5" font-weight="700" fill="#1f2233">${esc(short(d.name, 17))}</text>
        <text class="sub" y="30" text-anchor="middle" font-size="10.5" fill="#6a6876">${esc(d.sub)}</text>
      </g></g>
    </g>`;
  }

  function hiddenIsland(slot) {
    const { x, y } = UNKNOWN[slot];
    const size = (1.15 + roll(slot + 3) * 0.4).toFixed(2);
    return `<g class="mystery" data-mystery="${slot}" tabindex="0" role="button" aria-label="An island you have not discovered yet" transform="translate(${x} ${y}) scale(${size})">
      <ellipse cy="9" rx="72" ry="27" fill="#d7f0f2" opacity=".55"/><path d="${SAND}" fill="#cfd8d3"/><path d="${GRASS}" fill="#9fb7b0"/>
    </g>`;
  }

  // The clouds over an undiscovered island drift about.
  function fogOver(slot) {
    const { x, y } = UNKNOWN[slot];
    const size = (1.15 + roll(slot + 3) * 0.4).toFixed(2);
    return at(x, y, `<g class="drift-small" ${delay(slot * 1.7)}>
        <g fill="#fff" opacity=".93"><circle cx="-30" cy="-4" r="21"/><circle cx="-2" cy="-17" r="28"/><circle cx="30" cy="-5" r="19"/><ellipse cx="0" cy="5" rx="52" ry="14"/></g>
        <text y="-7" text-anchor="middle" font-size="28" font-weight="700" fill="#8fadb8">?</text>
      </g>`, size);
  }

  /* ---------- the still sea ---------- */

  const glow = (id, colour, opacity = 1) => `<radialGradient id="${id}"><stop offset="0" stop-color="${colour}" stop-opacity="${opacity}"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></radialGradient>`;
  const sea = (cx, cy, rx, ry, id) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${id})"/>`;
  const region = (x, y, text, size = 34, colour = '#21566b', turn = 0) =>
    `<text x="${x}" y="${y}" transform="rotate(${turn} ${x} ${y})" text-anchor="middle" font-size="${size}" font-style="italic" letter-spacing="${size / 6}" fill="${colour}" opacity=".62" font-family="Georgia, serif">${text}</text>`;

  function coral(x, y, seed) {
    const colours = ['#f08a7a', '#f5b335', '#c977b8', '#f26b4e', '#6fbf9a'];
    let out = '';
    for (let i = 0; i < 9; i++) {
      const cx = x + (roll(seed + i) - 0.5) * 230;
      const cy = y + (roll(seed + i + 20) - 0.5) * 170;
      const colour = colours[i % colours.length];
      out += `<path d="M${cx} ${cy}v-18M${cx} ${cy - 7}l-9-11M${cx} ${cy - 10}l10-12" stroke="${colour}" stroke-width="6" stroke-linecap="round" fill="none"/><ellipse cx="${cx}" cy="${cy + 2}" rx="12" ry="4" fill="#e6d3ae"/>`;
    }
    return out;
  }

  const ICEBERG = '<ellipse cy="24" rx="58" ry="13" fill="#e8f7fb"/><path d="M-48 24l20-58l14 20l18-44l20 36l10-12l16 58z" fill="#fff"/><path d="M4-58l-4 82h50l-16-58l-10 12z" fill="#cbe7f0"/>';
  const ROCKS = '<ellipse cy="9" rx="34" ry="8" fill="#d9f2f4" opacity=".8"/><path d="M-28 9l10-22l10 10l8-18l12 20l8-6l8 16z" fill="#8b9aa3"/>';

  function stillScenery() {
    let waves = '';
    for (let i = 0; i < 190; i++) {
      const x = Math.round(roll(i + 1) * (WIDTH - 60) + 20);
      const y = Math.round((i / 190) * (HEIGHT - 80) + roll(i + 300) * 60 + 20);
      waves += `M${x} ${y}q7-6 14 0t14 0`;
    }
    return `<path d="${waves}" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".42"/>
      ${lore('coral', coral(260, 1470, 40))}
      ${[[1420, 250, 1.3], [1590, 300, 0.9], [1300, 180, 0.7], [1690, 170, 1], [1200, 300, 0.55]].map(([x, y, s]) => at(x, y, lore('frost', ICEBERG), s)).join('')}
      ${[[690, 900, 0.8], [1100, 1060, 0.7], [120, 830, 1], [1700, 970, 0.9], [360, 2250, 0.8], [1210, 1310, 0.6], [640, 420, 0.7]].map(([x, y, s]) => at(x, y, ROCKS, s)).join('')}
      ${at(200, 2150, lore('volcano', '<ellipse cy="66" rx="150" ry="34" fill="#f3cfa0"/><path d="M-130 66l92-150h72l96 150z" fill="#8d5a55"/><path d="M-38-84h72l20 32l-16 30l-12-22l-18 36l-14-38l-16 20l-12-22z" fill="#f26b4e"/><ellipse cy="-84" rx="36" ry="10" fill="#ffc861"/><path d="M-110 66q30-26 60-6t66-8t94 14z" fill="#6f9c6a"/>'))}
      ${at(650, 2330, lore('wreck', '<ellipse cy="26" rx="84" ry="20" fill="#4f93ab" opacity=".6"/><g transform="rotate(-16)"><path d="M-70 6h132l-26 30h-80z" fill="#7a5540"/><path d="M-6 6v-86M28 6v-58" stroke="#5a3f30" stroke-width="7" stroke-linecap="round"/><path d="M-4-76l40 26l-12 8l18 22h-46z" fill="#e8dfc9" opacity=".9"/></g>'))}
      ${at(300, 270, lore('sky', '<ellipse cy="130" rx="86" ry="18" fill="#35718a" opacity=".28"/>'))}
      ${at(HOME.x, HOME.y, lore('home', '<ellipse cy="14" rx="104" ry="36" fill="#e4f7f4"/><ellipse cy="12" rx="86" ry="27" fill="#f6d9a8"/><ellipse cy="8" rx="64" ry="18" fill="#8dc08a"/><path d="M-44 10v-28l20-17l20 17v28z" fill="#fff8ef"/><path d="M-50-17l26-23l26 23z" fill="#e4694c"/><rect x="-30" y="-6" width="12" height="16" fill="#4c6e8c"/><path d="M26 10l5-58h16l5 58z" fill="#fff8ef"/><path d="M28-20h22l2 13H26z" fill="#e4694c"/><rect x="30" y="-62" width="18" height="14" fill="#ffe59a"/><path d="M26-62q13-18 26 0z" fill="#e4694c"/><path d="M-70 22h-42M-108 16v14M-90 16v14" stroke="#8c5a3c" stroke-width="7" stroke-linecap="round"/><text y="62" text-anchor="middle" font-size="24" font-weight="700" fill="#1f2233">Home</text>'))}`;
  }

  function compass() {
    return at(1640, 2160, `<circle r="78" fill="#fff6e4" stroke="#8c6a35" stroke-width="4"/><circle r="62" fill="none" stroke="#8c6a35" stroke-width="1.5" stroke-dasharray="3 7"/>
      <path d="M0-68l15 53l53 15l-53 15L0 68l-15-53l-53-15l53-15z" fill="#1f5573"/><path d="M0-68l15 53H-15z" fill="#c4452f"/><circle r="8" fill="#f5b335"/>
      <text y="-86" text-anchor="middle" font-size="24" font-weight="700" fill="#21566b">N</text>`);
  }

  function base(world) {
    return `<svg class="sea-map sea-base" xmlns="http://www.w3.org/2000/svg">
      <defs>
        ${glow('warm', '#b9ecdf')}${glow('wild', '#4f8fb8')}${glow('deep', '#152a5c')}${glow('ember', '#f0a873', 0.85)}
        ${glow('ice', '#eefaff')}${glow('reef', '#8fe0c4')}${glow('storm', '#64739c', 0.75)}
      </defs>
      <rect x="-3000" y="-3000" width="${WIDTH + 6000}" height="${HEIGHT + 6000}" fill="#8fd0e0"/>
      ${sea(900, 420, 1400, 900, 'wild')}${sea(900, 1750, 760, 620, 'warm')}${sea(1520, 2180, 520, 470, 'deep')}
      ${sea(200, 2180, 420, 380, 'ember')}${sea(1470, 260, 520, 330, 'ice')}${sea(250, 1470, 330, 280, 'reef')}${sea(1590, 1330, 300, 270, 'storm')}
      <rect x="24" y="24" width="${WIDTH - 48}" height="${HEIGHT - 48}" rx="46" fill="none" stroke="#fff6e4" stroke-width="10" opacity=".8"/>
      <rect x="46" y="46" width="${WIDTH - 92}" height="${HEIGHT - 92}" rx="32" fill="none" stroke="#8c6a35" stroke-width="2.5" opacity=".55"/>
      ${region(900, 800, 'THE UNCHARTED WILDS', 52)}
      ${region(900, 1900, 'THE HEARTH SEA', 52)}
      ${region(250, 1630, 'Coral Gardens', 34, '#1d6a58')}
      ${region(1570, 1530, 'Spinning Sisters', 32, '#2b3d63')}
      ${region(1480, 2370, 'Glimmering Deep', 36, '#d5e4ff')}
      ${region(230, 2300, 'Old Grumbler', 32, '#7a3d2a')}
      ${region(1470, 420, 'Frost Teeth', 34)}
      ${region(300, 470, 'Cloudrest', 32)}
      ${region(900, 1010, 'Whale Gate', 28)}
      ${stillScenery()}
      ${compass()}
      ${at(330, 2510, '<rect x="-230" y="-42" width="460" height="74" rx="18" fill="#fff6e4" stroke="#8c6a35" stroke-width="3"/><text y="8" text-anchor="middle" font-size="34" font-style="italic" fill="#5b3f22" font-family="Georgia, serif">The Sea of Becoming</text>')}
      ${world.hidden.map(hiddenIsland).join('')}
      ${world.islands.map(knownIsland).join('')}
    </svg>`;
  }

  /* ---------- everything that moves ---------- */

  // One arch of the Sleeper, rising out of the water.
  function hump(x, y, size, order) {
    const fins = [[-52, -52, -36], [0, -76, 0], [52, -52, 36]]
      .map(([fx, fy, turn]) => `<path d="M-15 8l15-34l15 34z" fill="#f08a55" transform="translate(${fx} ${fy}) rotate(${turn})"/>`).join('');
    return at(x, y, `<ellipse cy="12" rx="118" ry="24" fill="#d9f4f4" opacity=".75"/>
      <g class="breathe" ${delay(order * 0.9)}>
        ${fins}
        <path d="M-82 10A82 74 0 0 1 82 10" fill="none" stroke="#2c7a68" stroke-width="54" stroke-linecap="round"/>
        <path d="M-64 12A64 52 0 0 1 64 12" fill="none" stroke="#bfe0a8" stroke-width="13" stroke-linecap="round"/>
        <g fill="#3f9a80"><circle cx="-48" cy="-48" r="7"/><circle cx="-14" cy="-66" r="8"/><circle cx="24" cy="-64" r="7"/><circle cx="56" cy="-40" r="6"/></g>
      </g>
      <path d="M-116 16q22-10 44 0t44 0M28 16q22-10 44 0t44 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`, size);
  }

  function sleeper() {
    const head = at(175, 930, `<ellipse cy="40" rx="150" ry="28" fill="#d9f4f4" opacity=".75"/>
      <g class="breathe">
        <path d="M-110 36c-14-78 30-132 100-128c60 4 92 36 132 44c30 8 34 42 6 54c-40 18-92 4-118 30z" fill="#2c7a68"/>
        <path d="M-20-86c-6-40 16-62 34-66c-6 20 0 44 8 62zM-66-72c-24-32-20-58-6-70c4 24 20 44 38 56z" fill="#f6d9a8"/>
        <path d="M14-6c34 16 70 16 112 2" fill="none" stroke="#bfe0a8" stroke-width="12" stroke-linecap="round"/>
        <g class="blink"><ellipse cx="4" cy="-46" rx="17" ry="13" fill="#ffe59a"/><ellipse cx="6" cy="-46" rx="5" ry="11" fill="#1f2233"/></g>
        <path d="M-18-64q24-14 46 2" fill="none" stroke="#1f5a4c" stroke-width="8" stroke-linecap="round"/>
        <circle cx="122" cy="-26" r="5" fill="#1f2233"/>
      </g>
      <g fill="none" stroke="#fff" stroke-width="4"><circle class="bubble" cx="150" cy="-30" r="9"/><circle class="bubble" ${delay(1.4)} cx="168" cy="-52" r="6"/></g>`);
    const tail = at(1735, 940, `<ellipse cy="24" rx="72" ry="18" fill="#d9f4f4" opacity=".75"/>
      <g class="sway"><path d="M-20 24c4-44 6-80-22-104c34 6 48 26 54 48c6-26 22-40 48-42c-24 20-36 52-34 98z" fill="#2c7a68"/></g>`);
    return lore('sleeper', `${head}${hump(455, 985, 1.05, 1)}${hump(690, 945, 0.82, 2)}${hump(1140, 960, 0.9, 3)}${hump(1390, 915, 1.1, 4)}${hump(1590, 955, 0.75, 5)}${tail}`);
  }

  const FISH = '<path d="M14 0c-6-8-17-8-23-2l-9-7v18l9-7c6 6 17 6 23-2z"/><circle cx="7" cy="-2" r="1.8" fill="#1f2233"/>';
  const school = colour => `<g fill="${colour}">${[[0, 0], [-32, -16], [-30, 18], [-62, 0], [-66, -28]].map(([x, y], i) =>
    at(x, y, `<g class="wiggle" ${delay(i * 0.23)}>${FISH}</g>`)).join('')}</g>`;

  const WHALE = `<g class="wiggle slow"><path d="M62 0c0-30-40-40-76-28c-22 8-36 20-52 24l-26-22c2 12 4 20 10 26c-6 6-8 14-10 26l26-22c16 4 30 16 52 24c36 12 76 2 76-28z" fill="#4e7fa8"/>
    <path d="M-6-26q-6-26-30-34q18 2 40 30zM-6 26q-6 26-30 34q18-2 40-30z" fill="#3f6c93"/><circle cx="40" cy="-12" r="3.5" fill="#1f2233"/><circle cx="40" cy="12" r="3.5" fill="#1f2233"/></g>
    <g class="spout" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M22 0q-4-22-24-26M22 0q10-24 30-22M22 0v-30"/></g>`;
  const TURTLE = `<g fill="#6aa86f"><ellipse class="flap" cx="12" cy="-20" rx="16" ry="7"/><ellipse class="flap" cx="12" cy="20" rx="16" ry="7"/><ellipse cx="-18" cy="-15" rx="10" ry="5"/><ellipse cx="-18" cy="15" rx="10" ry="5"/><circle cx="30" cy="0" r="9"/></g>
    <ellipse rx="24" ry="19" fill="#a97e46"/><path d="M-10-14l8 14l-8 14M10-16l-8 16l8 16M-2 0h-20M22 0H6" stroke="#7c5a30" stroke-width="3" fill="none"/>`;
  const DOLPHIN = '<path d="M36 0C20-16-10-16-30-4l-18-12l6 16l-6 16l18-12c20 12 50 12 66-4z" fill="#7a97ad"/><path d="M-2-11l-12-14q18 2 24 12z" fill="#66839a"/><circle cx="22" cy="-3" r="2.5" fill="#1f2233"/>';
  const GULL = '<g class="flap-wing"><path d="M-18 0q9-13 18 0q9-13 18 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>';
  const jelly = (x, y, size, order) => at(x, y, `<g class="bob" ${delay(order)}><circle class="shine" ${delay(order)} r="46" fill="url(#jellyglow)"/>
    <path d="M-24 4q0-30 24-30t24 30q-6 8-12 0q-6 8-12 0q-6 8-12 0q-6 8-12 0z" fill="#d9c2ff"/>
    <path d="M-16 8q-8 16 0 30M-4 10q8 16 0 34M8 10q-8 16 0 30M19 8q8 14 0 26" fill="none" stroke="#c4a6f5" stroke-width="3.5" stroke-linecap="round"/></g>`, size);

  function whirlpool(x, y, size, seconds) {
    const spin = STILL ? '' : `<animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="${seconds}s" repeatCount="indefinite"/>`;
    return at(x, y, `<circle r="70" fill="#4a7fa6" opacity=".45"/><g fill="none" stroke="#eafaff" stroke-width="6" stroke-linecap="round">
      <path d="M0-62a62 62 0 0 1 62 62M0 62a62 62 0 0 1-62-62M0-42a42 42 0 0 0-42 42M0 42a42 42 0 0 0 42-42M0-22a22 22 0 0 1 22 22"/>${spin}</g><circle r="9" fill="#1f4d6b"/>`, size);
  }

  const tentacle = (x, y, turn, order, size = 1) => at(x, y, `<ellipse cy="4" rx="34" ry="9" fill="#d9f4f4" opacity=".8"/><g transform="rotate(${turn})"><g class="sway" ${delay(order)}>
    <path d="M-16 2c-4-42 26-54 20-86c-3-18-22-22-28-10c-4 8 2 16 10 12c-2 10-22 8-24-8c-2-22 24-40 46-30c28 12 30 46 14 72c-10 18-6 34-6 50z" fill="#8d5aa8"/>
    <g fill="#e7c6f2"><circle cx="-3" cy="-12" r="4"/><circle cx="2" cy="-30" r="4.5"/><circle cx="9" cy="-48" r="5"/><circle cx="13" cy="-68" r="4.5"/></g></g></g>`, size);

  const puff = (order) => `<circle class="puff" ${delay(order * 1.6)} cy="-6" r="20" fill="#fff" opacity=".0"/>`;

  function floatingIsland() {
    return at(300, 270, `<g class="float">${lore('sky', `<path d="M-84 0c24 38 46 32 54 66c10-20 22-20 30 14c10-36 30-24 40-46c14-6 28-14 40-34z" fill="#9a735a"/>
      <ellipse rx="86" ry="22" fill="#8dc08a"/>${at(-34, -6, PALM)}${at(36, -4, PALM)}
      <path d="M-4-2v-30l16-13l16 13v30z" fill="#fff8ef"/><path d="M-9-31l21-18l21 18z" fill="#57a0ba"/>
      <path d="M52 14q10 30 0 62" fill="none" stroke="#bfe7f5" stroke-width="7" stroke-linecap="round"/>`)}</g>`);
  }

  const cloud = (x, y, size, seconds, opacity = 0.7) => at(x, y, `<g class="drift" style="animation-duration:${seconds}s;animation-delay:-${Math.round(roll(x) * seconds)}s" fill="#fff" opacity="${opacity}"><ellipse rx="86" ry="28"/><circle cx="-24" cy="-18" r="30"/><circle cx="26" cy="-12" r="24"/></g>`, size);

  function life(world) {
    const mist = [120, 400, 690, 1000, 1290, 1580].map((x, i) =>
      at(x, 40 + (i % 2) * 34, `<g class="drift-small" ${delay(i * 2.1)} fill="#fff" opacity=".88"><ellipse rx="220" ry="52"/><circle cx="-60" cy="-20" r="54"/><circle cx="70" cy="-10" r="44"/></g>`)).join('');
    return `<svg class="sea-map sea-life" xmlns="http://www.w3.org/2000/svg">
      <defs>${glow('jellyglow', '#e8dcff', 0.75)}<linearGradient id="haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
      ${lore('whirl', `${whirlpool(1570, 1300, 1.2, 9)}${whirlpool(1680, 1430, 0.75, 6)}${whirlpool(1470, 1400, 0.6, 7)}`)}
      ${lore('deep', `${jelly(1430, 2130, 1.1, 0)}${jelly(1580, 2040, 0.8, 1.3)}${jelly(1530, 2250, 0.65, 2.2)}${jelly(1350, 2290, 0.9, 0.7)}${jelly(1700, 2500, 0.7, 1.9)}`)}
      <g opacity=".92">
        ${swim('M300 1330 C 560 1240 680 1420 480 1500 C 260 1590 80 1420 300 1330 Z', 26, school('#f26b4e'))}
        ${swim('M1000 1810 C 1220 1720 1420 1900 1180 1960 C 930 2020 800 1890 1000 1810 Z', 30, school('#f5b335'), 9)}
        ${swim('M1080 420 C 1320 380 1440 560 1150 540 C 920 530 870 450 1080 420 Z', 24, school('#fff6e4'), 5)}
      </g>
      ${swim('M110 760 C 420 640 620 820 420 860 C 200 900 -20 830 110 760 Z', 44, WHALE)}
      ${lore('gate', swim('M930 1080 C 1010 1040 1010 860 930 830 C 830 790 830 1110 930 1080 Z', 34, `<g transform="scale(.8)">${WHALE}</g>`, 12))}
      ${swim('M660 1860 C 820 1800 830 1960 680 2000 C 520 2040 500 1900 660 1860 Z', 40, TURTLE, 3)}
      ${swim('M1240 1180 C 1400 1120 1420 1260 1290 1270 C 1140 1290 1120 1220 1240 1180 Z', 15, DOLPHIN)}
      ${swim('M1240 1180 C 1400 1120 1420 1260 1290 1270 C 1140 1290 1120 1220 1240 1180 Z', 15, DOLPHIN, 1.3)}
      ${sleeper()}
      ${at(200, 2064, `${puff(0)}${puff(1)}${puff(2)}`)}
      ${lore('kraken', `${tentacle(1440, 1800, -10, 0, 1.15)}${tentacle(1520, 1830, 16, 1.1, 0.85)}${tentacle(1370, 1840, -24, 2, 0.7)}`)}
      ${floatingIsland()}
      <g class="lore-spot" data-lore="bottle" tabindex="0" role="button" aria-label="A message in a bottle" transform="translate(1010 1860)"><g class="bob"><circle r="34" fill="#fff" opacity="0"/><g transform="rotate(-24)"><rect x="-22" y="-12" width="38" height="24" rx="11" fill="#bfeadf" stroke="#2f7f74" stroke-width="3"/><rect x="14" y="-7" width="15" height="14" rx="3" fill="#bfeadf" stroke="#2f7f74" stroke-width="3"/><rect x="28" y="-6" width="8" height="12" rx="2" fill="#a9763f"/><rect x="-14" y="-5" width="22" height="10" rx="3" fill="#fff6e4"/></g></g></g>
      <g class="my-ship" aria-hidden="true"><g class="bob"><g transform="scale(1.5)"><path d="M1-34v32H-20z" fill="#fff8ef"/><path d="M5-28v26h17z" fill="#ffe6da"/><path d="M3-38v38" stroke="#8c5a3c" stroke-width="2"/><path d="M4-38l11 4l-11 4z" fill="#f26b4e"/><path d="M-24 0h50l-9 12h-32z" fill="#a4583f"/></g></g><path d="M-45 24q11-7 22 0t22 0t22 0t22 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>
      ${[[880, 1660, 0], [930, 1690, 7], [760, 1720, 3]].map(([x, y, b]) => swim(`M${x} ${y} C ${x + 150} ${y - 90} ${x + 190} ${y + 80} ${x + 20} ${y + 70} C ${x - 130} ${y + 60} ${x - 110} ${y - 40} ${x} ${y} Z`, 17, GULL, b)).join('')}
      ${world.hidden.map(fogOver).join('')}
      ${cloud(330, 1060, 1, 46, 0.55)}${cloud(1180, 800, 1.25, 60, 0.5)}${cloud(700, 1450, 0.8, 52, 0.45)}${cloud(1450, 650, 1, 40, 0.6)}${cloud(200, 2360, 1.1, 58, 0.45)}
      <rect x="-600" y="-600" width="${WIDTH + 1200}" height="780" fill="url(#haze)" pointer-events="none"/>
      ${mist}
      <text x="900" y="112" text-anchor="middle" font-size="34" font-style="italic" fill="#4a6470" font-family="Georgia, serif">Somewhere past the mist is the last island.</text>
    </svg>`;
  }

  /* ---------- dragging, pinching and sailing ---------- */

  let current = null; // the map on screen, redrawn when the window changes size
  window.addEventListener('resize', () => current && current.apply());

  /* world: { islands: [{ id, name, sub, art, stage, x, y }], hidden: [slot], shipAt, bottle }
     view:  an object kept by the app, so the map reopens where you left it */
  function mount(holder, world, view, open) {
    holder.insertAdjacentHTML('afterbegin', base(world) + life(world)); // names are escaped inside
    const layers = [...holder.querySelectorAll('svg.sea-map')];
    const ship = holder.querySelector('.my-ship');
    const size = () => ({ w: holder.clientWidth || 390, h: holder.clientHeight || 600 });
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const minZoom = () => { const { w, h } = size(); return Math.min(w / WIDTH, h / HEIGHT) * 0.95; };

    function apply() {
      const { w, h } = size();
      view.k = clamp(view.k, minZoom(), 2);
      // Never drift off the edge. Zoomed right out, the whole sea sits in the middle.
      const keep = (v, seen, total) => (seen >= total ? total / 2 : clamp(v, seen / 2, total - seen / 2));
      view.x = keep(view.x, w / view.k, WIDTH);
      view.y = keep(view.y, h / view.k, HEIGHT);
      const box = `${view.x - w / 2 / view.k} ${view.y - h / 2 / view.k} ${w / view.k} ${h / view.k}`;
      layers.forEach(l => l.setAttribute('viewBox', box));
      // Names stay readable however far you zoom out.
      const grow = clamp(0.72 / view.k, 1, 2.3);
      holder.querySelectorAll('.tag').forEach(t => t.setAttribute('transform', `scale(${grow})`));
      holder.classList.toggle('far', view.k < 0.37);
    }

    // Start where your own islands are.
    function recentre() {
      const points = world.islands.concat(HOME);
      const xs = points.map(p => p.x);
      const ys = points.map(p => p.y);
      const { w, h } = size();
      view.k = clamp(Math.min(w / (Math.max(...xs) - Math.min(...xs) + 230), h / (Math.max(...ys) - Math.min(...ys) + 200)), 0.33, 0.9);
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
    const beside = island => (island ? { x: island.x - 135, y: island.y + 34 } : { x: HOME.x + 130, y: HOME.y + 40 });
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
      if (!fingers.size) {
        travelled = 0;
        // fog sits above the island it hides
        pressed = e.target.closest('[data-island], [data-mystery], [data-lore]') || nearestMystery(e) || e.target;
      }
      fingers.set(e.pointerId, where(e));
      try { holder.setPointerCapture(e.pointerId); } catch (err) { /* already gone */ }
    });
    function nearestMystery(e) {
      const box = holder.getBoundingClientRect();
      const x = view.x + (e.clientX - box.left - box.width / 2) / view.k;
      const y = view.y + (e.clientY - box.top - box.height / 2) / view.k;
      const spot = world.hidden.find(i => Math.abs(UNKNOWN[i].x - x) < 90 && Math.abs(UNKNOWN[i].y - 12 - y) < 62);
      return spot === undefined ? null : holder.querySelector(`[data-mystery="${spot}"]`);
    }
    holder.addEventListener('pointermove', e => {
      const before = fingers.get(e.pointerId);
      if (!before) return;
      const now = where(e);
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
