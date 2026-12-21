(function (root) {
  'use strict';
  const colour = v => Array.isArray(v) && v.length === 2 && Number.isFinite(v[0]) && v[0] >= 0 && v[0] <= 360 && Number.isFinite(v[1]) && v[1] >= 0 && v[1] <= 100;
  const stops = v => Array.isArray(v) && v.length > 0 && v.every(colour);
  function unique(items, key, valid) {
    if (!Array.isArray(items) || !items.length) throw new Error('Empty Grace catalog');
    const seen = new Set();
    for (const item of items) {
      if (!item || typeof item[key] !== 'string' || !item[key] || seen.has(item[key]) || !valid(item)) throw new Error('Invalid or duplicate Grace catalog entry');
      seen.add(item[key]);
    }
  }
  function catalog(raw) {
    if (!raw) throw new Error('Missing Grace catalogs');
    unique(raw.pairs, 'name', p => colour(p.outer) && colour(p.inner));
    unique(raw.gradients, 'name', g => stops(g.stops));
    unique(raw.groups, 'id', g => ['shape', 'motion', 'gradient'].includes(g.id) && typeof g.label === 'string');
    if (raw.groups.length !== 3) throw new Error('Missing Grace look family');
    for (const group of raw.groups) unique(group.tiles, 'mode', tile => typeof tile.name === 'string' && tile.mode.startsWith(group.id + '-'));
    return raw;
  }
  function normalize(params, data) {
    const p = params || {};
    const pair = data.pairs.find(pair => pair.name === p.pair) || data.pairs[0];
    const gradient = data.gradients.find(gradient => gradient.name === p.gradient) || data.gradients[0];
    const modes = data.groups.flatMap(group => group.tiles.map(tile => tile.mode));
    return { mode: modes.includes(p.mode) ? p.mode : modes[0], pair: pair.name, gradient: gradient.name,
      outer: colour(p.outer) ? p.outer.slice() : pair.outer.slice(), inner: colour(p.inner) ? p.inner.slice() : pair.inner.slice(),
      stops: (stops(p.stops) ? p.stops : gradient.stops).map(stop => stop.slice()) };
  }
  function pickPair(state, pair) { return { ...state, pair: pair.name, outer: pair.outer.slice(), inner: pair.inner.slice() }; }
  function pickGradient(state, gradient) { return { ...state, gradient: gradient.name, stops: gradient.stops.map(stop => stop.slice()) }; }
  function affectsMode(mode, family) { return (mode.startsWith('gradient-') ? 'gradient' : 'pair') === family; }
  function syncState(state, params, data) {
    if (!state) return normalize(params, data);
    const p = params || {};
    if (!data.groups.some(group => group.tiles.some(tile => tile.mode === p.mode))) return state;
    const patch = { mode: p.mode };
    if (affectsMode(p.mode, 'gradient')) {
      if (data.gradients.some(g => g.name === p.gradient)) patch.gradient = p.gradient;
      if (stops(p.stops)) patch.stops = p.stops;
    } else {
      if (data.pairs.some(pair => pair.name === p.pair)) patch.pair = p.pair;
      if (colour(p.outer)) patch.outer = p.outer;
      if (colour(p.inner)) patch.inner = p.inner;
    }
    return normalize({ ...state, ...patch }, data);
  }
  function hsbCss([hue, sat], brightness = 100) {
    const v = brightness / 100, s = sat / 100, l = v * (1 - s / 2);
    const sl = l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l);
    return `hsl(${hue} ${Math.round(sl * 100)}% ${Math.round(l * 100)}%)`;
  }
  function pairCss(pair) { return `radial-gradient(circle, ${hsbCss(pair.inner)} 0%, ${hsbCss(pair.inner, 60)} 38%, ${hsbCss(pair.outer)} 70%)`; }
  function gradientCss(g) { return `conic-gradient(from 0deg, ${[...g.stops, g.stops[0]].map((s, i) => `${hsbCss(s)} ${Math.round(i / g.stops.length * 100)}%`).join(', ')})`; }
  const api = { catalog, normalize, pickPair, pickGradient, affectsMode, syncState, hsbCss, pairCss, gradientCss };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GraceModel = api;
})(typeof window === 'undefined' ? globalThis : window);
