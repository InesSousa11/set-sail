/* The Cooking app: ideas for special days, the recipes, what to buy and when to start.
   Photos are in art/food; who took each one is in art/food/CREDITS.md. */
const Kitchen = (() => {
  'use strict';

  // a goal of your own with one of these names opens this app
  const NAMES = /^(cook|cooking|cozinha|cozinhar|culin[aá]ria)$/i;
  const matches = goal => Boolean(goal && goal.custom && NAMES.test(String(goal.base || goal.name).trim()));

  const VEG = 'Fruit and veg';
  const MEAT = 'Meat';
  const COLD = 'Fridge';
  const CUPBOARD = 'Cupboard';
  const AISLES = [VEG, MEAT, COLD, CUPBOARD];
  const need = (name, amount, aisle) => ({ name, amount, aisle });

  /* Every recipe is for 4. `plan` is when to do what, in minutes from sitting down at the table;
     `ahead` can be done hours before. */
  const RECIPES = {
    hummus: {
      name: 'Hummus & carrot sticks', photo: 'hummus', kind: 'To start', time: 15, level: 'Easy', note: 'Your pick. Change it to taste.',
      ingredients: [need('Chickpeas', '1 can (400 g)', CUPBOARD), need('Tahini', '3 tbsp', CUPBOARD), need('Lemons', '1', VEG), need('Garlic', '1 small clove', VEG),
        need('Olive oil', '2 tbsp, and some on top', CUPBOARD), need('Ground cumin', '½ tsp', CUPBOARD), need('Paprika', 'a pinch', CUPBOARD), need('Carrots', '5', VEG), need('Salt', '½ tsp', CUPBOARD)],
      steps: ['Drain the chickpeas, keeping a little of their liquid.', 'Blend the tahini with the juice of the lemon for a minute, until pale.', 'Add the garlic, olive oil, cumin and salt, and blend again.',
        'Add the chickpeas in two goes, blending well. Loosen with 3 or 4 spoons of ice-cold water until creamy.', 'Taste it: more lemon or salt if it needs it.', 'Peel the carrots and cut them into sticks. Keep them in cold water so they stay crisp.',
        'Serve in a bowl with a swirl of olive oil and a pinch of paprika.'],
      plan: [[-30, 'Make the hummus and cut the carrot sticks']]
    },
    pork: {
      name: 'Roast pork loin with orange', photo: 'pork', kind: 'Main', time: 100, level: 'Easy', ahead: 'Marinate the pork and leave it in the fridge',
      ingredients: [need('Pork loin, boneless', '1 kg', MEAT), need('Small potatoes', '800 g', VEG), need('Oranges', '2', VEG), need('Garlic', '4 cloves', VEG), need('White wine', '150 ml', CUPBOARD),
        need('Olive oil', '3 tbsp', CUPBOARD), need('Honey', '1 tbsp', CUPBOARD), need('Paprika', '1 tsp', CUPBOARD), need('Bay leaves', '2', CUPBOARD), need('Salt', '2 tsp', CUPBOARD), need('Black pepper', 'to taste', CUPBOARD)],
      steps: ['Mix the crushed garlic, the zest and juice of 1 orange, the wine, olive oil, honey, paprika, bay leaves, salt and pepper.', 'Coat the pork with it and leave it in the fridge for at least 1 hour, or all day.',
        'Heat the oven to 200°C.', 'Halve the potatoes and toss them with a little oil and salt in a roasting tray. Sit the pork in the middle, pour the marinade over and add slices of the second orange.',
        'Roast for 20 minutes, then turn down to 180°C for about 45 minutes more, spooning the juices over now and then.', 'It is ready when the middle reaches 65°C, or the juices run clear with no pink liquid.',
        'Cover it loosely and let it rest for 15 minutes. Slice it and pour the tray juices on top.'],
      plan: [[-80, 'Oven on, 200°C'], [-65, 'Pork and potatoes into the oven'], [-45, 'Turn down to 180°C and spoon the juices over'], [0, 'Check the pork, then cover it to rest'], [20, 'Slice the pork and serve']]
    },
    duck: {
      name: 'Arroz de pato', photo: 'duck', kind: 'Main', time: 150, level: 'Medium', ahead: 'Cook the duck, shred it and keep the broth',
      ingredients: [need('Duck legs', '4 (about 1.2 kg)', MEAT), need('Chouriço', '1 (150 g)', MEAT), need('Bacon', '100 g', MEAT), need('Onions', '2', VEG), need('Garlic', '3 cloves', VEG),
        need('Carrots', '1', VEG), need('Bay leaves', '2', CUPBOARD), need('Long-grain rice', '320 g', CUPBOARD), need('Olive oil', '2 tbsp', CUPBOARD), need('Salt', 'to taste', CUPBOARD), need('Black pepper', 'to taste', CUPBOARD)],
      steps: ['Put the duck legs, chouriço, bacon, one onion cut in half, the carrot, bay leaves and salt in a pot. Cover with about 1.5 litres of water.', 'Simmer gently for 1 hour 15 minutes, until the duck falls off the bone.',
        'Lift out the meat. Shred the duck, throwing away skin and bones, slice the chouriço and chop the bacon. Strain the broth and spoon off the fat.', 'Soften the other onion and the garlic in the olive oil. Add the rice and stir for a minute.',
        'Add 700 ml of hot broth, cover, and cook on low for 12 minutes.', 'In an oven dish, spread half the rice, then all the duck and bacon, then the rest of the rice. Lay the chouriço on top.', 'Bake at 200°C for 20 minutes, until golden and crisp at the edges.'],
      plan: [[-45, 'Soften the onion and cook the rice in the broth'], [-20, 'Oven on, 200°C, and layer the duck rice'], [0, 'Duck rice into the oven'], [20, 'Serve the duck rice']]
    },
    chicken: {
      name: 'Lemon & garlic roast chicken', photo: 'chicken', kind: 'Main', time: 105, level: 'Easy',
      ingredients: [need('Whole chicken', '1 (about 1.6 kg)', MEAT), need('Potatoes', '800 g', VEG), need('Lemons', '2', VEG), need('Garlic', '1 head', VEG), need('Onions', '1', VEG),
        need('Olive oil', '3 tbsp', CUPBOARD), need('Thyme or rosemary', 'a few sprigs', VEG), need('Salt', '2 tsp', CUPBOARD), need('Black pepper', 'to taste', CUPBOARD)],
      steps: ['Heat the oven to 200°C.', 'Pat the chicken dry (do not wash it). Rub it all over with oil, salt and pepper.', 'Put half a lemon, half the garlic and the herbs inside it.',
        'Toss the potatoes and onion wedges with oil and salt in a tray. Sit the chicken on top, with the other lemon halves around it.', 'Roast for about 1 hour 20 minutes.',
        'Check the thickest part of the thigh: 75°C, or juices that run completely clear.', 'Let it rest for 10 minutes, carve, and squeeze the roasted lemon over everything.'],
      plan: [[-85, 'Oven on, 200°C'], [-70, 'Chicken and potatoes into the oven'], [10, 'Check the chicken is cooked through, then let it rest'], [20, 'Carve and serve']]
    },
    risotto: {
      name: 'Mushroom risotto', photo: 'risotto', kind: 'Main', time: 40, level: 'Medium',
      ingredients: [need('Risotto rice (arborio)', '320 g', CUPBOARD), need('Mushrooms', '400 g', VEG), need('Onions', '1', VEG), need('Garlic', '2 cloves', VEG), need('Vegetable stock', '1.2 litres', CUPBOARD),
        need('White wine', '100 ml', CUPBOARD), need('Butter', '40 g', COLD), need('Parmesan', '60 g', COLD), need('Olive oil', '2 tbsp', CUPBOARD), need('Parsley', 'a handful', VEG)],
      steps: ['Keep the stock hot in a pan.', 'Brown the sliced mushrooms in half the butter and a spoon of oil. Season and set aside.', 'In the same pot, soften the chopped onion and garlic in oil without colouring them.',
        'Add the rice and stir for 2 minutes until it smells toasty. Pour in the wine and let it disappear.', 'Add the stock a ladle at a time, stirring, waiting for each to be soaked up: about 18 minutes, until tender with a little bite.',
        'Off the heat, stir in the rest of the butter, the parmesan, the mushrooms and the parsley. Cover for 2 minutes and serve.'],
      plan: [[-15, 'Brown the mushrooms and heat the stock'], [-2, 'Start the risotto and keep stirring'], [20, 'Butter and parmesan in, then serve']]
    },
    mousse: {
      name: 'Chocolate mousse', photo: 'mousse', kind: 'Sweet', time: 20, level: 'Easy', ahead: 'Make the chocolate mousse, so it has time to set', note: 'It has raw eggs, so use very fresh ones.',
      ingredients: [need('Dark chocolate', '150 g', CUPBOARD), need('Eggs', '4', COLD), need('Sugar', '30 g', CUPBOARD), need('Butter', '20 g', COLD), need('Salt', 'a pinch', CUPBOARD)],
      steps: ['Melt the chocolate with the butter over a pan of barely simmering water. Let it cool until just warm.', 'Separate the eggs. Stir the yolks into the chocolate one at a time.',
        'Whisk the whites with the salt to soft peaks, add the sugar and whisk until firm and glossy.', 'Fold the whites into the chocolate in three goes, gently, to keep the air in.', 'Spoon into 4 glasses and chill for at least 2 hours.'],
      plan: []
    },
    creme: {
      name: 'Leite creme', photo: 'creme', kind: 'Sweet', time: 25, level: 'Medium', ahead: 'Make the leite creme and chill it',
      ingredients: [need('Milk', '500 ml', COLD), need('Eggs', '4 yolks', COLD), need('Sugar', '100 g, and some to burn', CUPBOARD), need('Cornflour', '30 g', CUPBOARD), need('Lemons', 'a strip of peel', VEG), need('Cinnamon stick', '1', CUPBOARD)],
      steps: ['Warm the milk with the lemon peel and cinnamon stick. Turn it off and leave it for 10 minutes.', 'Whisk the yolks with the sugar and cornflour until smooth.', 'Pour in the warm milk little by little, whisking.',
        'Put it back on a low heat and stir all the time until thick. Do not let it boil hard.', 'Take out the peel and cinnamon and pour into dishes. Let it cool, then chill.', 'Just before serving, sprinkle sugar on top and burn it with a hot iron, a torch or a very hot grill.'],
      plan: [[60, 'Burn the sugar on the leite creme']]
    }
  };

  const CREDITS = {
    hummus: 'Paul Goyette, CC BY-SA 2.0', pork: 'saragoldsmith, CC BY 2.0', duck: 'rvacapinta, CC BY 2.0', chicken: 'Girl Interrupted Eating, CC BY 2.0',
    risotto: 'SaucyGlo, CC BY 2.0', mousse: 'jules:stonesoup, CC BY 2.0', creme: 'Lindsey40186, CC BY-SA 4.0'
  };

  // Something brought to the table that needs no cooking.
  const BROUGHT = { seafood: { name: 'Shrimp & crab sauce', photo: 'shrimp', plan: [[-10, 'Put out the shrimp and crab sauce']] } };

  const OCCASIONS = [
    {
      id: 'newyear', name: 'New Year', photo: 'newyear', line: 'Dinner for 4', starters: ['seafood', 'hummus'], best: 'pork', raisins: true,
      mains: [['pork', 'Light orange and garlic after the seafood, and the oven does the work. Pork is a New Year good-luck food.'], ['duck', 'The most festive: a Portuguese classic. Do the duck in the morning.'],
        ['chicken', 'The simplest and safest: one tray in the oven.'], ['risotto', 'No meat, creamy and cosy. Someone has to stir for 20 minutes.']],
      sweets: ['mousse', 'creme']
    },
    { id: 'sunday', name: 'Sunday lunch', photo: 'chicken', line: 'Slow and easy, for the family', starters: ['hummus'], best: 'chicken', mains: [['chicken', 'The one everybody likes.'], ['duck', 'For a Sunday with time to spare.'], ['pork', 'Fills the house with orange and garlic.']], sweets: ['creme', 'mousse'] },
    { id: 'friends', name: 'Friends over', photo: 'risotto', line: 'Easy to share', starters: ['hummus'], best: 'risotto', mains: [['risotto', 'Creamy, and everyone can take a turn stirring.'], ['pork', 'Little work once it is in the oven.']], sweets: ['mousse'] },
    { id: 'birthday', name: 'Birthday', photo: 'mousse', line: 'Something special for someone', starters: ['hummus'], best: 'duck', mains: [['duck', 'A feast that says you took the time.'], ['risotto', 'Warm and generous.']], sweets: ['mousse', 'creme'] }
  ];

  const duration = m => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ''}`);
  const slug = text => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const clock = minutes => `${String(Math.floor(((minutes % 1440) + 1440) % 1440 / 60)).padStart(2, '0')}:${String(((minutes % 60) + 60) % 60).padStart(2, '0')}`;

  // `kit` is what the rest of the app lends: its helpers and your saved data.
  function app(kit) {
    const { h, svg, state, save, render, push, pop, backButton, keepAwake } = kit;

    const occasion = id => OCCASIONS.find(o => o.id === id) || OCCASIONS[0];
    const menuOf = id => state.kitchen.menus[id] || {};
    const photo = (name, className) => h('img', { class: className, src: `art/food/${name}.jpg`, alt: '' });
    const chosenList = o => [...o.starters, menuOf(o.id).main, menuOf(o.id).sweet].filter(Boolean);

    function choose(occasionId, course, id) {
      const menu = { ...menuOf(occasionId) };
      if (menu[course] === id) delete menu[course];
      else menu[course] = id;
      state.kitchen.menus[occasionId] = menu;
      save();
      render();
    }

    const top = (title, extra) => h('header', { class: 'page-head' }, backButton(), h('h1', {}, title), extra);

    function tick(where, key, ...content) {
      const on = Boolean(where[key]);
      return h('button', {
        type: 'button', class: `cook-tick${on ? ' on' : ''}`, 'aria-pressed': String(on),
        onclick: () => { if (where[key]) delete where[key]; else where[key] = true; save(); render(); }
      }, h('i', { 'aria-hidden': 'true' }, on && '✓'), h('span', {}, content));
    }

    /* ---- the first page: ideas, recipes, shopping ---- */

    function menuLine(o) {
      const main = menuOf(o.id).main;
      return main ? RECIPES[main].name : 'Main course: still to choose';
    }

    function ideas(goal) {
      const [first, ...others] = OCCASIONS;
      return [
        h('button', { type: 'button', class: 'cook-hero', onclick: () => push({ name: 'occasion', id: first.id }) },
          photo(first.photo, 'cook-hero-photo'),
          h('span', { class: 'cook-hero-words' }, h('b', {}, first.name), h('span', {}, first.line), h('em', {}, menuLine(first)))),
        h('h2', { class: 'cook-title' }, 'Other occasions'),
        h('div', { class: 'cook-grid three' }, others.map(o => h('button', { type: 'button', class: 'cook-card', onclick: () => push({ name: 'occasion', id: o.id }) },
          photo(o.photo, 'cook-card-photo'), h('b', {}, o.name)))),
        // what was on this goal's board before it became an app is still there
        h('button', { type: 'button', class: 'link center', onclick: () => push({ name: 'goal', id: goal.id, board: true }) }, 'My cooking notes and videos')
      ];
    }

    const recipeCard = id => h('button', { type: 'button', class: 'cook-card', onclick: () => push({ name: 'recipe', id }) },
      photo(RECIPES[id].photo, 'cook-card-photo'), h('b', {}, RECIPES[id].name), h('span', {}, `${RECIPES[id].kind} · ${duration(RECIPES[id].time)}`));

    const recipes = () => h('div', { class: 'cook-grid' }, Object.keys(RECIPES).map(recipeCard));

    // The ingredients of everything chosen for an occasion, the same thing on one line.
    function shopping(o) {
      const all = new Map();
      chosenList(o).filter(id => RECIPES[id]).forEach(id => RECIPES[id].ingredients.forEach(item => {
        const entry = all.get(item.name) || { ...item, amounts: [] };
        entry.amounts.push(item.amount);
        all.set(item.name, entry);
      }));
      if (o.raisins) all.set('Raisins', { ...need('Raisins', '', CUPBOARD), amounts: ['48, twelve each'] });
      const got = [...all.keys()].filter(name => state.kitchen.got[`${o.id}-${slug(name)}`]).length;
      return [
        h('p', { class: 'soft cook-sub' }, `For ${o.name}: ${got} of ${all.size} in the basket`),
        !menuOf(o.id).main && h('button', { type: 'button', class: 'cook-hint', onclick: () => push({ name: 'occasion', id: o.id }) }, 'Choose a main course to add what it needs ›'),
        AISLES.map(aisle => {
          const items = [...all.values()].filter(item => item.aisle === aisle);
          return items.length > 0 && h('section', { class: 'cook-box' }, h('h2', {}, aisle),
            items.map(item => tick(state.kitchen.got, `${o.id}-${slug(item.name)}`, h('b', {}, item.name), h('small', {}, item.amounts.join(' + ')))));
        })
      ];
    }

    const BAR = {
      ideas: '<path d="M10 2.500c.9 4.800 2.7 6.600 7.500 7.500c-4.800.9-6.600 2.700-7.500 7.500c-.9-4.800-2.700-6.600-7.500-7.500c4.800-.9 6.600-2.700 7.500-7.500zM18 14c.45 2.300 1.3 3.150 3.600 3.600c-2.300.45-3.150 1.300-3.600 3.600c-.45-2.300-1.3-3.150-3.600-3.600c2.300-.45 3.150-1.300 3.600-3.600z" fill="currentColor"/>',
      recipes: '<path d="M2.500 5c3.3-1.3 6.400-.9 8.700 1v14c-2.3-1.6-5.4-2-8.700-.9zM21.500 5c-3.300-1.3-6.400-.9-8.700 1v14c2.3-1.6 5.4-2 8.700-.9z" fill="currentColor"/>',
      shopping: '<path d="M3 9h18l-1.800 9.500a2 2 0 0 1-2 1.500H6.800a2 2 0 0 1-2-1.500z" fill="currentColor"/><path d="M7.500 9l3-5.500M16.500 9l-3-5.500" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
    };

    function bar(page, view) {
      return h('nav', { class: 'island-bar', 'aria-label': 'Cooking' }, [['ideas', 'Ideas'], ['recipes', 'Recipes'], ['shopping', 'Shopping']].map(([id, label]) => h('button', {
        type: 'button', 'aria-current': view === id ? 'page' : null,
        onclick: () => { page.view = id; page.top = true; render(); }
      }, svg(BAR[id]), h('span', {}, label))));
    }

    function home(goal, page) {
      const view = page.view || 'ideas';
      if (page.top) { page.top = false; requestAnimationFrame(() => window.scrollTo(0, 0)); }
      return [
        h('div', { class: 'lib cook' }, top(goal.name),
          view === 'recipes' ? recipes() : view === 'shopping' ? shopping(OCCASIONS[0]) : ideas(goal)),
        bar(page, view)
      ];
    }

    /* ---- one occasion: the menu, and when to do what ---- */

    function plan(o) {
      const menu = menuOf(o.id);
      const [hours, minutes] = state.kitchen.dinner.split(':').map(Number);
      const sit = hours * 60 + minutes;
      const dishes = chosenList(o).map(id => RECIPES[id] || BROUGHT[id]);
      const ahead = dishes.filter(d => d.ahead).map(d => d.ahead);
      const times = dishes.flatMap(d => d.plan).concat([[0, 'Sit down to the starters']]).sort((a, b) => a[0] - b[0]);
      const move = by => { state.kitchen.dinner = clock(sit + by); save(); render(); };
      return h('section', { class: 'cook-box cook-plan' },
        h('h2', {}, 'The plan'),
        h('div', { class: 'cook-when' }, h('span', {}, 'Sit down at'),
          h('button', { type: 'button', 'aria-label': 'Half an hour earlier', onclick: () => move(-30) }, '−'),
          h('b', {}, state.kitchen.dinner),
          h('button', { type: 'button', 'aria-label': 'Half an hour later', onclick: () => move(30) }, '+')),
        !menu.main && h('p', { class: 'soft small' }, 'Choose a main course and its times appear here.'),
        ahead.length > 0 && [h('h3', {}, 'Earlier in the day'), ahead.map(text => h('p', { class: 'cook-step-line' }, h('span', {}, text)))],
        h('h3', {}, 'Around dinner'),
        times.map(([offset, text]) => h('p', { class: 'cook-step-line' }, h('b', {}, clock(sit + offset)), h('span', {}, text))),
        o.raisins && h('p', { class: 'cook-step-line' }, h('b', {}, '00:00'), h('span', {}, 'Twelve raisins, a wish with each')));
    }

    function occasionPage(page) {
      const o = occasion(page.id);
      const menu = menuOf(o.id);
      const starter = id => {
        const brought = BROUGHT[id];
        const dish = brought || RECIPES[id];
        return h(brought ? 'div' : 'button', { type: brought ? null : 'button', class: 'cook-row', onclick: brought ? null : () => push({ name: 'recipe', id }) },
          photo(dish.photo, 'cook-row-photo'),
          h('span', {}, h('b', {}, dish.name), h('small', {}, brought ? 'Already sorted: nothing to cook' : `To cook · ${duration(dish.time)}`)),
          brought ? h('em', {}, '✓') : h('i', { 'aria-hidden': 'true' }, '›'));
      };
      const option = (course, id, why) => {
        const dish = RECIPES[id];
        const on = menu[course] === id;
        return h('article', { class: `cook-option${on ? ' on' : ''}` },
          h('button', { type: 'button', class: 'cook-option-open', onclick: () => push({ name: 'recipe', id }) },
            photo(dish.photo, 'cook-option-photo'),
            id === o.best && h('em', {}, 'My pick'),
            h('span', {}, h('b', {}, dish.name), h('small', {}, `${duration(dish.time)} · ${dish.level}`), why && h('span', {}, why))),
          h('button', { type: 'button', class: 'cook-choose', 'aria-pressed': String(on), onclick: () => choose(o.id, course, id) }, on ? '✓ On the menu' : 'Choose'));
      };
      return [h('div', { class: 'lib cook' },
        top(o.name),
        h('p', { class: 'soft cook-sub' }, o.line),
        h('h2', { class: 'cook-title' }, 'To start'),
        o.starters.map(starter),
        h('h2', { class: 'cook-title' }, menu.main ? 'Main course' : 'Choose a main course'),
        o.mains.map(([id, why]) => option('main', id, why)),
        h('h2', { class: 'cook-title' }, 'Something sweet, if you like'),
        o.sweets.map(id => option('sweet', id)),
        o.raisins && h('section', { class: 'cook-box cook-raisins' }, photo('raisins', 'cook-row-photo'),
          h('span', {}, h('b', {}, 'At midnight'), h('small', {}, 'Twelve raisins each, one wish with every chime.'))),
        plan(o),
        h('button', { type: 'button', class: 'cta', onclick: () => push({ name: 'shopping', id: o.id }) }, 'Shopping list'))];
    }

    function shoppingPage(page) {
      const o = occasion(page.id);
      return [h('div', { class: 'lib cook' }, top('Shopping list'), shopping(o))];
    }

    /* ---- one recipe, to cook from ---- */

    function recipePage(page) {
      const recipe = RECIPES[page.id];
      if (!recipe) { pop(); return []; }
      keepAwake(); // the screen stays on while you cook
      const done = state.kitchen.done;
      const ticked = Object.keys(done).some(key => key.startsWith(`${page.id}-`));
      return [h('div', { class: 'lib cook' },
        top(recipe.kind),
        photo(recipe.photo, 'cook-photo'),
        h('h2', { class: 'cook-name' }, recipe.name),
        h('p', { class: 'cook-chips' }, h('span', {}, 'For 4'), h('span', {}, duration(recipe.time)), h('span', {}, recipe.level)),
        recipe.note && h('p', { class: 'soft cook-sub' }, recipe.note),
        h('section', { class: 'cook-box' }, h('h2', {}, 'Ingredients'),
          recipe.ingredients.map((item, n) => tick(done, `${page.id}-i${n}`, h('b', {}, item.name), h('small', {}, item.amount)))),
        h('section', { class: 'cook-box cook-steps' }, h('h2', {}, 'Steps'),
          recipe.steps.map((step, n) => tick(done, `${page.id}-s${n}`, h('b', {}, `Step ${n + 1}`), h('span', {}, step)))),
        ticked && h('button', { type: 'button', class: 'link center', onclick: () => { Object.keys(done).filter(k => k.startsWith(`${page.id}-`)).forEach(k => delete done[k]); save(); render(); } }, 'Clear my ticks'),
        h('p', { class: 'soft small center-text' }, 'The screen stays on while you are on a recipe.'),
        CREDITS[page.id] && h('p', { class: 'cook-credit' }, `Photo: ${CREDITS[page.id]}, cropped`))];
    }

    return { home, occasionPage, recipePage, shoppingPage };
  }

  return { matches, app, RECIPES, OCCASIONS };
})();
