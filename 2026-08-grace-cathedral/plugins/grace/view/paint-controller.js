(function () {
  'use strict';
  const M = window.GracePaintModel, C = window.GraceModel, $ = id => document.getElementById(id);
  const send = (type, fields = {}) => parent.postMessage({ wg: 1, type, ...fields }, '*');
  let data, pattern, layout, store, incoming = {}, looks = [], brush = { h: 220, s: 90, b: 100 }, litBrightness = 100;
  let frame = 0, lastFrame = -Infinity;
  const buttons = [], tiles = [], quick = [];
  const fail = error => { cancelAnimationFrame(frame); $('error').hidden = false; $('error').textContent = error.message || String(error); };
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) { const tile = tiles.find(t => t.button === entry.target); if (tile) tile.visible = entry.isIntersecting; }
  });
  async function fetchText(file) {
    const response = await fetch(file, { credentials: 'omit' });
    if (!response.ok) throw new Error('Could not load ' + file + ': HTTP ' + response.status);
    return response.text();
  }
  function refresh() {
    if (!store) return;
    const p = store.params, painted = M.hasPaint(p.paint);
    const gradient = data.gradients.find(g => M.same(g.stops, p.stops));
    const pair = data.pairs.find(g => M.ringPaint(layout.fixtures, g).every((v, i) => v === p.paint[i]));
    $('gradient-label').textContent = 'Gradient — ' + (gradient?.name || 'Custom');
    $('pair-label').textContent = 'Ring Colours — ' + (pair?.name || (painted ? 'Custom' : 'Gradient'));
    $('clear').hidden = !painted;
    $('stop').disabled = !store.running;
    for (const item of buttons) {
      const selected = item.family === 'gradient' ? gradient === item.value && !painted : item.family === 'pair' ? pair === item.value : p[item.family] === item.value.key;
      item.button.setAttribute('aria-pressed', String(selected));
    }
    for (const tile of tiles) tile.button.setAttribute('aria-pressed', String(store.running && p.anim === tile.key));
  }
  function refreshBrush() {
    if (brush.b > 0) litBrightness = brush.b;
    const rgb = M.hslRgb(brush.h, brush.s, Math.max(10, brush.b * .5));
    $('brush-preview').style.background = brush.b === 0 ? '#000' : `rgb(${rgb.join(',')})`;
    $('brightness').style.background = `linear-gradient(to bottom, hsl(${brush.h},${brush.s}%,50%), #000)`;
    $('brightness').setAttribute('aria-valuenow', brush.b);
    $('brightness-cursor').style.bottom = brush.b + '%';
    const angle = brush.h * Math.PI / 180, dist = brush.s / 100 * 98;
    $('cursor').style.left = (100 + Math.cos(angle) * dist) / 2 + '%';
    $('cursor').style.top = (100 + Math.sin(angle) * dist) / 2 + '%';
    $('brush-value').textContent = `Shared brush: H ${brush.h}, S ${brush.s}, B ${brush.b} — brightness is not painted`;
    for (const item of quick) item.button.setAttribute('aria-pressed', String(item.value === 'black' ? brush.b === 0 : brush.b !== 0 && Math.abs(brush.h - item.value.h) < 5 && Math.abs(brush.s - item.value.s) < 5));
  }
  function setBrush(patch) { brush = { ...brush, ...patch }; refreshBrush(); send('setBrush', patch); }
  function adoptBrush(value) {
    if (value && ['h', 's', 'b'].every(k => Number.isFinite(value[k]))) { brush = { h: value.h, s: value.s, b: value.b }; refreshBrush(); }
  }
  function makeButton(parent, title, name, click, className = '') {
    const button = document.createElement('button'); button.type = 'button'; button.title = title; button.className = className;
    if (className === 'swatch' || className === 'tile') { const label = document.createElement('span'); label.textContent = name; button.append(label); }
    else button.textContent = name;
    button.onclick = () => { click(); refresh(); }; parent.append(button); return button;
  }
  function showLooks() {
    $('looks').replaceChildren();
    const valid = looks.filter(look => M.fromLook(look.params, layout?.count || 0));
    $('looks-empty').hidden = valid.length > 0;
    for (const look of valid) {
      const row = document.createElement('div'); row.className = 'look';
      makeButton(row, 'Recall ' + look.name, look.name, () => store.recall(look));
      const input = document.createElement('input'); input.value = look.name; input.maxLength = 160; input.setAttribute('aria-label', 'Rename ' + look.name); row.append(input);
      makeButton(row, 'Rename ' + look.name, 'Rename', () => { if (input.value.trim()) send('renameLook', { id: look.id, name: input.value.trim() }); });
      makeButton(row, 'Delete ' + look.name, 'Delete', () => send('deleteLook', { id: look.id }));
      $('looks').append(row);
    }
  }
  function build() {
    if (!data || !pattern || !layout || store) return;
    store = M.createStore(layout.count, data, send); store.init(incoming);
    $('controls').hidden = false;
    for (const [family, values, el] of [['gradient', data.gradients, 'gradient-swatches'], ['pair', data.pairs, 'pair-swatches']]) {
      for (const value of values) {
        const button = makeButton($(el), value.name, value.name, () => family === 'gradient' ? store.gradient(value.stops) : store.apply({ paint: M.ringPaint(layout.fixtures, value) }), 'swatch');
        button.style.background = family === 'gradient' ? C.gradientCss(value) : C.pairCss(value);
        buttons.push({ family, value, button });
      }
    }
    for (const [family, values, el] of [['flow', data.flows, 'flows'], ['spin', data.spins, 'spins']]) {
      for (const value of values) buttons.push({ family, value, button: makeButton($(el), value.hint || value.name, value.name, () => store.apply({ [family]: value.key })) });
    }
    for (const anim of data.anims) {
      const button = makeButton($('anims'), anim.hint, anim.name, () => store.apply({ anim: anim.key }), 'tile');
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 192; button.prepend(canvas);
      tiles.push({ key: anim.key, button, canvas, visible: true }); observer.observe(button);
    }
    for (const value of data.quick) {
      const button = makeButton($('quick'), value.label, '', () => setBrush(M.quickBrush(brush, value, litBrightness)));
      button.style.background = value.s === 0 ? '#fff' : `rgb(${M.hslRgb(value.h, value.s, 50).join(',')})`; quick.push({ value, button });
    }
    const black = makeButton($('quick'), 'Black — brightness only (GracePaint ignores it)', '', () => setBrush({ b: 0 })); black.style.background = '#000'; quick.push({ value: 'black', button: black });
    drawWheel(); refresh(); refreshBrush(); showLooks(); frame = requestAnimationFrame(animate);
  }
  function drawWheel() {
    const g = $('wheel').getContext('2d'), image = g.createImageData(200, 200);
    for (let y = 0; y < 200; y++) for (let x = 0; x < 200; x++) {
      const dx = x - 100, dy = y - 100, dist = Math.hypot(dx, dy);
      if (dist > 98) continue;
      const rgb = M.hslRgb((Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360, dist / 98 * 100, 50), index = (y * 200 + x) * 4;
      rgb.forEach((v, i) => { image.data[index + i] = v; }); image.data[index + 3] = 255;
    }
    g.putImageData(image, 0, 0);
  }
  function animate(now) {
    frame = 0;
    if (document.hidden) return;
    if (now - lastFrame >= 100) {
      lastFrame = now;
      for (const tile of tiles) {
        if (!tile.visible) continue;
        const g = tile.canvas.getContext('2d'); g.clearRect(0, 0, 192, 192);
        const set = (i, h, s, b) => { const f = layout.fixtures[i]; g.fillStyle = C.hsbCss([h, s], b); g.beginPath(); g.arc(18 + f.uv[0] * 156, 18 + f.uv[1] * 156, 7, 0, Math.PI * 2); g.fill(); };
        pattern.render({ count: layout.count, t: now / 1000, p: { ...store.params, anim: tile.key },
          polar: i => [layout.fixtures[i].radius, layout.fixtures[i].angle], set });
      }
    }
    frame = requestAnimationFrame(animate);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && store && !frame) frame = requestAnimationFrame(animate); });
  for (const nav of document.querySelectorAll('[data-section]')) nav.onclick = () => {
    for (const button of document.querySelectorAll('[data-section]')) { const selected = button === nav; button.setAttribute('aria-pressed', String(selected)); $(button.dataset.section).hidden = !selected; }
  };
  function drag(element, pick) {
    element.onpointerdown = event => { element.setPointerCapture(event.pointerId); pick(event); };
    element.onpointermove = event => { if (element.hasPointerCapture(event.pointerId)) pick(event); };
    element.onpointerup = event => { if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId); };
  }
  drag($('wheel'), event => {
    const rect = $('wheel').getBoundingClientRect(), picked = M.wheelPick((event.clientX - rect.left) * 200 / rect.width, (event.clientY - rect.top) * 200 / rect.height);
    if (picked) setBrush(picked);
  });
  drag($('brightness'), event => { const rect = $('brightness').getBoundingClientRect(); setBrush({ b: Math.round(Math.max(0, Math.min(100, 100 - (event.clientY - rect.top) / rect.height * 100))) }); });
  $('brightness').onkeydown = event => { if (['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) { event.preventDefault(); setBrush({ b: event.key === 'Home' ? 0 : event.key === 'End' ? 100 : Math.max(0, Math.min(100, brush.b + (event.key === 'ArrowUp' ? 1 : -1))) }); } };
  $('fill').onclick = () => { store.fill(brush); refresh(); };
  $('clear').onclick = () => { store.clear(); refresh(); };
  $('start').onclick = () => { store.start(); refresh(); };
  $('stop').onclick = () => { store.stop(); refresh(); };
  $('save-look').onclick = () => { if ($('look-name').value.trim()) store.save($('look-name').value.trim()); };
  $('look-name').onkeydown = event => { if (event.key === 'Enter') { event.preventDefault(); $('save-look').click(); } };
  window.addEventListener('message', event => {
    if (event.source !== parent || !event.data || event.data.wg !== 1) return;
    try {
      const message = event.data;
      if (message.type === 'init') {
        if (!message.layout || !Array.isArray(message.layout.fixtures) || message.layout.count !== message.layout.fixtures.length) throw new Error('Invalid GracePaint layout');
        layout = message.layout; incoming = message.pattern || {}; looks = message.looks || []; adoptBrush(message.brush); build();
      } else if (message.type === 'state') {
        incoming = message; if (store) { store.receive(message); refresh(); }
      } else if (message.type === 'brush') adoptBrush(message);
      else if (message.type === 'paint' && store) { store.paint(message); refresh(); }
      else if (message.type === 'looks') { looks = message.looks; if (store) showLooks(); }
    } catch (error) { fail(error); }
  });
  new ResizeObserver(() => send('resize', { height: document.body.scrollHeight })).observe(document.body);
  Promise.all(['pairs.json', 'gradients.json', 'paint-anims.json', 'paint-flows.json', 'paint-spins.json', 'paint-quick-colors.json', '../paint/pattern.js'].map(fetchText)).then(values => {
    const [pairs, gradients, anims, flows, spins, quick] = values.slice(0, 6).map(JSON.parse);
    data = M.catalog({ pairs, gradients, anims, flows, spins, quick }); pattern = new Function('return (' + values[6] + ');')(); build();
  }).catch(fail);
})();
