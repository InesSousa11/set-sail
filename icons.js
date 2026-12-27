/* A picture for any goal: open emoji sets drawn flat, kept in icons/ (see icons/NOTICE.txt).
   A picture you choose is saved with its goal, and only ever shown as an image. */
const Icons = (() => {
  'use strict';

  const GROUPS = [
    ['activities', 'Activities'], ['objects', 'Things'], ['people', 'People'], ['nature', 'Nature'],
    ['food', 'Food'], ['travel', 'Places'], ['faces', 'Faces'], ['symbols', 'Symbols'], ['flags', 'Flags']
  ];
  const loaded = {};

  function load(group) {
    loaded[group] = loaded[group] || fetch(`icons/${group}.json`)
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(data => data.icons.map(([c, n, w, b, s]) => ({ c, n, w, b, s, group })))
      .catch(e => { delete loaded[group]; throw e; });
    return loaded[group];
  }
  const all = () => Promise.all(GROUPS.map(([id]) => load(id))).then(lists => lists.flat());

  // Words people use that the pictures are not filed under.
  const ALSO = {
    baking: 'cupcake', cake: 'shortcake', language: 'globe with meridians', languages: 'globe with meridians', coding: 'laptop', programming: 'laptop',
    gym: 'person lifting weights', drawing: 'crayon', photography: 'camera', knitting: 'yarn', crochet: 'yarn', swimming: 'person swimming',
    meditation: 'person in lotus position', yoga: 'person in lotus position', skating: 'roller skate', climbing: 'person climbing',
    cycling: 'person biking', gardening: 'potted plant', history: 'classical building', science: 'microscope', space: 'ringed planet',
    astronomy: 'telescope', singing: 'microphone', writing: 'writing hand', cooking: 'cooking', dancing: 'woman dancing', chess: 'chess pawn',
    magic: 'magic wand', sewing: 'thread', piano: 'musical keyboard', reading: 'open book', painting: 'artist palette', watercolour: 'artist palette',
    watercolor: 'artist palette', walking: 'person walking', hiking: 'hiking boot', surfing: 'person surfing', travel: 'luggage', exploring: 'compass',
    pottery: 'amphora', fitness: 'person lifting weights', football: 'soccer ball', film: 'movie camera', filming: 'movie camera', editing: 'clapper board'
  };
  const SKIP = new Set(['a', 'an', 'the', 'to', 'my', 'at', 'of', 'and', 'learn', 'learning', 'how', 'get', 'better', 'practise', 'practice', 'play', 'make', 'do', 'improve', 'more', 'new', 'some', 'be', 'good']);

  // The pictures that best match what you typed, best first.
  function search(list, query, most = 60) {
    const typed = query.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);
    const terms = typed.filter(t => !SKIP.has(t));
    const wanted = (terms.length ? terms : typed).map(t => ({ t, also: ALSO[t] }));
    if (!wanted.length) return [];
    return list.map((icon, order) => {
      const name = icon.n.toLowerCase();
      const nameWords = name.split(/[\s:]+/);
      const words = icon.w.split(' ');
      let score = 0;
      wanted.forEach(({ t, also }) => {
        if (also && name === also) score += 200;
        if (name === t) score += 100;
        else if (nameWords.includes(t)) score += 40;
        else if (words.includes(t)) score += 20;
        else if (t.length > 2 && nameWords.some(w => w.startsWith(t))) score += 10;
        else if (t.length > 2 && words.some(w => w.startsWith(t))) score += 5;
      });
      return { icon, score, order };
    }).filter(r => r.score).sort((a, b) => b.score - a.score || a.icon.n.length - b.icon.n.length || a.order - b.order)
      .slice(0, most).map(r => r.icon);
  }

  // What is stored with a goal.
  const keep = icon => ({ c: icon.c, b: icon.b, s: icon.s });
  // An image address for a stored picture: nothing inside it can ever run.
  const src = icon => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${icon.s} ${icon.s}">${icon.b}</svg>`)}`;

  return { GROUPS, load, all, search, keep, src };
})();
