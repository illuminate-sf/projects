# USA 250

Project plugin `usa`, tab `usa/usa`, for Civic Center's 7×7 rig used July 3–4
for the 250th. All eight Civic Center project variants load this same plugin.

- `pattern.js` dispatches the original 18 static and 58 animated algorithms by
  the `mode` param. Mode IDs retain the original `usa-s-<name>` / `usa-<name>`
  selection IDs. Missing or unknown modes use Flag Classic.
- `view/tiles.json` is the editable catalog of groups, order, names, swatches and
  mode IDs. Adding a new algorithm also requires a renderer entry in `pattern.js`.
- `view/index.html`, `controller.js`, `model.js` and `style.css` provide the
  sandboxed iframe gallery, selection and animated-preview toggle, following
  Pride. Only visible thumbnails render. All tiles use the actual rig geometry.
- Speed uses the parent header, without the old duplicate slider/reset.
  Thumbnails run independently at 1×, capped at 10 fps; parent speed/easing are
  not exposed by the bridge. The grid still follows the host's speed/easing.
- The project-installed tab is visible (`showWhen: "always"`); the former
  built-in was hidden on all layouts. No legacy USA Look migration is needed:
  the built-in sent empty params and had no own-kind Look saving.

## Verification

Build a sibling Wavegrid checkout (`pnpm build`), then run:

```sh
node --test 2026-06-civic-center/usa.test.cjs
```

Set `WAVEGRID_REPO` for a different checkout path. `test/legacy-usa.json` freezes
all original generated sources from Wavegrid `7d73c5a`. QuickJS compares every
tile on all eight project layouts at ten timestamps: 6,080 frames, with every
hue/saturation/brightness difference required to be zero. Both renderers use a
200 ms test budget and sandbox errors fail the test. Additional cases exercise
live mode updates and invalid-mode fallback. Model tests cover catalog parity,
malformed/empty catalogs, restored selection and preview colours.
