/* The Cooking app, drawn after the two designs the owner chose: a home with a question, a search,
   the kinds of food and big photo cards over a dark floating bar; and a recipe with its photo to the
   edges, the ingredients as round pictures and numbered steps.
   Photos are in art/food; who took each one is in art/food/CREDITS.md. */
const Kitchen = (() => {
  'use strict';

  // a goal of your own with one of these names opens this app
  const NAMES = /^(cook|cooking|cozinha|cozinhar|culin[aá]ria)$/i;
  const matches = goal => Boolean(goal && goal.custom && NAMES.test(String(goal.base || goal.name).trim()));

  const OLIVE = '#8a9a3b';
  const MUSTARD = '#e0a23d';
  const fill = d => `<path d="${d}" fill="currentColor"/>`;
  const stroke = (d, width = 2) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

  // the kinds of food, in the order of the design; `more` shows them all
  const KINDS = [
    ['breakfast', 'Breakfast', OLIVE, fill('M3 13h18a9 6 0 0 1-9 6a9 6 0 0 1-9-6zM6 20h12v1.500H6z') + stroke('M8 3c-1.500 2 1.500 3 0 6M12 3c-1.500 2 1.500 3 0 6M16 3c-1.500 2 1.500 3 0 6', 1.800)],
    ['lunch', 'Lunch', MUSTARD, fill('M3.500 10c0-4 4-6 8.500-6s8.500 2 8.500 6zM3.500 17h17c0 2-1.500 3-3 3h-11c-1.500 0-3-1-3-3z') + stroke('M3.500 13.500c2-1.500 4 1.500 6 0s4 1.500 6 0s3.500.8 5 0', 2.200)],
    ['dinner', 'Dinner', OLIVE, fill('M4 17a8.500 8 0 0 1 17 0zM3 18.500h19v2H3zM11.500 6.500h2V9h-2z') + fill('M7.500 2.500a3.500 3.500 0 1 0 2.800 5.600a3.800 3.800 0 0 1-2.800-5.600z')],
    ['snack', 'Snack', MUSTARD, stroke('M3 21L21 3', 1.800) + '<g fill="currentColor"><rect x="5.200" y="12.800" width="6" height="6" rx="2" transform="rotate(45 8.200 15.800)"/><rect x="9.800" y="8.200" width="6" height="6" rx="3" transform="rotate(45 12.800 11.200)"/><rect x="14.400" y="3.600" width="6" height="6" rx="2" transform="rotate(45 17.400 6.600)"/></g>'],
    ['occasions', 'Occasions', MUSTARD, fill('M3 21l4.500-12l7.500 7.500z') + stroke('M13 8c0-2 2-2 2-4M17 12c2 0 2-2 4-2M15.500 9.500l2-2', 1.800) + '<g fill="currentColor"><circle cx="19.500" cy="5" r="1.400"/><circle cx="20" cy="15.500" r="1.200"/><circle cx="9.500" cy="4.500" r="1.200"/></g>'],
    ['smoothies', 'Smoothies', OLIVE, fill('M5.500 8h13l-1.600 12.200a1.500 1.500 0 0 1-1.500 1.300H8.600a1.500 1.500 0 0 1-1.500-1.300zM4.500 5.500h15V7h-15z') + stroke('M12 5.500l1.500-3.500h3', 1.800) + '<path d="M7 12h10v4H7z" fill="#fff"/>'],
    ['dessert', 'Dessert', MUSTARD, fill('M4 12c-.5-3 1.800-4 3.500-3.500C8 6 9.800 4.800 12 4.800S16 6 16.500 8.500c1.700-.5 4 .5 3.500 3.500zM5 13.500h14L17.300 21H6.700z') + '<circle cx="12" cy="3.200" r="1.600" fill="currentColor"/>'],
    ['more', 'More', '#0f2418', fill('M5 5h5.500v5.500H5zM13.500 5H19v5.500h-5.500zM5 13.500h5.500V19H5zM13.500 13.500H19V19h-5.500z')]
  ];
  const kindName = id => (KINDS.find(k => k[0] === id) || ['', ''])[1];
  const COOKED = ['breakfast', 'lunch', 'dinner', 'snack', 'smoothies', 'dessert']; // what a recipe can be

  const OCCASIONS = [
    { id: 'newyear', name: 'New Year', photo: 'newyear', brought: ['Shrimp & crab sauce', 'shrimp'] },
    { id: 'birthday', name: 'Birthday' },
    { id: 'sunday', name: 'Sunday lunch' },
    { id: 'friends', name: 'Friends over' }
  ];

  // The recipes that come with the app. The rest you choose, or add yourself.
  const BUILT_IN = [{
    id: 'hummus', name: 'Hummus & carrot sticks', cat: 'snack', occasion: 'newyear', by: 'Your pick', photo: 'art/food/hummus.jpg', tall: 'art/food/hummus-tall.jpg',
    ingredients: [['Chickpeas', '1 can', 'chickpeas'], ['Tahini', '3 tbsp', 'tahini'], ['Lemon', '1', 'lemon'], ['Garlic', '1 clove', 'garlic'], ['Olive oil', '2 tbsp', 'oil'],
      ['Cumin', '½ tsp', 'cumin'], ['Paprika', 'a pinch', 'paprika'], ['Carrots', '5', 'carrot'], ['Salt', '½ tsp', 'salt']],
    steps: ['Drain the chickpeas, keeping a little of their liquid.', 'Blend the tahini with the juice of the lemon for a minute, until pale.', 'Add the garlic, olive oil, cumin and salt, and blend again.',
      'Add the chickpeas in two goes, blending well. Loosen with 3 or 4 spoons of ice-cold water until creamy.', 'Taste it: more lemon or salt if it needs it.', 'Peel the carrots and cut them into sticks. Keep them in cold water so they stay crisp.',
      'Serve in a bowl with a swirl of olive oil and a pinch of paprika.'],
    credit: 'Photo: Paul Goyette, CC BY-SA 2.0, cropped'
  }, {
    id: 'tunapie', name: 'Tuna pies', cat: 'snack', occasion: 'newyear', by: 'Recipe by Cook n’ Share',
    photo: 'https://i.ytimg.com/vi/2vdGFF28Azw/sddefault.jpg', framed: true, video: 'https://www.youtube.com/watch?v=2vdGFF28Azw',
    ingredients: [['Puff pastry', '2 rolls', 'pastry'], ['Tuna', '2 cans', 'tuna'], ['Sweetcorn', '½ cup', 'corn'], ['Frozen peas', '½ cup', 'peas'], ['Cheese', '½ cup', 'cheese'], ['Milk', '1 cup', 'milk'],
      ['Butter', '2 tbsp', 'butter'], ['Flour', '2 tbsp', 'flour'], ['Onion', '1 small', 'onion'], ['Garlic', '3 cloves', 'garlic'], ['Egg', '1, to brush', 'egg'], ['Salt', 'to taste', 'salt']],
    steps: ['Heat the oven to 200 °C. Chop the onion and the garlic. Keep the pastry in the fridge until you need it.', 'Melt the butter in a pan and soften the onion and garlic until they smell good.',
      'Stir in the flour and cook it for about 2 minutes.', 'Pour in the milk in two goes, stirring, until it is creamy. Take it off the heat.',
      'Gently mix in the corn, peas, cheese and drained tuna. Season with salt and pepper, and let it cool completely.',
      'Cut each roll of pastry into 8 rectangles. Put 2 to 3 spoons of filling on one half of each, leaving 1 cm at the edge, fold over and press shut with a fork. Two rolls make 16 small pies.',
      'Put them on trays lined with the pastry paper, brush with beaten egg and make a small cut on top of each.', 'Bake for 15 to 20 minutes, until golden.'],
    credit: 'Recipe and picture from Cook n’ Share'
  }];

  // For each pictured thing: the words to look for in Lidl, how much to buy, and whether there is a photo of the pack.
  const LIDL = {
    pastry: ['Massa folhada retangular', '2 rolls', true], tuna: ['Atum ao natural (Nixe)', '2 cans', true], corn: ['Milho doce (Freshona)', '1 can', true],
    peas: ['Ervilhas congeladas (Freshona)', '1 bag', true], cheese: ['Mozzarella ralada', '1 bag', true], milk: ['Leite meio gordo (Milbona)', '1 litre', true],
    butter: ['Manteiga (Milbona)', '1 pack', true], flour: ['Farinha de trigo (Belbake)', 'if none', true], onion: ['Cebola', '1'], garlic: ['Alho', '1 head'],
    egg: ['Ovos', '1 box'], salt: ['Sal', 'if none'], chickpeas: ['Grão-de-bico cozido', '1 can'], tahini: ['Tahini (pasta de sésamo)', '1 jar'],
    lemon: ['Limão', '1'], oil: ['Azeite', 'if none'], cumin: ['Cominhos', '1 jar'], paprika: ['Colorau ou paprika', '1 jar'], carrot: ['Cenouras', '5']
  };

  // "200 g flour" is 200 g of flour
  const AMOUNT = /^((?:a pinch of|a handful of|half an?|[\d½¼¾⅓⅔.,/-]+)\s*(?:(?:g|kg|ml|cl|l|tbsp|tsp|cups?|cloves?|cans?|pinch|slices?|spoons?)\b\s*)?(?:of\s+)?)(.+)$/i;
  const parts = line => {
    const found = AMOUNT.exec(line.trim());
    return found ? { amount: found[1].replace(/\s+of\s*$/i, '').trim(), name: found[2].trim() } : { amount: '', name: line.trim() };
  };

  // The picture for an ingredient you typed: one of the photos when there is one, else a drawing
  // of that food, else its first letter. Never a guess that could be something else.
  const PHOTOS = new Map(Object.entries({
    'olive oil': 'oil', oil: 'oil', chickpea: 'chickpeas', tahini: 'tahini', lemon: 'lemon', garlic: 'garlic',
    cumin: 'cumin', paprika: 'paprika', carrot: 'carrot', salt: 'salt'
  }));
  const DRAWN = new Map(Object.entries({
    egg: 'egg', milk: 'glass of milk', cheese: 'cheese wedge', parmesan: 'cheese wedge', mozzarella: 'cheese wedge',
    flour: 'sheaf of rice', bread: 'bread', rice: 'cooked rice', pasta: 'spaghetti', spaghetti: 'spaghetti',
    chicken: 'poultry leg', turkey: 'poultry leg', duck: 'poultry leg', pork: 'cut of meat', beef: 'cut of meat',
    meat: 'cut of meat', steak: 'cut of meat', bacon: 'bacon', fish: 'fish', salmon: 'fish', cod: 'fish', tuna: 'fish',
    shrimp: 'shrimp', prawn: 'shrimp', crab: 'crab', tomato: 'tomato', onion: 'onion', potato: 'potato',
    mushroom: 'brown mushroom', 'bell pepper': 'bell pepper', 'red pepper': 'bell pepper', chilli: 'hot pepper',
    chili: 'hot pepper', avocado: 'avocado', cucumber: 'cucumber', broccoli: 'broccoli', lettuce: 'leafy green',
    spinach: 'leafy green', parsley: 'herb', basil: 'herb', coriander: 'herb', mint: 'herb', ginger: 'ginger root',
    bean: 'beans', pea: 'pea pod', corn: 'ear of corn', olive: 'olive', banana: 'banana', apple: 'red apple',
    strawberry: 'strawberry', orange: 'tangerine', lime: 'lime', coconut: 'coconut', peach: 'peach', pear: 'pear',
    grape: 'grapes', pineapple: 'pineapple', mango: 'mango', peanut: 'peanuts', chocolate: 'chocolate bar',
    honey: 'honey pot', water: 'droplet', wine: 'wine glass'
  }));

  function pictureFor(name) {
    const words = name.toLowerCase().match(/\p{L}+/gu) || [];
    // the last word says what a thing is ("coconut milk" is milk), so it is looked at first
    for (let end = words.length; end > 0; end--) {
      const last = words[end - 1];
      for (const one of [last, last.replace(/ies$/, 'y'), last.replace(/es$/, ''), last.replace(/s$/, '')]) {
        for (const key of [end > 1 ? `${words[end - 2]} ${one}` : '', one]) {
          if (PHOTOS.has(key)) return { photo: PHOTOS.get(key) };
          if (DRAWN.has(key)) return { drawn: DRAWN.get(key) };
        }
      }
    }
    return {};
  }

  const nearNewYear = now => (now.getMonth() === 11 && now.getDate() >= 27) || (now.getMonth() === 0 && now.getDate() === 1);

  // `kit` is what the rest of the app lends: its helpers and your saved data.
  function app(kit) {
    const { h, svg, state, save, render, push, replace, pop, backButton, keepAwake, avatar, popUp, namedIcon, uid } = kit;

    const mine = () => [...state.kitchen.recipes].sort((a, b) => b.added - a.added);
    const all = () => [...mine(), ...BUILT_IN];
    const find = id => all().find(r => r.id === id);
    const icon = (markup, className = 'ck-icon') => svg(markup, '0 0 24 24', className);
    const ingredientsOf = recipe => (recipe.by ? recipe.ingredients.map(([name, amount, picture]) => ({ name, amount, picture })) : recipe.ingredients.map(parts));

    function toggle(where, key) {
      if (where[key]) delete where[key];
      else where[key] = true;
      save();
      render();
    }

    const heart = (recipe, className) => {
      const on = Boolean(state.kitchen.favs[recipe.id]);
      return h('button', {
        type: 'button', class: `ck-heart ${className || ''}${on ? ' on' : ''}`, 'aria-pressed': String(on), 'aria-label': on ? 'Remove from favourites' : 'Add to favourites',
        onclick: () => toggle(state.kitchen.favs, recipe.id)
      }, icon('<path d="M12 20.500C6.500 16.700 3 13.400 3 9.400C3 6.600 5.100 4.500 7.700 4.500c1.800 0 3.400 1 4.300 2.500c.9-1.500 2.500-2.500 4.300-2.500c2.600 0 4.700 2.100 4.700 4.900c0 4-3.500 7.300-9 11.100z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'));
    };

    // The picture of a recipe, or a calm square with the drawing of its kind.
    function picture(recipe, className, tall) {
      const src = (tall && recipe.tall) || recipe.photo;
      if (src) return h('img', { class: `${className}${recipe.framed ? ' ck-framed' : ''}`, src, alt: '' });
      const [, , colour, markup] = KINDS.find(k => k[0] === recipe.cat) || KINDS[2];
      return h('span', { class: `${className} ck-nophoto`, style: `color:${colour}` }, icon(markup, 'ck-nophoto-icon'));
    }

    // what goes in an ingredient's round
    function round(item) {
      const found = item.picture ? { photo: item.picture } : pictureFor(item.name);
      if (found.photo) return h('img', { src: `art/food/ing/${found.photo}.jpg`, alt: '' });
      if (found.drawn) return namedIcon(found.drawn, 'ck-emoji');
      return h('em', { 'aria-hidden': 'true' }, item.name.charAt(0).toUpperCase());
    }

    const card = (recipe, big) => h('article', { class: `ck-card${big ? ' big' : ''}` },
      h('button', { type: 'button', class: 'ck-card-open', 'aria-label': recipe.name, onclick: () => push({ name: 'recipe', id: recipe.id }) },
        picture(recipe, 'ck-card-photo', big),
        h('span', { class: 'ck-card-words' }, h('b', {}, recipe.name), h('small', {}, recipe.by || 'Recipe by you'))),
      heart(recipe));

    const addCard = (words, extra, big) => h('button', { type: 'button', class: `ck-add-card${big ? ' big' : ''}`, onclick: () => push({ name: 'newrecipe', ...extra }) },
      h('i', { 'aria-hidden': 'true' }, '+'), h('b', {}, words));

    const grid = (recipes, extra) => h('div', { class: 'ck-grid' }, recipes.map(r => card(r)), addCard('Add a recipe', extra));

    const title = (words, extra) => h('header', { class: 'ck-head' }, backButton(), h('h1', {}, words), extra);

    /* ---- the home: what are we cooking? ---- */

    function kinds() {
      return h('div', { class: 'ck-kinds' }, KINDS.map(([id, label, colour, markup]) => h('button', {
        type: 'button', class: `ck-kind${id === 'more' ? ' more' : ''}`,
        onclick: () => push({ name: 'category', id })
      }, h('span', { style: `color:${colour}` }, icon(markup)), h('b', {}, label))));
    }

    function homeView(page) {
      const body = h('div', { class: 'ck-body' });
      const draw = () => {
        const query = Store.slug(page.query || '');
        if (query) {
          const found = all().filter(r => Store.slug(`${r.name} ${ingredientsOf(r).map(i => i.name).join(' ')}`).includes(query));
          body.replaceChildren(found.length ? h('div', { class: 'ck-grid' }, found.map(r => card(r))) : h('p', { class: 'ck-empty' }, 'No recipe with that yet.'));
          return;
        }
        body.replaceChildren(kinds(), h('h2', { class: 'ck-section' }, 'Your Recipes'),
          h('div', { class: 'ck-row' }, all().map(r => card(r, true)), addCard('Add a recipe', {}, true)));
      };
      const search = h('input', { type: 'search', placeholder: 'Search here', 'aria-label': 'Search recipes', enterkeyhint: 'search' });
      search.value = page.query || '';
      search.addEventListener('input', () => { page.query = search.value; draw(); });
      draw();
      return [
        h('header', { class: 'ck-top' },
          backButton('Back to Set Sail'),
          h('span', { class: 'ck-avatar' }, avatar()),
          h('b', { class: 'ck-who' }, state.profile.name),
          h('button', { type: 'button', class: 'ck-round ck-bell', 'aria-label': 'Coming up', onclick: () => { page.sheet = 'bell'; render(); } },
            icon(stroke('M6 17v-6a6 6 0 0 1 12 0v6l1.500 1.500h-15zM10 21a2.200 2.200 0 0 0 4 0', 1.900)), nearNewYear(new Date()) && h('em', {}))),
        h('h1', { class: 'ck-question' }, 'What’s cooking today?'),
        h('label', { class: 'ck-search' }, icon(stroke('M11 4.500a6.500 6.500 0 1 0 0 13a6.500 6.500 0 0 0 0-13zM16 16l4 4', 2)), search),
        body
      ];
    }

    function bell(page) {
      const close = () => { page.sheet = null; render(); };
      return popUp('Coming up', close, nearNewYear(new Date())
        ? [h('p', {}, 'New Year’s dinner is nearly here.'), h('button', { type: 'button', class: 'ck-button', onclick: () => { page.sheet = null; push({ name: 'occasion', id: 'newyear' }); } }, 'See the menu')]
        : h('p', { class: 'ck-empty' }, 'Nothing coming up.'));
    }

    /* ---- the other places the bar leads to ---- */

    function favourites() {
      const loved = all().filter(r => state.kitchen.favs[r.id]);
      return [h('h1', { class: 'ck-question' }, 'Favourites'),
        loved.length ? h('div', { class: 'ck-grid' }, loved.map(r => card(r))) : h('p', { class: 'ck-empty' }, 'Press the heart on a recipe to keep it here.')];
    }

    function everything() {
      return [h('h1', { class: 'ck-question' }, 'All recipes'),
        COOKED.map(id => {
          const some = all().filter(r => r.cat === id);
          return some.length > 0 && [h('h2', { class: 'ck-section' }, kindName(id)), h('div', { class: 'ck-grid' }, some.map(r => card(r)))];
        }),
        addCard('Add a recipe', {})];
    }

    function me(goal) {
      const waiting = Object.keys(state.kitchen.list).filter(find).length;
      const row = (words, small, go) => h('button', { type: 'button', class: 'ck-line', onclick: go }, h('span', {}, h('b', {}, words), h('small', {}, small)), h('i', { 'aria-hidden': 'true' }, '›'));
      return [h('h1', { class: 'ck-question' }, 'My kitchen'),
        row('Shopping list', waiting ? `${waiting} ${waiting === 1 ? 'recipe' : 'recipes'} on it` : 'Empty', () => push({ name: 'shopping' })),
        // what was on this goal's board before it became an app is still there
        row('Cooking notes and videos', 'Your tries and what you want to learn', () => push({ name: 'goal', id: goal.id, board: true }))];
    }

    const NAV = [
      ['home', 'Home', stroke('M4 10.500L12 4l8 6.500V19a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 19zM12 16.500v1.500', 1.900)],
      ['favs', 'Favourites', stroke('M12 20C7 16.500 3.800 13.500 3.800 9.600c0-2.500 1.900-4.400 4.300-4.400c1.700 0 3.100.9 3.900 2.300c.8-1.400 2.200-2.300 3.900-2.300c2.400 0 4.300 1.900 4.300 4.400c0 3.900-3.200 6.900-8.200 10.400z', 1.900)],
      ['add', 'Add a recipe', stroke('M5.500 4h13A1.500 1.500 0 0 1 20 5.500v13a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 18.500v-13A1.500 1.500 0 0 1 5.500 4zM12 8.500v7M8.500 12h7', 1.900)],
      ['all', 'All recipes', stroke('M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.500 13.500H20V20h-6.500z', 1.900)],
      ['me', 'My kitchen', stroke('M12 4.500a3.800 3.800 0 1 0 0 7.600a3.800 3.800 0 0 0 0-7.600zM5 20c0-3.500 3-5.500 7-5.500s7 2 7 5.500', 1.900)]
    ];

    function nav(page, view) {
      return h('nav', { class: 'ck-nav', 'aria-label': 'Cooking' }, NAV.map(([id, label, markup]) => h('button', {
        type: 'button', 'aria-label': label, 'aria-current': view === id ? 'page' : null,
        onclick: () => {
          if (id === 'add') { push({ name: 'newrecipe' }); return; }
          Object.assign(page, { view: id, query: '', top: true, sheet: null });
          render();
        }
      }, icon(markup))));
    }

    function home(goal, page) {
      // the list asked for is waiting the first time the app is opened after it arrives
      if (!state.kitchen.sent.tunapie) {
        Object.assign(state.kitchen.sent, { tunapie: true });
        state.kitchen.list.tunapie = true;
        save();
      }
      const view = page.view || 'home';
      if (page.top) { page.top = false; requestAnimationFrame(() => window.scrollTo(0, 0)); }
      const inside = view === 'favs' ? favourites() : view === 'all' ? everything() : view === 'me' ? me(goal) : homeView(page);
      return [h('div', { class: 'ck ck-main' }, inside), page.sheet === 'bell' && bell(page), nav(page, view)];
    }

    /* ---- a kind of food, or an occasion ---- */

    function categoryPage(page) {
      if (page.id === 'more') return [h('div', { class: 'ck' }, title('All recipes'), everything().slice(1))];
      if (page.id === 'occasions') {
        return [h('div', { class: 'ck' }, title('Occasions'), OCCASIONS.map(o => h('button', {
          type: 'button', class: 'ck-occasion', onclick: () => push({ name: 'occasion', id: o.id })
        }, o.photo ? h('img', { src: `art/food/${o.photo}.jpg`, alt: '' }) : null, h('b', {}, o.name))))];
      }
      const some = all().filter(r => r.cat === page.id);
      return [h('div', { class: 'ck' }, title(kindName(page.id)),
        !some.length && h('p', { class: 'ck-empty' }, 'Nothing here yet. We will choose some together.'),
        grid(some, { cat: page.id }))];
    }

    function occasionPage(page) {
      const o = OCCASIONS.find(x => x.id === page.id) || OCCASIONS[0];
      const some = all().filter(r => r.occasion === o.id);
      return [h('div', { class: 'ck' }, title(o.name),
        o.brought && h('div', { class: 'ck-line' }, h('img', { src: `art/food/${o.brought[1]}.jpg`, alt: '' }),
          h('span', {}, h('b', {}, o.brought[0]), h('small', {}, 'Already sorted')), h('i', { 'aria-hidden': 'true' }, '✓')),
        !some.length && h('p', { class: 'ck-empty' }, 'No recipes for this yet.'),
        grid(some, { occasion: o.id }))];
    }

    /* ---- a recipe ---- */

    function recipePage(page) {
      const recipe = find(page.id);
      if (!recipe) { pop(); return []; }
      keepAwake(); // the screen stays on while you cook
      const listed = Boolean(state.kitchen.list[recipe.id]);
      const done = state.kitchen.done;
      return [
        h('div', { class: 'ck-hero' },
          picture(recipe, 'ck-hero-photo', true),
          backButton(),
          heart(recipe, 'on-photo'),
          h('h1', {}, recipe.name)),
        h('div', { class: 'ck-sheet' },
          ingredientsOf(recipe).length > 0 && [
            h('h2', {}, 'Ingredients'),
            h('ul', { class: 'ck-ingredients' }, ingredientsOf(recipe).map(i => h('li', {},
              h('span', {}, round(i)),
              h('b', {}, i.name), i.amount && h('small', {}, i.amount))))
          ],
          recipe.steps.length > 0 && [
            h('h2', {}, 'Recipe'),
            h('ol', { class: 'ck-steps' }, recipe.steps.map((step, n) => {
              const key = `${recipe.id}-s${n}`;
              return h('li', {}, h('button', { type: 'button', 'aria-pressed': String(Boolean(done[key])), onclick: () => toggle(done, key) },
                h('i', {}, done[key] ? '✓' : n + 1), h('span', {}, step)));
            }))
          ],
          h('button', { type: 'button', class: `ck-button${listed ? ' on' : ''}`, onclick: () => toggle(state.kitchen.list, recipe.id) }, listed ? '✓ On your shopping list' : 'Add to shopping list'),
          listed && h('button', { type: 'button', class: 'link center', onclick: () => push({ name: 'shopping' }) }, 'See your shopping list'),
          recipe.video && h('a', { class: 'ck-video', href: recipe.video, target: '_blank', rel: 'noopener' }, 'Watch the video'),
          !recipe.by && h('button', {
            type: 'button', class: 'link center',
            onclick: () => {
              if (!confirm(`Remove “${recipe.name}”?`)) return;
              state.kitchen.recipes = state.kitchen.recipes.filter(r => r.id !== recipe.id);
              delete state.kitchen.favs[recipe.id];
              delete state.kitchen.list[recipe.id];
              save();
              pop();
            }
          }, 'Remove this recipe'),
          recipe.credit && h('p', { class: 'ck-credit' }, recipe.credit, '. ', h('a', { href: 'art/food/CREDITS.md', target: '_blank', rel: 'noopener' }, 'All photo credits')))
      ];
    }

    /* ---- a recipe of your own ---- */

    function pickPhoto(draft) {
      const input = h('input', { type: 'file', accept: 'image/*' });
      input.onchange = () => {
        const file = input.files[0];
        if (!file) return;
        const url = URL.createObjectURL(file);
        const image = new Image();
        image.onload = () => {
          const fit = Math.min(1, 760 / Math.max(image.naturalWidth, image.naturalHeight));
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(image.naturalWidth * fit);
          canvas.height = Math.round(image.naturalHeight * fit);
          canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
          draft.photo = canvas.toDataURL('image/jpeg', 0.7);
          URL.revokeObjectURL(url);
          render();
        };
        image.onerror = () => { URL.revokeObjectURL(url); alert('That picture could not be opened.'); };
        image.src = url;
      };
      input.click();
    }

    function newRecipePage(page) {
      page.draft = page.draft || { name: '', cat: page.cat && COOKED.includes(page.cat) ? page.cat : 'dinner', occasion: page.occasion || '', photo: '', ingredients: '', steps: '' };
      const d = page.draft;
      const bind = (key, element) => {
        element.value = d[key];
        element.addEventListener('input', () => { d[key] = element.value; });
        return element;
      };
      const choice = (key, value, label) => h('button', { type: 'button', 'aria-pressed': String(d[key] === value), onclick: () => { d[key] = d[key] === value && key === 'occasion' ? '' : value; render(); } }, label);
      const name = bind('name', h('input', { type: 'text', maxlength: 80 }));
      const lines = text => text.split('\n').map(line => line.trim()).filter(Boolean);
      return [h('div', { class: 'ck' }, title('New recipe'),
        h('form', {
          class: 'ck-form',
          onsubmit: e => {
            e.preventDefault();
            if (!d.name.trim()) { name.focus(); return; }
            const recipe = { id: `r_${uid()}`, name: d.name.trim().slice(0, 80), cat: d.cat, occasion: d.occasion, photo: d.photo, ingredients: lines(d.ingredients).slice(0, 60), steps: lines(d.steps).slice(0, 40), added: Date.now() };
            state.kitchen.recipes.push(recipe);
            if (!save()) { state.kitchen.recipes.pop(); return; } // no room on the phone
            replace({ name: 'recipe', id: recipe.id });
          }
        },
          h('button', { type: 'button', class: 'ck-photo-pick', onclick: () => pickPhoto(d) }, d.photo ? h('img', { src: d.photo, alt: 'Your photo' }) : [h('i', {}, '+'), h('b', {}, 'Add a photo')]),
          h('label', {}, 'Name', name),
          h('p', { class: 'ck-label' }, 'Kind'),
          h('div', { class: 'ck-choices' }, COOKED.map(id => choice('cat', id, kindName(id)))),
          h('p', { class: 'ck-label' }, 'For an occasion (if you like)'),
          h('div', { class: 'ck-choices' }, OCCASIONS.map(o => choice('occasion', o.id, o.name))),
          h('label', {}, 'Ingredients, one on each line', bind('ingredients', h('textarea', { rows: 6, placeholder: '200 g flour\n2 eggs' }))),
          h('label', {}, 'Steps, one on each line', bind('steps', h('textarea', { rows: 6 }))),
          h('button', { type: 'submit', class: 'ck-button' }, 'Save recipe')))];
    }

    /* ---- what to buy ---- */

    // the pack as it looks on the shelf, large
    function lookFor(page, item) {
      const [words, buy, pack] = LIDL[item.picture] || [item.name, ''];
      return popUp(words, () => { page.sheet = null; render(); },
        h('img', { class: 'ck-pack', src: `art/food/${pack ? 'lidl' : 'ing'}/${item.picture}.jpg`, alt: words }),
        h('p', {}, `${item.name}. Buy: ${buy}. The recipe uses ${item.amounts.join(' + ')}.`));
    }

    function shoppingPage(page) {
      const recipes = Object.keys(state.kitchen.list).map(find).filter(Boolean);
      const items = new Map();
      recipes.forEach(r => ingredientsOf(r).forEach(i => {
        const key = Store.slug(i.name) || i.name;
        const item = items.get(key) || { name: i.name, picture: i.picture, amounts: [] };
        if (i.amount) item.amounts.push(i.amount);
        items.set(key, item);
      }));
      return [h('div', { class: 'ck' }, title('Shopping list'),
        !recipes.length && h('p', { class: 'ck-empty' }, 'Open a recipe and press “Add to shopping list”.'),
        recipes.map(r => h('div', { class: 'ck-line' }, h('span', {}, h('b', {}, r.name), h('small', {}, 'On the list')),
          h('button', { type: 'button', class: 'ck-x', 'aria-label': `Take ${r.name} off the list`, onclick: () => toggle(state.kitchen.list, r.id) }, '✕'))),
        items.size > 0 && h('p', { class: 'ck-hint' }, 'Press a picture to see it large. Press the name once it is in your basket.'),
        items.size > 0 && h('ul', { class: 'ck-basket' }, [...items].map(([key, i]) => {
          const [words, buy] = LIDL[i.picture] || ['', ''];
          return h('li', {},
            i.picture ? h('button', { type: 'button', class: 'ck-thumb', 'aria-label': `See ${i.name}`, onclick: () => { page.sheet = key; render(); } }, round(i)) : h('span', { class: 'ck-thumb' }, round(i)),
            h('button', { type: 'button', class: 'ck-got', 'aria-pressed': String(Boolean(state.kitchen.got[key])), onclick: () => toggle(state.kitchen.got, key) },
              h('span', {}, h('b', {}, i.name), words && h('small', {}, words), i.amounts.length > 0 && h('small', {}, `uses ${i.amounts.join(' + ')}`)),
              h('em', {}, buy),
              h('i', {}, state.kitchen.got[key] && '✓')));
        }))), items.has(page.sheet) && lookFor(page, items.get(page.sheet))];
    }

    return { home, categoryPage, occasionPage, recipePage, newRecipePage, shoppingPage };
  }

  return { matches, app };
})();
