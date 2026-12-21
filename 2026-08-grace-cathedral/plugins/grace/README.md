# Grace

Plain HTML/JS/CSS galleries for the Grace Cathedral projects. Plugin `grace`
contains tabs `grace/grace` and `grace/gracepaint`.

- Seven ring-colour pairs × five shapes and ten motion looks.
- Sixteen gradient palettes × fourteen gradient modes.
- One `pattern.js`: `mode`, `outer` / `inner` hue-saturation pairs, and `stops`.
  `pair` and `gradient` retain the view's palette selections.
- `view/pairs.json`, `gradients.json`, and `looks.json` are editable catalogs.
  Palette edits change both swatches and pattern params when selected; adding a
  new rendering mode also requires implementing it in `pattern.js`.
- Choosing a pair recolours a running shape/motion look; choosing a gradient
  recolours a running gradient look. Otherwise swatches select the palette for
  the next matching look, without starting or replacing another family.
- All geometry comes from `ctx.polar`; no fixture counts or slot indices are
  baked into the pattern. The centre hue preserves the legacy rounded midpoint.

## Differences from the built-in tab

Use the **parent header Speed control** instead of a duplicate slider/reset in
the view. Thumbnails show the actual project geometry at 1×, capped at 10 fps,
and only visible thumbnails render. The bridge does not expose header speed or
receiver easing; the main grid still follows the host's speed/easing pipeline.
The original CSS ring and gradient swatches are retained by the Preview toggle.

Grace did not save its own kind of Looks; no Look migration is needed.

## GracePaint

`paint/pattern.js` is the parameterized built-in GracePaint renderer, using
`ctx.polar` on the actual project geometry. Its persistent params remain `anim`,
`flow`, `stops`, `paint`, `level` and `spin`, with the same defaults and flat
`[h0,s0,h1,s1,…]` paint array. Negative hue means unpainted. Painted panes and
gradients both receive transient `hueShift` / `satShift` audio offsets.

- `paint-tab.json` adds the second tab without changing any `.wavegrid` file.
- `view/paint.html`, `paint-controller.js`, `paint-model.js` and `paint.css`
  provide gradients, ring colours, the colour wheel / quick colours, fill,
  clear, flow / rotation-rate controls, twenty animated choreography tiles,
  start / stop and scoped Looks.
- `view/paint-anims.json`, `paint-flows.json`, `paint-spins.json` and
  `paint-quick-colors.json` are editable, alongside the existing sixteen
  `gradients.json` and seven `pairs.json` palettes. New rendering algorithms
  also need an implementation in `paint/pattern.js`.
- A pattern change starts GracePaint if stopped; running changes patch live
  params, preserving animation time. Gradient selection clears paint. Rings
  use the original `radius >= 0.8` outer / inner split, including the centre.
- Grid strokes and fill write hue/saturation only. Brush brightness, including
  Black, does **not** change painted brightness; choreography × `level` does.
  The colour wheel and quick colours use the host's shared `brush` / `setBrush`
  bridge, so Paint and GracePaint stay in sync. Black remembers the last lit
  brightness for the next quick-colour selection, just like the built-in.
- Live params are adopted except that local paint wins for 1,500 ms after a
  stroke, fill, clear, ring colour, gradient or Look recall. Other params still
  synchronize during that window.
- Looks save/recall/rename/delete are scoped by the host to `grace/gracepaint`.
  Saving while stopped stores `anim: "still"`; transient audio offsets are
  excluded. Recall pads/truncates paint at its original indices for the rig.
  Legacy built-in Looks are **not migrated** or made visible here.
- The host-owned `audio` binding maps Grace shifts and steps through
  `view/gradients.json`'s `stops`, clearing paint with `[]`. It runs without the
  iframe mounted, only for this active source, and cannot start a pattern.

Wavegrid main with the brush/audio bridge (#170) is required. The built-in
GracePaint, its legacy Looks and its audio consumer remain in core until a
separate removal/migration change. Both GracePaint tabs therefore appear for
now; the project-installed one follows Grace. Audio is unit-tested, not tested
with real playback. As with Grace, thumbnails are visible-only at 1× / 10 fps,
not synchronized to header speed/easing (those are not exposed by the bridge).

## Verification

Build the sibling Wavegrid checkout with `pnpm build`, then:

```sh
node --test 2026-08-grace-cathedral/grace.test.cjs 2026-08-grace-cathedral/gracepaint.test.cjs
```

Set `WAVEGRID_REPO` if the Wavegrid checkout is elsewhere. The frozen
`test/legacy-grace.cjs` baseline records its Wavegrid revision and generates every
old source without importing app code. QuickJS parity covers all 329 combinations
on all three project geometries at ten timestamps: 9,870 compared frames, checking
every hue, saturation and brightness channel. Mode/colour changes also exercise
`setPatternParam` without recompiling the new source. Tests cover catalog errors,
swatch equality, restored selections and malformed parameter fallbacks.

`test/legacy-grace-paint.cjs` freezes the built-in renderer/helpers/catalogs from
Wavegrid `0f40979`. GracePaint parity covers the full 16 × 8 × 4 × 20 cross-product
plus 2,061 painted/ring/audio-cleared cases per rig, at the same ten timestamps:
369,030 frames over all three rigs. Both renderers use a 200 ms budget so GC or
test-machine scheduling cannot masquerade as a colour difference. Every sandbox
error is rejected. Model tests cover empty/error cases, start/patch behavior,
paint echo timing, shared brush math, Look compatibility, and the declared audio
binding using Wavegrid's actual host cycling/active-only implementation.
