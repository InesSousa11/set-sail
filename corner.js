/* The little things that live on your bookshelf. All drawn here, standing on the bottom of a 60 × 70 box. */
const Corner = (() => {
  'use strict';

  const DECOR = {
    dragon: '<path d="M10 68q-6-10 6-14q-4-14 8-22q2-14 16-14q12 0 14 9l-9 2q4 6-2 9q-6 2-9-1q-4 8 3 14q10 10 2 17z" fill="#5f9e7a"/><path d="M24 38q-18-14-20-28q10 4 13 10q1-8 8-12q-2 10 4 18z" fill="#86bd9b"/><circle cx="42" cy="28" r="2.4" fill="#1f2233"/><path d="M36 19l-2-9l8 7zM26 55q6 6 14 4" fill="#f5b335" stroke="#f5b335" stroke-width="2" stroke-linejoin="round"/>',
    crystal: '<ellipse cx="30" cy="65" rx="22" ry="5" fill="#7a5233"/><path d="M20 62l-8-22l9-9l7 12z" fill="#9ed2e8"/><path d="M26 63l-2-38l10-18l8 20l-4 36z" fill="#b79df0"/><path d="M34 7l8 20l-4 36l-5-1z" fill="#9378d6"/><path d="M40 62l3-26l9 6l-4 20z" fill="#f2a7c6"/><path d="M50 14l1.500 4l4 1.500l-4 1.500l-1.500 4l-1.500-4l-4-1.500l4-1.500z" fill="#ffd66b"/>',
    rose: '<path d="M22 68l-3-24h22l-3 24z" fill="#8fc0cf"/><path d="M22 68l-3-24h11v24z" fill="#a9d4e0"/><path d="M30 45q-2-12 0-22" stroke="#4f8a62" stroke-width="3" fill="none"/><path d="M30 38q-12-2-13-12q11 0 13 12z" fill="#6f9c6a"/><circle cx="30" cy="18" r="11" fill="#e4503f"/><path d="M24 18q6-9 12 0q-3 6-6 1q-2-4 2-4" stroke="#a93428" stroke-width="2" fill="none" stroke-linecap="round"/>',
    heart: '<rect x="18" y="44" width="24" height="24" rx="5" fill="#f4a98b"/><path d="M30 44v-7" stroke="#6a4a3a" stroke-width="2"/><path d="M30 37q-7-7 0-15q7 8 0 15z" fill="#ffc34d"/><path d="M30 62q-9-6-9-11q0-4 4.500-4q3 0 4.500 3q1.500-3 4.500-3q4.500 0 4.500 4q0 5-9 11z" fill="#e4503f"/>',
    hourglass: '<rect x="14" y="10" width="32" height="6" rx="2" fill="#a9763f"/><rect x="14" y="62" width="32" height="6" rx="2" fill="#a9763f"/><path d="M19 16h22q0 14-9 23q9 9 9 23H19q0-14 9-23q-9-9-9-23z" fill="#dff1f5" stroke="#8c5a3c" stroke-width="2"/><path d="M23 24h14q-2 7-7 11q-5-4-7-11zM22 62q2-11 8-14q6 3 8 14z" fill="#f5b335"/>',
    quill: '<path d="M16 68q-3-18 6-20h12q9 2 6 20z" fill="#3b3a5a"/><rect x="22" y="43" width="12" height="7" rx="2" fill="#57567a"/><path d="M30 46q2-28 24-40q2 22-20 40z" fill="#fff6e6" stroke="#c9b08a" stroke-width="1.500"/><path d="M30 46q8-18 22-36" stroke="#c9a06a" stroke-width="1.500" fill="none"/>',
    candle: '<ellipse cx="30" cy="65" rx="17" ry="4" fill="#c9a06a"/><rect x="21" y="32" width="18" height="32" rx="3" fill="#fff3df"/><path d="M21 36q4 8 7 1q3-6 11 2v-4q0-3-3-3H24q-3 0-3 3z" fill="#f6e3c4"/><circle cx="30" cy="20" r="14" fill="#ffd66b" opacity=".3"/><path d="M30 31q-9-8 0-20q9 12 0 20z" fill="#ffb02e"/><path d="M30 30q-4-4 0-9q4 5 0 9z" fill="#fff0b8"/>',
    magnifier: '<path d="M37 47l15 18" stroke="#8c5a3c" stroke-width="8" stroke-linecap="round"/><circle cx="26" cy="33" r="18" fill="#d7eef3" stroke="#c9a06a" stroke-width="6"/><path d="M17 28q3-8 11-9" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>',
    key: '<circle cx="20" cy="46" r="11" fill="none" stroke="#d4a035" stroke-width="6"/><path d="M29 52l22 13M42 60l-4 7M49 64l-4 7" stroke="#d4a035" stroke-width="5" stroke-linecap="round"/>',
    planet: '<path d="M22 68h16l-4-10h-8z" fill="#8c5a3c"/><circle cx="30" cy="38" r="20" fill="#e58f55"/><path d="M13 29q17 8 34 0M11 42q19 9 38 0" stroke="#f6c08a" stroke-width="4" fill="none"/><ellipse cx="30" cy="40" rx="29" ry="7" fill="none" stroke="#6f7fc4" stroke-width="3" transform="rotate(-16 30 40)"/>',
    raven: '<path d="M12 68h36" stroke="#8c5a3c" stroke-width="5" stroke-linecap="round"/><path d="M20 62q-14 0-18 4q4-16 18-22q2-20 18-20q12 0 12 12l10 5l-11 3q0 20-20 22z" fill="#2f2e4a"/><circle cx="41" cy="34" r="2.500" fill="#ffd66b"/><path d="M24 46q12-2 16 8q-10 6-18 0z" fill="#4a4870"/>',
    scroll: '<rect x="12" y="34" width="36" height="28" fill="#f7e6c4"/><path d="M19 43h22M19 49h18M19 55h20" stroke="#b08d5b" stroke-width="2" stroke-linecap="round"/><rect x="7" y="28" width="46" height="9" rx="4.500" fill="#e6c995"/><rect x="7" y="60" width="46" height="9" rx="4.500" fill="#e6c995"/>',
    globe: '<path d="M19 68h22M30 68v-9" stroke="#8c5a3c" stroke-width="5" stroke-linecap="round"/><circle cx="30" cy="36" r="20" fill="#6fb3d6"/><path d="M17 27q9-9 17-4q-2 7-9 7q-2 8-8 6zM37 40q9-3 11 2q-3 9-9 12q-5-6-2-14z" fill="#8dc08a"/><path d="M48 18a26 26 0 0 1-8 42" fill="none" stroke="#c9a06a" stroke-width="3.500"/>',
    feather: '<path d="M14 68h32l-5-12H19z" fill="#d8632a"/><path d="M29 57Q12 40 25 20q7-10 22-14q4 20-5 34q-6 9-13 17z" fill="#8fb7a6"/><path d="M30 56q2-24 15-46" stroke="#4f7d6c" stroke-width="2" fill="none"/>',
    plant: '<path d="M18 68l-4-22h32l-4 22z" fill="#d97b4f"/><rect x="12" y="42" width="36" height="7" rx="2" fill="#e8916a"/><path d="M30 42q-20-2-22-22q18 2 22 22zM30 42q0-24 16-32q8 20-16 32zM30 42q-8-18 0-34q10 16 0 34z" fill="#5e9470"/>',
    teacup: '<ellipse cx="29" cy="65" rx="23" ry="4" fill="#e7d3c3"/><path d="M13 42h32v8q0 14-16 14T13 50z" fill="#f4a98b"/><path d="M45 46q11-1 9 7t-11 7" fill="none" stroke="#f4a98b" stroke-width="4"/><path d="M22 34q-5-6 0-12M34 36q-5-7 0-14" stroke="#c9bdb4" stroke-width="2.500" fill="none" stroke-linecap="round"/>',
    moon: '<path d="M16 68h28l-4-7H20z" fill="#8c5a3c"/><path d="M38 8a27 27 0 1 0 12 44a22 22 0 0 1-12-44z" fill="#ffd66b"/><circle cx="24" cy="30" r="3" fill="#efb93e"/><circle cx="29" cy="46" r="4" fill="#efb93e"/>',
    lantern: '<path d="M22 20q8-14 16 0" fill="none" stroke="#6a4a3a" stroke-width="3"/><rect x="16" y="20" width="28" height="8" rx="2" fill="#6a4a3a"/><rect x="18" y="28" width="24" height="32" fill="#ffe7a3"/><circle cx="30" cy="44" r="13" fill="#ffc34d" opacity=".5"/><path d="M30 52q-7-6 0-16q7 10 0 16z" fill="#ff9d2e"/><path d="M18 28v32M30 28v8M42 28v32" stroke="#6a4a3a" stroke-width="2.500"/><rect x="14" y="60" width="32" height="8" rx="2" fill="#6a4a3a"/>'
  };

  // Which things suit which story.
  const BY_GENRE = {
    fantasy: ['dragon', 'crystal'], romance: ['rose', 'heart'], dystopia: ['hourglass', 'plant'], scifi: ['planet', 'crystal'],
    classic: ['quill', 'candle'], mystery: ['magnifier', 'key'], horror: ['raven', 'lantern'], historical: ['scroll', 'quill'],
    poetry: ['feather', 'teacup'], nonfiction: ['globe', 'plant'], '': ['plant', 'candle']
  };

  const CAT = '<svg class="corner-cat" viewBox="0 0 90 46" aria-hidden="true"><path d="M70 40q18 0 16-14q-8 6-18 4z" fill="#f08a4b"/><ellipse cx="46" cy="32" rx="30" ry="14" fill="#f79a5c"/><circle cx="20" cy="26" r="13" fill="#f79a5c"/><path d="M9 20l1-12l10 6zM23 13l9-6l1 12z" fill="#f79a5c"/><path d="M13 26q3 3 6 0M23 26q3 3 6 0" stroke="#3b2b39" stroke-width="1.800" fill="none" stroke-linecap="round"/><path d="M40 20q4 6 3 12M52 19q4 6 3 12M63 22q3 5 2 10" stroke="#e07a3c" stroke-width="3" fill="none" stroke-linecap="round"/></svg>';

  // A string of fairy lights sagging between three nails.
  const lights = () => {
    const bulbs = [];
    for (let i = 0; i < 17; i++) {
      const x = 8 + i * 21.5;
      const y = 8 + 13 * Math.sin(Math.PI * ((i % 8) + 0.5) / 8.5);
      bulbs.push(`<circle class="bulb${i % 2 ? ' late' : ''}" cx="${x.toFixed(1)}" cy="${(y + 6).toFixed(1)}" r="8" fill="#ffd66b" opacity=".35"/><circle cx="${x.toFixed(1)}" cy="${(y + 6).toFixed(1)}" r="3.200" fill="#ffdf7e"/>`);
    }
    return `<svg class="corner-lights" viewBox="0 0 360 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 6Q90 40 180 8Q270 40 360 6" fill="none" stroke="#7a5233" stroke-width="1.500"/>${bulbs.join('')}</svg>`;
  };

  return { DECOR, BY_GENRE, CAT, lights };
})();
