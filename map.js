/* The sea map: one island for each goal, growing as you do.
   The last island is deliberately never drawn.

   islands: [{ id, name, sub, art, stage }]   stage 0 untouched .. 3 every lesson done */
const SeaMap = (() => {
  'use strict';

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const short = (s, max) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);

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

  const wave = (x, y) => `<path d="M${x} ${y}q6-5 12 0t12 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>`;

  function island(data, x, y) {
    const palms = data.stage >= 2 ? [-40, 36] : data.stage === 1 ? [-40] : [];
    const label = `${data.name}, ${data.sub}`;
    return `<g class="island" data-island="${esc(data.id)}" tabindex="0" role="button" aria-label="${esc(label)}" transform="translate(${x} ${y})">
      <ellipse cy="9" rx="68" ry="25" fill="#c5eaf1"/>
      <path d="M-58 8c-2-14 24-22 50-18c22-8 66 0 66 16c0 14-34 20-62 16c-30 4-52-2-54-14z" fill="#f6d9a8"/>
      <path d="M-44 5c2-11 24-15 42-11c18-6 44 0 44 11c-4 10-26 11-44 9c-22 3-40 0-42-9z" fill="#8dc08a"/>
      ${palms.map(px => `<g transform="translate(${px} 4)">${PALM}</g>`).join('')}
      <g transform="translate(0 2)">${MARKS[data.art] || MARKS.summit}</g>
      ${data.stage === 3 ? `<g transform="translate(28 2)">${FLAG}</g>` : ''}
      <rect x="-64" y="19" width="128" height="34" rx="12" fill="#fff"/>
      <text y="33" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1f2233">${esc(short(data.name, 18))}</text>
      <text y="46" text-anchor="middle" font-size="9.5" fill="#6a6876">${esc(data.sub)}</text>
    </g>`;
  }

  // Returns the <svg> as text. shipAt is the id of the island you visited last.
  function draw(islands, shipAt) {
    const STEP = 60; // seven islands fit on one phone screen
    const height = 272 + Math.max(islands.length - 1, 0) * STEP;
    const spots = islands.map((d, i) => ({ d, x: i % 2 ? 286 : 104, y: height - 138 - i * STEP }));
    const home = { x: 195, y: height - 36 };
    const route = [home, ...spots].map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');
    const end = spots.length ? spots[spots.length - 1] : home;
    const here = spots.find(s => s.d.id === shipAt);
    const ship = here ? { x: here.x < 195 ? here.x + 94 : here.x - 94, y: here.y + 4 } : { x: home.x + 74, y: home.y };

    return `<svg class="sea-map" viewBox="0 0 390 ${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="390" height="${height}" fill="#9fd6e6"/>
      ${spots.map((s, i) => wave(390 - s.x - 20 + (i % 3) * 8, s.y + 22)).join('')}
      ${wave(40, height - 70)}${wave(330, height - 60)}${wave(186, 182)}
      <g transform="translate(292 ${spots.length ? spots[0].y - 4 : height - 190})" opacity=".9"><path d="M0 8c2-16 34-18 46-4c6-2 8-8 14-10c-2 6-2 10 0 14c-6 0-9-1-13 1c-8 14-45 16-47-1z" fill="#5f8fb5"/><circle cx="12" cy="6" r="1.8" fill="#1f2233"/></g>
      <path d="${route}" fill="none" stroke="#fff" stroke-width="3.5" stroke-dasharray="2 9" stroke-linecap="round"/>
      <path d="M${end.x} ${end.y}C${end.x} ${end.y - 70} 195 130 195 62" fill="none" stroke="#fff" stroke-width="3.5" stroke-dasharray="2 9" stroke-linecap="round"/>
      <rect width="390" height="132" fill="url(#mist)"/>
      <g fill="#fff"><ellipse cx="30" cy="58" rx="74" ry="28" opacity=".8"/><ellipse cx="356" cy="50" rx="80" ry="30" opacity=".8"/><ellipse cx="196" cy="6" rx="150" ry="24"/><ellipse cx="120" cy="86" rx="56" ry="16" opacity=".55"/><ellipse cx="290" cy="92" rx="62" ry="17" opacity=".55"/></g>
      <text text-anchor="middle" font-size="11.5" font-style="italic" fill="#4a6470">
        <tspan x="195" y="30">Somewhere past the mist is the last island.</tspan>
        <tspan x="195" y="47">No map shows it. The journey is the point.</tspan>
      </text>
      <g transform="translate(${home.x} ${home.y})">
        <ellipse cy="8" rx="46" ry="14" fill="#f6d9a8"/>
        <path d="M-13 6v-18l13-11l13 11v18z" fill="#fff8ef"/><path d="M-17-11l17-15l17 15z" fill="#e4694c"/><rect x="-4" y="-5" width="8" height="11" fill="#4c6e8c"/>
        <text y="28" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1f2233">Home</text>
      </g>
      ${spots.map(s => island(s.d, s.x, s.y)).join('')}
      <g transform="translate(${ship.x} ${ship.y})" aria-hidden="true">${SHIP}</g>
    </svg>`;
  }

  return { draw };
})();
