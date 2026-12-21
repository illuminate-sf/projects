# Palace plugin

One geometry-independent pattern and a plain HTML/CSS/JS view for both Palace
project files. Requires Wavegrid with `ctx.kind`, sandboxed plugin views, and
credentialless CORS on plugin assets (`feat/plugin-assets-cors` until merged).

The four sections reproduce the built-in Palace scenes, colour building blocks,
motions and painting. Catalogs are editable JSON under `view/`: `scenes.json`,
`gradients.json`, `duos.json`, `motions.json`, and `choices.json`. No build step.
Malformed/missing assets show a load error instead of a partially working view.

The host owns pattern execution and scoped Look storage. The view sends only
bridge commands, never credentials or code. Choose a scene to start; subsequent
changes update parameters. A scene/gradient/duo clears paint, keeping trims.
Paint from the main grid works on every section, with 1.5 seconds of echo
protection. By default it uses the grid brush; choosing a colour in the view
selects a view-local brush for grid touches and fills. Brightness still comes
from motion and trims, as in built-in Palace. The bridge does not expose setters
for the parent's brush or its preview speed/easing; the view's animated thumbnails
are raw pattern output at 1×, at most 10 fps, only while visible. Main output still
uses the host's global speed/fade/brightness pipeline.

Looks are tagged by the host as `palace/palace`. Recall resizes paint to the
current fixture count; saved arrays remain portable between the 24- and
32-fixture projects. The legacy `kind: "palace"` parameter is retained for pattern
compatibility, not used for Look ownership. `hueShift` and all original pattern
parameter names and shapes remain supported.

Verification (after building a sibling Wavegrid checkout):

```sh
node --test 2026-11-palace-of-fine-arts/palace.test.cjs
# Or set WAVEGRID_REPO to another built checkout.
```

This tests controller state helpers, catalog parity, and the old and new sources
in the actual shared QuickJS sandbox across both embedded project layouts.
