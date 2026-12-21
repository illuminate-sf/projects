// Wave Grid plugin view bridge: {wg: 1, type, ...fields} messages to and from the host.
(function() {
  var handlers = {};
  window.Bridge = {
    send: function(type, fields) { parent.postMessage(Object.assign({ wg: 1, type: type }, fields || {}), '*'); },
    on: function(type, fn) { handlers[type] = fn; }
  };
  addEventListener('message', function(event) {
    var m = event.data;
    if (event.source !== parent || !m || m.wg !== 1 || !handlers[m.type]) return;
    handlers[m.type](m);
  });
  addEventListener('load', function() {
    new ResizeObserver(function() { Bridge.send('resize', { height: Math.ceil(document.documentElement.scrollHeight) }); }).observe(document.body);
  });
})();
