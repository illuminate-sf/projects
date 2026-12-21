(function(){
var RING_SPLIT = 0.8;
var CENTRE_MAX = 0.45;
var TAU = Math.PI * 2;
// One lap of the gradient at 1x takes LAP seconds; one full cycle of a
// choreography takes CYCLE seconds.
var LAP = 60;
var CYCLE = 36;

function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
function ss(x) { x = clamp01(x); return x * x * (3 - 2 * x); }
// Ease 0..1 over [a, a + w] of a 0..1 phase.
function rise(x, a, w) { return ss((x - a) / w); }
function fract(v) { return v - Math.floor(v); }
function lerpHue(a, b, t) {
  var d = b - a;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return ((a + d * t) % 360 + 360) % 360;
}
function ring(ctx, i) {
  var r = ctx.polar(i)[0];
  if (r <= CENTRE_MAX) return -1;
  return r >= RING_SPLIT ? 1 : 0;
}
function rad(ctx, i) { return ctx.polar(i)[0]; }
// 0..1 position around the ring, clockwise from 12 o'clock.
function pos(ctx, i) {
  var ang = ctx.polar(i)[1] + Math.PI / 2;
  return fract(ang / TAU);
}
function gap(a, b) {
  var d = Math.abs(a - b);
  return d > 0.5 ? 1 - d : d;
}
var geomCount = -1;
var slots = [];
var counts = [];
function geometry(ctx) {
  if (geomCount === ctx.count) return;
  geomCount = ctx.count;
  slots = [];
  counts = [];
  var n = [0, 0, 0];
  for (var i = 0; i < ctx.count; i++) n[ring(ctx, i) + 1]++;
  for (var k = 0; k < ctx.count; k++) {
    var c = n[ring(ctx, k) + 1] || 1;
    counts[k] = c;
    slots[k] = Math.floor(pos(ctx, k) * c + 1e-6) % c;
  }
}
// Colour at 0..1 around the loop, the last stop blending back into the first.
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

var FLOWS = {
  wheel: function(ctx, i, t) { return pos(ctx, i) - t / LAP; },
  counter: function(ctx, i, t) { return pos(ctx, i) + (rad(ctx, i) >= RING_SPLIT ? -1 : 1) * t / LAP; },
  sweep: function(ctx, i, t) {
    var p = ctx.polar(i);
    return (p[0] * Math.cos(p[1] - t / LAP * TAU) + 1) / 2 * 0.5;
  },
  spiral: function(ctx, i, t) { return pos(ctx, i) + (1 - rad(ctx, i)) * 0.5 - t / LAP; },
  rings: function(ctx, i, t) { return rad(ctx, i) * 0.6 + t / LAP; },
  tide: function(ctx, i, t) { return t / (LAP * 1.5) - (1 - rad(ctx, i)) * 0.12; },
  pendulum: function(ctx, i, t) { return pos(ctx, i) + 0.25 * Math.sin(t / LAP * TAU); },
  still: function(ctx, i) { return pos(ctx, i); }
};

// Whole-ring collapse: outer out, middle out, centre alone, middle back,
// outer back, all on. Six equal beats of the cycle; centre never dims.
function collapseLevel(r, x) {
  if (r === -1) return 1;
  if (r === 1) return 1 - rise(x, 0, 1 / 6) + rise(x, 4 / 6, 1 / 6);
  return 1 - rise(x, 1 / 6, 1 / 6) + rise(x, 3 / 6, 1 / 6);
}
// Pane-by-pane collapse: within a ring's beat the panes go clockwise from 12
// o'clock, each fading over the width of one pane; they come back the same way.
function collapsePanesLevel(r, x, s, n) {
  if (r === -1) return 1;
  var outAt = r === 1 ? 0 : 1 / 6;
  var inAt = r === 1 ? 4 / 6 : 3 / 6;
  var w = 1 / 6 / n;
  return 1 - rise(x, outAt + s * w, w) + rise(x, inAt + s * w, w);
}

// A pane meant to read as "on" never sits below PRESENT: on the lasers anything
// dimmer looks off once the fade/brightness is under 100. So every choreography
// is either PRESENT..1 (lit, with its motion inside that band) or 0 (dark),
// with the crossings kept short.
var PRESENT = 0.8;
function lit(v) { return PRESENT + (1 - PRESENT) * clamp01(v); }
// A deep dip that spends most of its time bright: 1 at v = 0, 0.2 at v = 1.
function dip(v) { v = clamp01(v); return 1 - 0.8 * v * v * v * v; }
// 0..1 -> mostly 0 or 1 with a short crossing around the middle.
function crisp(v) { return ss((v - 0.3) / 0.4); }

var ANIMS = {
  still: function() { return 1; },
  breathe: function(ctx, i, t) { return dip(0.5 + 0.5 * Math.sin(t * TAU / 9)); },
  ringBreathe: function(ctx, i, t) {
    var r = ring(ctx, i);
    var ph = r === 1 ? 0 : r === 0 ? TAU / 3 : 2 * TAU / 3;
    return dip(0.5 + 0.5 * Math.sin(t * TAU / 11 + ph));
  },
  collapse: function(ctx, i, t) { return collapseLevel(ring(ctx, i), fract(t / CYCLE)); },
  collapsePanes: function(ctx, i, t) {
    return collapsePanesLevel(ring(ctx, i), fract(t / CYCLE), slots[i], counts[i]);
  },
  unwind: function(ctx, i, t) {
    // One path: outer ring clockwise, then middle ring clockwise. Light drains
    // along it one pane at a time down to the centre (which stays on), then
    // refills from the outside again.
    var r = ring(ctx, i);
    if (r === -1) return 1;
    var order = r === 1 ? slots[i] : counts[i] + slots[i];
    var total = 0;
    for (var k = 0; k < ctx.count; k++) if (ring(ctx, k) !== -1) total = Math.max(total, counts[k]);
    total = total * 2;
    var x = fract(t / CYCLE);
    var w = 0.45 / total;
    var off = 1 - rise(x, order * w, w);
    var on = rise(x, 0.5 + order * w, w);
    return clamp01(off + on);
  },
  droplet: function(ctx, i, t) {
    // The centre is the source and stays on; each ring lights as the ripple
    // passes, rings overlapping so the window is never all dark.
    if (ring(ctx, i) === -1) return 1;
    var d = fract(t / 8) - (rad(ctx, i) * 0.7);
    return ss(1 - Math.abs(fract(d + 0.5) - 0.5) * 2.5);
  },
  sink: function(ctx, i, t) {
    if (ring(ctx, i) === -1) return 1;
    var d = fract(t / 8) + (rad(ctx, i) * 0.7);
    return ss(1 - Math.abs(fract(d + 0.5) - 0.5) * 2.5);
  },
  beacon: function(ctx, i, t) {
    var x = fract(t / 10);
    var r = ring(ctx, i);
    if (r === -1) return lit(0.5 + 0.5 * Math.cos(x * TAU));
    var at = r === 0 ? 0.25 : 0.5;
    var d = Math.abs(fract(x - at + 0.5) - 0.5);
    return ss(1 - d * 2.5);
  },
  swap: function(ctx, i, t) {
    var r = ring(ctx, i);
    if (r === -1) return 1;
    var s = 0.5 + 0.5 * Math.sin(t * TAU / 14);
    return crisp(r === 1 ? s : 1 - s);
  },
  chase: function(ctx, i, t) {
    if (ring(ctx, i) === -1) return 1;
    var head = fract(t / 12);
    return ss(1 - gap(pos(ctx, i), head) * 4);
  },
  counter: function(ctx, i, t) {
    var r = ring(ctx, i);
    if (r === -1) return 1;
    var head = fract((r === 1 ? 1 : -1) * t / 12);
    return ss(1 - gap(pos(ctx, i), head) * 4);
  },
  comet: function(ctx, i, t) {
    if (ring(ctx, i) === -1) return 1;
    var head = fract(t / 14);
    var behind = fract(head - pos(ctx, i));
    // Head and the first panes behind it fully lit; the tail then drops to dark
    // over the next few panes rather than lingering dim.
    return ss(1.15 - behind * 2.3);
  },
  spokes: function(ctx, i, t) {
    if (ring(ctx, i) === -1) return 1;
    var a = pos(ctx, i) - t / 40;
    return crisp(0.5 + 0.5 * Math.cos(a * TAU * 3));
  },
  sweep: function(ctx, i, t) {
    // Half the window lit, the dividing line turning; the centre sits on the
    // line so it simply stays on.
    if (ring(ctx, i) === -1) return 1;
    var p = ctx.polar(i);
    var d = p[0] * Math.cos(p[1] - t / 30 * TAU);
    return ss((d + 0.2) / 0.4);
  },
  pendulum: function(ctx, i, t) {
    // A band of light swinging left and right across the window.
    var p = ctx.polar(i);
    var x = p[0] * Math.cos(p[1]);
    var swing = Math.sin(t * TAU / 12);
    return ss(1 - Math.abs(x - 0.6 * swing) * 1.8);
  },
  twinkle: function(ctx, i, t) {
    var p = pos(ctx, i);
    var g = Math.sin(t * 0.9 + p * 13 + rad(ctx, i) * 7) * 0.6 + Math.sin(t * 0.55 + p * 29) * 0.4;
    return dip(0.5 + 0.5 * g);
  },
  vortex: function(ctx, i, t) {
    var r = ring(ctx, i);
    if (r === -1) return lit(0.5 + 0.5 * Math.sin(t * TAU / 9));
    var head = fract((r === 1 ? 1 : -1.6) * t / 16);
    return crisp(0.5 + 0.5 * Math.cos((pos(ctx, i) - head) * TAU * 2));
  },
  rainfall: function(ctx, i, t) {
    if (ring(ctx, i) === -1) return 1;
    var x = fract(t / CYCLE);
    var order = fract(slots[i] * 0.618 + rad(ctx, i) * 0.31);
    var w = 0.08;
    return 1 - rise(x, order * 0.42, w) + rise(x, 0.5 + order * 0.42, w);
  },
  halo: function(ctx, i, t) {
    // Only one ring at a time: outer, middle, centre, middle, outer …
    var x = fract(t / 20) * 4;
    var r = ring(ctx, i);
    var at = r === 1 ? 0 : r === 0 ? 1 : 2;
    var d = Math.abs(x - at);
    d = Math.min(d, Math.abs(x - (4 - at)), Math.abs(x - 4 - at));
    return ss(1.5 - d * 1.5);
  }
};

return {
  render: function(ctx) {
    geometry(ctx);
    var p = ctx.p || {};
    var paint = p.paint || [];
    var stops = p.stops || [[220, 90]];
    var anim = ANIMS[p.anim] || ANIMS.still;
    var flow = FLOWS[p.flow] || FLOWS.wheel;
    var level = p.level === undefined ? 100 : p.level;
    var spin = p.spin === undefined ? 1 : p.spin;
    // Live colour offsets (Grace Audio): hue in degrees, saturation in points.
    var hueShift = p.hueShift || 0;
    var satShift = p.satShift || 0;
    var t = ctx.t;
    var ft = t * spin;
    for (var i = 0; i < ctx.count; i++) {
      var h = paint[i * 2];
      var c = (h === undefined || h < 0) ? grad(stops, flow(ctx, i, ft)) : [h, paint[i * 2 + 1]];
      var hh = ((c[0] + hueShift) % 360 + 360) % 360;
      var s = c[1] + satShift;
      var b = clamp01(anim(ctx, i, t)) * level;
      ctx.set(i, hh, s < 0 ? 0 : (s > 100 ? 100 : s), b < 0 ? 0 : (b > 100 ? 100 : b));
    }
  },
  meta: { name: 'grace-paint' }
};
})()
