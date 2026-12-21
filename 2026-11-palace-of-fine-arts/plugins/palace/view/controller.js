(function () {
  'use strict';
  const M = window.PalaceModel;
  const $ = id => document.getElementById(id);
  const send = (type, fields = {}) => parent.postMessage({ wg: 1, type, ...fields }, '*');
  let catalogs, factory, layout, params, running = false, looks = [], truncated = false, sub = 'scenes';
  let lastPaintAt = -Infinity, pending = [], previews = [], lastPreview = 0, lookName = '';
  let brush = { h: 220, s: 90, b: 100 }, customBrush = false;
  const active = [];
  const fail = error => { $('error').hidden = false; $('error').textContent = String(error.message || error); };
  const fetchText = async path => {
    const response = await fetch(path, { credentials: 'omit' });
    if (!response.ok) throw new Error(`Could not load ${path}: HTTP ${response.status}`);
    return response.text();
  };

  function apply(patch) {
    if (Object.hasOwn(patch, 'paint')) lastPaintAt = Date.now();
    params = { ...params, ...M.copy(patch) };
    send(running ? 'setParams' : 'start', { params: running ? patch : params });
    refresh();
  }
  function clearPaint() { apply({ paint: M.emptyPaint(layout.count) }); }
  function button(label, onClick, className = '') {
    const element = document.createElement('button');
    element.textContent = label; element.onclick = onClick; element.className = className;
    return element;
  }
  function card(title) {
    const section = document.createElement('section'); section.className = 'card';
    const heading = document.createElement('h2'); heading.textContent = title; section.append(heading);
    $('content').append(section); return section;
  }
  function row(parent, className = 'row') {
    const element = document.createElement('div'); element.className = className; parent.append(element); return element;
  }
  function track(element, matches) { active.push(() => element.classList.toggle('active', !!matches())); }
  function pills(title, choices, key, hint) {
    const section = card(title), container = row(section);
    for (const choice of choices) {
      const b = button(choice.name, () => apply({ [key]: choice.key })); b.title = choice.hint || '';
      track(b, () => params[key] === choice.key); container.append(b);
    }
    if (hint) { const p = document.createElement('p'); p.className = 'hint'; p.textContent = hint; section.append(p); }
  }
  function tile(label, getParams, matches, onPick, hint = '') {
    const b = button('', onPick, 'tile'); b.title = hint || label;
    const canvas = document.createElement('canvas'); canvas.width = 240; canvas.height = 100;
    const text = document.createElement('span'); text.textContent = label; b.append(canvas, text);
    const pattern = factory();
    const ctx = { count: layout.count, p: {}, t: 0, dt: .1, frame: 0,
      uv: i => layout.fixtures[i]?.uv || [0, 0], kind: i => layout.fixtures[i]?.kind || 'cannon',
      set: (i, h, s, brightness) => {
        const fixture = layout.fixtures[i], [u, v] = fixture.uv;
        const x = 10 + u * 220, y = 18 + v * 64;
        const g = canvas.getContext('2d');
        g.fillStyle = M.hsv([h, s], Math.max(0, Math.min(100, brightness)));
        g.beginPath();
        if (fixture.kind === 'projector') g.rect(x - 4, y - 4, 8, 8);
        else g.arc(x, y, 4, 0, Math.PI * 2);
        g.fill();
      } };
    pattern.init(ctx);
    previews.push({ canvas, pattern, ctx, getParams });
    track(b, matches); return b;
  }
  function swatch(item, onPick, matches, duo = false) {
    const stops = item.stops;
    const b = button('', onPick, 'swatch'); b.title = item.name; b.setAttribute('aria-label', item.name);
    b.style.background = duo ? `linear-gradient(90deg, ${M.hsv(stops[0])} 50%, ${M.hsv(stops[1])} 50%)` :
      `linear-gradient(90deg, ${[...stops, stops[0]].map(s => M.hsv(s)).join(', ')})`;
    const label = document.createElement('span'); label.textContent = item.name; b.append(label); track(b, matches); return b;
  }
  function render() {
    previews = []; active.length = 0; $('content').replaceChildren();
    for (const tab of $('tabs').children) tab.classList.toggle('active', tab.dataset.sub === sub);
    if (sub === 'scenes') {
      const scenes = row(card('Scenes'), 'tiles');
      for (const scene of catalogs.scenes) scenes.append(tile(scene.name, () => ({ ...params, ...M.scenePatch(scene, layout.count) }),
        () => running && M.activeScene(params, catalogs.scenes) === scene, () => apply(M.scenePatch(scene, layout.count))));
      const section = card('Saved looks'), saved = row(section, 'tiles');
      for (const look of looks) {
        const p = M.normalize(look.params, layout.count);
        if (!p) continue;
        const container = document.createElement('div'); container.className = 'look';
        container.append(tile(look.name, () => p, () => false, () => apply(p)));
        const remove = button('×', event => { event.stopPropagation(); send('deleteLook', { id: look.id }); }, 'delete');
        remove.title = `Delete ${look.name}`; remove.setAttribute('aria-label', remove.title); container.append(remove); saved.append(container);
      }
      if (truncated) { const note = document.createElement('p'); note.textContent = 'Showing the newest saved looks that fit.'; section.append(note); }
      const save = row(section, 'save');
      const input = document.createElement('input'); input.type = 'text'; input.placeholder = M.activeScene(params, catalogs.scenes)?.name || 'Palace look';
      input.setAttribute('aria-label', 'Look name'); input.value = lookName; input.oninput = () => { lookName = input.value; };
      save.append(input, button('+ Save look', () => send('saveLook', { name: input.value.trim() || input.placeholder,
        params: running ? params : { ...params, anim: 'solid' } })));
    } else if (sub === 'colour') {
      const gradients = row(card('Gradient'));
      for (const gradient of catalogs.gradients) gradients.append(swatch(gradient,
        () => apply(M.gradientPatch(params, gradient.stops, layout.count)), () => params.flow !== 'duo' && M.same(params.stops, gradient.stops)));
      const duos = row(card('Duo — cannons / projectors'));
      for (const duo of catalogs.duos) duos.append(swatch(duo, () => apply(M.duoPatch(duo, layout.count)),
        () => params.flow === 'duo' && M.same(params.stops, duo.stops), true));
      pills('Flow', catalogs.choices.flows, 'flow');
      pills('Spread', catalogs.choices.spans, 'span', 'How much of the gradient is across the rig at once');
      pills('Drift', catalogs.choices.spins, 'spin', 'Medium is one lap a minute; the main Speed slider scales everything');
    } else if (sub === 'motion') {
      pills('Who moves', catalogs.choices.targets, 'who');
      const motions = row(card('Motion'), 'tiles');
      for (const motion of catalogs.motions) motions.append(tile(motion.name, () => ({ ...params, anim: motion.key }),
        () => running && params.anim === motion.key, () => apply({ anim: motion.key }), motion.hint));
    } else {
      const section = card('Paint');
      const color = document.createElement('input'); color.type = 'color'; color.id = 'brush'; color.setAttribute('aria-label', 'Paint color');
      const toHex = () => {
        const h = brush.h / 60, c = brush.b / 100 * brush.s / 100, x = c * (1 - Math.abs(h % 2 - 1)), m = brush.b / 100 - c;
        const rgb = h < 1 ? [c, x, 0] : h < 2 ? [x, c, 0] : h < 3 ? [0, c, x] : h < 4 ? [0, x, c] : h < 5 ? [x, 0, c] : [c, 0, x];
        return '#' + rgb.map(v => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('');
      };
      color.value = toHex(); color.oninput = () => {
        const rgb = color.value.slice(1).match(/../g).map(v => parseInt(v, 16) / 255);
        const max = Math.max(...rgb), min = Math.min(...rgb), d = max - min;
        const h = d === 0 ? 0 : max === rgb[0] ? ((rgb[1] - rgb[2]) / d) % 6 : max === rgb[1] ? (rgb[2] - rgb[0]) / d + 2 : (rgb[0] - rgb[1]) / d + 4;
        brush = { h: (h * 60 + 360) % 360, s: max ? d / max * 100 : 0, b: max * 100 }; customBrush = true; render();
      };
      section.append(color);
      for (const [key, label, max] of [['h', 'Hue', 359], ['s', 'Saturation', 100], ['b', 'Brightness', 100]]) {
        const element = document.createElement('label'); element.append(label);
        const range = document.createElement('input'); range.type = 'range'; range.min = 0; range.max = max; range.value = brush[key]; range.setAttribute('aria-label', `Paint ${label.toLowerCase()}`);
        const output = document.createElement('output'); output.textContent = Math.round(brush[key]);
        range.oninput = () => { brush[key] = Number(range.value); customBrush = true; output.textContent = range.value; color.value = toHex(); };
        element.append(range, output); section.append(element);
      }
      const quick = row(section);
      for (const [name, h, s] of [['Red', 0, 100], ['Orange', 30, 100], ['Gold', 40, 100], ['Green', 120, 100], ['Cyan', 180, 100], ['Blue', 240, 100], ['Purple', 280, 100], ['Pink', 330, 100], ['White', 0, 0]]) {
        const b = button(name, () => { brush = { h, s, b: 100 }; customBrush = true; render(); }, 'small'); b.style.color = M.hsv([h, s]); quick.append(b);
      }
      const fills = row(section);
      for (const [label, kind] of [['Fill all', null], ['Fill cannons', 'cannon'], ['Fill projectors', 'projector']]) {
        fills.append(button(label, () => apply({ paint: M.fill(params.paint, layout.fixtures, kind, brush.h, brush.s) })));
      }
      const hint = document.createElement('p'); hint.className = 'hint';
      hint.textContent = 'Touch fixtures on the main grid on any section. Painted fixtures keep their hue; brightness comes from the motion. Choosing a brush here overrides the grid brush.';
      section.append(hint);
    }
    refresh(); resize();
  }
  function resize() { send('resize', { height: Math.ceil(document.body.scrollHeight + 12) }); }
  function refresh() {
    if (!params) return;
    $('status').textContent = `Palace · ${layout.count} fixtures · ${running ? 'Running' : 'Ready — choose a scene'}`;
    $('clear-paint').hidden = !M.hasPaint(params.paint);
    $('stop').disabled = !running;
    for (const input of document.querySelectorAll('[data-param]')) {
      input.value = params[input.dataset.param]; $(input.dataset.param + '-value').textContent = Math.round(params[input.dataset.param]);
    }
    for (const update of active) update();
  }
  function receive(message) {
    if (message.type === 'init') {
      layout = message.layout; params = M.initialParams(message.pattern.params, layout.count, catalogs.scenes); running = message.pattern.running;
      looks = message.looks || []; truncated = !!message.looksTruncated;
      $('app').hidden = false; render();
    } else if (layout && message.type === 'state') {
      running = message.running;
      params = M.receiveState(params, message.params, layout.count, lastPaintAt, Date.now());
      refresh();
    } else if (layout && message.type === 'looks') {
      looks = message.looks || []; truncated = !!message.looksTruncated;
      if (sub === 'scenes') render();
    } else if (layout && message.type === 'paint' && Number.isFinite(message.h) && Number.isFinite(message.s)) {
      const h = customBrush ? brush.h : message.h, s = customBrush ? brush.s : message.s;
      const paint = M.paintFixture(params.paint, message.index, h, s);
      if (paint !== params.paint) apply({ paint });
    }
  }
  addEventListener('message', event => {
    if (event.source !== parent || event.data?.wg !== 1) return;
    if (!catalogs) { if (pending.length < 64) pending.push(event.data); return; }
    try { receive(event.data); } catch (error) { fail(error); }
  });
  for (const key of ['scenes', 'colour', 'motion', 'paint']) {
    const b = button(key[0].toUpperCase() + key.slice(1), () => { sub = key; render(); }); b.dataset.sub = key; $('tabs').append(b);
  }
  $('clear-paint').onclick = clearPaint;
  $('start').onclick = () => send('start', { params });
  $('stop').onclick = () => send('stop');
  for (const input of document.querySelectorAll('[data-param]')) input.oninput = () => apply({ [input.dataset.param]: Number(input.value) });
  new ResizeObserver(resize).observe(document.body);
  function animate(now) {
    requestAnimationFrame(animate);
    if (document.hidden || now - lastPreview < 100) return;
    lastPreview = now;
    for (const preview of previews) {
      const rect = preview.canvas.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > innerHeight) continue;
      try {
        preview.canvas.getContext('2d').clearRect(0, 0, 240, 100);
        preview.ctx.t = now / 1000; preview.ctx.frame++; preview.ctx.p = preview.getParams(); preview.pattern.render(preview.ctx);
      } catch (error) { previews = []; fail(error); break; }
    }
  }
  Promise.all(['scenes', 'gradients', 'duos', 'motions', 'choices'].map(async name => [name, JSON.parse(await fetchText(`${name}.json`))]))
    .then(async entries => {
      const source = await fetchText('../pattern.js');
      factory = Function(`"use strict"; return (${source}\n);`);
      catalogs = Object.fromEntries(entries);
      for (const message of pending) receive(message);
      pending = [];
      requestAnimationFrame(animate);
    }).catch(fail);
})();
