(function () {
var RINGS, POSITIONS, COUNTS, SLOTS, RADII, ANGLES;
function init(ctx) {
  RINGS = []; POSITIONS = []; COUNTS = [0, 0, 0]; SLOTS = []; RADII = []; ANGLES = [];
  for (var i = 0; i < ctx.count; i++) {
    var p = ctx.polar(i);
    RADII[i] = p[0]; ANGLES[i] = p[1];
    var r = p[0] <= 0.45 ? -1 : p[0] >= 0.8 ? 1 : 0;
    RINGS[i] = r; COUNTS[r + 1]++;
    var ang = p[1] + Math.PI / 2;
    POSITIONS[i] = ((ang / (Math.PI * 2)) % 1 + 1) % 1;
  }
  for (var i = 0; i < ctx.count; i++) {
    var n = COUNTS[RINGS[i] + 1] || 1;
    SLOTS[i] = Math.floor(POSITIONS[i] * n + 1e-6) % n;
  }
}
function colour(value) {
  return Array.isArray(value) && value.length === 2 && typeof value[0] === 'number' && isFinite(value[0]) && value[0] >= 0 && value[0] <= 360 && typeof value[1] === 'number' && isFinite(value[1]) && value[1] >= 0 && value[1] <= 100;
}
var pairRender = (function () {
var OUTER, INNER, MID_HUE;

function ring(ctx, i) {
  return RINGS[i];
}
// 0..1 position around the ring, clockwise from 12 o'clock.
function pos(ctx, i) {
  return POSITIONS[i];
}
// Shortest 0..0.5 distance between two 0..1 ring positions.
function gap(a, b) {
  var d = Math.abs(a - b);
  return d > 0.5 ? 1 - d : d;
}
// How many fixtures share this fixture's ring — a chase needs the ring's own
// count, not the whole installation's.
function ringCount(ctx, i) {
  return COUNTS[RINGS[i] + 1] || 1;
}
// Which slot of its own ring a fixture is. Floor keeps the mapping one-to-one
// for a staggered ring too; the epsilon stops a fixture sitting exactly on a
// slot edge from falling into the one below it through floating point.
function slot(ctx, i) {
  return SLOTS[i];
}
// The colour of a fixture's ring; the centre takes the average of the two.
function tone(ctx, i) {
  var r = ring(ctx, i);
  if (r === 1) return OUTER;
  if (r === 0) return INNER;
  return [MID_HUE, (OUTER[1] + INNER[1]) / 2];
}
function put(ctx, i, level) {
  var c = tone(ctx, i);
  ctx.set(i, c[0], c[1], Math.max(0, Math.min(100, level)));
}

var modes = {
"shape-two-tone": function(ctx) {
  for (var i = 0; i < ctx.count; i++) put(ctx, i, 100);
},
"shape-halo": function(ctx) {
  for (var i = 0; i < ctx.count; i++) {
    put(ctx, i, ring(ctx, i) === 1 ? 100 : 30);
  }
},
"shape-core": function(ctx) {
  for (var i = 0; i < ctx.count; i++) {
    var r = ring(ctx, i);
    put(ctx, i, r === -1 ? 100 : r === 0 ? 75 : 22);
  }
},
"shape-spokes": function(ctx) {
  for (var i = 0; i < ctx.count; i++) {
    put(ctx, i, slot(ctx, i) % 2 === 0 ? 100 : 12);
  }
},
"shape-cross": function(ctx) {
  // Four arms out of the centre. The tolerance is half a slot, so a ring that
  // is staggered off the arms lights the fixtures flanking each one instead.
  for (var i = 0; i < ctx.count; i++) {
    if (ring(ctx, i) === -1) { put(ctx, i, 100); continue; }
    var p = pos(ctx, i);
    var arm = Math.min(gap(p, 0), gap(p, 0.25), gap(p, 0.5), gap(p, 0.75));
    put(ctx, i, arm <= 0.5 / ringCount(ctx, i) + 1e-6 ? 100 : 10);
  }
},
"motion-droplet": function(ctx) {
  // A ripple leaving the centre: 1.4s per trip, each ring lit as it passes.
  var wave = (ctx.t * 0.7) % 1;
  for (var i = 0; i < ctx.count; i++) {
    var r = RADII[i];
    var d = Math.abs(r - wave);
    put(ctx, i, 100 - d * 260);
  }
},
"motion-sink": function(ctx) {
  var wave = 1 - (ctx.t * 0.7) % 1;
  for (var i = 0; i < ctx.count; i++) {
    var d = Math.abs(RADII[i] - wave);
    put(ctx, i, 100 - d * 260);
  }
},
"motion-rainfall": function(ctx) {
  // Overlapping droplets: three ripples a third of a cycle apart.
  for (var i = 0; i < ctx.count; i++) {
    var r = RADII[i];
    var level = 0;
    for (var k = 0; k < 3; k++) {
      var wave = (ctx.t * 0.5 + k / 3) % 1;
      level = Math.max(level, 100 - Math.abs(r - wave) * 300);
    }
    put(ctx, i, level);
  }
},
"motion-chase": function(ctx) {
  // Both rings chase clockwise; each ring uses its own slot count so twelve
  // and twelve stay in step and the centre holds a low glow.
  for (var i = 0; i < ctx.count; i++) {
    if (ring(ctx, i) === -1) { put(ctx, i, 18); continue; }
    var n = ringCount(ctx, i);
    var lit = Math.floor(ctx.t * 6) % n;
    put(ctx, i, slot(ctx, i) === lit ? 100 : 8);
  }
},
"motion-counter": function(ctx) {
  // The rings chase in opposite directions, crossing twice a lap.
  for (var i = 0; i < ctx.count; i++) {
    var r = ring(ctx, i);
    if (r === -1) { put(ctx, i, 18); continue; }
    var n = ringCount(ctx, i);
    var step = Math.floor(ctx.t * 6);
    var lit = r === 1 ? step % n : ((n - (step % n)) % n);
    put(ctx, i, slot(ctx, i) === lit ? 100 : 8);
  }
},
"motion-comet": function(ctx) {
  // One head per ring with a fading tail behind it.
  var head = (ctx.t * 0.25) % 1;
  for (var i = 0; i < ctx.count; i++) {
    if (ring(ctx, i) === -1) { put(ctx, i, 12); continue; }
    put(ctx, i, 100 - gap(pos(ctx, i), head) * ringCount(ctx, i) * 40);
  }
},
"motion-swap": function(ctx) {
  // The rings trade brightness, so the colour of the room swaps back and forth.
  var swing = 0.5 + 0.5 * Math.sin(ctx.t * 1.2);
  for (var i = 0; i < ctx.count; i++) {
    var r = ring(ctx, i);
    var level = r === 1 ? swing : r === 0 ? 1 - swing : 0.5;
    put(ctx, i, 10 + 90 * level);
  }
},
"motion-breathe": function(ctx) {
  // Whole room breathing, the inner ring a quarter cycle behind the outer.
  for (var i = 0; i < ctx.count; i++) {
    var lag = ring(ctx, i) === 1 ? 0 : Math.PI / 2;
    put(ctx, i, 20 + 80 * (0.5 + 0.5 * Math.sin(ctx.t * 0.9 - lag)));
  }
},
"motion-vortex": function(ctx) {
  // A brightness wave spiralling in: the inner ring lags the outer by a third
  // of a turn, so the two rings read as one twisting shape.
  for (var i = 0; i < ctx.count; i++) {
    var twist = ring(ctx, i) === 1 ? 0 : 0.33;
    var phase = Math.sin((pos(ctx, i) + twist - ctx.t * 0.2) * Math.PI * 2);
    put(ctx, i, 30 + 70 * (0.5 + 0.5 * phase));
  }
},
"motion-beacon": function(ctx) {
  // Centre flash, then the rings answer it in turn.
  var beat = (ctx.t * 0.8) % 1;
  for (var i = 0; i < ctx.count; i++) {
    var r = ring(ctx, i);
    var at = r === -1 ? 0 : r === 0 ? 0.25 : 0.5;
    var d = Math.abs(beat - at);
    put(ctx, i, 8 + 92 * Math.max(0, 1 - d * 6));
  }
}
};
return function(ctx) {
  OUTER = colour(ctx.p.outer) ? ctx.p.outer : [40, 100];
  INNER = colour(ctx.p.inner) ? ctx.p.inner : [40, 45];
  var d = INNER[0] - OUTER[0];
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  MID_HUE = Math.round(((OUTER[0] + d / 2) % 360 + 360) % 360);
  var render = Object.prototype.hasOwnProperty.call(modes, ctx.p.mode) ? modes[ctx.p.mode] : modes['shape-two-tone'];
  render(ctx);
};
})();
var gradientRender = (function () {
var STOPS;

function lerpHue(a, b, t) {
  var d = b - a;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return ((a + d * t) % 360 + 360) % 360;
}
// Colour at 0..1 around the loop, the last stop blending back into the first.
function grad(u) {
  var n = STOPS.length;
  var x = ((u % 1) + 1) % 1 * n;
  var k = Math.floor(x);
  var t = x - k;
  var a = STOPS[k % n];
  var b = STOPS[(k + 1) % n];
  return [lerpHue(a[0], b[0], t), a[1] + (b[1] - a[1]) * t];
}
function paint(ctx, i, u, level) {
  var c = grad(u);
  ctx.set(i, c[0], c[1], Math.max(0, Math.min(100, level)));
}
// 0..1 position around the ring, clockwise from 12 o'clock.
function pos(ctx, i) {
  return POSITIONS[i];
}
function rad(ctx, i) { return RADII[i]; }
// One lap of the gradient at 1x takes LAP seconds.
var LAP = 60;

var modes = {
"gradient-wheel": function(ctx) {
  // The gradient wrapped once around the window, turning clockwise.
  var turn = ctx.t / LAP;
  for (var i = 0; i < ctx.count; i++) paint(ctx, i, pos(ctx, i) - turn, 90);
},
"gradient-counter": function(ctx) {
  // Outer ring turns clockwise, everything inside it turns the other way.
  var turn = ctx.t / LAP;
  for (var i = 0; i < ctx.count; i++) {
    var dir = rad(ctx, i) >= 0.8 ? -1 : 1;
    paint(ctx, i, pos(ctx, i) + dir * turn, 90);
  }
},
"gradient-sweep": function(ctx) {
  // A straight band of gradient across the whole window, slowly rotating —
  // opposite sides of the room are always opposite colours.
  var a = ctx.t / LAP * Math.PI * 2;
  for (var i = 0; i < ctx.count; i++) {
    var d = RADII[i] * Math.cos(ANGLES[i] - a);
    paint(ctx, i, (d + 1) / 2 * 0.5, 90);
  }
},
"gradient-spiral": function(ctx) {
  // Angle plus a twist by radius, so the colours wind in toward the centre.
  var turn = ctx.t / LAP;
  for (var i = 0; i < ctx.count; i++) {
    paint(ctx, i, pos(ctx, i) + (1 - rad(ctx, i)) * 0.5 - turn, 90);
  }
},
"gradient-petals": function(ctx) {
  // The gradient wrapped twice around, so the window shows a two-fold flower.
  var turn = ctx.t / LAP;
  for (var i = 0; i < ctx.count; i++) paint(ctx, i, pos(ctx, i) * 2 - turn, 90);
},
"gradient-rings": function(ctx) {
  // Colour by radius — rim, inner ring and centre each a different point on
  // the loop — cycling slowly inward.
  var drift = ctx.t / LAP;
  for (var i = 0; i < ctx.count; i++) paint(ctx, i, rad(ctx, i) * 0.6 + drift, 90);
},
"gradient-tide": function(ctx) {
  // The whole room one colour, drifting through the loop together, the inner
  // rings a little behind so it looks like the colour is arriving from outside.
  var drift = ctx.t / (LAP * 1.5);
  for (var i = 0; i < ctx.count; i++) paint(ctx, i, drift - (1 - rad(ctx, i)) * 0.12, 90);
},
"gradient-pendulum": function(ctx) {
  // The wheel swings back and forth instead of turning — a quarter turn each way.
  var swing = 0.25 * Math.sin(ctx.t / LAP * Math.PI * 2);
  for (var i = 0; i < ctx.count; i++) paint(ctx, i, pos(ctx, i) + swing, 90);
},
"gradient-drift": function(ctx) {
  // Each ring turns at its own pace, so the pattern between them is never the same twice.
  var t = ctx.t / LAP;
  for (var i = 0; i < ctx.count; i++) {
    var r = rad(ctx, i);
    var rate = r >= 0.8 ? 1 : r >= 0.45 ? 1.37 : 0.61;
    paint(ctx, i, pos(ctx, i) - t * rate, 90);
  }
},
"gradient-glow": function(ctx) {
  // A turning wheel with a soft brightness swell riding round it — the light
  // seems to travel, not just the colour.
  var turn = ctx.t / LAP;
  for (var i = 0; i < ctx.count; i++) {
    var u = pos(ctx, i) - turn;
    var swell = 0.5 + 0.5 * Math.sin(u * Math.PI * 2);
    paint(ctx, i, u, 45 + 55 * swell);
  }
},
"gradient-breathe": function(ctx) {
  // Wheel turning while the whole window breathes, inner rings a beat behind.
  var turn = ctx.t / LAP;
  for (var i = 0; i < ctx.count; i++) {
    var lag = (1 - rad(ctx, i)) * 1.2;
    var breath = 0.5 + 0.5 * Math.sin(ctx.t * 0.35 - lag);
    paint(ctx, i, pos(ctx, i) - turn, 30 + 70 * breath);
  }
},
"gradient-embers": function(ctx) {
  // Slow wheel with each fixture flickering gently at its own rate: alive but still.
  var turn = ctx.t / (LAP * 2);
  for (var i = 0; i < ctx.count; i++) {
    var p = pos(ctx, i);
    var flicker = Math.sin(ctx.t * 1.3 + p * 11 + rad(ctx, i) * 7) * 0.6 + Math.sin(ctx.t * 0.8 + p * 27) * 0.4;
    paint(ctx, i, p - turn, 60 + 35 * flicker);
  }
},
"gradient-bloom": function(ctx) {
  // Colour opens from the centre outward and closes again, the wheel turning under it.
  var turn = ctx.t / LAP;
  var open = 0.5 + 0.5 * Math.sin(ctx.t * 0.25);
  for (var i = 0; i < ctx.count; i++) {
    var r = rad(ctx, i);
    var level = 100 - Math.max(0, r - open) * 160;
    paint(ctx, i, pos(ctx, i) * 0.5 - turn + r * 0.3, Math.max(15, level));
  }
},
"gradient-still": function(ctx) {
  // The wheel, not moving — the gradient as a held picture.
  for (var i = 0; i < ctx.count; i++) paint(ctx, i, pos(ctx, i), 90);
}
};
return function(ctx) {
  STOPS = Array.isArray(ctx.p.stops) && ctx.p.stops.length && ctx.p.stops.every(colour) ? ctx.p.stops : [[335, 70], [20, 90], [45, 100]];
  var render = Object.prototype.hasOwnProperty.call(modes, ctx.p.mode) ? modes[ctx.p.mode] : modes['gradient-wheel'];
  render(ctx);
};
})();
return {
  init: init,
  render: function(ctx) {
    if (!RINGS) init(ctx);
    if (typeof ctx.p.mode === 'string' && ctx.p.mode.indexOf('gradient-') === 0) gradientRender(ctx);
    else pairRender(ctx);
  },
  meta: { name: 'Grace', params: { mode: { default: 'shape-two-tone' }, outer: { default: [40, 100] }, inner: { default: [40, 45] }, stops: { default: [[335, 70], [20, 90], [45, 100]] } } }
};
})()
