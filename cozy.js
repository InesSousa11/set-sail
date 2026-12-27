/* The reading corner: a moving fireside scene, and rain and fire sounds made on the phone. */
const Cozy = (() => {
  'use strict';

  const d = s => `style="animation-delay:-${s}s"`;

  function scene() {
    const stripes = Array.from({ length: 14 }, (_, i) => `M${i * 30 + 8} 0v262`).join('');
    const rain = Array.from({ length: 26 }, (_, i) => {
      const x = 34 + (i * 37) % 106;
      return `<path class="rain" ${d(((i * 7) % 20) / 10)} d="M${x} ${48 + (i * 23) % 90}l-4 12"/>`;
    }).join('');
    return `<svg class="cozy-scene" viewBox="0 0 390 320" preserveAspectRatio="xMidYMax slice" role="img" aria-label="A warm reading corner: a fire, an armchair with a sleeping cat, and rain on the window">
      <defs>
        <radialGradient id="firelight"><stop offset="0" stop-color="#ffb45c" stop-opacity=".75"/><stop offset="1" stop-color="#ffb45c" stop-opacity="0"/></radialGradient>
        <radialGradient id="lamplight"><stop offset="0" stop-color="#ffe2a0" stop-opacity=".6"/><stop offset="1" stop-color="#ffe2a0" stop-opacity="0"/></radialGradient>
        <clipPath id="pane"><path d="M30 190V90a57 57 0 0 1 114 0v100z"/></clipPath>
      </defs>
      <rect width="390" height="320" fill="#4a2c27"/><path d="${stripes}" stroke="#54342d" stroke-width="12"/>
      <rect y="262" width="390" height="58" fill="#6e452f"/><path d="M0 280h390M0 300h390M70 262v18M210 280v20M130 300v20M320 262v18" stroke="#5a3725" stroke-width="2"/>

      <g clip-path="url(#pane)">
        <rect x="30" y="30" width="114" height="160" fill="#1d2a52"/>
        <circle cx="112" cy="70" r="14" fill="#ffe9a8"/>
        <g fill="#fff6d8"><circle cx="52" cy="62" r="1.5"/><circle cx="76" cy="90" r="1"/><circle cx="130" cy="108" r="1.2"/></g>
        <rect x="30" y="140" width="114" height="50" fill="#27426a"/><path d="M42 152h24M84 166h30M58 178h20" stroke="#6f93bd" stroke-width="2"/>
        <path d="M120 142l3-28h8l3 28z" fill="#e9dcc3"/><circle class="shine" cx="127" cy="110" r="9" fill="#ffe59a"/>
        <g stroke="#a9c6ea" stroke-width="1.6" stroke-linecap="round" opacity=".7">${rain}</g>
      </g>
      <path d="M30 190V90a57 57 0 0 1 114 0v100z M87 33v157 M30 112h114" fill="none" stroke="#b98a55" stroke-width="7"/>
      <rect x="22" y="188" width="130" height="10" rx="3" fill="#b98a55"/>
      <g><path d="M36 188h20l-3-16H39z" fill="#c4553c"/><path d="M46 172c-12-6-12-20-6-26c6 8 8 16 6 26zM46 172c2-18 10-24 18-24c-2 12-8 20-18 24z" fill="#6f9c6a"/></g>

      <circle class="shine" cx="306" cy="220" r="130" fill="url(#firelight)"/>
      <rect x="240" y="126" width="132" height="136" fill="#8a4b3b"/>
      <path d="M240 148h132M240 170h132M240 192h132M240 214h132M240 236h132M262 126v22M306 148v22M284 170v22M348 126v22M350 192v22M262 214v22M306 126v22" stroke="#73392d" stroke-width="2"/>
      <rect x="230" y="116" width="152" height="14" rx="3" fill="#b98a55"/>
      <path d="M262 262v-66a44 40 0 0 1 88 0v66z" fill="#231311"/>
      <g class="flame" style="animation-duration:1.1s"><path d="M306 254c-34-2-32-34-10-52c-2 16 8 18 10 4c2-16 8-24 4-36c30 24 38 82-4 84z" fill="#f26b4e"/></g>
      <g class="flame" style="animation-duration:.8s;animation-delay:-.3s"><path d="M308 254c-22 0-22-24-6-36c0 12 8 10 10-2c2-10 4-16 2-22c20 20 22 60-6 60z" fill="#ffad3b"/></g>
      <g class="flame" style="animation-duration:.65s;animation-delay:-.1s"><path d="M306 254c-12 0-13-13-3-22c0 7 4 7 6 0c10 8 9 22-3 22z" fill="#ffe59a"/></g>
      <path d="M272 258l66-10M274 248l64 10" stroke="#5a3424" stroke-width="9" stroke-linecap="round"/>
      <g fill="#ffc861"><circle class="ember" cx="294" cy="212" r="2"/><circle class="ember" ${d(0.9)} cx="320" cy="220" r="1.6"/><circle class="ember" ${d(1.7)} cx="306" cy="200" r="1.8"/></g>
      <g><path d="M250 116h34a6 6 0 0 0 6-6v-6a6 6 0 0 0-6-6h-34a12 9 0 0 0 0 18z" fill="#bfeadf" opacity=".75"/><path d="M262 112v-14l10 10h-10zM254 112h24" stroke="#5a3424" stroke-width="2" fill="#fff6e4"/>
        <rect x="348" y="90" width="9" height="26" rx="2" fill="#f6ead8"/><path class="flame" d="M352.5 90c-6-4-3-11 0-15c3 4 6 11 0 15z" fill="#ffc861"/></g>

      <ellipse cx="180" cy="290" rx="150" ry="22" fill="#a9473a"/><ellipse cx="180" cy="290" rx="112" ry="14" fill="none" stroke="#f5b335" stroke-width="3" stroke-dasharray="9 7"/>

      <circle cx="196" cy="140" r="76" fill="url(#lamplight)"/>
      <path d="M196 140v142" stroke="#b98a55" stroke-width="4"/><ellipse cx="196" cy="283" rx="18" ry="5" fill="#b98a55"/><path d="M172 142l10-36h28l10 36z" fill="#f5b335"/>

      <g>
        <path d="M70 250c-6-70 8-92 46-92s56 22 48 92z" fill="#2f6b5a"/>
        <path d="M58 214c0-20 30-20 30 0v64H58zM146 214c0-20 30-20 30 0v64h-30z" fill="#28594b"/>
        <rect x="80" y="236" width="74" height="32" rx="12" fill="#37806b"/>
        <rect x="100" y="186" width="34" height="30" rx="8" fill="#f5b335" transform="rotate(-10 117 201)"/>
        <path d="M66 278v10M168 278v10" stroke="#5a3424" stroke-width="7" stroke-linecap="round"/>
        <g class="snooze"><ellipse cx="118" cy="231" rx="30" ry="15" fill="#f08a55"/><circle cx="96" cy="228" r="13" fill="#f08a55"/><path d="M85 222l-1-15l12 8zM98 215l11-9v15z" fill="#f08a55"/><path d="M89 228q3 3 6 0M100 228q3 3 6 0" fill="none" stroke="#5a2f1e" stroke-width="1.8" stroke-linecap="round"/><path d="M146 232q12 12-16 14" fill="none" stroke="#d9713f" stroke-width="7" stroke-linecap="round"/></g>
      </g>

      <g>
        <ellipse cx="216" cy="240" rx="24" ry="6" fill="#b98a55"/><path d="M216 244v38M204 284h24" stroke="#8c5a3c" stroke-width="5" stroke-linecap="round"/>
        <path d="M208 220h18v12a9 9 0 0 1-18 0z" fill="#f6ead8"/><path d="M226 223q9 2 0 9" fill="none" stroke="#f6ead8" stroke-width="3"/>
        <g fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"><path class="steam" d="M213 214q-5-7 0-13t0-13"/><path class="steam" ${d(1.4)} d="M221 214q5-7 0-13t0-13"/></g>
      </g>
      <g><rect x="22" y="272" width="46" height="11" rx="2" fill="#3b6e91"/><rect x="26" y="261" width="40" height="11" rx="2" fill="#c4553c"/><rect x="24" y="251" width="38" height="10" rx="2" fill="#f5b335"/></g>
    </svg>`;
  }

  /* ---------- sound ---------- */

  let audio = null;
  let crackle = 0;

  function noise(seconds, brown) {
    const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * seconds), audio.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = brown ? (last + 0.02 * white) / 1.02 : white;
      data[i] = brown ? last * 3.5 : last;
    }
    return buffer;
  }

  function chain(buffer, loop, gain, filters, out) {
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    let node = source;
    filters.forEach(([type, frequency]) => {
      const filter = audio.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = frequency;
      node.connect(filter);
      node = filter;
    });
    const volume = audio.createGain();
    volume.gain.value = gain;
    node.connect(volume);
    volume.connect(out);
    return { source, volume };
  }

  // Must be called from a tap, or the phone stays silent.
  function start() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx || audio) return;
    if (navigator.audioSession) navigator.audioSession.type = 'playback'; // also with the silent switch on
    audio = new AudioCtx();
    audio.resume();
    const out = audio.createGain();
    out.gain.setValueAtTime(0, audio.currentTime);
    out.gain.linearRampToValueAtTime(0.9, audio.currentTime + 1.5);
    out.connect(audio.destination);
    chain(noise(4, false), true, 0.055, [['highpass', 600], ['lowpass', 5200]], out).source.start(); // rain
    chain(noise(5, true), true, 0.2, [['lowpass', 320]], out).source.start(); // the fire's low breath
    const snap = noise(0.05, false);
    crackle = setInterval(() => {
      if (!audio || Math.random() > 0.2) return;
      const { source, volume } = chain(snap, false, 0, [['highpass', 1400 + Math.random() * 1800]], out);
      const now = audio.currentTime;
      volume.gain.setValueAtTime(0.04 + Math.random() * 0.22, now);
      volume.gain.exponentialRampToValueAtTime(0.001, now + 0.012 + Math.random() * 0.035);
      source.start(now);
    }, 70);
  }

  function stop() {
    clearInterval(crackle);
    if (audio) audio.close().catch(() => {});
    audio = null;
  }

  return { scene, start, stop, get playing() { return Boolean(audio); } };
})();
