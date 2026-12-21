// Five Frames view helpers shared by the Five Frames and Frames Paint tabs: host bridge,
// catalog loading and live previews drawn by the shipped pattern on the real layout.
(function (root) {
  'use strict';
  const M = root.FiveFramesModel;
  const send = (type, fields) => parent.postMessage({ wg: 1, type, ...fields }, '*');

  async function fetchText(path) {
    const response = await fetch(path, { credentials: 'omit' });
    if (!response.ok) throw new Error('Could not load ' + path + ': HTTP ' + response.status);
    return response.text();
  }

  const CATALOGS = ['catalog', 'gradients', 'colors', 'layouts', 'spins'];
  async function load() {
    const [texts, source] = await Promise.all([Promise.all(CATALOGS.map(name => fetchText(name + '.json'))), fetchText('../pattern.js')]);
    const parsed = Object.fromEntries(CATALOGS.map((name, i) => [name, JSON.parse(texts[i])]));
    const data = M.catalog({ groups: parsed.catalog.groups, gradients: parsed.gradients, colors: parsed.colors, layouts: parsed.layouts, spins: parsed.spins });
    return { data, pattern: new Function('return (' + source + ');')() };
  }

  const fixtureCol = (layout, f) => Number.isInteger(f.col) && f.col >= 0 ? f.col : Math.round(f.uv[0] * (layout.cols - 1));
  const fixtureRow = (layout, f) => Number.isInteger(f.row) && f.row >= 0 ? f.row : Math.round(f.uv[1] * (layout.rows - 1));
  const geometry = layout => ({
    count: layout.count, cols: layout.cols, rows: layout.rows,
    xy: i => [fixtureCol(layout, layout.fixtures[i]), fixtureRow(layout, layout.fixtures[i])], uv: i => layout.fixtures[i].uv
  });

  // Cell geometry for a canvas of the field as seen facing City Hall: each frame is a row of six, F1 on top.
  function cells(layout, width, height) {
    const frames = Math.max(1, layout.rows), positions = Math.max(1, layout.cols), pad = 6;
    const cellX = (width - pad * 2) / positions, cellY = height / frames;
    return { frames, positions, pad, cellX, cellY, dot: Math.min(cellX, cellY) * 0.32 };
  }
  function cannonAt(layout, x, y, width, height) {
    const c = cells(layout, width, height), col = Math.floor((x - c.pad) / c.cellX), row = Math.floor(y / c.cellY);
    if (col < 0 || col >= c.positions || row < 0 || row >= c.frames) return -1;
    return layout.fixtures.findIndex(f => fixtureCol(layout, f) === col && fixtureRow(layout, f) === row);
  }

  // Tile previews show every cannon at full level; pass keepLevel for a live view of the field.
  function draw(canvas, layout, pattern, params, now, keepLevel = false) {
    const g = canvas.getContext('2d'), width = canvas.width, height = canvas.height, c = cells(layout, width, height);
    g.clearRect(0, 0, width, height);
    g.strokeStyle = '#30363d'; g.lineWidth = 1.5;
    for (let r = 0; r < c.frames; r++) { g.beginPath(); g.roundRect(4, r * c.cellY + 3, width - 8, c.cellY - 6, 6); g.stroke(); }
    const set = (i, h, s, b) => {
      const f = layout.fixtures[i]; if (!f) return;
      const x = c.pad + (fixtureCol(layout, f) + 0.5) * c.cellX, y = (fixtureRow(layout, f) + 0.5) * c.cellY;
      g.fillStyle = b > 0.5 ? M.hsbCss([h, s], keepLevel ? b : Math.max(25, b)) : '#1b2028';
      g.beginPath(); g.arc(x, y, c.dot, 0, Math.PI * 2); g.fill();
    };
    pattern.render({ ...geometry(layout), t: now / 1000, p: keepLevel ? params : { ...params, level: 100 }, set,
      fill: (h, s, b) => { for (let i = 0; i < layout.count; i++) set(i, h, s, b); } });
  }

  // Redraws visible canvases at ~15 fps while the view is shown.
  function animator(paint) {
    let frame = 0, last = -Infinity;
    const tick = now => {
      if (document.hidden) { frame = 0; return; }
      if (now - last >= 66) { last = now; paint(now); }
      frame = requestAnimationFrame(tick);
    };
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !frame) frame = requestAnimationFrame(tick); });
    return { start() { cancelAnimationFrame(frame); frame = requestAnimationFrame(tick); }, stop() { cancelAnimationFrame(frame); frame = 0; } };
  }

  // A swatch per gradient and per single colour; returns refresh(state) to mark the selected one.
  function buildPalettes(gradientsEl, colorsEl, data, onPick) {
    const swatches = [];
    gradientsEl.replaceChildren(); colorsEl.replaceChildren();
    for (const palette of M.palettes(data)) {
      const solid = palette.stops.length === 1, button = document.createElement('button'), text = document.createElement('span');
      button.type = 'button'; button.className = solid ? 'chip' : 'swatch'; button.style.background = M.paletteCss(palette);
      button.title = palette.name; button.setAttribute('aria-label', palette.name);
      text.textContent = palette.name; button.append(text);
      button.onclick = () => onPick(palette);
      (solid ? colorsEl : gradientsEl).append(button); swatches.push({ palette, button });
    }
    return state => { for (const s of swatches) s.button.setAttribute('aria-pressed', String(!M.hasPaint(state) && state.palette === s.palette.name)); };
  }

  // Segmented pills from [{ key, name }]; returns refresh(value).
  function buildPills(el, items, onPick) {
    el.replaceChildren();
    const buttons = items.map(item => {
      const button = document.createElement('button');
      button.type = 'button'; button.textContent = item.name; if (item.hint) button.title = item.hint;
      button.onclick = () => onPick(item.key); el.append(button); return { item, button };
    });
    return value => { for (const b of buttons) b.button.setAttribute('aria-pressed', String(b.item.key === value)); };
  }

  function autoResize() {
    addEventListener('load', () => new ResizeObserver(() => send('resize', { height: Math.ceil(document.documentElement.scrollHeight) })).observe(document.body));
  }

  root.FiveFramesView = { send, load, geometry, cannonAt, draw, animator, buildPalettes, buildPills, autoResize };
})(self);
