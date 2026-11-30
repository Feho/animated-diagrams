# animated-diagrams

A Claude Code plugin that adds `/diagram`: ask how something in your code works and get an
**animated, step-through diagram** instead of a wall of text or a static picture.

```
/diagram how does a login request reach the database?
```

Claude traces the real code path, writes a small scene file, and publishes a page that plays like
an explainer video:

- the diagram builds itself up as the story reaches each part, and the camera follows the action
- the **payload** travels along the arrows as a card, and changes shape when the data changes
- the **real code** (file:line, key lines highlighted) opens next to the box doing the work
- subtitles explain each step, one sentence at a time
- a timeline you can scrub, with one chapter per step, pausing after each so you set the pace
- it works in light and dark themes

Two layouts cover most questions:

| Layout     | Good for                                                                            |
|------------|-------------------------------------------------------------------------------------|
| `graph`    | architecture, data flow, pipelines and data transformations, state machines         |
| `sequence` | who calls whom and in what order: request/response, retries, handshakes             |

## Install

```
/plugin marketplace add Feho/animated-diagrams
/plugin install animated-diagrams@animated-diagrams
```

The repository is private, so Claude Code needs GitHub access to it wherever you run the command.

## How it works

```
plugins/animated-diagrams/skills/diagram/
├── SKILL.md            how Claude should research, write and deliver a diagram
├── SCENE-FORMAT.md     the scene format (nodes, edges, groups, steps)
├── build.mjs           validates a scene and renders the page
├── scene-parser.cjs    shared parser/validator (Node and browser)
├── player.html         the player template (ELK layout, SVG, GSAP timeline and camera)
└── examples/           a graph and a sequence scene
```

Claude only writes the scene. The player and the build step stay the same for every diagram, so the
output looks the same each time and a malformed scene fails with clear errors instead of a broken page.

To try it by hand:

```bash
node plugins/animated-diagrams/skills/diagram/build.mjs \
  plugins/animated-diagrams/skills/diagram/examples/login-flow.json out/login.html --standalone
```

## Roadmap

- Next: GIF/MP4 export (record the player with headless Chromium) for READMEs, PRs and Slack
- Optional synthesized voice-over read from the captions
- Later: drill-down into sub-diagrams
