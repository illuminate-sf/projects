// Five Frames view model: catalog validation, panel state, paint and brush helpers, shared by both views and the tests.
(function (root) {
  'use strict';
  const colour = v => Array.isArray(v) && v.length === 2 && Number.isFinite(v[0]) && v[0] >= 0 && v[0] <= 360 && Number.isFinite(v[1]) && v[1] >= 0 && v[1] <= 100;
  const number = (v, min, max, fallback) => Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
  const ECHO_MS = 800;
  const MAX_STOPS = 12;

  function unique(list, key, what, valid) {
    if (!Array.isArray(list) || !list.length) throw new Error('Missing Five Frames ' + what);
    const seen = new Set();
    for (const item of list) {
      if (!item || typeof item[key] !== 'string' || seen.has(item[key]) || !valid(item)) throw new Error('Invalid or duplicate Five Frames ' + what);
      seen.add(item[key]);
    }
    return seen;
  }

  // raw: { groups } from catalog.json plus gradients.json, colors.json, layouts.json and spins.json.
  function catalog(raw) {
    if (!raw || !Array.isArray(raw.groups) || !raw.groups.length) throw new Error('Missing Five Frames animations');
    const modes = new Set(), groups = new Set();
    for (const group of raw.groups) {
      if (!group || typeof group.id !== 'string' || groups.has(group.id) || typeof group.label !== 'string' || !Array.isArray(group.tiles) || !group.tiles.length) throw new Error('Invalid Five Frames group');
      groups.add(group.id);
      for (const tile of group.tiles) {
        if (!tile || typeof tile.mode !== 'string' || modes.has(tile.mode) || typeof tile.name !== 'string' || typeof tile.about !== 'string') throw new Error('Invalid or duplicate Five Frames animation');
        modes.add(tile.mode);
      }
    }
    const gradients = unique(raw.gradients, 'name', 'gradient', g => Array.isArray(g.stops) && g.stops.length && g.stops.length <= MAX_STOPS && g.stops.every(colour));
    const colors = unique(raw.colors, 'label', 'colour', c => colour([c.h, c.s]));
    for (const name of colors) if (gradients.has(name)) throw new Error('Five Frames colour and gradient share the name ' + name);
    unique(raw.layouts, 'key', 'colour layout', l => typeof l.name === 'string' && typeof l.hint === 'string');
    if (!Array.isArray(raw.spins) || !raw.spins.length || !raw.spins.every(s => s && Number.isFinite(s.key) && s.key >= 0 && s.key <= 4 && typeof s.name === 'string')) throw new Error('Invalid Five Frames colour speeds');
    return raw;
  }

  const modes = data => data.groups.flatMap(group => group.tiles.map(tile => tile.mode));
  const featuredGroup = data => data.groups.find(group => group.featured === true);
  // Every gradient plus every single colour as a one-stop gradient, all selectable by name.
  const palettes = data => data.gradients.map(g => ({ name: g.name, stops: g.stops })).concat(data.colors.map(c => ({ name: c.label, stops: [[c.h, c.s]] })));
  const findPalette = (data, name) => palettes(data).find(p => p.name === name);
  const programModes = data => modes(data).filter(mode => mode !== 'program' && mode !== 'solid');

  function defaults(data) {
    return {
      anim: modes(data)[0], palette: data.gradients[0].name, colors: data.gradients[0].stops.map(c => c.slice()),
      layout: data.layouts[0].key, spin: 1, paint: [], level: 100, glow: 40, tempo: 120, trail: 0.5,
      axis: 'frames', reverse: false, program: programModes(data), hold: 16
    };
  }

  // Paint is a flat [hue, sat, ...] list per cannon; a negative hue leaves that cannon on the gradient.
  function normalizePaint(raw, count) {
    if (!Array.isArray(raw) || !raw.length) return [];
    const out = [];
    for (let i = 0; i < count; i++) {
      const h = raw[i * 2], s = raw[i * 2 + 1];
      if (Number.isFinite(h) && h >= 0) out.push(Math.min(360, h), number(s, 0, 100, 100)); else out.push(-1, 0);
    }
    return out.some((v, i) => i % 2 === 0 && v >= 0) ? out : [];
  }

  // Merge incoming params over defaults, keeping only values the pattern understands.
  function normalize(raw, data, count) {
    const base = defaults(data), p = raw && typeof raw === 'object' ? raw : {}, known = new Set(modes(data));
    const palette = findPalette(data, p.palette);
    const colors = Array.isArray(p.colors) && p.colors.length && p.colors.length <= MAX_STOPS && p.colors.every(colour) ? p.colors.map(c => c.slice()) : palette ? palette.stops.map(c => c.slice()) : base.colors;
    const program = Array.isArray(p.program) ? p.program.filter(mode => known.has(mode) && mode !== 'program') : [];
    return {
      anim: known.has(p.anim) ? p.anim : base.anim,
      palette: palette ? palette.name : typeof p.palette === 'string' ? p.palette : base.palette,
      colors, layout: data.layouts.some(l => l.key === p.layout) ? p.layout : base.layout,
      spin: number(p.spin, 0, 4, base.spin), paint: normalizePaint(p.paint, count),
      level: number(p.level, 0, 100, base.level), glow: number(p.glow, 0, 80, base.glow), tempo: number(p.tempo, 30, 240, base.tempo), trail: number(p.trail, 0, 1, base.trail),
      axis: p.axis === 'tiers' ? 'tiers' : 'frames', reverse: p.reverse === true,
      program: program.length ? program : base.program, hold: number(p.hold, 4, 64, base.hold)
    };
  }

  const pickAnim = (state, anim) => ({ ...state, anim });
  // A new gradient or colour replaces any painted cannons, like GracePaint.
  const pickPalette = (state, palette) => ({ ...state, palette: palette.name, colors: palette.stops.map(c => c.slice()), paint: [] });
  const pickLayout = (state, layout) => ({ ...state, layout });
  const pickSpin = (state, spin) => ({ ...state, spin });

  const hasPaint = state => state.paint.some((v, i) => i % 2 === 0 && v >= 0);
  const paintedAt = (state, i) => state.paint[i * 2] >= 0 ? [state.paint[i * 2], state.paint[i * 2 + 1]] : null;
  function paintCannon(state, i, h, s, count) {
    if (!Number.isInteger(i) || i < 0 || i >= count) return state;
    const paint = state.paint.length ? state.paint.slice() : Array.from({ length: count * 2 }, (_, k) => k % 2 ? 0 : -1);
    paint[i * 2] = number(h, 0, 360, 0); paint[i * 2 + 1] = number(s, 0, 100, 100);
    return { ...state, paint };
  }
  const fillPaint = (state, h, s, count) => ({ ...state, paint: Array.from({ length: count }, () => [number(h, 0, 360, 0), number(s, 0, 100, 100)]).flat() });
  const clearPaint = state => ({ ...state, paint: [] });

  // Looks recall only params this panel wrote: an animation name and gradient stops at minimum.
  function fromLook(raw, data, count) {
    if (!raw || typeof raw !== 'object' || typeof raw.anim !== 'string' || !Array.isArray(raw.colors)) return null;
    return normalize(raw, data, count);
  }

  // Host state echoes lag local edits; ignore params that arrive right after the user changed something.
  function receive(state, incoming, data, count, lastLocal, now) {
    if (state && now - lastLocal < ECHO_MS) return state;
    return normalize(incoming, data, count);
  }

  function hsbCss([hue, sat], brightness = 100) {
    const v = brightness / 100, s = sat / 100, l = v * (1 - s / 2);
    const sl = l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l);
    return `hsl(${hue} ${Math.round(sl * 100)}% ${Math.round(l * 100)}%)`;
  }
  const paletteCss = palette => palette.stops.length === 1 ? hsbCss(palette.stops[0]) :
    `linear-gradient(90deg, ${palette.stops.map((c, i) => `${hsbCss(c)} ${Math.round(i / (palette.stops.length - 1) * 100)}%`).join(', ')})`;

  // Colour wheel: angle is hue, distance from the centre is saturation.
  function wheelPick(x, y, size) {
    const r = size / 2, dx = x - r, dy = y - r;
    return { h: Math.round((Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360), s: Math.round(Math.min(1, Math.hypot(dx, dy) / r) * 100) };
  }

  const api = {
    ECHO_MS, catalog, modes, featuredGroup, palettes, findPalette, programModes, defaults, normalize, normalizePaint,
    pickAnim, pickPalette, pickLayout, pickSpin, hasPaint, paintedAt, paintCannon, fillPaint, clearPaint, fromLook,
    receive, hsbCss, paletteCss, wheelPick
  };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.FiveFramesModel = api;
})(typeof self !== 'undefined' ? self : this);
