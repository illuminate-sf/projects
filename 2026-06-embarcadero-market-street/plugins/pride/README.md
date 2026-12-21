# Pride

Open `../../embarcadero-market-street.wavegrid` with a Wavegrid version supporting
plugin views and credentialless plugin-asset CORS. The project adds one Pride
tab: 10 static Pride tiles, 6 animated Pride tiles, 5 Trans tiles, 3 static
Lesbian tiles and 5 animated Lesbian tiles.

`pattern.js` is one geometry-independent sandbox pattern. Its `mode` param is
the tile ID in `view/tiles.json`; unknown modes fall back to `pride-s-Rainbow`.
The mode table contains the original renderers verbatim, avoiding visual drift.
The host fetches this fixed pattern; the view never submits code over the bridge.

Edit `view/tiles.json` to rename, reorder, regroup or hide tiles and change their
CSS swatches. A new mode also needs a renderer in `pattern.js`. The view has no
build step, renders labels as text, and evaluates previews only inside its
opaque-origin iframe. The Preview button switches between live fixture previews
and the original static swatches. Off-screen tiles are skipped; previews are
capped at 10 fps.

## Differences

- Speed is controlled by the **parent header**, not a duplicate slider/reset in
  the view. The bridge does not expose global speed; thumbnails run at 1×,
  while the main grid follows the header speed as usual.
- Selecting a tile starts that mode through the bridge, as the original gallery
  did. The view adds no painting or saved-Look UI: neither existed in Pride.

## Tests

With the Wavegrid workspace built in the sibling `wavegrid` checkout:

```sh
node --test 2026-06-embarcadero-market-street/pride.test.cjs
```

Set `WAVEGRID_REPO` to use another checkout. `test/legacy-pride.json` is a frozen
snapshot extracted from the built-in `pride-tab.tsx`; its `wavegridRevision`
records the source commit, so tests remain runnable after that component is
deleted. Every one of its 29 renderers is compared against the new pattern over
10 timestamps in the shared QuickJS sandbox, plus selection/fallback tests.
