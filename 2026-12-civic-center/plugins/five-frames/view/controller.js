// Five Frames panel: animation tiles with live previews, gradients and colours.
(function () {
  'use strict';
  const M = window.FiveFramesModel, V = window.FiveFramesView, $ = id => document.getElementById(id);
  let data, pattern, layout, state, running = false, lastLocal = 0, incoming = {};
  let markPalettes = () => {}, markLayout = () => {}, markSpin = () => {};
  const tiles = [];
  const fail = error => { loop.stop(); $('error').hidden = false; $('error').textContent = error.message || String(error); };
  const count = () => layout.count | 0;

  // Edits go live while the pattern runs; setParams would start a stopped pattern, so hold them until a tile is tapped.
  function change(next, patch) {
    state = next; lastLocal = performance.now(); refresh();
    if (running) V.send('setParams', { params: patch });
  }

  function refresh() {
    if (!state) return;
    for (const tile of tiles) tile.button.setAttribute('aria-pressed', String(running && tile.mode === state.anim));
    markPalettes(state); markLayout(state.layout); markSpin(state.spin);
    $('painted').hidden = !M.hasPaint(state);
    for (const button of $('axis').children) button.setAttribute('aria-pressed', String(button.dataset.value === state.axis));
    for (const button of $('reverse').children) button.setAttribute('aria-pressed', String(button.dataset.value === String(state.reverse)));
    for (const name of ['level', 'glow', 'tempo', 'trail', 'hold']) {
      if (document.activeElement !== $(name)) $(name).value = state[name];
      $(name + '-value').textContent = name === 'tempo' ? state.tempo + ' bpm' : name === 'hold' ? state.hold + ' beats' : name === 'trail' ? state.trail.toFixed(2) : state[name] + '%';
    }
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) { const tile = tiles.find(tile => tile.button === entry.target); if (tile) tile.visible = entry.isIntersecting; }
  });

  function buildTiles(row, looks, details) {
    for (const look of looks) {
      const button = document.createElement('button'), canvas = document.createElement('canvas'), name = document.createElement('strong'), about = document.createElement('small');
      button.type = 'button'; button.className = 'tile'; button.title = look.name + ' — ' + look.about; canvas.width = 96; canvas.height = 80;
      name.textContent = look.name; about.textContent = look.about; button.append(canvas, name, about); row.append(button);
      button.onclick = () => { state = M.pickAnim(state, look.mode); running = true; lastLocal = performance.now(); refresh(); V.send('start', { params: state }); };
      tiles.push({ ...look, button, canvas, details, visible: true }); observer.observe(button);
    }
  }

  function buildGallery() {
    const featured = M.featuredGroup(data), row = $('featured-tiles'), gallery = $('gallery'), details = $('advanced');
    observer.disconnect(); tiles.length = 0; row.replaceChildren(); gallery.replaceChildren();
    $('featured-anims').hidden = !featured;
    if (featured) buildTiles(row, featured.tiles);
    for (const group of data.groups) {
      const section = document.createElement('section'), heading = document.createElement('h3'), groupRow = document.createElement('div');
      heading.textContent = group.label; groupRow.className = 'tiles'; section.append(heading, groupRow); gallery.append(section);
      buildTiles(groupRow, group.tiles, details);
    }
  }

  const loop = V.animator(now => {
    for (const tile of tiles) if (tile.visible && (!tile.details || tile.details.open)) V.draw(tile.canvas, layout, pattern, { ...state, anim: tile.mode }, now);
  });

  function build() {
    if (!data || !layout || !pattern) return;
    pattern.init(V.geometry(layout));
    state = M.normalize(incoming, data, count());
    markPalettes = V.buildPalettes($('gradients'), $('colors'), data, palette => { const next = M.pickPalette(state, palette); change(next, { palette: next.palette, colors: next.colors, paint: [] }); });
    markLayout = V.buildPills($('layout'), data.layouts, key => change(M.pickLayout(state, key), { layout: key }));
    markSpin = V.buildPills($('spin'), data.spins, key => change(M.pickSpin(state, key), { spin: key }));
    buildGallery(); refresh();
    $('status').hidden = true; $('app').hidden = false;
    loop.start();
  }

  function receive(snapshot) {
    if (!snapshot) return;
    running = !!snapshot.running; incoming = snapshot.params || {};
    if (data && layout) state = M.receive(state, incoming, data, count(), lastLocal, performance.now());
    refresh();
  }

  for (const id of ['axis', 'reverse']) for (const button of $(id).children) button.onclick = () => {
    const value = id === 'reverse' ? button.dataset.value === 'true' : button.dataset.value;
    change({ ...state, [id]: value }, { [id]: value });
  };
  for (const name of ['level', 'glow', 'tempo', 'trail', 'hold']) $(name).oninput = function () { change({ ...state, [name]: +this.value }, { [name]: +this.value }); };
  $('stop').onclick = () => { running = false; refresh(); V.send('stop'); };
  $('clear-paint').onclick = () => change(M.clearPaint(state), { paint: [] });

  addEventListener('message', event => {
    const m = event.data;
    if (event.source !== parent || !m || m.wg !== 1) return;
    if (m.type === 'init') { layout = m.layout; receive(m.pattern); build(); }
    else if (m.type === 'state') receive(m);
  });
  V.autoResize();

  V.load().then(loaded => { ({ data, pattern } = loaded); build(); }).catch(fail);
})();
