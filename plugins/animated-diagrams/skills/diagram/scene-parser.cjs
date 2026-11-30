// Parses and validates a diagram scene. Shared by build.mjs (Node) and the
// player (inlined into the HTML). Throws an Error listing every problem found.
(function () {
  var ID = "[A-Za-z_][\\w.-]*";
  var NODE_RE = new RegExp("^(" + ID + ")\\s*:\\s*(.+?)(?:\\s*\\((\\w+)\\))?$");
  var EDGE_RE = new RegExp("^(" + ID + ")\\s*(-->|->|--)\\s*(" + ID + ")(?:\\s*:\\s*(.+))?$");
  var GROUP_RE = new RegExp("^group\\s+(" + ID + ")\\s+\"([^\"]+)\"\\s*:\\s*(.+)$");
  var KINDS = ["service", "client", "store", "queue", "external", "fn", "state", "data", "actor"];

  function lines(v) {
    if (v == null) return [];
    var arr = Array.isArray(v) ? v : String(v).split("\n");
    return arr.map(function (l) { return String(l).trim(); }).filter(function (l) { return l && !l.startsWith("#"); });
  }

  function parseFlow(f, where, errors) {
    if (typeof f === "string") {
      var m = f.trim().match(EDGE_RE);
      if (!m) { errors.push(where + ': cannot read flow "' + f + '" (expected "a -> b: label" or "a --> b: label")'); return null; }
      return { from: m[1], to: m[3], label: m[4] || "", reply: m[2] === "-->" };
    }
    if (Array.isArray(f)) return { from: f[0], to: f[1], label: f[2] || "", reply: false };
    if (f && typeof f === "object") return { from: f.from, to: f.to, label: f.label || "", reply: !!f.reply };
    errors.push(where + ": flow must be a string, array or object");
    return null;
  }

  function parseScene(raw) {
    var errors = [];
    if (!raw || typeof raw !== "object") throw new Error("Scene must be a JSON object");
    var layout = raw.layout || "graph";
    if (layout !== "graph" && layout !== "sequence") errors.push('layout must be "graph" or "sequence", got "' + layout + '"');
    var direction = String(raw.direction || "RIGHT").toUpperCase();
    if (["RIGHT", "DOWN", "LEFT", "UP"].indexOf(direction) < 0) errors.push("direction must be RIGHT, DOWN, LEFT or UP");
    if (!raw.title) errors.push("title is required");

    var nodes = [], nodeById = {}, edges = [], groups = [], inGroup = {};
    lines(raw.diagram).forEach(function (l, i) {
      var where = "diagram line " + (i + 1) + ' ("' + l + '")';
      var g = l.match(GROUP_RE);
      if (g) {
        var members = g[3].split(/[\s,]+/).filter(Boolean);
        groups.push({ id: g[1], label: g[2], members: members });
        return;
      }
      var e = l.match(EDGE_RE);
      if (e) { edges.push({ from: e[1], to: e[3], label: e[4] || "", dashed: e[2] !== "->", directed: e[2] !== "--" }); return; }
      var n = l.match(NODE_RE);
      if (n) {
        if (nodeById[n[1]]) { errors.push(where + ': node "' + n[1] + '" is declared twice'); return; }
        var kind = n[3] || "service";
        if (KINDS.indexOf(kind) < 0) errors.push(where + ': unknown kind "' + kind + '" (use one of ' + KINDS.join(", ") + ")");
        var parts = n[2].split("|");
        var node = { id: n[1], label: parts[0].trim(), sub: (parts[1] || "").trim(), kind: kind };
        nodes.push(node); nodeById[node.id] = node;
        return;
      }
      errors.push(where + ': not a node ("id: Label | sub (kind)"), edge ("a -> b: label") or group (group id "Label": a, b)');
    });
    if (!nodes.length) errors.push("diagram declares no nodes");

    edges.forEach(function (e) {
      [e.from, e.to].forEach(function (id) { if (!nodeById[id]) errors.push('edge "' + e.from + " -> " + e.to + '": unknown node "' + id + '"'); });
    });
    groups.forEach(function (g) {
      g.members.forEach(function (id) {
        if (!nodeById[id]) errors.push('group "' + g.id + '": unknown node "' + id + '"');
        else if (inGroup[id]) errors.push('node "' + id + '" is in two groups');
        else inGroup[id] = g.id;
      });
    });

    function findEdge(from, to) {
      for (var i = 0; i < edges.length; i++) {
        var e = edges[i];
        if (e.from === from && e.to === to) return { index: i, reverse: false };
        if (e.from === to && e.to === from) return { index: i, reverse: true };
      }
      return null;
    }

    var steps = (raw.steps || []).map(function (s, i) {
      var where = "step " + (i + 1);
      if (!s || typeof s !== "object") { errors.push(where + " must be an object"); return null; }
      if (!s.caption) errors.push(where + ": caption is required");
      var flows = (s.flows || []).map(function (f, j) { return parseFlow(f, where + " flow " + (j + 1), errors); }).filter(Boolean);
      flows.forEach(function (f) {
        [f.from, f.to].forEach(function (id) { if (!nodeById[id]) errors.push(where + ': flow uses unknown node "' + id + '"'); });
        if (layout === "graph" && nodeById[f.from] && nodeById[f.to]) {
          var found = findEdge(f.from, f.to);
          if (!found) errors.push(where + ": flow " + f.from + " -> " + f.to + " has no edge to travel along; add one to the diagram");
          else { f.edge = found.index; f.reverse = found.reverse; }
        }
      });
      var focus = s.focus || [];
      focus.forEach(function (id) { if (!nodeById[id]) errors.push(where + ': focus uses unknown node "' + id + '"'); });
      var code = null;
      if (s.code) {
        if (!s.code.src) errors.push(where + ": code.src is required when code is given");
        if (s.code.node && !nodeById[s.code.node]) errors.push(where + ': code.node uses unknown node "' + s.code.node + '"');
        code = {
          node: s.code.node || "",
          file: s.code.file || "", line: s.code.line || 1, lang: s.code.lang || "",
          src: Array.isArray(s.code.src) ? s.code.src.join("\n") : String(s.code.src || ""),
          highlight: s.code.highlight || []
        };
      }
      return {
        title: s.title || "", caption: s.caption || "", flows: flows, focus: focus,
        parallel: !!s.parallel, code: code,
        data: s.data === undefined ? null : s.data, dataLabel: s.dataLabel || "Data"
      };
    }).filter(Boolean);
    if (!steps.length) errors.push("scene needs at least one step");

    if (errors.length) throw new Error("Scene has " + errors.length + " problem(s):\n- " + errors.join("\n- "));
    return {
      title: raw.title, summary: raw.summary || "", layout: layout, direction: direction,
      reveal: raw.reveal === "all" ? "all" : "progressive",
      nodes: nodes, edges: edges, groups: groups, inGroup: inGroup, steps: steps
    };
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { parseScene: parseScene };
  else window.parseScene = parseScene;
})();
