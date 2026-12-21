(function(){
var X = [], RANK = [], PROJ = [], P = [], M = [], K = [], EMPTY = [];
var N = 0, KMAX = 0;
var TAU = Math.PI * 2;
var LAP = 60;
var CYCLE = 36;
function init(ctx) {
  N = ctx.count;
  KMAX = Math.floor((N - 1) / 2);
  var xs = [], order = [];
  for (var i = 0; i < N; i++) { xs[i] = ctx.uv(i)[0]; order[i] = i; }
  var lo = N ? Math.min.apply(null, xs) : 0;
  var hi = N ? Math.max.apply(null, xs) : 0;
  order.sort(function(a, b) { return xs[a] - xs[b] || a - b; });
  for (var r = 0; r < N; r++) RANK[order[r]] = r;
  for (var q = 0; q < N; q++) {
    X[q] = hi > lo ? +((xs[q] - lo) / (hi - lo)).toFixed(4) : 0.5;
    PROJ[q] = ctx.kind(q) === 'projector' ? 1 : 0;
    P[q] = RANK[q] / N;
    M[q] = Math.abs(X[q] - 0.5) * 2;
    K[q] = Math.min(RANK[q], N - 1 - RANK[q]);
    EMPTY[q * 2] = -1;
    EMPTY[q * 2 + 1] = 0;
  }
}
function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
function ss(x) { x = clamp01(x); return x * x * (3 - 2 * x); }
function rise(x, a, w) { return ss((x - a) / w); }
function fract(v) { return v - Math.floor(v); }
function gap(a, b) { var d = Math.abs(a - b); return d > 0.5 ? 1 - d : d; }
function lerpHue(a, b, t) {
  var d = b - a;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return ((a + d * t) % 360 + 360) % 360;
}
function grad(stops, u) {
  var n = stops.length;
  if (!n) return [0, 0];
  var x = fract(u) * n;
  var k = Math.floor(x);
  var t = x - k;
  var a = stops[k % n];
  var b = stops[(k + 1) % n];
  return [lerpHue(a[0], b[0], t), a[1] + (b[1] - a[1]) * t];
}
// Same rule as GracePaint: a fixture that should read as "on" never sits below
// PRESENT, because a dim laser looks off. Levels are PRESENT..1 or 0.
var PRESENT = 0.8;
function lit(v) { return PRESENT + (1 - PRESENT) * clamp01(v); }
function dip(v) { v = clamp01(v); return 1 - 0.8 * v * v * v * v; }
function crisp(v) { return ss((v - 0.3) / 0.4); }

// Colour: where on the gradient loop (0..1, wraps) fixture i sits at time t.
var FLOWS = {
  scroll: function(i, t, span) { return X[i] * span - t / LAP; },
  mirror: function(i, t, span) { return M[i] * span * 0.5 - t / LAP; },
  counter: function(i, t, span) { return X[i] * span + (PROJ[i] ? 1 : -1) * t / LAP; },
  weave: function(i, t, span) { return X[i] * span * 0.5 + PROJ[i] * 0.5 - t / LAP; },
  duo: function(i, t) { return PROJ[i] * 0.5 + t / (LAP * 1.5); },
  tide: function(i, t) { return t / (LAP * 1.5) - X[i] * 0.12; },
  pendulum: function(i, t, span) { return X[i] * span + 0.25 * Math.sin(t / LAP * TAU); },
  still: function(i, t, span) { return X[i] * span; }
};

// Brightness: 0..1 for fixture i at time t.
var ANIMS = {
  solid: function() { return 1; },
  shimmer: function(i, t) { return lit(0.5 + 0.5 * Math.sin((P[i] * 2 - t / 6) * TAU)); },
  breathe: function(i, t) { return dip(0.5 + 0.5 * Math.sin(t * TAU / 9)); },
  duoBreathe: function(i, t) { return dip(0.5 + 0.5 * Math.sin(t * TAU / 11 + PROJ[i] * Math.PI)); },
  trade: function(i, t) { var s = 0.5 + 0.5 * Math.sin(t * TAU / 14); return crisp(PROJ[i] ? 1 - s : s); },
  pairs: function(i, t) {
    var s = 0.5 + 0.5 * Math.sin(t * TAU / 10);
    return crisp(Math.floor(RANK[i] / 2) % 2 ? 1 - s : s);
  },
  sweep: function(i, t) { return ss(1.15 - fract(fract(t / 12) - P[i]) * 2.3); },
  counter: function(i, t) { return ss(1 - gap(P[i], fract((PROJ[i] ? -1 : 1) * t / 12)) * 4); },
  bounce: function(i, t) { return ss(1 - Math.abs(X[i] - (0.5 + 0.45 * Math.sin(t * TAU / 12))) * 3.2); },
  bloom: function(i, t) { var d = fract(t / 8) - M[i] * 0.7; return ss(1 - Math.abs(fract(d + 0.5) - 0.5) * 2.5); },
  gather: function(i, t) { var d = fract(t / 8) + M[i] * 0.7; return ss(1 - Math.abs(fract(d + 0.5) - 0.5) * 2.5); },
  beacon: function(i, t) {
    var x = fract(t / 10);
    if (K[i] >= KMAX - 1) return lit(0.5 + 0.5 * Math.cos(x * TAU));
    var d = Math.abs(fract(x - (0.15 + M[i] * 0.5) + 0.5) - 0.5);
    return ss(1 - d * 2.5);
  },
  bands: function(i, t) { return crisp(0.5 + 0.5 * Math.cos((P[i] * 3 - t / 13) * TAU)); },
  curtain: function(i, t) {
    if (K[i] === KMAX || KMAX < 1) return 1;
    var x = fract(t / CYCLE);
    var w = 0.45 / KMAX;
    return clamp01(1 - rise(x, K[i] * w, w) + rise(x, 0.5 + (KMAX - 1 - K[i]) * w, w));
  },
  zipper: function(i, t) {
    if (RANK[i] === N - 1) return 1;
    var x = fract(t / CYCLE);
    var w = 0.45 / N;
    return clamp01(1 - rise(x, RANK[i] * w, w) + rise(x, 0.5 + RANK[i] * w, w));
  },
  rainfall: function(i, t) {
    if (K[i] === KMAX) return 1;
    var x = fract(t / CYCLE);
    var order = fract(RANK[i] * 0.618);
    return clamp01(1 - rise(x, order * 0.42, 0.08) + rise(x, 0.5 + order * 0.42, 0.08));
  },
  twinkle: function(i, t) {
    var g = Math.sin(t * 0.9 + RANK[i] * 2.399) * 0.6 + Math.sin(t * 0.55 + RANK[i] * 5.1) * 0.4;
    return dip(0.5 + 0.5 * g);
  }
};

return {
  init: init,
  render: function(ctx) {
    var p = ctx.p || {};
    var paint = p.paint || EMPTY;
    var stops = p.stops || [[220, 90]];
    var flow = FLOWS[p.flow] || FLOWS.scroll;
    var anim = ANIMS[p.anim] || ANIMS.solid;
    var span = p.span === undefined ? 1 : p.span;
    var spin = p.spin === undefined ? 1 : p.spin;
    var level = p.level === undefined ? 100 : p.level;
    var cannon = p.cannon === undefined ? 100 : p.cannon;
    var projector = p.projector === undefined ? 100 : p.projector;
    var who = p.who || 'both';
    var hueShift = p.hueShift || 0;
    var t = ctx.t;
    for (var i = 0; i < N && i < ctx.count; i++) {
      var h = paint[i * 2];
      var c = (h === undefined || h < 0) ? grad(stops, flow(i, t * spin, span)) : [h, paint[i * 2 + 1]];
      var moves = who === 'both' || (who === 'projector') === (PROJ[i] === 1);
      var a = moves ? clamp01(anim(i, t)) : 1;
      var b = a * level * (PROJ[i] ? projector : cannon) / 100;
      ctx.set(i, ((c[0] + hueShift) % 360 + 360) % 360, c[1], b < 0 ? 0 : (b > 100 ? 100 : b));
    }
  },
  meta: { name: 'palace' }
};
})()
