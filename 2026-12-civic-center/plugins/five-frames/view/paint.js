// Frames Paint: GracePaint-style gradients, colour layouts and per-cannon paint for the Five Frames field.
// Edits apply live and start the pattern, so painting always shows on the cannons.
(function () {
  'use strict';
  const M = window.FiveFramesModel, V = window.FiveFramesView, $ = id => document.getElementById(id);
  let data, pattern, layout, state, running = false, lastLocal = 0, incoming = {}, looks = [], mode = 'gradients';
  let brush = { h: 220, s: 90, b: 100 }, dragging = false, lastPainted = -1;
  let markPalettes = () => {}, markLayout = () => {}, markSpin = () => {};
  const tiles = [], quick = [];
  const fail = error => { loop.stop(); $('error').hidden = false; $('error').textContent = error.message || String(error); };
  const count = () => layout.count | 0;

  function apply(next, patch) {
    state = next; lastLocal = performance.now();
    if (running) V.send('setParams', { params: patch });
    else { running = true; V.send('start', { params: state }); }
    refresh();
  }

  function refresh() {
    if (!state) return;
    markPalettes(state); markLayout(state.layout); markSpin(state.spin);
    for (const tile of tiles) tile.button.setAttribute('aria-pressed', String(running && tile.mode === state.anim));
    for (const button of $('mode').querySelectorAll('[data-value]')) button.setAttribute('aria-pressed', String(button.dataset.value === mode));
    $('gradients-panel').hidden = mode !== 'gradients'; $('paint-panel').hidden = mode !== 'paint';
    $('clear').disabled = !M.hasPaint(state);
    $('start').setAttribute('aria-pressed', String(running));
    if (document.activeElement !== $('level')) $('level').value = state.level;
    $('level-value').textContent = state.level + '%';
    refreshBrush();
  }

  function refreshBrush() {
    const r = $('wheel').clientWidth / 2 || 100, a = brush.h * Math.PI / 180, d = brush.s / 100 * r;
    $('cursor').style.left = (r + Math.cos(a) * d) + 'px'; $('cursor').style.top = (r + Math.sin(a) * d) + 'px';
    $('brush-preview').style.background = M.hsbCss([brush.h, brush.s]);
    for (const q of quick) q.button.setAttribute('aria-pressed', String(q.color.h === brush.h && q.color.s === brush.s));
  }
  function setBrush(patch) { brush = { ...brush, ...patch }; refreshBrush(); V.send('setBrush', patch); }
  function adoptBrush(value) {
    if (value && ['h', 's', 'b'].every(k => Number.isFinite(value[k]))) { brush = { h: value.h, s: value.s, b: value.b }; refreshBrush(); }
  }

  function paintAt(i) {
    if (i < 0 || i === lastPainted) return;
    lastPainted = i;
    const next = M.paintCannon(state, i, brush.h, brush.s, count());
    apply(next, { paint: next.paint });
  }

  function drawWheel() {
    const canvas = $('wheel'), g = canvas.getContext('2d'), size = canvas.width, img = g.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const { h, s } = M.wheelPick(x, y, size), r = Math.hypot(x - size / 2, y - size / 2), k = (y * size + x) * 4;
      if (r > size / 2) continue;
      const c = (n => { const kk = (n + h / 60) % 6; return 1 - s / 100 * Math.max(0, Math.min(kk, 4 - kk, 1)); });
      img.data[k] = c(5) * 255; img.data[k + 1] = c(3) * 255; img.data[k + 2] = c(1) * 255; img.data[k + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }

  function pointer(canvas, event) {
    const rect = canvas.getBoundingClientRect();
    return [(event.clientX - rect.left) * canvas.width / rect.width, (event.clientY - rect.top) * canvas.height / rect.height];
  }

  function bindWheel() {
    const canvas = $('wheel');
    const pick = event => { const [x, y] = pointer(canvas, event); setBrush(M.wheelPick(x, y, canvas.width)); };
    canvas.onpointerdown = event => { canvas.setPointerCapture(event.pointerId); pick(event); };
    canvas.onpointermove = event => { if (canvas.hasPointerCapture(event.pointerId)) pick(event); };
  }

  function bindField() {
    const canvas = $('field');
    const hit = event => { const [x, y] = pointer(canvas, event); return V.cannonAt(layout, x, y, canvas.width, canvas.height); };
    canvas.onpointerdown = event => {
      if (mode !== 'paint') { mode = 'paint'; refresh(); }
      dragging = true; lastPainted = -1; canvas.setPointerCapture(event.pointerId); paintAt(hit(event));
    };
    canvas.onpointermove = event => { if (dragging) paintAt(hit(event)); };
    canvas.onpointerup = canvas.onpointercancel = () => { dragging = false; lastPainted = -1; };
  }

  function buildQuick() {
    $('quick').replaceChildren(); quick.length = 0;
    for (const color of data.colors) {
      const button = document.createElement('button');
      button.type = 'button'; button.title = color.label; button.setAttribute('aria-label', color.label);
      button.style.background = M.hsbCss([color.h, color.s]);
      button.onclick = () => setBrush({ h: color.h, s: color.s });
      $('quick').append(button); quick.push({ color, button });
    }
  }

  function buildTiles(row, looks, details) {
    row.replaceChildren();
    for (const tile of looks) {
      const button = document.createElement('button'), canvas = document.createElement('canvas'), name = document.createElement('strong');
      button.type = 'button'; button.className = 'tile'; button.title = tile.name + ' — ' + tile.about; canvas.width = 96; canvas.height = 80;
      name.textContent = tile.name; button.append(canvas, name); row.append(button);
      button.onclick = () => { state = M.pickAnim(state, tile.mode); running = true; lastLocal = performance.now(); refresh(); V.send('start', { params: state }); };
      tiles.push({ ...tile, button, canvas, details });
    }
  }

  function showLooks() {
    $('looks').replaceChildren();
    const valid = layout && data ? looks.filter(look => M.fromLook(look.params, data, count())) : [];
    $('looks-empty').hidden = valid.length > 0;
    for (const look of valid) {
      const row = document.createElement('div'), recall = document.createElement('button'), input = document.createElement('input'), rename = document.createElement('button'), remove = document.createElement('button');
      row.className = 'look';
      recall.type = rename.type = remove.type = 'button';
      recall.textContent = look.name; recall.onclick = () => { const next = M.fromLook(look.params, data, count()); state = next; lastLocal = performance.now(); running = true; refresh(); V.send('start', { params: next }); };
      input.value = look.name; input.maxLength = 160; input.setAttribute('aria-label', 'Rename ' + look.name);
      rename.textContent = 'Rename'; rename.onclick = () => { if (input.value.trim()) V.send('renameLook', { id: look.id, name: input.value.trim() }); };
      remove.textContent = 'Delete'; remove.onclick = () => V.send('deleteLook', { id: look.id });
      row.append(recall, input, rename, remove); $('looks').append(row);
    }
  }

  const loop = V.animator(now => {
    V.draw($('field'), layout, pattern, running ? state : { ...state, anim: 'solid' }, now, true);
    for (const tile of tiles) if (!tile.details || tile.details.open) V.draw(tile.canvas, layout, pattern, { ...state, anim: tile.mode }, now);
  });

  function build() {
    if (!data || !layout || !pattern) return;
    pattern.init(V.geometry(layout));
    state = M.normalize(incoming, data, count());
    markPalettes = V.buildPalettes($('gradients'), $('colors'), data, palette => { const next = M.pickPalette(state, palette); apply(next, { palette: next.palette, colors: next.colors, paint: [] }); });
    markLayout = V.buildPills($('layout'), data.layouts, key => apply(M.pickLayout(state, key), { layout: key }));
    markSpin = V.buildPills($('spin'), data.spins, key => apply(M.pickSpin(state, key), { spin: key }));
    const featured = M.featuredGroup(data);
    $('featured-anims').hidden = !featured;
    tiles.length = 0;
    buildTiles($('featured-tiles'), featured?.tiles || []);
    buildTiles($('tiles'), data.groups.flatMap(group => group.tiles), $('advanced-animations'));
    buildQuick(); drawWheel(); bindWheel(); bindField(); showLooks();
    $('status').hidden = true; $('app').hidden = false;
    refresh(); loop.start();
  }

  function receive(snapshot) {
    if (!snapshot) return;
    running = !!snapshot.running; incoming = snapshot.params || {};
    if (data && layout) state = M.receive(state, incoming, data, count(), lastLocal, performance.now());
    refresh();
  }

  for (const button of $('mode').querySelectorAll('[data-value]')) button.onclick = () => { mode = button.dataset.value; refresh(); };
  $('clear').onclick = () => apply(M.clearPaint(state), { paint: [] });
  $('fill').onclick = () => { const next = M.fillPaint(state, brush.h, brush.s, count()); apply(next, { paint: next.paint }); };
  $('level').oninput = function () { apply({ ...state, level: +this.value }, { level: +this.value }); };
  $('start').onclick = () => { running = true; lastLocal = performance.now(); refresh(); V.send('start', { params: state }); };
  $('stop').onclick = () => { running = false; refresh(); V.send('stop'); };
  $('save-look').onclick = () => { const name = $('look-name').value.trim(); if (name && state) { V.send('saveLook', { name, params: state }); $('look-name').value = ''; } };

  addEventListener('message', event => {
    const m = event.data;
    if (event.source !== parent || !m || m.wg !== 1) return;
    if (m.type === 'init') { layout = m.layout; looks = Array.isArray(m.looks) ? m.looks : []; adoptBrush(m.brush); receive(m.pattern); build(); }
    else if (m.type === 'state') receive(m);
    else if (m.type === 'brush') adoptBrush(m);
    else if (m.type === 'looks') { looks = Array.isArray(m.looks) ? m.looks : []; showLooks(); }
    else if (m.type === 'paint' && state) { lastPainted = -1; paintAt(m.index); }
  });
  V.autoResize();

  V.load().then(loaded => { ({ data, pattern } = loaded); build(); }).catch(fail);
})();
