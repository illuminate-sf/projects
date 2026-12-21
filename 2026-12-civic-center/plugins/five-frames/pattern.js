(function () {
// Five Frames: animations built on the installation's groups. Frames are the
// layout's rows (five rows of six cannons, F1 on top); tiers are its columns
// (one cannon from each frame). Every animation is a function of a group g in
// 0..G-1 and a position k in 0..K-1 inside that group, so each one can run
// across frames or across tiers. Colour comes from a gradient laid over the
// physical field by a colour layout, and painted cannons keep their own colour.
var COL = [], ROW = [], NC = 1, NR = 1, N = 0;
var TAU = Math.PI * 2;
// One lap of a moving colour layout takes LAP seconds at colour speed 1.
var LAP = 24;
// Lasers read as dead well above 0%, so any lit cannon starts at the glow
// floor; values below CUT are a finished fade and go fully dark.
var CUT = 0.03;
function glowCurve(v, floor) { return v <= CUT ? 0 : floor + (1 - floor) * v; }

function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function mod(a, n) { return ((a % n) + n) % n; }
function fract(v) { return v - Math.floor(v); }
function hash(a, b) { var h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); }
function bump(x, at, width) { var d = (x - at) / width; return d <= -1 || d >= 1 ? 0 : 0.5 + 0.5 * Math.cos(d * Math.PI); }
function smooth(e0, e1, x) { var t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
// Brightness d steps behind a moving head; trail stretches the fade.
function tail(d, length) { return d < 1 ? 1 : length > 0 ? Math.max(0, 1 - (d - 1) / length) : 0; }

function geometry(ctx) {
  N = ctx.count | 0; NC = Math.max(1, ctx.cols | 0); NR = Math.max(1, ctx.rows | 0);
  COL = []; ROW = [];
  for (var i = 0; i < N; i++) {
    var xy = ctx.xy ? ctx.xy(i) : null, c = xy ? Math.round(num(xy[0], -1)) : -1, r = xy ? Math.round(num(xy[1], -1)) : -1;
    if (c < 0 || c >= NC || r < 0 || r >= NR) {
      var uv = ctx.uv ? ctx.uv(i) : [0, 0];
      c = Math.round(clamp(num(uv[0], 0), 0, 1) * (NC - 1)); r = Math.round(clamp(num(uv[1], 0), 0, 1) * (NR - 1));
    }
    COL.push(c); ROW.push(r);
  }
}

// Orders of the G×K field, cached per shape: a spiral from the outer edge in,
// and a fixed scatter for cannons joining one at a time.
var ORDERS = {};
function orders(G, K) {
  var key = G + 'x' + K;
  if (ORDERS[key]) return ORDERS[key];
  var spiral = [], top = 0, bottom = G - 1, left = 0, right = K - 1, n = 0, i;
  for (i = 0; i < G * K; i++) spiral.push(0);
  while (top <= bottom && left <= right) {
    for (i = left; i <= right; i++) spiral[top * K + i] = n++;
    for (i = top + 1; i <= bottom; i++) spiral[i * K + right] = n++;
    if (top < bottom) for (i = right - 1; i >= left; i--) spiral[bottom * K + i] = n++;
    if (left < right) for (i = bottom - 1; i > top; i--) spiral[i * K + left] = n++;
    top++; bottom--; left++; right--;
  }
  var cells = [];
  for (i = 0; i < G * K; i++) cells.push(i);
  cells.sort(function (a, b) { return hash(a, 17) - hash(b, 17); });
  var scatter = [];
  for (i = 0; i < cells.length; i++) scatter[cells[i]] = i;
  return (ORDERS[key] = { spiral: spiral, scatter: scatter });
}
// Fills cells in order, holds, then empties them in reverse: wind and unwind.
// Two cells a beat, or one whole cycle per Show Program slot of `beats`.
function wind(index, total, s, beats) {
  var cycle = 2 * total + 4, p = mod(Math.floor(s * (beats ? cycle / beats : 2)), cycle);
  return p < total ? (index <= p ? 1 : 0) : p < total + 2 ? 1 : p < 2 * total + 2 ? (index < 2 * total + 1 - p ? 1 : 0) : 0;
}

// Each mode maps (group, position, groups, positions, step clock, trail) to 0..1.
var MODES = {
  solid: function () { return 1; },
  // Across the groups
  step: function (g, k, G, K, s) { return g === mod(Math.floor(s), G) ? 1 : 0; },
  bounce: function (g, k, G, K, s) {
    if (G < 2) return 1;
    var p = mod(Math.floor(s), 2 * (G - 1)), at = p < G ? p : 2 * (G - 1) - p;
    return g === at ? 1 : 0;
  },
  comet: function (g, k, G, K, s, tr) { var d = mod(s - g, G); return Math.max(0, 1 - d / (1 + tr * 3)); },
  build: function (g, k, G, K, s) { var p = mod(Math.floor(s), 2 * G); return (p < G ? g <= p : g > p - G) ? 1 : 0; },
  bloom: function (g, k, G, K, s) {
    var c = (G - 1) / 2, rings = Math.floor(c) + 1, p = mod(Math.floor(s), 2 * rings);
    var open = p < rings ? p : 2 * rings - 1 - p;
    return Math.floor(Math.abs(g - c)) <= open ? 1 : 0;
  },
  alternate: function (g, k, G, K, s) { return (g + Math.floor(s)) % 2 === 0 ? 1 : 0; },
  rollcall: function (g, k, G, K, s) { return g === mod(Math.floor(s / 2), G) ? 1 : 0.15; },
  // Inside the groups
  cascade: function (g, k, G, K, s, tr) {
    var d = mod(s - g * 0.6, K + 2) - k;
    return d < 0 ? 0 : tail(d, 1 + tr * 3);
  },
  rise: function (g, k, G, K, s) {
    var p = mod(Math.floor(s), 2 * K), up = K - 1 - k;
    return (p < K ? up <= p : up > p - K) ? 1 : 0;
  },
  relay: function (g, k, G, K, s, tr) {
    var total = G * K, order = g * K + (g % 2 ? K - 1 - k : k);
    return tail(mod(s * 2 - order, total), 2 + tr * 8);
  },
  staircase: function (g, k, G, K, s, tr) { return tail(mod(s - g - (K - 1 - k), G + K - 1), 1 + tr * 3); },
  // All together
  heartbeat: function (g, k, G, K, s) {
    var x = mod(s - g * 0.06, 2);
    return Math.max(0.12, Math.min(1, bump(x, 0.2, 0.25) + 0.7 * bump(x, 0.65, 0.25)));
  },
  sparkle: function (g, k, G, K, s) {
    var slot = Math.floor(s * 2), seed = g * 31 + k * 7;
    return hash(seed, slot) > 0.7 ? 1 - fract(s * 2) : 0;
  },
  unity: function (g, k, G, K, s) { return 0.85 + 0.15 * Math.sin(s * 0.8 + g * 0.5); },
  // The whole field
  spiral: function (g, k, G, K, s, tr, beats) { return wind(orders(G, K).spiral[g * K + k], G * K, s, beats); },
  ripple: function (g, k, G, K, s, tr) {
    var d = Math.sqrt(Math.pow(g - (G - 1) / 2, 2) + Math.pow(k - (K - 1) / 2, 2));
    var reach = Math.sqrt(Math.pow((G - 1) / 2, 2) + Math.pow((K - 1) / 2, 2)) + 1.5;
    return tail(mod(s - d, reach), 0.5 + tr * 2);
  },
  crossing: function (g, k, G, K, s, tr) {
    var span = G + K - 1, length = 1 + tr * 3;
    return Math.max(tail(mod(s - g - k, span), length), tail(mod(s - g - (K - 1 - k), span), length));
  },
  checker: function (g, k, G, K, s) { return (g + k + Math.floor(s)) % 2 === 0 ? 1 : 0; },
  join: function (g, k, G, K, s, tr, beats) { return wind(orders(G, K).scatter[g * K + k], G * K, s, beats); },
  // Colour in motion: every cannon stays bright while the gradient moves (see HUES).
  wash: function () { return 1; },
  chase: function () { return 1; },
  pinwheel: function () { return 1; },
  kaleido: function () { return 1; },
  breathe: function (g, k, G, K, s) { return 0.8 + 0.2 * Math.cos(s * TAU / 8); },
  confetti: function (g, k, G, K, s) { return 0.85 + 0.15 * hash(g * 13 + k, Math.floor(s * 2)); }
};
// Colour modes place each cannon on the gradient (0..1, wrapping) instead of the colour layout.
var HUES = {
  wash: function (g, k, G, K, s) { return g / G - s / 16; },
  chase: function (g, k, G, K, s) { return k / K - s / 12; },
  pinwheel: function (g, k, G, K, s) { return Math.atan2(g - (G - 1) / 2, k - (K - 1) / 2) / TAU - s / 16; },
  kaleido: function (g, k, G, K, s) { return Math.abs(g - (G - 1) / 2) / G + Math.abs(k - (K - 1) / 2) / K - s / 12; },
  breathe: function (g, k, G, K, s) { return s / 24; },
  confetti: function (g, k, G, K, s) { return hash(g * 7 + k * 3, Math.floor(s)); }
};
var ORDER = ['step', 'bounce', 'comet', 'build', 'bloom', 'alternate', 'rollcall', 'cascade', 'rise', 'relay', 'staircase', 'spiral', 'ripple', 'crossing', 'checker', 'join', 'wash', 'chase', 'pinwheel', 'kaleido', 'breathe', 'confetti', 'heartbeat', 'sparkle', 'unity'];

// Gradient colour at x: open runs first stop to last, loop wraps back round.
function open(stops, x) {
  var n = stops.length;
  if (n < 2) return stops[0];
  var y = clamp(x, 0, 1) * (n - 1), k = Math.min(n - 2, Math.floor(y)), t = y - k;
  return [mixHue(stops[k][0], stops[k + 1][0], t), stops[k][1] + (stops[k + 1][1] - stops[k][1]) * t];
}
function loop(stops, x) {
  var n = stops.length, y = fract(x) * n, k = Math.floor(y) % n, t = y - Math.floor(y), a = stops[k], b = stops[(k + 1) % n];
  return [mixHue(a[0], b[0], t), a[1] + (b[1] - a[1]) * t];
}
function span(v, n) { return n > 1 ? v / (n - 1) : 0; }
// Each colour layout maps a physical frame f, position q and lap phase u to a gradient colour.
var LAYOUTS = {
  frame: function (c, f) { return open(c, span(f, NR)); },
  along: function (c, f, q) { return open(c, span(q, NC)); },
  diagonal: function (c, f, q) { return open(c, (span(f, NR) + span(q, NC)) / 2); },
  centre: function (c, f, q) {
    var dy = f - (NR - 1) / 2, dx = q - (NC - 1) / 2, far = Math.sqrt(Math.pow((NR - 1) / 2, 2) + Math.pow((NC - 1) / 2, 2)) || 1;
    return open(c, Math.sqrt(dx * dx + dy * dy) / far);
  },
  flow: function (c, f, q, u) { return loop(c, f / NR - u); },
  drift: function (c, f, q, u) { return loop(c, q / NC - u); },
  swirl: function (c, f, q, u) { return loop(c, Math.atan2(f - (NR - 1) / 2, q - (NC - 1) / 2) / TAU - u); },
  tide: function (c, f, q, u) { return loop(c, u); }
};
function layout(name) { return typeof name === 'string' && Object.prototype.hasOwnProperty.call(LAYOUTS, name) ? LAYOUTS[name] : LAYOUTS.frame; }

// Many → One: frames start in their own colours, gather into one, then part.
function unityMix(s) { var x = mod(s, 16); return x < 4 ? 0 : x < 8 ? smooth(4, 8, x) : x < 12 ? 1 : 1 - smooth(12, 16, x); }

function colours(v) {
  if (!Array.isArray(v) || !v.length) return [[0, 0]];
  var out = [];
  for (var i = 0; i < v.length && i < 12; i++) {
    var c = v[i];
    if (Array.isArray(c)) out.push([mod(num(c[0], 0), 360), clamp(num(c[1], 0), 0, 100)]);
  }
  return out.length ? out : [[0, 0]];
}
function mixHue(a, b, t) { var d = mod(b - a + 180, 360) - 180; return mod(a + d * t, 360); }
// Blend two [hue, sat] colours on the colour wheel, so opposite hues pass through white instead of snapping.
function mixColour(a, b, t) {
  if (t <= 0) return a;
  if (t >= 1) return b;
  var ra = a[0] * TAU / 360, rb = b[0] * TAU / 360;
  var x = a[1] * Math.cos(ra) * (1 - t) + b[1] * Math.cos(rb) * t, y = a[1] * Math.sin(ra) * (1 - t) + b[1] * Math.sin(rb) * t;
  var sat = Math.sqrt(x * x + y * y);
  return sat < 1e-6 ? [mixHue(a[0], b[0], t), 0] : [mod(Math.atan2(y, x) * 360 / TAU, 360), sat];
}
function pick(name) { return typeof name === 'string' && Object.prototype.hasOwnProperty.call(MODES, name) ? name : null; }
// One cannon's colour and raw 0..1 brightness (before the glow curve) under a mode at step clock s.
function shade(mode, s, g, k, G, K, trail, beats, cols, base, painted) {
  var b = clamp(num(MODES[mode](g, k, G, K, s, trail, beats), 0), 0, 1), own = base;
  if (!painted) {
    if (HUES[mode]) own = loop(cols, num(HUES[mode](g, k, G, K, s), 0));
    else if (mode === 'unity') {
      var mix = unityMix(s), shared = cols[0];
      if (mix > 0) own = [mixHue(own[0], shared[0], mix), own[1] + (shared[1] - own[1]) * mix];
    }
  }
  return [own[0], own[1], b];
}
function sequence(list) {
  var out = [];
  if (Array.isArray(list)) for (var i = 0; i < list.length; i++) if (pick(list[i])) out.push(list[i]);
  return out.length ? out : ORDER;
}

return {
  init: function (ctx) { geometry(ctx); },
  render: function (ctx) {
    if ((ctx.count | 0) !== N || COL.length !== N) geometry(ctx);
    var p = ctx.p || {}, s = num(ctx.t, 0) * clamp(num(p.tempo, 120), 10, 600) / 60;
    var cols = colours(p.colors), lay = layout(p.layout), paint = Array.isArray(p.paint) ? p.paint : null;
    var u = num(ctx.t, 0) * clamp(num(p.spin, 1), 0, 4) / LAP;
    var level = clamp(num(p.level, 100), 0, 100), trail = clamp(num(p.trail, 0.5), 0, 1);
    var tiers = p.axis === 'tiers', reverse = p.reverse === true;
    var G = tiers ? NC : NR, K = tiers ? NR : NC;
    var floor = clamp(num(p.glow, 40), 0, 80) / 100;
    var mode = p.anim === 'program' ? 'program' : pick(p.anim) || 'step', beats = 0, prev = null, ps = 0, w = 1;
    if (mode === 'program') {
      // Each slot crossfades from the last moment of the previous animation instead of dipping to black.
      var list = sequence(p.program), hold = clamp(num(p.hold, 16), 2, 256), at = s / hold, slot = Math.floor(at);
      var x = fract(at) * hold, fade = Math.min(2, hold / 4);
      mode = list[mod(slot, list.length)];
      if (x < fade) { prev = list[mod(slot - 1, list.length)]; ps = hold - 1e-3; w = smooth(0, fade, x); }
      s = x; beats = hold;
    }
    for (var i = 0; i < N; i++) {
      var f = ROW[i], q = COL[i];
      var g = tiers ? q : f, k = tiers ? f : q;
      if (reverse) g = G - 1 - g;
      var ph = paint ? paint[i * 2] : -1, painted = typeof ph === 'number' && ph >= 0 && isFinite(ph);
      var base = painted ? [mod(ph, 360), clamp(num(paint[i * 2 + 1], 100), 0, 100)] : lay(cols, f, q, u);
      var a = shade(mode, s, g, k, G, K, trail, beats, cols, base, painted);
      if (prev && w < 1) {
        var z = shade(prev, ps, g, k, G, K, trail, beats, cols, base, painted), c = mixColour(z, a, w);
        a = [c[0], c[1], z[2] + (a[2] - z[2]) * w];
      }
      ctx.set(i, a[0], a[1], glowCurve(a[2], floor) * level);
    }
  },
  meta: {
    name: 'Five Frames',
    modes: ['solid'].concat(ORDER, ['program']),
    layouts: Object.keys(LAYOUTS),
    params: {
      anim: { default: 'step' },
      colors: { default: [[205, 85], [0, 0], [205, 85], [0, 0], [205, 85]] },
      layout: { default: 'frame' },
      spin: { default: 1, min: 0, max: 4 },
      paint: { default: [] },
      level: { default: 100, min: 0, max: 100 },
      glow: { default: 40, min: 0, max: 80 },
      tempo: { default: 120, min: 30, max: 240 },
      trail: { default: 0.5, min: 0, max: 1 },
      axis: { default: 'frames' },
      reverse: { default: false },
      program: { default: ORDER.slice() },
      hold: { default: 16, min: 4, max: 64 }
    }
  }
};
})()
