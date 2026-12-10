// Pure logic: catalog parsing/printing, capability checks, viewer reducer.
const KEYS = ["title", "description", "tags", "source", "image", "alt", "demo", "requires", "device"];
const DEVICES = ["phone", "browser"];
const list = (v) => v.split(",").map((s) => s.trim()).filter(Boolean);

export function parseCatalog(text) {
  const raw = [];
  let cur = null;
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith("#")) continue;
    const syntax = (message) => ({ entries: [], errors: [{ kind: "syntax", line: i + 1, message }] });
    if (line === "[project]") { cur = {}; raw.push(cur); continue; }
    const m = line.match(/^(\w+):\s*(.*)$/);
    if (!m) return syntax("Unrecognized line");
    if (!cur) return syntax("Key before first [project]");
    if (!KEYS.includes(m[1])) return syntax(`Unknown key "${m[1]}"`);
    if (m[1] in cur) return syntax(`Duplicate key "${m[1]}"`);
    if (m[1] === "device" && !DEVICES.includes(m[2].trim())) return syntax('device must be "phone" or "browser"');
    cur[m[1]] = m[2].trim();
  }
  const entries = [], errors = [];
  raw.forEach((r, n) => {
    const name = r.title || `entry #${n + 1}`;
    const missing = ["title", "description"].filter((f) => !r[f]);
    if (r.image && !r.alt) missing.push("alt");
    missing.forEach((field) => errors.push({ kind: "missing", entry: name, field }));
    if (missing.length) return;
    const e = { title: r.title, description: r.description, tags: list(r.tags || "") };
    if (r.source) e.source = r.source;
    if (r.image) { e.image = r.image; e.alt = r.alt; }
    if (r.demo) e.demo = r.demo;
    if (r.device) e.device = r.device;
    if (r.requires) e.requires = list(r.requires);
    entries.push(e);
  });
  return { entries, errors };
}

export function printCatalog(entries) {
  return entries.map((e) => {
    const out = ["[project]", `title: ${e.title}`, `description: ${e.description}`];
    if (e.tags?.length) out.push(`tags: ${e.tags.join(", ")}`);
    if (e.source) out.push(`source: ${e.source}`);
    if (e.image) out.push(`image: ${e.image}`, `alt: ${e.alt}`);
    if (e.demo) out.push(`demo: ${e.demo}`);
    if (e.device) out.push(`device: ${e.device}`);
    if (e.requires?.length) out.push(`requires: ${e.requires.join(", ")}`);
    return out.join("\n");
  }).join("\n\n") + "\n";
}

export const checkCapabilities = (required, env) => required.filter((c) => !env[c]);

export function fallbackContent(entry) {
  const out = {};
  if (entry.source) out.source = entry.source;
  if (entry.description) out.description = entry.description;
  return out;
}

export function controlLabel(action, title) {
  const full = `${action}: ${title}`;
  return full.length <= 80 ? full : full.slice(0, 79) + "…";
}

// `seq` is the last issued sessionId; it makes every new session id unique.
export const initialState = { status: "closed", seq: 0 };

export function viewerReducer(s, ev) {
  const start = (entryId, restarting) =>
    ({ status: "loading", entryId, sessionId: s.seq + 1, seq: s.seq + 1, restarting });
  const same = (e) => e.sessionId === s.sessionId;
  switch (ev.type) {
    case "LAUNCH":
      if (ev.missing.length)
        return { status: "error", entryId: ev.entryId, sessionId: s.seq + 1, seq: s.seq + 1, reason: "unsupported", missing: ev.missing };
      return start(ev.entryId, false);
    case "LOADED":
      return s.status === "loading" && same(ev) ? { status: "running", entryId: s.entryId, sessionId: s.sessionId, seq: s.seq } : s;
    case "TIMEOUT":
    case "FAILED":
      if (s.status !== "loading" || !same(ev)) return s;
      return { status: "error", entryId: s.entryId, sessionId: s.sessionId, seq: s.seq,
        reason: s.restarting ? "restartFailed" : ev.type === "TIMEOUT" ? "timeout" : "failed" };
    case "RETRY":
      return s.status === "error" && (s.reason === "timeout" || s.reason === "failed") ? start(s.entryId, false) : s;
    case "RESTART":
      return s.status === "running" || (s.status === "error" && s.reason === "restartFailed") ? start(s.entryId, true) : s;
    case "CLOSE":
      return { status: "closed", seq: s.seq };
    default:
      return s;
  }
}
