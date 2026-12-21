(function () {
  'use strict';
  const M = window.GraceModel, gallery = document.getElementById('gallery'), toggle = document.getElementById('preview');
  const send = (type, fields) => parent.postMessage({ wg: 1, type, ...fields }, '*');
  let data, pattern, layout, incoming = {}, state, running = false, showPreview = true, frame = 0, lastFrame = -Infinity;
  const tiles = [], swatches = [];
  const fail = error => { cancelAnimationFrame(frame); const el = document.getElementById('error'); el.hidden = false; el.textContent = error.message || String(error); };
  async function fetchText(path) {
    const response = await fetch(path, { credentials: 'omit' });
    if (!response.ok) throw new Error('Could not load ' + path + ': HTTP ' + response.status);
    return response.text();
  }
  function refresh() {
    if (!state) return;
    for (const tile of tiles) {
      tile.button.setAttribute('aria-pressed', String(running && tile.mode === state.mode));
      tile.button.style.background = showPreview ? '#0a0a12' : tile.mode.startsWith('gradient-') ? M.gradientCss(state) : M.pairCss(state);
    }
    for (const swatch of swatches) swatch.button.setAttribute('aria-pressed', String(state[swatch.family] === swatch.name));
  }
  function choosePalette(family, value) {
    state = family === 'pair' ? M.pickPair(state, value) : M.pickGradient(state, value);
    refresh();
    if (running && M.affectsMode(state.mode, family)) send('setParams', { params: state });
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) { const tile = tiles.find(tile => tile.button === entry.target); if (tile) tile.visible = entry.isIntersecting; }
  });
  function section(label) {
    const el = document.createElement('section'), heading = document.createElement('h2'); heading.textContent = label; el.append(heading); gallery.append(el); return el;
  }
  function palette(family, values, label) {
    const el = section(label), row = document.createElement('div'); row.className = 'swatches'; el.append(row);
    for (const value of values) {
      const button = document.createElement('button'), text = document.createElement('span');
      button.type = 'button'; button.className = 'swatch'; button.title = value.name;
      button.style.background = family === 'pair' ? M.pairCss(value) : M.gradientCss(value);
      text.textContent = value.name; button.append(text); row.append(button);
      button.onclick = () => choosePalette(family, value); swatches.push({ family, name: value.name, button });
    }
    const hint = document.createElement('p'); hint.className = 'hint'; hint.textContent = family === 'pair' ? 'Outer / inner ring colours; centre takes the mix' : 'Slow sweeps — one lap about a minute at 1×'; el.append(hint);
  }
  function build() {
    if (!data || !layout) return;
    pattern.init({ count: layout.count, polar: i => [layout.fixtures[i]?.radius || 0, layout.fixtures[i]?.angle || 0] });
    state = M.normalize(incoming, data); observer.disconnect(); tiles.length = 0; swatches.length = 0; gallery.replaceChildren();
    palette('pair', data.pairs, 'Ring Colours');
    for (const group of data.groups) {
      if (group.id === 'gradient') palette('gradient', data.gradients, 'Gradient');
      const el = section(group.label), row = document.createElement('div'); row.className = 'tiles'; el.append(row);
      for (const look of group.tiles) {
        const button = document.createElement('button'), canvas = document.createElement('canvas'), text = document.createElement('span');
        button.type = 'button'; button.className = 'tile'; button.title = look.name; canvas.width = canvas.height = 192; text.textContent = look.name;
        button.append(canvas, text); row.append(button);
        button.onclick = () => { state = { ...state, mode: look.mode }; running = true; refresh(); send('start', { params: state }); };
        tiles.push({ ...look, button, canvas, visible: true }); observer.observe(button);
      }
    }
    refresh(); cancelAnimationFrame(frame); frame = requestAnimationFrame(animate);
  }
  function animate(now) {
    if (!showPreview || document.hidden) { frame = 0; return; }
    if (now - lastFrame >= 100) {
      lastFrame = now;
      for (const tile of tiles) {
        if (!tile.visible) continue;
        const g = tile.canvas.getContext('2d'); g.clearRect(0, 0, 192, 192);
        const set = (i, h, s, b) => { const f = layout.fixtures[i]; if (!f) return; g.fillStyle = M.hsbCss([h, s], b); g.beginPath(); g.arc(18 + f.uv[0] * 156, 18 + f.uv[1] * 156, 7, 0, Math.PI * 2); g.fill(); };
        pattern.render({ count: layout.count, cols: layout.cols, rows: layout.rows, t: now / 1000, p: { ...state, mode: tile.mode },
          uv: i => layout.fixtures[i]?.uv || [0, 0], polar: i => [layout.fixtures[i]?.radius || 0, layout.fixtures[i]?.angle || 0], set,
          fill: (h, s, b) => { for (let i = 0; i < layout.count; i++) set(i, h, s, b); } });
      }
    }
    frame = requestAnimationFrame(animate);
  }
  toggle.onclick = () => {
    showPreview = !showPreview; toggle.setAttribute('aria-pressed', String(showPreview)); gallery.classList.toggle('no-preview', !showPreview); refresh();
    cancelAnimationFrame(frame); if (showPreview && layout) frame = requestAnimationFrame(animate);
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && showPreview && layout && !frame) frame = requestAnimationFrame(animate); });
  window.addEventListener('message', event => {
    if (event.source !== parent || !event.data || event.data.wg !== 1) return;
    try {
      const message = event.data;
      if (message.type === 'init') {
        if (!message.layout || !Array.isArray(message.layout.fixtures) || !Number.isInteger(message.layout.count)) throw new Error('Invalid Grace layout');
        layout = message.layout; incoming = message.pattern?.params || {}; running = !!message.pattern?.running; build();
      } else if (message.type === 'state') {
        incoming = message.params || {}; running = !!message.running; if (data) { state = M.syncState(state, incoming, data); refresh(); }
      }
    } catch (error) { fail(error); }
  });
  new ResizeObserver(() => send('resize', { height: document.body.scrollHeight })).observe(document.body);
  Promise.all(['pairs.json', 'gradients.json', 'looks.json', '../pattern.js'].map(fetchText)).then(([pairs, gradients, groups, source]) => {
    data = M.catalog({ pairs: JSON.parse(pairs), gradients: JSON.parse(gradients), groups: JSON.parse(groups) });
    pattern = new Function('return (' + source + ');')(); toggle.disabled = false; build();
  }).catch(fail);
})();
