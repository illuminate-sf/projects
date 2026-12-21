(function(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FlowsModel = factory();
})(typeof self !== 'undefined' ? self : this, function() {
  var OPS = ['raise', 'lower', 'smooth', 'flatten'];
  var MAX_EDITS = 400;
  var SPACING = 0.35;

  // Shared with pattern.js.
  function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function ss(a, b, x) { if (a === b) return x < a ? 0 : 1; var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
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

  function round(v) { return Math.round(v * 1000) / 1000; }

  // A brush dab in the terrain:terraform edit shape; x and z are normalized 0..1.
  function dab(op, x, z, radius, strength) {
    var edit = { op: OPS.indexOf(op) >= 0 ? op : 'raise', x: round(Math.min(Math.max(x, 0), 1)), z: round(Math.min(Math.max(z, 0), 1)), radius: round(radius), strength: round(strength) };
    if (edit.op === 'flatten') edit.targetHeight = 0;
    return edit;
  }

  // Dabs along a stroke from the last dab, spaced by a fraction of the radius.
  function strokeTo(last, op, x, z, radius, strength) {
    if (!last) return [dab(op, x, z, radius, strength)];
    var dx = x - last.x, dz = z - last.z, d = Math.sqrt(dx * dx + dz * dz), step = radius * SPACING;
    if (d < step) return [];
    var out = [], n = Math.floor(d / step);
    for (var i = 1; i <= n; i++) out.push(dab(op, last.x + dx * i / n, last.z + dz * i / n, radius, strength));
    return out;
  }

  // Adds dabs until the cap; earlier dabs are never dropped, so Undo stays exact.
  function append(edits, more) {
    edits = edits || [];
    return edits.concat(more.slice(0, Math.max(0, MAX_EDITS - edits.length)));
  }

  // The base terrain a flow carries in its terrain:terraform nodes.
  function flowEdits(graph) {
    var out = [];
    (graph && graph.nodes || []).forEach(function(n) {
      if (n && n.type === 'terrain:terraform') (n.props || []).forEach(function(p) { if (p && p.name === 'edits' && Array.isArray(p.value)) out = out.concat(p.value); });
    });
    return out;
  }

  // Exports a -1..1 grid as a copyable HeightGrid.
  function toHeightGrid(grid, size, low, high) {
    var heights = [];
    for (var i = 0; i < size * size; i++) heights.push(Math.round((low + (grid[i] + 1) / 2 * (high - low)) * 1e5) / 1e5);
    return { columns: size, rows: size, heights: heights, extent: [-10, -10, 10, 10], range: [low, high] };
  }

  function isHeightGrid(v) {
    return !!v && v.columns > 1 && v.rows > 1 && Array.isArray(v.heights) && v.heights.length === v.columns * v.rows && v.heights.every(function(h) { return typeof h === 'number' && isFinite(h); });
  }

  // Lays out a graph's nodes for the diagram, using meta {x, y} when present.
  function diagram(graph) {
    var nodes = (graph && graph.nodes || []).filter(function(n) { return n.type !== 'terrain:terraform'; });
    var at = {};
    nodes.forEach(function(n, i) { at[n.name] = { x: n.meta ? n.meta.x : i * 200, y: n.meta ? n.meta.y : 0, node: n }; });
    var wires = (graph && graph.edges || []).filter(function(e) { return at[e.src.node] && at[e.dst.node]; })
      .map(function(e) { return { from: at[e.src.node], to: at[e.dst.node], port: e.dst.port }; });
    return { boxes: nodes.map(function(n) { return at[n.name]; }), wires: wires };
  }

  return { GRID: 24, applyEdits: applyEdits, fromHeightGrid: fromHeightGrid, OPS: OPS, MAX_EDITS: MAX_EDITS, dab: dab, strokeTo: strokeTo, append: append, flowEdits: flowEdits, toHeightGrid: toHeightGrid, isHeightGrid: isHeightGrid, diagram: diagram };
});
