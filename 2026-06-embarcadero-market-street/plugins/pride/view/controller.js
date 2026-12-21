(function () {
  'use strict';
  const M = window.PrideModel;
  const gallery = document.getElementById('gallery');
  const toggle = document.getElementById('preview');
  const send = (type, fields) => parent.postMessage({ wg: 1, type, ...fields }, '*');
  let groups, pattern, layout, params = {}, selected, ready = false, showPreview = true, frame = 0, lastFrame = -Infinity;
  const tiles = [];
  const fail = error => {
    cancelAnimationFrame(frame);
    const message = document.getElementById('error');
    message.hidden = false; message.textContent = error.message || String(error);
  };
  const fetchText = async path => {
    const response = await fetch(path, { credentials: 'omit' });
    if (!response.ok) throw new Error('Could not load ' + path + ': HTTP ' + response.status);
    return response.text();
  };
  function refresh() {
    selected = M.mode(params, groups);
    for (const tile of tiles) {
      tile.button.setAttribute('aria-pressed', String(tile.data.mode === selected));
      tile.button.style.background = showPreview ? '#0a0a12' : tile.data.gradient;
    }
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) tiles.find(tile => tile.button === entry.target).visible = entry.isIntersecting;
  });
  function build() {
    if (!ready || !layout) return;
    observer.disconnect(); tiles.length = 0; gallery.replaceChildren();
    for (const group of groups) {
      const section = document.createElement('section'), heading = document.createElement('h2'), row = document.createElement('div');
      heading.textContent = group.label; row.className = 'tiles'; section.append(heading, row); gallery.append(section);
      for (const data of group.tiles) {
        const button = document.createElement('button'), canvas = document.createElement('canvas'), label = document.createElement('span');
        button.type = 'button'; button.className = 'tile'; button.title = data.name;
        canvas.width = canvas.height = 192; label.textContent = data.name;
        button.append(canvas, label); row.append(button);
        button.onclick = () => { params = { ...params, mode: data.mode }; refresh(); send('start', { params: { mode: data.mode } }); };
        tiles.push({ data, button, canvas, visible: true }); observer.observe(button);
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
        const set = (i, h, s, b) => {
          const fixture = layout.fixtures[i]; if (!fixture) return;
          g.fillStyle = M.hsv(h, s, b); g.beginPath(); g.arc(12 + fixture.uv[0] * 168, 30 + fixture.uv[1] * 120, 7, 0, Math.PI * 2); g.fill();
        };
        const ctx = { count: layout.count, cols: layout.cols, rows: layout.rows, t: now / 1000, p: { mode: tile.data.mode },
          uv: i => layout.fixtures[i]?.uv || [0, 0], polar: i => [layout.fixtures[i]?.radius || 0, layout.fixtures[i]?.angle || 0],
          set, fill: (h, s, b) => { for (let i = 0; i < layout.count; i++) set(i, h, s, b); } };
        pattern.render(ctx);
      }
    }
    frame = requestAnimationFrame(animate);
  }
  toggle.onclick = () => {
    showPreview = !showPreview; toggle.setAttribute('aria-pressed', String(showPreview));
    gallery.classList.toggle('no-preview', !showPreview); refresh();
    cancelAnimationFrame(frame); if (showPreview && layout) frame = requestAnimationFrame(animate);
  };
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && showPreview && layout && !frame) frame = requestAnimationFrame(animate);
  });
  window.addEventListener('message', event => {
    if (event.source !== parent || !event.data || event.data.wg !== 1) return;
    try {
      const message = event.data;
      if (message.type === 'init') {
        if (!message.layout || !Array.isArray(message.layout.fixtures) || !Number.isInteger(message.layout.count)) throw new Error('Invalid Pride layout');
        layout = message.layout; params = message.pattern?.params || {}; build();
      } else if (message.type === 'state') {
        params = message.params || {}; if (ready) refresh();
      }
    } catch (error) { fail(error); }
  });
  new ResizeObserver(() => send('resize', { height: document.body.scrollHeight })).observe(document.body);
  Promise.all([fetchText('tiles.json'), fetchText('../pattern.js')]).then(([data, source]) => {
    groups = M.catalog(JSON.parse(data)); pattern = new Function('return (' + source + ');')();
    ready = true; toggle.disabled = false; build();
  }).catch(fail);
})();
