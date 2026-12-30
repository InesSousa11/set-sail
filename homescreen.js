// The home screen works like a phone's. Press and hold an icon or a widget for its menu, or keep
// holding and drag it to a new place. While you arrange, everything wiggles until you press Done.
const HomeScreen = (() => {
  const HOLD = 450; // how long counts as holding, in milliseconds
  const SLACK = 10; // how far a finger may wobble and still be holding still

  // Puts items into a grid four wide, in order, each in the first place it fits. A widget takes
  // two by two and stands on the left or on the right half.
  function place(items) {
    const used = new Set();
    items.forEach(el => {
      const size = el.hasAttribute('data-wide') ? 2 : 1;
      for (let row = 0; ; row++) {
        for (let col = 0; col < 4; col += size) {
          const cells = [];
          for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) cells.push(`${row + r}-${col + c}`);
          if (cells.some(cell => used.has(cell))) continue;
          cells.forEach(cell => used.add(cell));
          el.style.gridColumn = `${col + 1} / span ${size}`;
          el.style.gridRow = `${row + 1} / span ${size}`;
          return;
        }
      }
    });
    return items;
  }

  // Listens on the screen itself, which stays while what is on it is drawn again.
  // Items are `.home-item` inside `.me-grid`; only those with a data-id can be moved.
  function attach(view, { h, isEditing, setEditing, actionsFor, reorder }) {
    let press = null; // the finger that is down
    let menu = null;
    let swallow = false; // the click that ends a hold or a drag must not open anything

    function closeMenu() {
      if (!menu) return;
      menu.veil.remove();
      menu.card.remove();
      menu.item.classList.remove('lifted');
      menu = null;
    }

    function openMenu(item) {
      closeMenu();
      let touched = false; // only a new press outside closes it, not the holding finger lifting
      const veil = h('div', { class: 'home-veil', onpointerdown: () => { touched = true; }, onclick: () => { if (touched) closeMenu(); } });
      const card = h('div', { class: 'home-menu', role: 'menu' }, actionsFor(item.dataset.id).map(action => h('button', {
        type: 'button', role: 'menuitem', onclick: () => { closeMenu(); action.run(); }
      }, h('span', {}, action.label), action.icon())));
      view.append(veil, card);
      item.classList.add('lifted');
      menu = { veil, card, item };
      // beside what you hold: under it, or above when there is no room
      const at = item.getBoundingClientRect();
      const left = at.left + card.offsetWidth <= window.innerWidth - 12 ? at.left : at.right - card.offsetWidth;
      const under = at.bottom + 10;
      card.style.left = `${Math.max(12, left)}px`;
      card.style.top = `${under + card.offsetHeight < window.innerHeight - 12 ? under : at.top - card.offsetHeight - 10}px`;
    }

    const movable = () => [...press.grid.querySelectorAll('.home-item[data-id]')];

    function lift() {
      const box = press.item.getBoundingClientRect();
      // the items were drawn in their order, so that is the order to begin with
      press.drag = { dx: press.x - box.left, dy: press.y - box.top, order: movable().map(o => o.dataset.id), was: '', over: null, at: 0 };
      press.drag.was = press.drag.order.join();
      press.item.classList.add('dragging');
    }

    // Gives everything its place for a new order; what moves slides there.
    function arrange(order) {
      const { grid, item, drag } = press;
      const byId = new Map(movable().map(o => [o.dataset.id, o]));
      const fixed = [...grid.querySelectorAll('.home-item:not([data-id])')];
      const before = new Map([...byId.values(), ...fixed].map(o => [o, [o.offsetLeft, o.offsetTop]]));
      place(order.map(id => byId.get(id)).concat(fixed));
      drag.order = order;
      before.forEach(([left, top], o) => {
        if (o === item || (o.offsetLeft === left && o.offsetTop === top) || !o.animate) return;
        o.animate([{ transform: `translate(${left - o.offsetLeft}px, ${top - o.offsetTop}px)` }, { transform: 'none' }], { duration: 220, easing: 'ease' });
      });
    }

    function follow(e) {
      const { grid, item, drag } = press;
      const area = grid.getBoundingClientRect();
      const x = e.clientX - area.left;
      const y = e.clientY - area.top;
      const others = movable().filter(o => o !== item);
      const over = others.find(o => x >= o.offsetLeft && x < o.offsetLeft + o.offsetWidth && y >= o.offsetTop && y < o.offsetTop + o.offsetHeight);
      const below = !over && others.every(o => y > o.offsetTop + o.offsetHeight);
      // a short wait between moves, so that things do not jump back and forth
      if ((below || (over && over !== drag.over)) && e.timeStamp - drag.at > 200) {
        const order = drag.order.filter(id => id !== item.dataset.id);
        order.splice(over ? drag.order.indexOf(over.dataset.id) : order.length, 0, item.dataset.id);
        if (order.join() !== drag.order.join()) {
          arrange(order);
          drag.at = e.timeStamp;
        }
        drag.over = over || null;
      } else if (!over) drag.over = null;
      item.style.transform = `translate(${x - drag.dx - item.offsetLeft}px, ${y - drag.dy - item.offsetTop}px)`;
    }

    function end() {
      clearTimeout(press.timer);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      press = null;
    }

    function hold() {
      if (!press || !press.grid.isConnected) return;
      swallow = true;
      press.held = true;
      if (!press.item) setEditing(true);
      else if (press.item.dataset.id) openMenu(press.item);
    }

    function move(e) {
      if (!press || e.pointerId !== press.pointer) return;
      if (!press.drag) {
        if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < SLACK) return;
        clearTimeout(press.timer);
        // pulled before holding long enough: that is a scroll
        if (!press.held || !press.item || !press.item.dataset.id) { end(); return; }
        closeMenu();
        setEditing(true);
        lift();
      }
      follow(e);
    }

    function up(e) {
      if (!press || e.pointerId !== press.pointer) return;
      const { item, drag } = press;
      if (drag) {
        swallow = true;
        item.classList.remove('dragging');
        item.style.transform = '';
        end();
        if (drag.order.join() !== drag.was) reorder(drag.order);
        return;
      }
      end();
    }

    view.addEventListener('pointerdown', e => {
      swallow = false;
      const grid = e.target.closest('.me-grid');
      if (!grid || press || !e.isPrimary || e.button > 0) return;
      const item = e.target.closest('.home-item');
      press = { grid, item, x: e.clientX, y: e.clientY, pointer: e.pointerId };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
      if (!isEditing()) press.timer = setTimeout(hold, HOLD);
      else if (item && item.dataset.id) lift();
    });
    view.addEventListener('click', e => {
      if (isEditing()) {
        if (e.target.closest('.home-done')) return;
        e.preventDefault();
        e.stopPropagation();
        if (!swallow && !e.target.closest('.home-item')) setEditing(false);
      } else if (swallow && e.target.closest('.me-grid')) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
    // while something is held, the screen must not scroll under the finger
    view.addEventListener('touchmove', e => { if (press && (press.held || press.drag)) e.preventDefault(); }, { passive: false });
    ['contextmenu', 'dragstart'].forEach(type => view.addEventListener(type, e => { if (e.target.closest('.me-grid')) e.preventDefault(); }));
  }

  return { place, attach };
})();
