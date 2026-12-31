(() => {
  'use strict';
  const figure = document.getElementById('window-demo');
  const step = document.getElementById('window-step');
  if (!figure || !step) return;

  // Reproduce the released Edinburgh grid. Its 10 model inputs differ
  // from the map tiles produced later for display in the viewer.
  const side = 1024;
  const tiles = [0, 779].flatMap(y => [0, 608, 1216, 1824, 2432].map(x => ({ x, y })));
  const boxes = document.getElementById('tile-grid');
  const painted = document.getElementById('previous-windows');
  const overlap = document.getElementById('tile-overlaps');
  const total = document.getElementById('window-number');
  const text = document.getElementById('window-explanation');

  function draw(group, x, y, width = side, height = side) {
    const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    for (const [key, value] of Object.entries({ x, y, width, height })) {
      r.setAttribute(key, value);
    }
    group.appendChild(r);
  }
  for (const { x, y } of tiles) draw(boxes, x, y);

  function show() {
    const index = Number(step.value) - 1;
    const origin = tiles[index];
    painted.replaceChildren();
    overlap.replaceChildren();
    for (const id of ['current-window', 'tile-border']) {
      const el = document.getElementById(id);
      el.setAttribute('x', origin.x);
      el.setAttribute('y', origin.y);
    }
    for (const { x, y } of tiles.slice(0, index)) {
      draw(painted, x, y);
      const left = Math.max(x, origin.x);
      const top = Math.max(y, origin.y);
      const w = Math.min(x, origin.x) + side - left;
      const h = Math.min(y, origin.y) + side - top;
      if (w > 0 && h > 0) draw(overlap, left, top, w, h);
    }

    const label = 'Square ' + step.value + ' of ' + tiles.length;
    total.textContent = label;
    const horizontal = origin.x ? side - 608 : 0;
    const vertical = origin.y ? side - 779 : 0;
    const description = !index
      ? 'The first square starts with the 3D source alone.'
      : horizontal && vertical
        ? 'The model sees 416 pixels from the left and 245 from above.'
        : horizontal
          ? 'The leftmost 416 pixels come from the previous square.'
          : 'The second row begins with 245 pixels from the row above.';
    const percent = Math.round(100 * (1 - (side - horizontal) * (side - vertical) / side ** 2));
    text.textContent = description + ' ' + percent + '% of this square is already painted.';
    step.setAttribute('aria-valuetext', label + '. ' + text.textContent);
  }
  step.addEventListener('input', show);
  show();
  figure.hidden = false;
})();
