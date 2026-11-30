---
name: diagram
description: Explain how something in the code works with an animated, step-through diagram (request flows, data moving between components, call sequences, state machines, pipelines). Use only when the user runs /diagram or explicitly asks for an animated diagram.
disable-model-invocation: true
argument-hint: <what to explain, e.g. "how a login request reaches the database">
---

# Animated diagram

The user learns visually. Turn the question into a short **scene** (JSON), build it into the
player page with `build.mjs`, and publish that page. You write only the scene; the player handles
layout, motion, step controls, code and payload panels, and light/dark themes.

Files in this skill's base directory:
- `SCENE-FORMAT.md`: the scene format. **Read it before writing a scene.**
- `build.mjs`: validates a scene and renders the page.
- `examples/login-flow.json` (graph) and `examples/webhook-retry.json` (sequence): complete scenes to copy from.

## 1. Find the real flow

Read the code that answers the question. Don't draw from memory or from file names. Trace the actual
path: entry point → each hop → where data is stored or returned. Note the file and line of each hop as
you go; you need them for the code excerpts.

Pick one level of abstraction and stay at it. A box is a service *or* a module *or* a function, not a
mix. Aim for **5–12 nodes** and **4–10 steps**. If the honest answer needs more, cover the top level
now and tell the user which part could be its own follow-up `/diagram`.

## 2. Choose the layout

- `sequence`: "who calls whom, in what order", with request/response pairs between up to ~6
  participants, retries, timeouts, handshakes.
- `graph` (default): everything else. Architecture and data flow (use `group` for deployables or
  boundaries), pipelines and data transformations (`direction: RIGHT`, a payload on every step),
  state machines (`state` nodes, one transition per step, `focus` on the new state).

## 3. Write the scene

Write it to a scratch location (the session scratchpad if there is one, otherwise a temp dir), not into
the user's repo unless they ask to keep it.

- **One idea per step.** Title ≤ 7 words; caption 1–2 plain sentences that say *why*, not only what.
  Put identifiers in backticks.
- **Code excerpts are copied verbatim** from the files you read, with the real start `line` and
  `highlight` on the lines that matter. 3–10 lines. Never invent code for a real project.
- **Payloads show the data at that moment**, derived from types, schemas, fixtures or tests. When you
  had to make values up, make them obviously illustrative and say so in the summary.
- Flow labels are short (≤ 32 chars): the call, message or data name.
- Use `-->` for responses, async or fire-and-forget hops; `parallel: true` when hops really run concurrently;
  `focus` for a step where a component works without sending anything.

## 4. Build

```bash
node <base-dir>/build.mjs <scene.json> <out.html>
```

It prints `OK` and a summary, or lists every problem (unknown node, flow with no edge to travel on, …).
Fix the scene and rebuild until it passes.

## 5. Deliver

- **With the Artifact tool:** publish `<out.html>` with icon `diagram` and a one-sentence `description`.
  To revise a diagram, rebuild to the **same** out path and publish it again so the link stays the same.
- **Without it:** rebuild with `--standalone` and give the user the file path to open in a browser.

Reply with the link and at most two lines: what the diagram covers and anything you assumed or left out.
Don't repeat the step captions in chat; they're on the page.
