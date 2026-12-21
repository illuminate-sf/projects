(function (root) {
  'use strict';
  function catalog(raw) {
    if (!Array.isArray(raw) || !raw.length) throw new Error('The Pride catalog must contain groups');
    const modes = new Set();
    for (const group of raw) {
      if (!group || typeof group.label !== 'string' || !Array.isArray(group.tiles) || !group.tiles.length) throw new Error('Invalid Pride group');
      for (const tile of group.tiles) {
        if (!tile || typeof tile.mode !== 'string' || !tile.mode || modes.has(tile.mode) || typeof tile.name !== 'string' || typeof tile.gradient !== 'string') throw new Error('Invalid or duplicate Pride tile');
        modes.add(tile.mode);
      }
    }
    return raw;
  }
  function mode(params, groups) {
    const tiles = groups.flatMap(group => group.tiles);
    return tiles.some(tile => tile.mode === params?.mode) ? params.mode : tiles[0]?.mode;
  }
  function hsv(hue, saturation, brightness) {
    const h = ((hue % 360) + 360) % 360 / 60;
    const s = Math.max(0, Math.min(100, saturation)) / 100;
    const v = Math.max(0, Math.min(100, brightness)) / 100;
    const c = v * s, x = c * (1 - Math.abs(h % 2 - 1)), m = v - c;
    const rgb = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h)];
    return 'rgb(' + rgb.map(channel => Math.round((channel + m) * 255)).join(',') + ')';
  }
  const api = { catalog, mode, hsv };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PrideModel = api;
})(typeof window === 'undefined' ? globalThis : window);
