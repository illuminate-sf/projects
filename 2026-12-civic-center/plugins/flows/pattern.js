(function(){
// Evaluates an @fbp/spec flow graph per fixture using the painted depth field.
var TAU = Math.PI * 2;
var GRID = 24;
var DEPTH = [];
var PLAN = null;
var UV = [];
var N = 0;

function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function ss(a, b, x) { if (a === b) return x < a ? 0 : 1; var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function fract(v) { return v - Math.floor(v); }

// Same value noise as the sandbox's ctx.noise, without its per-call closures (render budget).
function hash3(a, b, c) {
  var n = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967296;
}
function vnoise(x, y, z) {
  x = x || 0; y = y || 0; z = z || 0;
  var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  var xf = x - xi, yf = y - yi, zf = z - zi;
  var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  var a = hash3(xi, yi, zi), b = hash3(xi + 1, yi, zi), c = hash3(xi, yi + 1, zi), d = hash3(xi + 1, yi + 1, zi);
  var x00 = a + (b - a) * u, x10 = c + (d - c) * u, y0 = x00 + (x10 - x00) * v;
  // On an integer z plane the upper corners carry zero weight: y0 + (y1 - y0) * 0 is y0.
  if (zf === 0) return y0;
  var w = zf * zf * (3 - 2 * zf);
  var e = hash3(xi, yi, zi + 1), f = hash3(xi + 1, yi, zi + 1), g = hash3(xi, yi + 1, zi + 1), h = hash3(xi + 1, yi + 1, zi + 1);
  var x01 = e + (f - e) * u, x11 = g + (h - g) * u, y1 = x01 + (x11 - x01) * v;
  return y0 + (y1 - y0) * w;
}

function falloff(d, radius, kind) {
  if (d >= radius) return 0;
  var t = d / radius;
  if (kind === 'linear') return 1 - t;
  if (kind === 'flat') return 1;
  var c = Math.cos(t * Math.PI) * 0.5 + 0.5;
  return c;
}

// Resamples a HeightGrid {columns, rows, heights} to size x size: heights map to 0..1,
// or back to -1..1 when the grid carries the `range` this plugin exports.
function fromHeightGrid(hg, size) {
  var grid = [], i;
  for (i = 0; i < size * size; i++) grid[i] = 0;
  if (!hg || !(hg.columns > 1) || !(hg.rows > 1) || !hg.heights || hg.heights.length !== hg.columns * hg.rows) return grid;
  var lo = Infinity, hi = -Infinity, scale = 1, shift = 0;
  for (i = 0; i < hg.heights.length; i++) { var h = num(hg.heights[i], 0); if (h < lo) lo = h; if (h > hi) hi = h; }
  if (hg.range && hg.range.length === 2 && hg.range[1] > hg.range[0]) { lo = hg.range[0]; hi = hg.range[1]; scale = 2; shift = -1; }
  var span = hi > lo ? hi - lo : 1;
  for (var z = 0; z < size; z++) for (var x = 0; x < size; x++) {
    var fx = x / (size - 1) * (hg.columns - 1), fz = z / (size - 1) * (hg.rows - 1);
    var x0 = Math.min(Math.floor(fx), hg.columns - 2), z0 = Math.min(Math.floor(fz), hg.rows - 2), tx = fx - x0, tz = fz - z0;
    var at = function(cx, cz) { return shift + scale * (num(hg.heights[cz * hg.columns + cx], lo) - lo) / span; };
    var top = at(x0, z0) + (at(x0 + 1, z0) - at(x0, z0)) * tx, bottom = at(x0, z0 + 1) + (at(x0 + 1, z0 + 1) - at(x0, z0 + 1)) * tx;
    grid[z * size + x] = top + (bottom - top) * tz;
  }
  return grid;
}

function applyEdits(edits, size, base) {
  var grid = base ? base.slice() : [];
  var i, k;
  if (!base) for (i = 0; i < size * size; i++) grid[i] = 0;
  if (!edits || !edits.length) return grid;
  for (k = 0; k < edits.length; k++) {
    var e = edits[k];
    if (!e) continue;
    var radius = num(e.radius, 0.1);
    if (!(radius > 0)) continue;
    var strength = num(e.strength, 0.25);
    var target = num(e.targetHeight, 0);
    var x0 = num(e.x, 0.5), z0 = num(e.z, 0.5);
    var src = e.op === 'smooth' ? grid.slice() : grid;
    for (var z = 0; z < size; z++) {
      for (var x = 0; x < size; x++) {
        var u = size > 1 ? x / (size - 1) : 0.5, v = size > 1 ? z / (size - 1) : 0.5;
        var w = falloff(Math.sqrt((u - x0) * (u - x0) + (v - z0) * (v - z0)), radius, e.falloff);
        if (!w) continue;
        var j = z * size + x, h = grid[j];
        if (e.op === 'raise') h += strength * w;
        else if (e.op === 'lower') h -= strength * w;
        else if (e.op === 'flatten' || e.op === 'level') h += (target - h) * clamp(strength * w * (e.op === 'level' ? 4 : 1), 0, 1);
        else if (e.op === 'smooth') {
          var sum = 0, n = 0;
          for (var dz = -1; dz <= 1; dz++) for (var dx = -1; dx <= 1; dx++) {
            var xx = x + dx, zz = z + dz;
            if (xx < 0 || zz < 0 || xx >= size || zz >= size) continue;
            sum += src[zz * size + xx]; n++;
          }
          h += (sum / n - h) * clamp(strength * w * 2, 0, 1);
        }
        grid[j] = clamp(h, -1, 1);
      }
    }
  }
  return grid;
}

function sampleDepth(u, v) {
  var s = GRID - 1;
  var fx = clamp(u, 0, 1) * s, fz = clamp(v, 0, 1) * s;
  var x = Math.min(Math.floor(fx), s - 1), z = Math.min(Math.floor(fz), s - 1);
  var tx = fx - x, tz = fz - z;
  var a = DEPTH[z * GRID + x], b = DEPTH[z * GRID + x + 1];
  var c = DEPTH[(z + 1) * GRID + x], d = DEPTH[(z + 1) * GRID + x + 1];
  return (a + (b - a) * tx) + ((c + (d - c) * tx) - (a + (b - a) * tx)) * tz;
}

// Each type: input ports with defaults (props override them) and fn(inputs, env, out),
// which writes its output ports into the node's reused `out` object.
function contour(x, bands, width, shift) {
  var p = fract(x * bands - shift), d = Math.min(p, 1 - p) * 2;
  return 1 - ss(0, Math.max(width, 0.001), d);
}

// Node types. `code` maps input variable names to one JS expression per output port;
// plan() compiles a graph into straight-line code once, so render runs no interpreter.
// `varying` nodes read the fixture, `timed` nodes read the clock.
var TYPES = {
  'const:number': { inputs: { value: 0 }, code: function(a) { return { value: a.value }; } },
  'in:time': { timed: true, inputs: { speed: 1 }, code: function(a) { return { value: 't * ' + a.speed }; } },
  'in:uv': { varying: true, inputs: {}, code: function() { return { u: 'uu', v: 'vv' }; } },
  'in:index': { varying: true, inputs: {}, code: function() { return { value: '(N > 1 ? i / (N - 1) : 0)' }; } },
  'math:add': { inputs: { a: 0, b: 0 }, code: function(a) { return { value: a.a + ' + ' + a.b }; } },
  'math:sub': { inputs: { a: 0, b: 0 }, code: function(a) { return { value: a.a + ' - ' + a.b }; } },
  'math:mul': { inputs: { a: 1, b: 1 }, code: function(a) { return { value: a.a + ' * ' + a.b }; } },
  'math:abs': { inputs: { in: 0 }, code: function(a) { return { value: 'Math.abs(' + a.in + ')' }; } },
  'math:fract': { inputs: { in: 0 }, code: function(a) { return { value: 'fract(' + a.in + ')' }; } },
  'math:sine': { inputs: { in: 0, freq: 1, phase: 0, amp: 1, offset: 0 }, code: function(a) {
    return { value: a.offset + ' + ' + a.amp + ' * Math.sin(TAU * (' + a.in + ' * ' + a.freq + ' + ' + a.phase + '))' };
  } },
  'math:mix': { inputs: { a: 0, b: 1, t: 0.5 }, code: function(a) { return { value: a.a + ' + (' + a.b + ' - ' + a.a + ') * ' + a.t }; } },
  'math:smoothstep': { inputs: { in: 0, lo: 0, hi: 1 }, code: function(a) { return { value: 'ss(' + a.lo + ', ' + a.hi + ', ' + a.in + ')' }; } },
  'math:noise': { inputs: { x: 0, y: 0, z: 0, scale: 1 }, code: function(a) {
    return { value: 'noise(' + a.x + ' * ' + a.scale + ', ' + a.y + ' * ' + a.scale + ', ' + a.z + ')' };
  } },
  'terrain:depth': { varying: true, inputs: { u: -1, v: -1, gain: 1, base: 0 }, code: function(a) {
    return { value: a.base + ' + ' + a.gain + ' * (' + a.u + ' < 0 && ' + a.v + ' < 0 ? H.at[i] : depth(' +
      a.u + ' < 0 ? uu : ' + a.u + ', ' + a.v + ' < 0 ? vv : ' + a.v + '))' };
  } },
  'terrain:contour': { inputs: { in: 0, bands: 6, width: 0.18, shift: 0 }, code: function(a) {
    return { value: 'contour(' + a.in + ', ' + a.bands + ', ' + a.width + ', ' + a.shift + ')' };
  } },
  'terrain:tide': { inputs: { in: 0, level: 0, soft: 0.08 }, code: function(a) {
    return { value: 'ss(' + a.level + ' - ' + a.soft + ', ' + a.level + ' + ' + a.soft + ', ' + a.in + ')' };
  } },
  'core:graphOutput': { inputs: { h: 0, s: 100, b: 100 }, code: function(a) { return { h: a.h, s: a.s, b: a.b }; } }
};

function lit(v) { return '(' + String(v) + ')'; }

function plan(graph) {
  if (!graph || !graph.nodes || !graph.nodes.length) return null;
  var index = {}, nodes = [], i, k;
  for (i = 0; i < graph.nodes.length; i++) {
    var n = graph.nodes[i];
    if (!n || typeof n.name !== 'string' || !TYPES[n.type] || index[n.name] !== undefined) continue;
    var type = TYPES[n.type], values = {}, props = n.props || [];
    for (k in type.inputs) values[k] = type.inputs[k];
    for (k = 0; k < props.length; k++) if (props[k] && typeof props[k].value === 'number' && props[k].name in type.inputs) values[props[k].name] = props[k].value;
    index[n.name] = nodes.length;
    nodes.push({ name: n.name, type: type, output: n.type === 'core:graphOutput', values: values, wires: [], deps: [],
      varying: !!type.varying, timed: !!type.timed });
  }
  var edges = graph.edges || [];
  for (i = 0; i < edges.length; i++) {
    var e = edges[i];
    if (!e || !e.src || !e.dst) continue;
    var s = index[e.src.node], d = index[e.dst.node];
    if (s === undefined || d === undefined || !(e.dst.port in nodes[d].values)) continue;
    nodes[d].wires.push({ port: e.dst.port, from: s, out: e.src.port || 'value' });
    nodes[d].deps.push(s);
  }
  var order = [], state = [];
  function visit(j) {
    if (state[j] === 2) return true;
    if (state[j] === 1) return false;
    state[j] = 1;
    for (var q = 0; q < nodes[j].deps.length; q++) if (!visit(nodes[j].deps[q])) return false;
    state[j] = 2; order.push(j);
    return true;
  }
  var out = -1;
  for (i = 0; i < nodes.length; i++) if (nodes[i].output) out = i;
  if (out < 0 || !visit(out)) return null;
  var edits = [];
  for (i = 0; i < graph.nodes.length; i++) {
    var t = graph.nodes[i];
    if (!t || t.type !== 'terrain:terraform') continue;
    for (k = 0; k < (t.props || []).length; k++) if (t.props[k] && t.props[k].name === 'edits' && Array.isArray(t.props[k].value)) edits = edits.concat(t.props[k].value);
  }
  return compile(nodes, order, out, edits);
}

// Splits the ordered nodes into three stages: uniform (same for every fixture, once per
// frame), fixed (per fixture but clock-free, cached whenever terrain or the flow changes)
// and live (per fixture, per frame). Variable names come from node indices, never from
// graph text, and values are numeric literals.
function compile(nodes, order, out, edits) {
  var stage = [], i, k;
  for (i = 0; i < order.length; i++) {
    var m = nodes[order[i]];
    for (k = 0; k < m.deps.length; k++) {
      if (nodes[m.deps[k]].varying) m.varying = true;
      if (nodes[m.deps[k]].timed) m.timed = true;
    }
    stage[order[i]] = !m.varying ? 'uniform' : (m.timed ? 'live' : 'fixed');
  }
  var ports = [];
  function ref(j, port, from) {
    var name = 'r' + j + '_' + port;
    return stage[j] === 'fixed' && from !== 'fixed' ? 'F_' + name + '[i]' : name;
  }
  function emit(j, from) {
    var n = nodes[j], a = {}, lines = [], keys = Object.keys(n.values), q;
    for (q = 0; q < keys.length; q++) {
      var v = 'a' + j + '_' + q;
      lines.push('var ' + v + ' = ' + lit(n.values[keys[q]]) + ';');
      // Wires apply in order; a non-finite value leaves the input as it was.
      for (var w = 0; w < n.wires.length; w++) {
        var wire = n.wires[w];
        if (wire.port !== keys[q] || ports[wire.from].indexOf(wire.out) < 0) continue;
        var src = ref(wire.from, wire.out, from);
        lines.push('if (' + src + ' - ' + src + ' === 0) ' + v + ' = ' + src + ';');
      }
      a[keys[q]] = v;
    }
    var outs = n.type.code(a);
    for (q in outs) lines.push('var r' + j + '_' + q + ' = ' + outs[q] + ';');
    return lines;
  }
  for (i = 0; i < nodes.length; i++) ports[i] = Object.keys(nodes[i].type.code({}));
  function pick(name) { return order.filter(function(j) { return stage[j] === name; }); }
  var uniform = pick('uniform'), fixed = pick('fixed'), live = pick('live');
  var head = 'var TAU = H.TAU, ss = H.ss, fract = H.fract, noise = H.noise, depth = H.depth, contour = H.contour, N = H.N, UV = H.UV, uu = 0, vv = 0, i = 0;';
  var uniformCode = [], fixedCode = [], liveCode = [], hoist = [], store = [];
  uniform.forEach(function(j) { uniformCode = uniformCode.concat(emit(j, 'uniform')); });
  fixed.forEach(function(j) {
    fixedCode = fixedCode.concat(emit(j, 'fixed'));
    ports[j].forEach(function(p) {
      var name = 'r' + j + '_' + p;
      hoist.push('var F_' + name + ' = H.F.' + name + ';');
      store.push('F.' + name + '[i] = ' + name + ';');
    });
  });
  live.forEach(function(j) { liveCode = liveCode.concat(emit(j, 'live')); });
  var stores = fixed.reduce(function(all, j) { return all.concat(ports[j].map(function(p) { return 'r' + j + '_' + p; })); }, []);
  var fixedFn = [head, 'var t = 0, F = {};'].concat(stores.map(function(n) { return 'F.' + n + ' = [];'; }), uniformCode,
    ['for (i = 0; i < N; i++) {', 'uu = UV[i][0]; vv = UV[i][1];'], fixedCode, store, ['}', 'return F;']).join('\n');
  var o = ref(out, 'h', 'live'), oS = ref(out, 's', 'live'), oB = ref(out, 'b', 'live');
  var frameFn = ['return function(t, gain, set) {', head].concat(hoist, uniformCode,
    ['for (i = 0; i < N; i++) {', 'uu = UV[i][0]; vv = UV[i][1];'], liveCode,
    ['set(i, ' + o + ', ' + oS + ', ' + oB + ' * gain);', '}', '};']).join('\n');
  try {
    return { fixed: new Function('H', fixedFn), frame: new Function('H', frameFn), edits: edits };
  } catch (err) {
    return null;
  }
}

// Rebuilds the plan and terrain from ctx.p. Runs from init and onParam, which have the
// 500 ms param budget, never from render (6 ms); state is swapped in only once complete.
function refresh(ctx) {
  var p = ctx.p || {};
  var next = plan(p.flow);
  // A pasted HeightGrid replaces the flow's own terrain; painted edits always go on top.
  var base = p.heightGrid ? fromHeightGrid(p.heightGrid, GRID) : applyEdits(next ? next.edits : [], GRID, null);
  var depth = applyEdits(Array.isArray(p.edits) ? p.edits : [], GRID, base);
  var at = [];
  DEPTH = depth;
  for (var i = 0; i < N; i++) at[i] = sampleDepth(UV[i][0], UV[i][1]);
  if (!next) { PLAN = null; return; }
  var H = { TAU: TAU, ss: ss, fract: fract, noise: vnoise, depth: sampleDepth, contour: contour, N: N, UV: UV, at: at, F: null };
  H.F = next.fixed(H);
  PLAN = next.frame(H);
}

return {
  init: function(ctx) {
    N = ctx.count;
    for (var i = 0; i < N; i++) UV[i] = ctx.uv(i);
    PLAN = null;
    refresh(ctx);
  },
  onParam: function(name, value, ctx) {
    if (name === 'flow' || name === 'edits' || name === 'heightGrid') refresh(ctx);
  },
  render: function(ctx) {
    if (!PLAN) { ctx.clear(); return; }
    PLAN(ctx.t, clamp(num(ctx.p.level, 100), 0, 100) / 100, ctx.set);
  },
  meta: { name: 'flows', params: { level: { default: 100 }, edits: { default: [] }, heightGrid: { default: null }, flow: { default: null } } }
};
})()
