(function (root) {
  'use strict';
  const copy = value => JSON.parse(JSON.stringify(value));
  const emptyPaint = count => Array.from({ length: count * 2 }, (_, i) => i % 2 ? 0 : -1);
  const number = (value, fallback) => typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  function normalize(raw, count) {
    if (!raw || typeof raw.flow !== 'string' || typeof raw.anim !== 'string' || !Array.isArray(raw.stops)) return null;
    const stops = raw.stops.filter(s => Array.isArray(s) && s.length >= 2 && Number.isFinite(s[0]) && Number.isFinite(s[1])).map(s => s.slice(0, 2));
    if (!stops.length) return null;
    const paint = emptyPaint(count);
    if (Array.isArray(raw.paint)) for (let i = 0; i < Math.min(raw.paint.length, paint.length); i++) paint[i] = number(raw.paint[i], paint[i]);
    for (let i = 0; i < paint.length; i += 2) if (paint[i] >= 360) paint[i] %= 360;
    return { kind: 'palace', stops, flow: raw.flow, anim: raw.anim, span: number(raw.span, 1), spin: number(raw.spin, 1),
      who: ['cannon', 'projector'].includes(raw.who) ? raw.who : 'both', level: number(raw.level, 100),
      cannon: number(raw.cannon, 100), projector: number(raw.projector, 100), paint,
      ...(Number.isFinite(raw.hueShift) ? { hueShift: raw.hueShift } : {}) };
  }
  function defaults(count, scenes) {
    return { kind: 'palace', ...copy(scenes[0].params), level: 100, cannon: 100, projector: 100, paint: emptyPaint(count) };
  }
  function initialParams(incoming, count, scenes) { return normalize(incoming, count) || defaults(count, scenes); }
  const hasPaint = paint => paint.some((value, i) => i % 2 === 0 && value >= 0);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function activeScene(params, scenes) {
    if (hasPaint(params.paint)) return null;
    return scenes.find(({ params: s }) => same(s.stops, params.stops) && ['flow', 'anim', 'who', 'spin'].every(k => s[k] === params[k]) &&
      (s.span === params.span || !['scroll', 'mirror', 'counter', 'weave', 'pendulum', 'still'].includes(params.flow)));
  }
  function scenePatch(scene, count) { return { ...copy(scene.params), paint: emptyPaint(count) }; }
  function gradientPatch(params, stops, count) {
    return { stops: copy(stops), paint: emptyPaint(count), flow: params.flow === 'duo' ? 'scroll' : params.flow,
      spin: params.flow === 'duo' && params.spin === 0 ? 1 : params.spin };
  }
  function duoPatch(duo, count) { return { stops: copy(duo.stops), flow: 'duo', spin: 0, paint: emptyPaint(count) }; }
  function paintFixture(paint, index, hue, sat) {
    if (!Number.isInteger(index) || index < 0 || index * 2 >= paint.length) return paint;
    const next = paint.slice(); next[index * 2] = hue; next[index * 2 + 1] = sat; return next;
  }
  function fill(paint, fixtures, kind, hue, sat) {
    let next = paint;
    fixtures.forEach((f, i) => { if (!kind || (f.kind || 'cannon') === kind) next = paintFixture(next, i, hue, sat); });
    return next;
  }
  function receiveState(mine, incoming, count, lastPaintAt, now) {
    const live = normalize(incoming, count);
    return live ? (now - lastPaintAt < 1500 ? { ...live, paint: mine.paint } : live) : mine;
  }
  function hsv([h, s], brightness = 100) {
    const v = brightness / 100, sat = s / 100, l = v * (1 - sat / 2);
    const sl = l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l);
    return `hsl(${h} ${sl * 100}% ${l * 100}%)`;
  }
  const api = { copy, emptyPaint, normalize, defaults, initialParams, hasPaint, same, activeScene, scenePatch, gradientPatch, duoPatch, paintFixture, fill, receiveState, hsv };
  if (typeof module !== 'undefined') module.exports = api;
  else root.PalaceModel = api;
})(globalThis);
