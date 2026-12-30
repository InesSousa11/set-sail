// The icons of the goals on the home screen, like apps on a phone: one flat colour and one plain
// white drawing each. In a drawing, BG stands for the icon's own colour, to cut a shape out of the white.
const AppIcons = (() => {
  const line = (d, width, colour = '#fff') => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const shape = (d, colour = '#fff') => `<path d="${d}" fill="${colour}"/>`;
  const dot = (x, y, r, colour = '#fff') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${colour}"/>`;
  const box = (x, y, width, height, radius, colour = '#fff') => `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="${colour}"/>`;
  const spark = (x, y, r) => shape(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z`);

  const SET = {
    piano: ['#3f3358',
      box(11, 15, 38, 31, 5) + line('M20.500 18v25M30 18v25M39.500 18v25', 1.4, 'BG')
      + box(17, 14, 7, 19, 2, 'BG') + box(26.500, 14, 7, 19, 2, 'BG') + box(36, 14, 7, 19, 2, 'BG')],
    reading: ['#d8632a',
      shape('M10 17c7-3 14-2 18.800 2v27c-5-3.500-12-4.500-18.800-2zM50 17c-7-3-14-2-18.800 2v27c5-3.500 12-4.500 18.800-2z')],
    magic: ['#7051b5',
      line('M14 47l18-18', 6) + line('M36.500 24.500l3-3', 6)
      + spark(43, 13, 7) + spark(23, 17, 5.500) + spark(46, 35, 5.500)],
    sewing: ['#2f8f8a',
      box(15, 10, 24, 7, 3) + box(15, 43, 24, 7, 3) + box(18, 19, 18, 22, 2)
      + line('M18 26l18-3.500M18 32.500l18-3.500M18 39l18-3.500', 1.7, 'BG')
      + line('M36 37c8 2 12-3 8-9s-1-11 5-12', 2.6)],
    watercolour: ['#d18f17',
      shape('M29 10C16.500 10 9 19 9 30s8.500 20 20 20c4.500 0 5.500-3 4.500-5.500c-1.500-3.500.5-6.500 4.500-6.500h5c5 0 8-3.500 8-9C51 18 41.500 10 29 10z')
      + dot(19, 27, 3.800, 'BG') + dot(27, 19, 3.800, 'BG') + dot(38, 20, 3.800, 'BG') + dot(20, 39, 3.800, 'BG')],
    explore: ['#4f8a62',
      '<circle cx="30" cy="30" r="19" fill="none" stroke="#fff" stroke-width="3.800"/>'
      + shape('M40.500 19.500l-6.200 14.800l-14.800 6.200l6.200-14.800z') + dot(30, 30, 2.800, 'BG')],
    curiosity: ['#3a88c2',
      line('M17 33l23-12', 10) + line('M41 20.500l5-2.600', 15) + line('M12 35.700l1.500-.8', 6)
      + line('M29 29v4M29 33l-10 16M29 33l10 16M29 33v15', 3.2)],
    drawing: ['#d9534a',
      shape('M38 12.500l9.500 9.500l-22 22l-9.500-9.500zM14.500 37.500l8 8l-11.500 3.500zM40.500 10l2-2c1.500-1.500 3.500-1.500 5 0l4.500 4.500c1.500 1.500 1.500 3.500 0 5l-2 2z')],
    cooking: ['#c4503a',
      box(14, 30, 32, 19, 6) + box(12, 24, 36, 4.500, 2.200) + box(25, 18.500, 10, 5, 2.500)
      + line('M13 35H9M47 35h4', 4) + line('M22 16c-2-3 2-4 0-7M38 16c-2-3 2-4 0-7', 2.6)],
    baking: ['#d5598a',
      shape('M13 31c-3-6 3-10 7-9c0-6 5-9 10-9s10 3 10 9c4-1 10 3 7 9z') + dot(30, 11, 4.200)
      + shape('M16 34h28l-4 16H20z') + line('M24 36l1.500 12M30 36v12M36 36l-1.500 12', 1.8, 'BG')],
    guitar: ['#96573a',
      dot(22, 39, 12.500) + dot(30, 30, 9) + line('M32 28l15-15', 5) + line('M46 11l4 4', 7)
      + dot(25, 35, 4.500, 'BG') + line('M16.500 40l5.500 5.500', 2.6, 'BG')],
    singing: ['#bb4a72',
      box(22.500, 9, 15, 27, 7.500) + line('M16.500 28c0 8 6 13.500 13.500 13.500s13.500-5.500 13.500-13.500M30 42v8M22 50h16', 3.6)
      + line('M27 17h6M27 23h6', 2, 'BG')],
    dancing: ['#b9549a',
      dot(30, 14.500, 5) + line('M27 25c-10 0-14-9-7-16M33 25c10 0 14-9 7-16', 3.2) + line('M30 23v9', 7)
      + shape('M30 28l15 11c-10 3.500-20 3.500-30 0z') + line('M27 41l-2 12M33 41l8 6l-4 5', 4)],
    photography: ['#566079',
      box(9, 19, 42, 29, 7) + box(21, 12.500, 18, 10, 3.500) + dot(30, 33.500, 10, 'BG') + dot(30, 33.500, 5.500) + dot(44, 25.500, 2.400, 'BG')],
    writing: ['#45628c',
      shape('M30 7l12.500 21.500L37 41H23l-5.500-12.500z') + box(22, 44, 16, 8, 2.500)
      + line('M30 10v18', 2.2, 'BG') + dot(30, 31, 3.400, 'BG')],
    languages: ['#2f7f99',
      shape('M13 11h22a6 6 0 0 1 6 6v11a6 6 0 0 1-6 6H22l-9 7v-7a6 6 0 0 1-6-6V17a6 6 0 0 1 6-6z')
      + '<path d="M44.500 24h2.500a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6v6l-8-6H29a6 6 0 0 1-5.500-4" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
      + dot(16, 22.500, 2.600, 'BG') + dot(24, 22.500, 2.600, 'BG') + dot(32, 22.500, 2.600, 'BG')],
    running: ['#e8783a',
      dot(36, 12, 5.500) + line('M33 21l-7 13', 7) + line('M32 22l-10-1l-5 8M32 23l6 8l10 0', 3.8) + line('M26 34l10 6l-3 11M26 34l-5 10H10', 4.6)],
    swimming: ['#2790b4',
      dot(39, 23, 5.500) + line('M14 33l11-13l8 3.500l-7 10', 4.6)
      + line('M9 41c5-4 9-4 14 0s9 4 14 0s9-4 14 0M9 50c5-4 9-4 14 0s9 4 14 0s9-4 14 0', 3.4)],
    gardening: ['#578c3f',
      shape('M28.500 28C28.500 17 20 11 9.500 12c0 11 8 17.500 19 16zM31.500 28c0-9 7-14.500 18.500-13.500c0 9-7.500 14.500-18.500 13.500z')
      + line('M30 27v11', 3.4) + box(15, 36, 30, 6, 2.500) + shape('M19 44h22l-2.500 9h-17z')]
  };

  // `key` is a ready-made goal's id, or the name of a goal of your own.
  const of = key => {
    const found = SET[String(key).trim().toLowerCase()];
    return found ? { colour: found[0], drawing: found[1].split('BG').join(found[0]) } : null;
  };

  return { of };
})();
