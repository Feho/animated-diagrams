# Scene format

A scene is one JSON object. `build.mjs` validates it and reports every problem at once.

```json
{
  "title": "Login Request Flow",
  "summary": "Optional one or two sentences under the title. `backticks` become code.",
  "layout": "graph",
  "direction": "RIGHT",
  "diagram": [ "…nodes, edges, groups, one per line…" ],
  "steps": [ { "…": "…" } ]
}
```

| Field       | Required | Values                                                             |
|-------------|----------|--------------------------------------------------------------------|
| `title`     | yes      | 2–5 word name. Also the page title.                                |
| `summary`   | no       | Context line under the title.                                      |
| `layout`    | no       | `graph` (default) or `sequence`.                                   |
| `direction` | no       | Graph only: `RIGHT` (default), `DOWN`, `LEFT`, `UP`.               |
| `reveal`    | no       | `progressive` (default): boxes appear when the story first reaches them. `all`: the whole diagram appears after the title card. |
| `diagram`   | yes      | Array of lines (or one string with newlines). See below.           |
| `steps`     | yes      | Array of steps. See below.                                         |

## Diagram lines

Blank lines and lines starting with `#` are ignored. Ids are letters, digits, `_`, `.`, `-` and start
with a letter or `_`.

### Nodes

```
id: Label
id: Label | sub-label (kind)
```

The sub-label is shown smaller in monospace; use it for a file path, technology or type
(`routes/auth.ts`, `Postgres`, `Kafka topic`). The kind sets the shape:

| kind       | shape                     | use for                                   |
|------------|---------------------------|-------------------------------------------|
| `service`  | rounded box (default)     | services, modules, handlers, classes      |
| `fn`       | rounded box               | a single function                         |
| `client`   | box with window dots      | browser, mobile app, CLI, UI component    |
| `store`    | cylinder                  | databases, caches, files, object storage  |
| `queue`    | box with stacked bars     | queues, topics, streams, event buses      |
| `external` | dashed box                | third-party APIs, things you don't own    |
| `state`    | pill                      | states in a state machine                 |
| `actor`    | pill with a person glyph  | a human user                              |
| `data`     | document with folded corner | a data shape / artifact in a pipeline   |

In `sequence` layout, participants appear left to right in the order the nodes are declared.

### Edges (graph layout)

```
a -> b              solid, directed
a -> b: label       with a static label
a --> b             dashed, directed (async, events, optional paths)
a -- b              solid, undirected
```

Tokens can travel an edge in either direction, so declare each connection once. A flow between two
nodes needs an edge between them (in either direction), or the build fails. Sequence layout ignores edges.

### Groups (graph layout)

```
group api "API server": route, validate
```

Draws a labeled boundary around the listed nodes, for example a deployable, a process, a package or a
trust boundary. A node can be in at most one group, and groups don't nest.

## Steps

```json
{
  "title": "Look the user up by email",
  "caption": "One indexed query on `users.email`.",
  "flows": ["validate -> users: SELECT … WHERE email = $1"],
  "focus": ["validate"],
  "parallel": false,
  "code": { "file": "auth/password.ts", "line": 4, "lang": "typescript", "highlight": ["5-8"], "src": ["…", "…"] },
  "dataLabel": "Query parameters",
  "data": ["ada@example.com"]
}
```

| Field       | Required | Meaning                                                                                       |
|-------------|----------|-----------------------------------------------------------------------------------------------|
| `caption`   | yes      | 1–2 sentences. `backticks` become code.                                                       |
| `title`     | no       | Short name, shown in the step list. Falls back to the caption.                                |
| `flows`     | no       | Hops animated in this step, in order: `"a -> b: label"`, or `"a --> b: label"` for a response or async hop (dashed). In sequence layout `"a -> a: label"` is a self-call. |
| `parallel`  | no       | `true` animates all flows at once instead of one after another.                               |
| `focus`     | no       | Node ids to highlight with no movement (a component doing work). Flow endpoints are highlighted automatically; everything else dims. |
| `code`      | no       | `src` (string or array of lines, required), `file`, `line` (number of the first line, default 1), `lang` (highlight.js name: `typescript`, `python`, `go`, `rust`, `java`, `sql`, `bash`, …), `highlight` (line numbers or `"a-b"` ranges, using the real line numbers), `node` (which box the code opens next to; default: the last flow's target, else the first `focus` node). |
| `data`      | no       | Any JSON value (pretty-printed and colored) or a string (shown as-is). The payload at this moment. It rides along the step's first flow. |
| `dataLabel` | no       | Heading for the payload card. Default `Data`.                                                 |

## What the player does with a scene

Each step becomes one chapter on a timeline:

1. The chapter title slides in at the top left, and the first caption sentence appears as a subtitle.
2. Boxes involved for the first time pop in, and the edges between visible boxes draw themselves.
   The camera moves to frame everything the step touches.
3. The payload card appears at the first flow's source. If the previous step's card parked on that
   same node, it changes shape into the new payload instead, and the changed lines flash orange.
4. Flows play in order (or together with `parallel`): a token, or the payload card, travels the edge
   with its label while a trail draws behind it, and the target box pulses on arrival.
5. If there is code, the camera moves to that box and the excerpt opens next to it; highlighted
   lines light up one by one. Remaining caption sentences appear.
6. The chapter holds long enough to read the caption, then playback pauses until the viewer continues.
   Trails from earlier chapters stay faintly visible, so the route builds up.

After the last step, a recap pulls back to the whole diagram with the full route highlighted.

Sequence layout follows the messages down the page. When the participant boxes leave the frame,
their names stay pinned along the top.

Controls: Space play/pause, ← → previous/next step, drag the timeline to scrub, 0.5× / 1× / 1.5×
speed, and a "Pause after each step" toggle.
