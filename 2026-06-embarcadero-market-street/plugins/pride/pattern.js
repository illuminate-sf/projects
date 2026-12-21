(function () {
var modes = {
"pride-s-Rainbow": (function(){

var COLORS = [
  [0, 100, 100],
  [30, 100, 100],
  [55, 100, 100],
  [120, 100, 100],
  [210, 100, 100],
  [290, 100, 100]
];

return {
render: function(ctx) {
  for (var i = 0; i < ctx.count; i++) {
    var uv = ctx.uv(i);
    var bandIdx = Math.floor(uv[1] * COLORS.length);
    if (bandIdx >= COLORS.length) bandIdx = COLORS.length - 1;
    var c = COLORS[bandIdx];
    ctx.set(i, c[0], c[1], c[2]);
  }
},
meta: { name: 'pride-rainbow' }
};
})(),
"pride-s-Columns": (function(){

var COLORS = [
  [0, 100, 100],
  [30, 100, 100],
  [55, 100, 100],
  [120, 100, 100],
  [210, 100, 100],
  [290, 100, 100]
];

return {
render: function(ctx) {
  for (var i = 0; i < ctx.count; i++) {
    var uv = ctx.uv(i);
    var bandIdx = Math.floor(uv[0] * COLORS.length);
    if (bandIdx >= COLORS.length) bandIdx = COLORS.length - 1;
    var c = COLORS[bandIdx];
    ctx.set(i, c[0], c[1], c[2]);
  }
},
meta: { name: 'pride-columns' }
};
})(),
"pride-s-ROYGBIV": (function(){
var ROYGBIV = [
  [0, 100, 100],
  [30, 100, 100],
  [55, 100, 100],
  [120, 100, 100],
  [210, 100, 100],
  [260, 100, 100],
  [290, 100, 100]
];
return {
render: function(ctx) {
  for (var i = 0; i < ctx.count; i++) {
    var col = i % ctx.cols;
    var c = ROYGBIV[col % ROYGBIV.length];
    ctx.set(i, c[0], c[1], c[2]);
  }
},
meta: { name: 'pride-roygbiv' }
};
})(),
"pride-s-Mirror": (function(){
var HALF = [
  [0, 100, 100],
  [30, 100, 100],
  [55, 100, 100],
  [120, 100, 100],
  [210, 100, 100],
  [260, 100, 100],
  [290, 100, 100]
];
return {
render: function(ctx) {
  var mid = (ctx.cols - 1) / 2;
  for (var i = 0; i < ctx.count; i++) {
    var col = i % ctx.cols;
    var dist = Math.abs(col - mid);
    var idx = Math.floor(dist / mid * (HALF.length - 1));
    if (idx >= HALF.length) idx = HALF.length - 1;
    var c = HALF[idx];
    ctx.set(i, c[0], c[1], c[2]);
  }
},
meta: { name: 'pride-mirror' }
};
})(),
"pride-s-Double": (function(){

var COLORS = [
  [0, 100, 100],
  [30, 100, 100],
  [55, 100, 100],
  [120, 100, 100],
  [210, 100, 100],
  [290, 100, 100]
];

return {
render: function(ctx) {
  for (var i = 0; i < ctx.count; i++) {
    var row = Math.floor(i / ctx.cols);
    var col = i % ctx.cols;
    var pos = col / ctx.cols;
    var bandIdx = Math.floor(pos * COLORS.length);
    if (bandIdx >= COLORS.length) bandIdx = COLORS.length - 1;
    var c = COLORS[bandIdx];
    ctx.set(i, c[0], c[1], c[2]);
  }
},
meta: { name: 'pride-double' }
};
})(),
"pride-s-Gradient": (function(){

var COLORS = [
  [0, 100, 100],
  [30, 100, 100],
  [55, 100, 100],
  [120, 100, 100],
  [210, 100, 100],
  [290, 100, 100]
];


function lerpColor(a, b, t) {
  var dh = b[0] - a[0];
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  return [
    ((a[0] + dh * t) % 360 + 360) % 360,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
}
function colorAt(pos) {
  var p = ((pos % 1) + 1) % 1;
  var scaled = p * COLORS.length;
  var idx = Math.floor(scaled);
  var mix = scaled - idx;
  var a = COLORS[idx % COLORS.length];
  var b = COLORS[(idx + 1) % COLORS.length];
  return lerpColor(a, b, mix);
}

return {
render: function(ctx) {
  for (var i = 0; i < ctx.count; i++) {
    var uv = ctx.uv(i);
    var c = colorAt(uv[0]);
    ctx.set(i, c[0], c[1], c[2]);
  }
},
meta: { name: 'pride-gradient' }
};
})(),
"pride-s-Diagonal": (function(){

var COLORS = [
  [0, 100, 100],
  [30, 100, 100],
  [55, 100, 100],
  [120, 100, 100],
  [210, 100, 100],
  [290, 100, 100]
];

return {
render: function(ctx) {
  for (var i = 0; i < ctx.count; i++) {
    var uv = ctx.uv(i);
    var d = (uv[0] + uv[1]) / 2;
    var bandIdx = Math.floor(d * COLORS.length);
    if (bandIdx >= COLORS.length) bandIdx = COLORS.length - 1;
    var c = COLORS[bandIdx];
    ctx.set(i, c[0], c[1], c[2]);
  }
},
meta: { name: 'pride-diagonal' }
};
})(),
"pride-s-Solid Red": ({ render: function(ctx) { ctx.fill(0, 100, 100); }, meta: { name: 'pride-red' } }),
"pride-s-Solid Gold": ({ render: function(ctx) { ctx.fill(55, 100, 100); }, meta: { name: 'pride-gold' } }),
"pride-s-Solid Purple": ({ render: function(ctx) { ctx.fill(290, 100, 100); }, meta: { name: 'pride-purple' } }),
"pride-Rainbow": ({
  render: function(ctx) {
    for (var i = 0; i < ctx.count; i++) {
      var row = Math.floor(i / ctx.cols);
      var col = i % ctx.cols;
      var hue = (ctx.t * 30 + (row + col) * 25) % 360;
      ctx.set(i, hue, 100, 100);
    }
  },
  meta: { name: 'pride-rainbow-anim' }
}),
"pride-Flow": (function(){

var COLORS = [
  [0, 100, 100],
  [30, 100, 100],
  [55, 100, 100],
  [120, 100, 100],
  [210, 100, 100],
  [290, 100, 100]
];


function lerpColor(a, b, t) {
  var dh = b[0] - a[0];
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  return [
    ((a[0] + dh * t) % 360 + 360) % 360,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
}
function colorAt(pos) {
  var p = ((pos % 1) + 1) % 1;
  var scaled = p * COLORS.length;
  var idx = Math.floor(scaled);
  var mix = scaled - idx;
  var a = COLORS[idx % COLORS.length];
  var b = COLORS[(idx + 1) % COLORS.length];
  return lerpColor(a, b, mix);
}

return {
render: function(ctx) {
  var speed = ctx.t * 0.012;
  for (var i = 0; i < ctx.count; i++) {
    var uv = ctx.uv(i);
    var c = colorAt(uv[1] + speed);
    ctx.set(i, c[0], c[1], c[2]);
  }
},
meta: { name: 'flow' }
};
})(),
"pride-Breathe": (function(){

var COLORS = [
  [0, 100, 100],
  [30, 100, 100],
  [55, 100, 100],
  [120, 100, 100],
  [210, 100, 100],
  [290, 100, 100]
];


function lerpColor(a, b, t) {
  var dh = b[0] - a[0];
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  return [
    ((a[0] + dh * t) % 360 + 360) % 360,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
}
function colorAt(pos) {
  var p = ((pos % 1) + 1) % 1;
  var scaled = p * COLORS.length;
  var idx = Math.floor(scaled);
  var mix = scaled - idx;
  var a = COLORS[idx % COLORS.length];
  var b = COLORS[(idx + 1) % COLORS.length];
  return lerpColor(a, b, mix);
}

return {
render: function(ctx) {
  var speed = ctx.t * 0.008;
  var brightness = 90 + Math.sin(ctx.t * 0.6) * 10;
  var c = colorAt(speed);
  for (var i = 0; i < ctx.count; i++) {
    ctx.set(i, c[0], c[1], brightness);
  }
},
meta: { name: 'breathe' }
};
})(),
"pride-Rotate": (function(){

var COLORS = [
  [0, 100, 100],
  [30, 100, 100],
  [55, 100, 100],
  [120, 100, 100],
  [210, 100, 100],
  [290, 100, 100]
];


function lerpColor(a, b, t) {
  var dh = b[0] - a[0];
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  return [
    ((a[0] + dh * t) % 360 + 360) % 360,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
}
function colorAt(pos) {
  var p = ((pos % 1) + 1) % 1;
  var scaled = p * COLORS.length;
  var idx = Math.floor(scaled);
  var mix = scaled - idx;
  var a = COLORS[idx % COLORS.length];
  var b = COLORS[(idx + 1) % COLORS.length];
  return lerpColor(a, b, mix);
}

return {
render: function(ctx) {
  var offset = ctx.t * 0.5;
  for (var i = 0; i < ctx.count; i++) {
    var uv = ctx.uv(i);
    var c = colorAt(uv[0] + offset);
    ctx.set(i, c[0], c[1], 100);
  }
},
meta: { name: 'rotate' }
};
})(),
"pride-Ring": (function(){

var COLORS = [
  [0, 100, 100],
  [30, 100, 100],
  [55, 100, 100],
  [120, 100, 100],
  [210, 100, 100],
  [290, 100, 100]
];


function lerpColor(a, b, t) {
  var dh = b[0] - a[0];
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  return [
    ((a[0] + dh * t) % 360 + 360) % 360,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
}
function colorAt(pos) {
  var p = ((pos % 1) + 1) % 1;
  var scaled = p * COLORS.length;
  var idx = Math.floor(scaled);
  var mix = scaled - idx;
  var a = COLORS[idx % COLORS.length];
  var b = COLORS[(idx + 1) % COLORS.length];
  return lerpColor(a, b, mix);
}

return {
render: function(ctx) {
  var speed = ctx.t * 0.15;
  for (var i = 0; i < ctx.count; i++) {
    var polar = ctx.polar(i);
    var c = colorAt(polar[1] / (Math.PI * 2) + speed);
    ctx.set(i, c[0], c[1], 100);
  }
},
meta: { name: 'ring' }
};
})(),
"pride-Wave": (function(){

var COLORS = [
  [0, 100, 100],
  [30, 100, 100],
  [55, 100, 100],
  [120, 100, 100],
  [210, 100, 100],
  [290, 100, 100]
];


function lerpColor(a, b, t) {
  var dh = b[0] - a[0];
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  return [
    ((a[0] + dh * t) % 360 + 360) % 360,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
}
function colorAt(pos) {
  var p = ((pos % 1) + 1) % 1;
  var scaled = p * COLORS.length;
  var idx = Math.floor(scaled);
  var mix = scaled - idx;
  var a = COLORS[idx % COLORS.length];
  var b = COLORS[(idx + 1) % COLORS.length];
  return lerpColor(a, b, mix);
}

return {
render: function(ctx) {
  for (var i = 0; i < ctx.count; i++) {
    var uv = ctx.uv(i);
    var phase = Math.sin(uv[0] * Math.PI * 2 - ctx.t * 2);
    var c = colorAt(uv[1] + ctx.t * 0.02);
    var b = 60 + 40 * (0.5 + 0.5 * phase);
    ctx.set(i, c[0], c[1], b);
  }
},
meta: { name: 'wave' }
};
})(),
"trans-Flag": (function(){

var COLORS = [
  [197, 100, 100],
  [340, 100, 100],
  [0, 0, 100],
  [340, 100, 100],
  [197, 100, 100]
];

return {
render: function(ctx) {
  for (var i = 0; i < ctx.count; i++) {
    var uv = ctx.uv(i);
    var bandIdx = Math.floor(uv[1] * COLORS.length);
    if (bandIdx >= COLORS.length) bandIdx = COLORS.length - 1;
    var c = COLORS[bandIdx];
    ctx.set(i, c[0], c[1], c[2]);
  }
},
meta: { name: 'trans-flag' }
};
})(),
"trans-Columns": (function(){

var COLORS = [
  [197, 100, 100],
  [340, 100, 100],
  [0, 0, 100],
  [340, 100, 100],
  [197, 100, 100]
];

return {
render: function(ctx) {
  for (var i = 0; i < ctx.count; i++) {
    var uv = ctx.uv(i);
    var bandIdx = Math.floor(uv[0] * COLORS.length);
    if (bandIdx >= COLORS.length) bandIdx = COLORS.length - 1;
    var c = COLORS[bandIdx];
    ctx.set(i, c[0], c[1], c[2]);
  }
},
meta: { name: 'trans-columns' }
};
})(),
"trans-Flow": (function(){

var COLORS = [
  [197, 100, 100],
  [340, 100, 100],
  [0, 0, 100],
  [340, 100, 100],
  [197, 100, 100]
];


function lerpColor(a, b, t) {
  var dh = b[0] - a[0];
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  return [
    ((a[0] + dh * t) % 360 + 360) % 360,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
}
function colorAt(pos) {
  var p = ((pos % 1) + 1) % 1;
  var scaled = p * COLORS.length;
  var idx = Math.floor(scaled);
  var mix = scaled - idx;
  var a = COLORS[idx % COLORS.length];
  var b = COLORS[(idx + 1) % COLORS.length];
  return lerpColor(a, b, mix);
}

return {
render: function(ctx) {
  var speed = ctx.t * 0.012;
  for (var i = 0; i < ctx.count; i++) {
    var uv = ctx.uv(i);
    var c = colorAt(uv[1] + speed);
    ctx.set(i, c[0], c[1], c[2]);
  }
},
meta: { name: 'flow' }
};
})(),
"trans-Rotate": (function(){

var COLORS = [
  [197, 100, 100],
  [340, 100, 100],
  [0, 0, 100],
  [340, 100, 100],
  [197, 100, 100]
];


function lerpColor(a, b, t) {
  var dh = b[0] - a[0];
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  return [
    ((a[0] + dh * t) % 360 + 360) % 360,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
}
function colorAt(pos) {
  var p = ((pos % 1) + 1) % 1;
  var scaled = p * COLORS.length;
  var idx = Math.floor(scaled);
  var mix = scaled - idx;
  var a = COLORS[idx % COLORS.length];
  var b = COLORS[(idx + 1) % COLORS.length];
  return lerpColor(a, b, mix);
}

return {
render: function(ctx) {
  var offset = ctx.t * 0.5;
  for (var i = 0; i < ctx.count; i++) {
    var uv = ctx.uv(i);
    var c = colorAt(uv[0] + offset);
    ctx.set(i, c[0], c[1], 100);
  }
},
meta: { name: 'rotate' }
};
})(),
"trans-Breathe": (function(){

var COLORS = [
  [197, 100, 100],
  [340, 100, 100],
  [0, 0, 100],
  [340, 100, 100],
  [197, 100, 100]
];


function lerpColor(a, b, t) {
  var dh = b[0] - a[0];
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  return [
    ((a[0] + dh * t) % 360 + 360) % 360,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
}
function colorAt(pos) {
  var p = ((pos % 1) + 1) % 1;
  var scaled = p * COLORS.length;
  var idx = Math.floor(scaled);
  var mix = scaled - idx;
  var a = COLORS[idx % COLORS.length];
  var b = COLORS[(idx + 1) % COLORS.length];
  return lerpColor(a, b, mix);
}

return {
render: function(ctx) {
  var speed = ctx.t * 0.008;
  var brightness = 90 + Math.sin(ctx.t * 0.6) * 10;
  var c = colorAt(speed);
  for (var i = 0; i < ctx.count; i++) {
    ctx.set(i, c[0], c[1], brightness);
  }
},
meta: { name: 'breathe' }
};
})(),
"lesbian-s-Flag": (function(){

var COLORS = [
  [14, 100, 84],
  [24, 68, 94],
  [0, 0, 100],
  [322, 52, 82],
  [330, 97, 64]
];

return {
render: function(ctx) {
  for (var i = 0; i < ctx.count; i++) {
    var uv = ctx.uv(i);
    var bandIdx = Math.floor(uv[1] * COLORS.length);
    if (bandIdx >= COLORS.length) bandIdx = COLORS.length - 1;
    var c = COLORS[bandIdx];
    ctx.set(i, c[0], c[1], c[2]);
  }
},
meta: { name: 'lesbian-flag' }
};
})(),
"lesbian-s-Columns": (function(){

var COLORS = [
  [14, 100, 84],
  [24, 68, 94],
  [0, 0, 100],
  [322, 52, 82],
  [330, 97, 64]
];

return {
render: function(ctx) {
  for (var i = 0; i < ctx.count; i++) {
    var uv = ctx.uv(i);
    var bandIdx = Math.floor(uv[0] * COLORS.length);
    if (bandIdx >= COLORS.length) bandIdx = COLORS.length - 1;
    var c = COLORS[bandIdx];
    ctx.set(i, c[0], c[1], c[2]);
  }
},
meta: { name: 'lesbian-columns' }
};
})(),
"lesbian-s-Diagonal": (function(){

var COLORS = [
  [14, 100, 84],
  [24, 68, 94],
  [0, 0, 100],
  [322, 52, 82],
  [330, 97, 64]
];

return {
render: function(ctx) {
  for (var i = 0; i < ctx.count; i++) {
    var uv = ctx.uv(i);
    var d = (uv[0] + uv[1]) / 2;
    var bandIdx = Math.floor(d * COLORS.length);
    if (bandIdx >= COLORS.length) bandIdx = COLORS.length - 1;
    var c = COLORS[bandIdx];
    ctx.set(i, c[0], c[1], c[2]);
  }
},
meta: { name: 'lesbian-diagonal' }
};
})(),
"lesbian-Flow": (function(){

var COLORS = [
  [14, 100, 84],
  [24, 68, 94],
  [0, 0, 100],
  [322, 52, 82],
  [330, 97, 64]
];


function lerpColor(a, b, t) {
  var dh = b[0] - a[0];
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  return [
    ((a[0] + dh * t) % 360 + 360) % 360,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
}
function colorAt(pos) {
  var p = ((pos % 1) + 1) % 1;
  var scaled = p * COLORS.length;
  var idx = Math.floor(scaled);
  var mix = scaled - idx;
  var a = COLORS[idx % COLORS.length];
  var b = COLORS[(idx + 1) % COLORS.length];
  return lerpColor(a, b, mix);
}

return {
render: function(ctx) {
  var speed = ctx.t * 0.012;
  for (var i = 0; i < ctx.count; i++) {
    var uv = ctx.uv(i);
    var c = colorAt(uv[1] + speed);
    ctx.set(i, c[0], c[1], c[2]);
  }
},
meta: { name: 'flow' }
};
})(),
"lesbian-Rotate": (function(){

var COLORS = [
  [14, 100, 84],
  [24, 68, 94],
  [0, 0, 100],
  [322, 52, 82],
  [330, 97, 64]
];


function lerpColor(a, b, t) {
  var dh = b[0] - a[0];
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  return [
    ((a[0] + dh * t) % 360 + 360) % 360,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
}
function colorAt(pos) {
  var p = ((pos % 1) + 1) % 1;
  var scaled = p * COLORS.length;
  var idx = Math.floor(scaled);
  var mix = scaled - idx;
  var a = COLORS[idx % COLORS.length];
  var b = COLORS[(idx + 1) % COLORS.length];
  return lerpColor(a, b, mix);
}

return {
render: function(ctx) {
  var offset = ctx.t * 0.5;
  for (var i = 0; i < ctx.count; i++) {
    var uv = ctx.uv(i);
    var c = colorAt(uv[0] + offset);
    ctx.set(i, c[0], c[1], 100);
  }
},
meta: { name: 'rotate' }
};
})(),
"lesbian-Ring": (function(){

var COLORS = [
  [14, 100, 84],
  [24, 68, 94],
  [0, 0, 100],
  [322, 52, 82],
  [330, 97, 64]
];


function lerpColor(a, b, t) {
  var dh = b[0] - a[0];
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  return [
    ((a[0] + dh * t) % 360 + 360) % 360,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
}
function colorAt(pos) {
  var p = ((pos % 1) + 1) % 1;
  var scaled = p * COLORS.length;
  var idx = Math.floor(scaled);
  var mix = scaled - idx;
  var a = COLORS[idx % COLORS.length];
  var b = COLORS[(idx + 1) % COLORS.length];
  return lerpColor(a, b, mix);
}

return {
render: function(ctx) {
  var speed = ctx.t * 0.15;
  for (var i = 0; i < ctx.count; i++) {
    var polar = ctx.polar(i);
    var c = colorAt(polar[1] / (Math.PI * 2) + speed);
    ctx.set(i, c[0], c[1], 100);
  }
},
meta: { name: 'ring' }
};
})(),
"lesbian-Breathe": (function(){

var COLORS = [
  [14, 100, 84],
  [24, 68, 94],
  [0, 0, 100],
  [322, 52, 82],
  [330, 97, 64]
];


function lerpColor(a, b, t) {
  var dh = b[0] - a[0];
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  return [
    ((a[0] + dh * t) % 360 + 360) % 360,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
}
function colorAt(pos) {
  var p = ((pos % 1) + 1) % 1;
  var scaled = p * COLORS.length;
  var idx = Math.floor(scaled);
  var mix = scaled - idx;
  var a = COLORS[idx % COLORS.length];
  var b = COLORS[(idx + 1) % COLORS.length];
  return lerpColor(a, b, mix);
}

return {
render: function(ctx) {
  var speed = ctx.t * 0.008;
  var brightness = 90 + Math.sin(ctx.t * 0.6) * 10;
  var c = colorAt(speed);
  for (var i = 0; i < ctx.count; i++) {
    ctx.set(i, c[0], c[1], brightness);
  }
},
meta: { name: 'breathe' }
};
})(),
"lesbian-Wave": (function(){

var COLORS = [
  [14, 100, 84],
  [24, 68, 94],
  [0, 0, 100],
  [322, 52, 82],
  [330, 97, 64]
];


function lerpColor(a, b, t) {
  var dh = b[0] - a[0];
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  return [
    ((a[0] + dh * t) % 360 + 360) % 360,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
}
function colorAt(pos) {
  var p = ((pos % 1) + 1) % 1;
  var scaled = p * COLORS.length;
  var idx = Math.floor(scaled);
  var mix = scaled - idx;
  var a = COLORS[idx % COLORS.length];
  var b = COLORS[(idx + 1) % COLORS.length];
  return lerpColor(a, b, mix);
}

return {
render: function(ctx) {
  for (var i = 0; i < ctx.count; i++) {
    var uv = ctx.uv(i);
    var phase = Math.sin(uv[0] * Math.PI * 2 - ctx.t * 2);
    var c = colorAt(uv[1] + ctx.t * 0.02);
    var b = 60 + 40 * (0.5 + 0.5 * phase);
    ctx.set(i, c[0], c[1], b);
  }
},
meta: { name: 'wave' }
};
})()
};
return {
  render: function(ctx) {
    var selected = Object.prototype.hasOwnProperty.call(modes, ctx.p.mode) ? modes[ctx.p.mode] : modes["pride-s-Rainbow"];
    selected.render(ctx);
  },
  meta: { name: "Pride", params: { mode: { default: "pride-s-Rainbow" } } }
};
})()
