(function() {
  var M = FlowsModel, $ = function(id) { return document.getElementById(id); };
  var catalog = [], graphs = {}, current = null, level = 100;
  var SVG = 'http://www.w3.org/2000/svg';

  function el(name, attrs, parent) {
    var e = document.createElementNS(SVG, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function drawDiagram(graph) {
    var svg = $('diagram'), d = M.diagram(graph), W = 150, H = 44;
    svg.textContent = '';
    var maxX = 0, maxY = 0;
    d.boxes.forEach(function(b) { maxX = Math.max(maxX, b.x); maxY = Math.max(maxY, b.y); });
    svg.setAttribute('viewBox', '-10 -10 ' + (maxX + W + 20) + ' ' + (maxY + H + 20));
    d.wires.forEach(function(w) {
      var x1 = w.from.x + W, y1 = w.from.y + H / 2, x2 = w.to.x, y2 = w.to.y + H / 2, mx = (x1 + x2) / 2;
      el('path', { class: 'wire', d: 'M' + x1 + ',' + y1 + ' C' + mx + ',' + y1 + ' ' + mx + ',' + y2 + ' ' + x2 + ',' + y2 }, svg);
    });
    d.boxes.forEach(function(b) {
      var g = el('g', { class: 'node', transform: 'translate(' + b.x + ',' + b.y + ')' }, svg);
      el('rect', { width: W, height: H, rx: 8 }, g);
      el('text', { x: 10, y: 18 }, g).textContent = b.node.name;
      el('text', { x: 10, y: 34, class: 'type' }, g).textContent = b.node.type;
    });
  }

  function select(entry, start) {
    current = entry;
    [].forEach.call($('flows').children, function(c) { c.setAttribute('aria-pressed', String(c.dataset.file === entry.file)); });
    $('detail').hidden = false;
    $('title').textContent = entry.title;
    $('about').textContent = entry.about;
    drawDiagram(graphs[entry.file]);
    Bridge.send(start ? 'start' : 'setParams', { params: { flow: graphs[entry.file], level: level } });
  }

  function render() {
    $('flows').textContent = '';
    catalog.forEach(function(entry) {
      var b = document.createElement('button');
      b.className = 'flow';
      b.dataset.file = entry.file;
      b.innerHTML = '<strong></strong><small></small>';
      b.firstChild.textContent = entry.title;
      b.lastChild.textContent = entry.about;
      b.onclick = function() { select(entry, true); };
      $('flows').appendChild(b);
    });
  }

  function load() {
    return fetch('flows/index.json').then(function(r) { return r.json(); }).then(function(list) {
      catalog = list;
      return Promise.all(list.map(function(entry) {
        return fetch('flows/' + entry.file).then(function(r) { return r.json(); }).then(function(g) { graphs[entry.file] = g; });
      }));
    });
  }

  function receive(pattern) {
    var p = pattern && pattern.params || {};
    level = typeof p.level === 'number' ? p.level : 100;
    $('level').value = level; $('level-value').textContent = level;
    var name = p.flow && p.flow.name;
    var match = catalog.filter(function(e) { return graphs[e.file] && graphs[e.file].name === name; })[0];
    if (match && match !== current) {
      current = match;
      [].forEach.call($('flows').children, function(c) { c.setAttribute('aria-pressed', String(c.dataset.file === match.file)); });
      $('detail').hidden = false; $('title').textContent = match.title; $('about').textContent = match.about;
      drawDiagram(graphs[match.file]);
    }
  }

  $('level').oninput = function() { level = +this.value; $('level-value').textContent = level; Bridge.send('setParams', { params: { level: level } }); };
  $('start').onclick = function() { if (current) Bridge.send('start', { params: { flow: graphs[current.file], level: level } }); };
  $('stop').onclick = function() { Bridge.send('stop'); };

  var ready = load().then(render).catch(function(err) { $('status').textContent = 'Could not load flows: ' + err.message; throw err; });
  Bridge.on('init', function(m) { ready.then(function() { $('status').hidden = true; $('app').hidden = false; receive(m.pattern); }); });
  Bridge.on('state', function(m) { ready.then(function() { receive(m.pattern || m); }); });
})();
