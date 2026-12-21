(function() {
  var M = FlowsModel, $ = function(id) { return document.getElementById(id); };
  var params = { edits: [], heightGrid: null, flow: null }, running = false, tool = 'raise', strokes = [], last = null, pending = [];
  // A pasted HeightGrid replaces the flow's own terrain, matching the pattern.
  function base(size) {
    return params.heightGrid ? M.fromHeightGrid(params.heightGrid, size) : M.applyEdits(M.flowEdits(params.flow), size, null);
  }
  var canvas = $('canvas'), g = canvas.getContext('2d');

  function color(h) {
    var t = (h + 1) / 2;
    return 'hsl(' + Math.round(230 - 200 * t) + ',70%,' + Math.round(12 + 50 * t) + '%)';
  }

  function draw() {
    var size = M.GRID, grid = M.applyEdits(params.edits.concat(pending), size, base(size));
    var cell = canvas.width / size;
    for (var z = 0; z < size; z++) for (var x = 0; x < size; x++) {
      g.fillStyle = color(grid[z * size + x]);
      g.fillRect(x * cell, z * cell, cell + 1, cell + 1);
    }
    $('count').textContent = params.edits.length + pending.length + ' / ' + M.MAX_EDITS + ' dabs';
  }

  function at(e) {
    var r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  }

  function brush(e) {
    var p = at(e), radius = $('radius').value / 100, strength = $('strength').value / 100;
    var more = M.strokeTo(last, tool, p[0], p[1], radius, strength);
    more = more.slice(0, Math.max(0, M.MAX_EDITS - params.edits.length - pending.length));
    if (more.length) { last = more[more.length - 1]; pending = pending.concat(more); draw(); }
  }

  canvas.addEventListener('pointerdown', function(e) { canvas.setPointerCapture(e.pointerId); last = null; pending = []; brush(e); });
  canvas.addEventListener('pointermove', function(e) { if (canvas.hasPointerCapture(e.pointerId)) brush(e); });
  canvas.addEventListener('pointerup', function() {
    if (!pending.length) return;
    var before = params.edits.length;
    params.edits = M.append(params.edits, pending);
    if (params.edits.length > before) strokes.push(params.edits.length - before);
    pending = []; draw();
    Bridge.send('setParams', { params: { edits: params.edits } });
  });

  M.OPS.forEach(function(op) {
    var b = document.createElement('button');
    b.textContent = op[0].toUpperCase() + op.slice(1);
    b.setAttribute('aria-pressed', String(op === tool));
    b.onclick = function() { tool = op; [].forEach.call($('tools').children, function(c) { c.setAttribute('aria-pressed', String(c === b)); }); };
    $('tools').appendChild(b);
  });

  $('undo').onclick = function() {
    var n = strokes.pop() || 0;
    params.edits = params.edits.slice(0, Math.max(0, params.edits.length - n));
    draw(); Bridge.send('setParams', { params: { edits: params.edits } });
  };
  $('clear').onclick = function() { strokes = []; params.edits = []; draw(); Bridge.send('setParams', { params: { edits: [] } }); };
  $('import').onclick = function() {
    try {
      var grid = JSON.parse($('grid').value);
      if (!M.isHeightGrid(grid)) throw new Error('Not a HeightGrid');
      // The pasted grid is the whole terrain, paint included, so it replaces the brushwork too.
      params.heightGrid = grid; params.edits = []; strokes = []; draw();
      Bridge.send('setParams', { params: { heightGrid: grid, edits: [] } });
    } catch (err) { $('grid').value = 'Expected {"columns","rows","heights"}: ' + err.message; }
  };
  $('drop').onclick = function() { params.heightGrid = null; draw(); Bridge.send('setParams', { params: { heightGrid: null } }); };
  $('export').onclick = function() {
    var size = M.GRID, grid = M.applyEdits(params.edits, size, base(size));
    $('grid').value = JSON.stringify(M.toHeightGrid(grid, size, 0, 1));
    $('grid').select();
  };
  // Starting from Depth Paint with no flow chosen runs the first catalog flow, so the paint is visible.
  var launch = 0;
  $('start').onclick = function() {
    var id = ++launch;
    if (params.flow) return Bridge.send('start', { params: { edits: params.edits } });
    fetch('flows/index.json').then(function(r) { return r.json(); })
      .then(function(list) { return fetch('flows/' + list[0].file); }).then(function(r) { return r.json(); })
      .then(function(flow) {
        if (id !== launch) return;
        params.flow = flow; draw(); Bridge.send('start', { params: { edits: params.edits, flow: flow } });
      });
  };
  $('stop').onclick = function() { launch++; Bridge.send('stop'); };

  function receive(pattern) {
    if (!pattern) return;
    running = !!pattern.running;
    var p = pattern.params || {};
    params.edits = Array.isArray(p.edits) ? p.edits : [];
    params.heightGrid = M.isHeightGrid(p.heightGrid) ? p.heightGrid : null;
    params.flow = p.flow && Array.isArray(p.flow.nodes) ? p.flow : null;
    $('start').setAttribute('aria-pressed', String(running));
    draw();
  }

  Bridge.on('init', function(m) { $('status').hidden = true; $('app').hidden = false; receive(m.pattern); });
  Bridge.on('state', function(m) { if (!pending.length) receive(m.pattern || m); });
})();
