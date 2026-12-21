# Civic Flows

Show plugin for the December Civic Center five frames (`../../civic-center-flows.wavegrid`).
It runs flow programs, stored as `@fbp/spec` graphs, over a depth map the operator paints.

## Tabs

- **Flows** lists the flow programs in `view/flows/`, draws the selected graph and
  starts it. Level scales brightness.
- **Depth Paint** is a touch canvas over the fixture field. Raise, Lower, Smooth and
  Flatten add dabs to the `edits` param; Undo removes the last stroke. A pasted
  height grid (`{ columns, rows, heights, extent }`) replaces the flow's terrain
  and current brushwork. The painted field can be copied out in the same shape
  and pasted back unchanged.

Both tabs drive the same pattern, so painting changes whatever flow is running.

## Flow programs

| Flow | What it does |
| --- | --- |
| Twin Peaks Contours | Contour bands climb two painted hills; hue follows height. |
| King Tide at City Hall | A slow tide floods low ground in Bay blue; dry ground stays gold. |
| Karl the Fog | Noise drifts west to east and pools in the valleys. |

A flow is `{ name, context, nodes, edges }` with `category:name` node types and
`meta {x, y}` positions, the same shape the Workspace flow graph saves. Unconnected
inputs take the node's props, then the defaults below. Edge source ports default to `value`.

| Type | Inputs (default) | Outputs |
| --- | --- | --- |
| `const:number` | `value` (0) | `value` |
| `in:time` | `speed` (1) | `value` = seconds × speed |
| `in:uv` | — | `u`, `v` of the fixture |
| `in:index` | — | `value` = index / (count − 1) |
| `math:add`, `math:sub` | `a`, `b` (0) | `value` |
| `math:mul` | `a`, `b` (1) | `value` |
| `math:abs`, `math:fract` | `in` (0) | `value` |
| `math:sine` | `in`, `freq` (1), `phase`, `amp` (1), `offset` | `value` |
| `math:mix` | `a` (0), `b` (1), `t` (0.5) | `value`, unclamped |
| `math:smoothstep` | `in`, `lo` (0), `hi` (1) | `value` |
| `math:noise` | `x`, `y`, `z`, `scale` (1) | `value`, from `ctx.noise` |
| `terrain:terraform` | prop `edits` | Adds its edits under the painted ones |
| `terrain:depth` | `u`, `v` (fixture), `gain` (1), `base` (0) | `value`, height at the point |
| `terrain:contour` | `in`, `bands` (6), `width` (0.18), `shift` | `value`, 1 on a band line |
| `terrain:tide` | `in`, `level`, `soft` (0.08) | `value`, 1 above the level |
| `core:graphOutput` | `h` (0), `s` (100), `b` (100) | Fixture color |

Edits use the shape `{ op, x, z, radius, strength?, targetHeight?, falloff? }`
with `op` one of `raise`, `lower`, `smooth`, `flatten` or `level`, and `x`, `z`, `radius`
normalized to the fixture field. Heights are clamped to −1…1 on a 24 × 24 grid.

An unknown node type is skipped; a graph without a reachable `core:graphOutput`, or
with a cycle, clears the fixtures.
