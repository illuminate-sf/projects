(function (root) {
  'use strict';
  const copy = value => JSON.parse(JSON.stringify(value));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const emptyPaint = count => Array.from({ length: count * 2 }, (_, i) => i % 2 ? 0 : -1);
  const hasPaint = paint => paint.some((value, i) => i % 2 === 0 && value >= 0);
  function catalog(data) {
    const colour = c => Array.isArray(c) && c.length === 2 && Number.isFinite(c[0]) && c[0] >= 0 && c[0] <= 360 && Number.isFinite(c[1]) && c[1] >= 0 && c[1] <= 100;
    function unique(items, key, valid) {
      if (!Array.isArray(items) || !items.length) throw new Error('Empty GracePaint catalog');
      const seen = new Set();
      for (const item of items) {
        if (!item || seen.has(item[key]) || !valid(item)) throw new Error('Invalid or duplicate GracePaint catalog entry');
        seen.add(item[key]);
      }
    }
    if (!data) throw new Error('Missing GracePaint catalogs');
    const named = item => typeof item.name === 'string' && !!item.name;
    unique(data.gradients, 'name', g => named(g) && Array.isArray(g.stops) && g.stops.length && g.stops.every(colour));
    unique(data.pairs, 'name', p => named(p) && colour(p.outer) && colour(p.inner));
    for (const choices of [data.anims, data.flows]) unique(choices, 'key', c => named(c) && typeof c.key === 'string' && !!c.key && typeof c.hint === 'string');
    unique(data.spins, 'key', s => named(s) && Number.isFinite(s.key) && s.key >= 0);
    unique(data.quick, 'label', c => typeof c.label === 'string' && !!c.label && colour([c.h, c.s]));
    return data;
  }
  function defaults(count, data) {
    return { anim: 'still', flow: 'wheel', stops: copy(data.gradients[0].stops), paint: emptyPaint(count), level: 100, spin: 1 };
  }
  function coerce(raw) {
    if (!raw || raw.kind === 'palace' || typeof raw.anim !== 'string' || typeof raw.flow !== 'string' || !Array.isArray(raw.stops) || !Array.isArray(raw.paint)) return null;
    return { anim: raw.anim, flow: raw.flow, stops: copy(raw.stops), paint: raw.paint.slice(),
      level: typeof raw.level === 'number' ? raw.level : 100, spin: typeof raw.spin === 'number' ? raw.spin : 1 };
  }
  function fromLook(raw, count) {
    const params = coerce(raw);
    if (!params) return null;
    const paint = emptyPaint(count);
    for (let i = 0; i < Math.min(paint.length, params.paint.length); i++) paint[i] = params.paint[i];
    return { ...params, paint };
  }
  function paintPane(paint, index, h, s, count) {
    if (!Number.isInteger(index) || index < 0 || index >= count || !Number.isFinite(h) || !Number.isFinite(s)) return paint;
    const next = paint.slice();
    while (next.length < (index + 1) * 2) next.push(-1, 0);
    next[index * 2] = ((h % 360) + 360) % 360;
    next[index * 2 + 1] = Math.max(0, Math.min(100, s));
    return next;
  }
  function ringPaint(fixtures, pair) {
    let paint = emptyPaint(fixtures.length);
    fixtures.forEach((f, i) => { const c = f.radius >= 0.8 ? pair.outer : pair.inner; paint = paintPane(paint, i, c[0], c[1], fixtures.length); });
    return paint;
  }
  function receiveState(mine, incoming, lastPaintAt, now) {
    const live = coerce(incoming);
    return live ? now - lastPaintAt < 1500 ? { ...live, paint: mine.paint } : live : mine;
  }
  function createStore(count, data, send, now = Date.now) {
    const state = { params: defaults(count, data), running: false, lastPaintAt: 0 };
    state.init = pattern => { state.params = coerce(pattern?.params) || defaults(count, data); state.running = !!pattern?.running; };
    state.receive = pattern => {
      state.running = !!pattern.running;
      state.params = receiveState(state.params, pattern.params, state.lastPaintAt, now());
    };
    state.apply = (patch, painted = Object.prototype.hasOwnProperty.call(patch, 'paint')) => {
      state.params = { ...state.params, ...copy(patch) };
      if (painted) state.lastPaintAt = now();
      send(state.running ? 'setParams' : 'start', { params: state.running ? patch : state.params });
      state.running = true;
    };
    state.paint = message => {
      const next = paintPane(state.params.paint, message.index, message.h, message.s, count);
      if (next !== state.params.paint) state.apply({ paint: next });
    };
    state.fill = brush => {
      let paint = state.params.paint;
      for (let i = 0; i < count; i++) paint = paintPane(paint, i, brush.h, brush.s, count);
      state.apply({ paint });
    };
    state.clear = () => state.apply({ paint: emptyPaint(count) });
    state.gradient = stops => state.apply({ stops: copy(stops), paint: emptyPaint(count) });
    state.recall = look => { const params = fromLook(look.params, count); if (params) state.apply(params, true); };
    state.save = name => send('saveLook', { name, params: { ...coerce(state.params), ...(state.running ? {} : { anim: 'still' }) } });
    state.start = () => { send('start', { params: state.params }); state.running = true; };
    state.stop = () => { send('stop'); state.running = false; };
    return state;
  }
  function hslRgb(h, s, l) {
    s /= 100; l /= 100;
    const a = s * Math.min(l, 1 - l);
    const f = n => { const k = (n + h / 30) % 12; return l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1); };
    return [f(0), f(8), f(4)].map(v => Math.round(v * 255));
  }
  function wheelPick(x, y, size = 200) {
    const dx = x - size / 2, dy = y - size / 2, radius = size / 2 - 2, dist = Math.hypot(dx, dy);
    return dist > radius ? null : { h: Math.round((Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360), s: Math.round(dist / radius * 100) };
  }
  function quickBrush(brush, colour, litBrightness) { return { h: colour.h, s: colour.s, ...(brush.b === 0 ? { b: litBrightness } : {}) }; }
  const api = { copy, same, emptyPaint, hasPaint, catalog, defaults, coerce, fromLook, paintPane, ringPaint, receiveState, createStore, hslRgb, wheelPick, quickBrush };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GracePaintModel = api;
})(globalThis);
