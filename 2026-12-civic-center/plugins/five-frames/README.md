# Five Frames

Prebuilt animations for the Civic Center layout: five frames, each a line of six cannons, laid out as six columns by five rows. The plugin adds two tabs, **Five Frames** (animations) and **Frames Paint** (GracePaint-style gradients and per-cannon paint), sharing one parameterized `pattern.js` that runs in Wave Grid's sandbox. All five frames are always present: there is no per-frame on/off mask.

## How the layout is used

- A **frame** is a layout row (F1–F5). A **tier** (shown as **Positions** in the panel) is a layout column: the cannon at the same position in every frame.
- The layout is drawn as seen facing City Hall: F1 (closest to City Hall) is the top row and F5 the bottom, and each row reads left to right, so fixtures are numbered 0–5 along F1, 6–11 along F2, and so on.
- Every animation is written against a group index and a position inside that group, so each one can run across frames (the default) or across tiers (Advanced → Run across).
- Colour comes from a gradient laid over the physical field by a **colour layout**, independent of the animation axis:

| Layout | Colour |
| --- | --- |
| By frame | One colour per frame, F1 → F5 along the gradient (a five-stop gradient gives stop *n* to frame *n*) |
| Along | The gradient runs along every frame, left to right |
| Diagonal | Corner to corner |
| From centre | The middle of the field out to the corners |
| Flow | The gradient travels from frame to frame |
| Drift | The gradient travels along the frames |
| Swirl | The gradient wrapped round the field's centre, turning |
| Tide | The whole field one colour, drifting through the gradient |

  Moving layouts take 24 s per lap at colour speed 1. Painted cannons keep their own colour in every animation.
- Geometry comes from `ctx.xy(i)` / `ctx.cols` / `ctx.rows`, so the pattern follows the resolved layout rather than assuming fixture order.

## Animations

| Group | Animation | What it does |
| --- | --- | --- |
| Across the frames | Frame by Frame | Exactly one frame at a time, F1 → F5 |
| | Ping Pong | One frame runs to the end and back |
| | Comet | A soft head sweeps the frames with a fading tail |
| | Stack Up | Frames switch on one by one, then off in order |
| | Bloom | Opens from the middle frame out to the edges and back |
| | Call & Response | Odd and even frames alternate |
| | Roll Call | Each frame takes the lead while the others glow at 15% |
| Along the frames | Waterfall | Light runs along every frame, offset frame to frame |
| | Rising Tide | All frames fill from one end, then drain |
| | Relay | One beam snakes along F1, back along F2, along F3… |
| | Staircase | A diagonal wave climbs across all thirty cannons |
| The whole field | Spiral | Winds in from the outer cannons to the heart of the field, then unwinds |
| | Ripple | Rings spread from the centre of F3 out to the corners |
| | Crossing | Two diagonal waves pass through each other in an X |
| | Checkerboard | Every other cannon swaps on the beat |
| | One by One | Cannons join one at a time until all thirty shine, then leave in reverse |
| Colour in motion | Colour Wash | Every cannon bright while the gradient rolls frame to frame |
| | Colour Chase | The gradient runs along every frame at full brightness |
| | Pinwheel | Colours turn around the middle of the field |
| | Kaleidoscope | Mirrored colours bloom out from the centre |
| | Breathe | The whole field drifts through the gradient, breathing gently |
| | Confetti | Each cannon jumps to a new gradient colour on the beat |
| All together | Solid | Every cannon on: just the colours (not in Show Program by default) |
| | Heartbeat | Every frame pulses lub-dub |
| | Sparkle | Random cannons twinkle |
| | Many → One | Frames start in their own colours, gather into the first colour, then part |
| | Show Program | Plays the `program` list in turn, `hold` beats each, crossfading from one to the next over two beats |

## Panel

### Five Frames tab

- **Gradients** (`view/gradients.json`: the show's own plus the Grace Cathedral and Palace of Fine Arts sets), single **Colours** (`view/colors.json`) and **Colour layout** (`view/layouts.json`).
- **Tiles**: small live previews drawn by the shipped `pattern.js` on the real layout, named underneath (the description is the tooltip); tap to start.
- **Level** and **Stop** sit at the top, so Stop is reachable without scrolling.
- **Advanced**: run across frames or positions (tiers), direction, colour speed (`view/spins.json`), tempo (beats per minute), lowest glow, trail and program hold. The header Speed control scales everything.

Edits apply live while the pattern runs and are held until a tile is tapped when it is stopped.

### Frames Paint tab

Modelled on Grace Cathedral's GracePaint (`paint: true`):

- A live 6 × 5 field at the top; in **Paint** mode, touch or drag across cannons to paint them with the brush. Painting on the main grid works too.
- **Gradients**: the same gradients, colours, layouts and colour speeds as the Five Frames tab. Picking a gradient or colour clears paint.
- **Paint**: colour wheel, quick colours, **Fill all**; **Clear paint** returns every cannon to the gradient.
- **Animation**: every Five Frames animation, so painted colours can run through any of them.
- **Looks**: save, recall, rename and delete scoped Looks.

Edits in this tab apply live and start the pattern, as in GracePaint.

## Parameters

| Param | Default | Meaning |
| --- | --- | --- |
| `anim` | `step` | Animation id (see `meta.modes`) |
| `colors` | Human Rights gradient | Gradient stops `[[hue, sat], …]`, up to 12 |
| `palette` | `Human Rights` | Gradient or colour name, kept for the panel |
| `layout` | `frame` | Colour layout (see `meta.layouts`) |
| `spin` | `1` | Colour speed for moving layouts, 0–4 |
| `paint` | `[]` | Per-cannon `[hue, sat, …]`; a negative hue leaves that cannon on the gradient |
| `level` | `100` | Overall brightness, 0–100 |
| `glow` | `40` | Lowest brightness of a lit cannon, 0–80; the lasers look dead well above 0%, so fades start here and finished fades go dark |
| `tempo` | `120` | Beats per minute; one step per beat |
| `trail` | `0.5` | Length of fading tails, 0–1 |
| `axis` | `frames` | `frames` or `tiers` |
| `reverse` | `false` | Run F5 → F1 (or right → left for tiers) |
| `program` | every animation except Solid | Sequence for Show Program |
| `hold` | `16` | Beats per animation in Show Program |

## Editing

Add an animation by adding a function to `MODES` and its id to `ORDER` in `pattern.js`, then a tile in `view/catalog.json`. Gradients, colours, layouts and colour speeds are plain data in `view/gradients.json`, `view/colors.json`, `view/layouts.json` and `view/spins.json`; a new layout also needs a function in `LAYOUTS` in `pattern.js`. `view/shared.js` holds the host bridge, catalog loading and preview drawing used by both tabs.

## Tests

```sh
node --test 2026-12-civic-center/five-frames.test.cjs
```

The Wave Grid integration tests (project loading, QuickJS on the real layout, frame labels) use a built Wave Grid checkout at `../wavegrid` or `WAVEGRID_REPO`.
