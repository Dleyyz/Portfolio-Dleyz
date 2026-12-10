import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { parseCatalog, printCatalog, viewerReducer, initialState, checkCapabilities, fallbackContent, controlLabel } from "../catalog.js";

const entry = (extra = "") => `[project]\ntitle: T\ndescription: D\n${extra}`;
const syntaxError = (line, message) => ({ entries: [], errors: [{ kind: "syntax", line, message }] });

describe("parseCatalog: empty and ignorable input", () => {
  test("empty text gives no entries and no errors", () => {
    assert.deepEqual(parseCatalog(""), { entries: [], errors: [] });
  });

  test("comments only gives no entries and no errors", () => {
    assert.deepEqual(parseCatalog("# one\n  # two\n"), { entries: [], errors: [] });
  });

  test("blank lines are ignored", () => {
    const { entries, errors } = parseCatalog(`\n\n${entry()}\n\n   \n`);
    assert.equal(entries.length, 1);
    assert.deepEqual(errors, []);
  });
});

describe("parseCatalog: syntax errors report the 1-based line and no entries", () => {
  test("duplicate key", () => {
    const text = "[project]\ntitle: A\ntitle: B\ndescription: D";
    assert.deepEqual(parseCatalog(text), syntaxError(3, 'Duplicate key "title"'));
  });

  test("key before first [project]", () => {
    assert.deepEqual(parseCatalog("# c\n\ntitle: A"), syntaxError(3, "Key before first [project]"));
  });

  test("unknown key", () => {
    assert.deepEqual(parseCatalog(entry("color: red")), syntaxError(4, 'Unknown key "color"'));
  });

  test("unrecognized line", () => {
    assert.deepEqual(parseCatalog(entry("just some words")), syntaxError(4, "Unrecognized line"));
  });

  test("an earlier valid entry is not returned when a later line is bad", () => {
    const result = parseCatalog(`${entry()}\n${entry("bogus: 1")}`);
    assert.deepEqual(result.entries, []);
    assert.equal(result.errors[0].line, 8);
  });
});

describe("parseCatalog: device", () => {
  test("device: browser parses", () => {
    assert.equal(parseCatalog(entry("device: browser")).entries[0].device, "browser");
  });

  test("device: phone parses", () => {
    assert.equal(parseCatalog(entry("device: phone")).entries[0].device, "phone");
  });

  test("no device key leaves no device field", () => {
    const [e] = parseCatalog(entry()).entries;
    assert.equal("device" in e, false);
  });

  for (const [label, value] of [["tablet", "device: tablet"], ["Phone", "device: Phone"], ["empty", "device:"]]) {
    test(`device value ${label} is a syntax error with the line number`, () => {
      const { entries, errors } = parseCatalog(entry(value));
      assert.deepEqual(entries, []);
      assert.equal(errors.length, 1);
      assert.equal(errors[0].kind, "syntax");
      assert.equal(errors[0].line, 4);
    });
  }
});

describe("printCatalog: device line", () => {
  const base = { title: "T", description: "D", tags: [], demo: "https://example.com/d", requires: ["webgl"] };

  test("device line directly follows the demo line", () => {
    const lines = printCatalog([{ ...base, device: "browser" }]).split("\n");
    const i = lines.indexOf("demo: https://example.com/d");
    assert.notEqual(i, -1);
    assert.equal(lines[i + 1], "device: browser");
  });

  test("device line is absent when the entry has none", () => {
    assert.doesNotMatch(printCatalog([base]), /device:/);
  });

  test("printed device survives a parse round trip", () => {
    const [e] = parseCatalog(printCatalog([{ ...base, device: "phone" }])).entries;
    assert.equal(e.device, "phone");
  });
});

// Shared generators. A value is one line with no leading/trailing whitespace.
// Line terminators (incl. U+2028/U+2029) are excluded.
const value = fc.string({ unit: "grapheme" }).filter((s) => s === s.trim() && !/[\r\n\u2028\u2029]/.test(s));
const text = value.filter((s) => s.length > 0);
const item = text.filter((s) => !s.includes(","));
const maybe = (arb) => fc.option(arb, { nil: undefined });

const entryArb = fc
  .record({
    title: text,
    description: text,
    tags: fc.array(item, { maxLength: 4 }),
    source: maybe(text),
    demo: maybe(text),
    device: maybe(fc.constantFrom("phone", "browser")),
    requires: maybe(fc.array(item, { minLength: 1, maxLength: 4 })),
  })
  .map((e) => Object.fromEntries(Object.entries(e).filter(([, v]) => v !== undefined)));

describe("Feature: android-app-live-demos, Property 1: Catalog round trip", () => {
  test("parseCatalog(printCatalog(entries)) returns the same entries and no errors", () => {
    // **Validates: Requirements 1.1, 7.2, 7.3, 7.6, 7.7, 7.11**
    fc.assert(
      fc.property(fc.array(entryArb, { maxLength: 6 }), (entries) => {
        const result = parseCatalog(printCatalog(entries));
        assert.deepEqual(result.errors, []);
        assert.deepEqual(result.entries, entries);
      }),
      { numRuns: 200 },
    );
  });
});

describe("Feature: android-app-live-demos, Property 2: Syntax errors report the first bad line and no partial entries", () => {
  // Not blank, not a comment, not "[project]", and no ":" so it can never be a "key: value" line.
  const invalidLine = fc
    .tuple(fc.constantFrom("", " ", "\t", "  "), text.filter((s) => !s.includes(":") && !s.startsWith("#") && s !== "[project]"))
    .map(([indent, body]) => indent + body);

  test("one or more invalid lines inserted anywhere yield zero entries and one error at the first of them", () => {
    // **Validates: Requirements 7.5**
    fc.assert(
      fc.property(
        fc.array(entryArb, { maxLength: 6 }),
        fc.array(invalidLine, { minLength: 1, maxLength: 3 }),
        fc.nat(),
        (entries, bad, pos) => {
          const lines = printCatalog(entries).split("\n");
          const at = pos % (lines.length + 1);
          lines.splice(at, 0, ...bad);
          const result = parseCatalog(lines.join("\n"));
          assert.deepEqual(result.entries, []);
          assert.equal(result.errors.length, 1);
          assert.equal(result.errors[0].kind, "syntax");
          assert.equal(result.errors[0].line, at + 1);
        },
      ),
      { numRuns: 200 },
    );
  });
});

describe("Feature: android-app-live-demos, Property 3: Incomplete entries are reported and the rest survive", () => {
  test("one entry with title or description removed or blank gives one missing error and the others survive in order", () => {
    // **Validates: Requirements 7.4**
    fc.assert(
      fc.property(
        fc.array(entryArb, { minLength: 1, maxLength: 6 }),
        fc.nat(),
        fc.constantFrom("title", "description"),
        fc.constantFrom("omit", "blank"),
        (entries, pos, field, how) => {
          const n = pos % entries.length;
          // printCatalog prints "[project]", then title, then description, one per line.
          const lines = printCatalog([entries[n]]).trimEnd().split("\n");
          const idx = field === "title" ? 1 : 2;
          if (how === "omit") lines.splice(idx, 1);
          else lines[idx] = `${field}:`;
          const blocks = entries.map((e, i) => (i === n ? lines.join("\n") + "\n" : printCatalog([e])));
          const result = parseCatalog(blocks.join("\n"));
          const name = field === "title" ? `entry #${n + 1}` : entries[n].title;
          assert.deepEqual(result.errors, [{ kind: "missing", entry: name, field }]);
          assert.deepEqual(result.entries, entries.filter((_, i) => i !== n));
        },
      ),
      { numRuns: 200 },
    );
  });
});

// Viewer generators, reused by the viewerReducer properties.
// `seq` is the last issued sessionId, so every state with a sessionId has seq >= sessionId.
const idArb = fc.nat({ max: 1000 });
const capArb = fc.constantFrom("wasm", "webgl", "webaudio", "sab");
const sessionArb = idArb.chain((sessionId) => fc.nat({ max: 5 }).map((n) => ({ sessionId, seq: sessionId + n })));

const closedArb = fc.nat({ max: 1000 }).map((seq) => ({ status: "closed", seq }));
const loadingArb = fc
  .tuple(idArb, sessionArb, fc.boolean())
  .map(([entryId, s, restarting]) => ({ status: "loading", entryId, ...s, restarting }));
const runningArb = fc.tuple(idArb, sessionArb).map(([entryId, s]) => ({ status: "running", entryId, ...s }));
const errorArb = fc
  .tuple(idArb, sessionArb, fc.constantFrom("timeout", "failed", "restartFailed", "unsupported"), fc.array(capArb, { minLength: 1, maxLength: 3 }))
  .map(([entryId, s, reason, missing]) => ({
    status: "error", entryId, ...s, reason, ...(reason === "unsupported" ? { missing } : {}),
  }));
const viewerStateArb = fc.oneof(closedArb, loadingArb, runningArb, errorArb);

describe("Feature: android-app-live-demos, Property 4: At most one session, always for the latest launch", () => {
  test("LAUNCH with no missing capabilities gives loading for that entry with a new sessionId", () => {
    // **Validates: Requirements 2.6, 3.4, 8.5**
    fc.assert(
      fc.property(viewerStateArb, idArb, (state, entryId) => {
        const next = viewerReducer(state, { type: "LAUNCH", entryId, missing: [] });
        assert.equal(next.status, "loading");
        assert.equal(next.entryId, entryId);
        assert.equal(next.restarting, false);
        if ("sessionId" in state) assert.notEqual(next.sessionId, state.sessionId);
        assert.ok(next.sessionId > state.seq);
      }),
      { numRuns: 200 },
    );
  });

  test("from the initial state LAUNCH also gives a loading state", () => {
    const next = viewerReducer(initialState, { type: "LAUNCH", entryId: 0, missing: [] });
    assert.equal(next.status, "loading");
    assert.equal(next.entryId, 0);
  });
});

describe("Feature: android-app-live-demos, Property 5: Load failure yields an error with retry, and stale events are ignored", () => {
  const failureArb = fc.constantFrom("TIMEOUT", "FAILED");

  test("TIMEOUT or FAILED with the loading sessionId gives an error for the same entry", () => {
    // **Validates: Requirements 2.5, 3.2, 4.1, 4.3**
    fc.assert(
      fc.property(loadingArb, failureArb, (state, type) => {
        const next = viewerReducer(state, { type, sessionId: state.sessionId });
        assert.equal(next.status, "error");
        assert.equal(next.entryId, state.entryId);
        const expected = state.restarting ? "restartFailed" : type === "TIMEOUT" ? "timeout" : "failed";
        assert.equal(next.reason, expected);
      }),
      { numRuns: 200 },
    );
  });

  test("RETRY is accepted from a timeout or failed error and goes to loading", () => {
    // **Validates: Requirements 2.5, 3.2, 4.1, 4.3**
    fc.assert(
      fc.property(loadingArb.filter((s) => !s.restarting), failureArb, (state, type) => {
        const errored = viewerReducer(state, { type, sessionId: state.sessionId });
        assert.ok(errored.reason === "timeout" || errored.reason === "failed");
        const next = viewerReducer(errored, { type: "RETRY" });
        assert.equal(next.status, "loading");
        assert.equal(next.entryId, state.entryId);
        assert.notEqual(next.sessionId, errored.sessionId);
      }),
      { numRuns: 200 },
    );
  });

  test("LOADED, TIMEOUT or FAILED with a different sessionId leaves any state unchanged", () => {
    // **Validates: Requirements 2.5, 3.2, 4.1, 4.3**
    fc.assert(
      fc.property(viewerStateArb, fc.constantFrom("LOADED", "TIMEOUT", "FAILED"), idArb, (state, type, id) => {
        const sessionId = id === state.sessionId ? id + 1 : id;
        assert.equal(viewerReducer(state, { type, sessionId }), state);
      }),
      { numRuns: 200 },
    );
  });
});

describe("Feature: android-app-live-demos, Property 6: Retry and restart start a fresh session", () => {
  const withReason = (reason) => errorArb.filter((s) => s.reason === reason);
  // Each retryable state is paired with the event that applies to it.
  const restartArb = fc.oneof(runningArb, withReason("restartFailed")).map((state) => ({ state, type: "RESTART" }));
  const retryArb = fc.oneof(withReason("timeout"), withReason("failed")).map((state) => ({ state, type: "RETRY" }));

  test("RESTART or RETRY gives loading for the same entry with a new sessionId; restarting only for RESTART", () => {
    // **Validates: Requirements 3.1, 3.2, 4.2**
    fc.assert(
      fc.property(fc.oneof(restartArb, retryArb), ({ state, type }) => {
        const next = viewerReducer(state, { type });
        assert.equal(next.status, "loading");
        assert.equal(next.entryId, state.entryId);
        assert.notEqual(next.sessionId, state.sessionId);
        assert.ok(next.sessionId > state.seq);
        assert.equal(next.restarting, type === "RESTART");
      }),
      { numRuns: 200 },
    );
  });
});

describe("Feature: android-app-live-demos, Property 7: Close always ends the session", () => {
  test("CLOSE from any state gives the closed state and keeps seq", () => {
    // **Validates: Requirements 3.3**
    fc.assert(
      fc.property(viewerStateArb, (state) => {
        const next = viewerReducer(state, { type: "CLOSE" });
        assert.equal(next.status, "closed");
        assert.equal("sessionId" in next, false);
        assert.equal(next.seq, state.seq);
      }),
      { numRuns: 200 },
    );
  });
});

describe("Feature: android-app-live-demos, Property 8: Missing capabilities block loading and retry", () => {
  // Some capability names may be absent from env; absent counts as lacking.
  const envArb = fc.dictionary(capArb, fc.boolean());
  const requiredArb = fc.array(capArb, { maxLength: 6 });

  test("checkCapabilities returns exactly the required names the environment lacks, in order", () => {
    // **Validates: Requirements 4.4**
    fc.assert(
      fc.property(requiredArb, envArb, (required, env) => {
        const missing = checkCapabilities(required, env);
        assert.deepEqual(missing, required.filter((c) => env[c] !== true));
      }),
      { numRuns: 200 },
    );
  });

  test("LAUNCH with a non-empty missing list gives an unsupported error listing it, and RETRY leaves it unchanged", () => {
    // **Validates: Requirements 4.4**
    fc.assert(
      fc.property(viewerStateArb, idArb, requiredArb, envArb, (state, entryId, required, env) => {
        const missing = checkCapabilities(required, env);
        fc.pre(missing.length > 0);
        const next = viewerReducer(state, { type: "LAUNCH", entryId, missing });
        assert.equal(next.status, "error");
        assert.equal(next.reason, "unsupported");
        assert.equal(next.entryId, entryId);
        assert.deepEqual(next.missing, missing);
        assert.equal(viewerReducer(next, { type: "RETRY" }), next);
      }),
      { numRuns: 200 },
    );
  });
});

describe("Feature: android-app-live-demos, Property 9: Failure fallback shows exactly the available items", () => {
  // Start from entryArb, then absent-ify or blank the description and source.
  const variant = fc.constantFrom("keep", "omit", "blank");
  const fallbackEntryArb = fc.tuple(entryArb, variant, variant).map(([e, desc, src]) => {
    const out = { ...e };
    for (const [key, how] of [["description", desc], ["source", src]]) {
      if (how === "omit") delete out[key];
      else if (how === "blank") out[key] = "";
    }
    return out;
  });

  test("fallbackContent has source iff the entry has one, description iff it has one, and no empty values", () => {
    // **Validates: Requirements 4.5, 4.6**
    fc.assert(
      fc.property(fallbackEntryArb, (e) => {
        const out = fallbackContent(e);
        assert.equal("source" in out, Boolean(e.source));
        assert.equal("description" in out, Boolean(e.description));
        if (e.source) assert.equal(out.source, e.source);
        if (e.description) assert.equal(out.description, e.description);
        assert.deepEqual(Object.keys(out).filter((k) => k !== "source" && k !== "description"), []);
        for (const v of Object.values(out)) assert.ok(typeof v === "string" && v.length > 0);
      }),
      { numRuns: 200 },
    );
  });
});

describe("Feature: android-app-live-demos, Property 10: Control labels are non-empty and bounded", () => {
  // Length is measured with `.length` (UTF-16 units), the same measure controlLabel uses.
  // Action names stay at 40 units or fewer, so "action: " always fits inside the 80-unit limit.
  const realActions = fc.constantFrom("Try live demo", "Restart demo", "Close demo", "Retry demo", "Fullscreen demo");
  const actionArb = fc.oneof(
    realActions,
    fc.string({ unit: "grapheme", minLength: 1, maxLength: 40 }).filter((s) => s.length > 0 && s.length <= 40),
  );
  const titleArb = fc.oneof(
    fc.constant(""),
    fc.string({ unit: "grapheme", maxLength: 20 }),
    fc.string({ unit: "grapheme", maxLength: 300 }),
    fc.string({ minLength: 100, maxLength: 400 }),
  );

  test("controlLabel is a non-empty string of at most 80 characters that contains the action name", () => {
    // **Validates: Requirements 6.2**
    fc.assert(
      fc.property(actionArb, titleArb, (action, title) => {
        const label = controlLabel(action, title);
        assert.equal(typeof label, "string");
        assert.ok(label.length > 0);
        assert.ok(label.length <= 80);
        assert.ok(label.includes(action));
      }),
      { numRuns: 200 },
    );
  });
});

describe("Feature: android-app-live-demos, Property 11: Invalid device values are rejected", () => {
  // Single-line, trimmed-or-empty values that are not exactly "phone" or "browser".
  // Biased toward the interesting cases: empty, different case, and other names.
  const badDevice = fc.oneof(
    fc.constantFrom("", "Phone", "BROWSER", "Browser", "PHONE", "tablet", "desktop", "phone browser"),
    value.filter((s) => s !== "phone" && s !== "browser"),
  );

  test("a bad device line in any entry gives zero entries and a syntax error at the first such line", () => {
    // **Validates: Requirements 7.9**
    fc.assert(
      fc.property(
        fc.array(entryArb, { minLength: 1, maxLength: 6 }),
        fc.array(fc.boolean(), { maxLength: 6 }),
        fc.array(badDevice, { minLength: 6, maxLength: 6 }),
        fc.nat(),
        (entries, mask, bads, pos) => {
          const forced = pos % entries.length;
          const out = [];
          let lineNo = 0;
          let expected;
          entries.forEach((e, i) => {
            const lines = printCatalog([e]).trimEnd().split("\n");
            if (mask[i] || i === forced) {
              const line = `device: ${bads[i]}`;
              const at = lines.findIndex((l) => l.startsWith("device:"));
              // Replace an existing device line; otherwise insert after title and description.
              if (at !== -1) lines[at] = line;
              else lines.splice(3, 0, line);
              if (expected === undefined) expected = lineNo + lines.findIndex((l) => l.startsWith("device:")) + 1;
            }
            out.push(...lines, "");
            lineNo += lines.length + 1;
          });
          const result = parseCatalog(out.join("\n"));
          assert.deepEqual(result.entries, []);
          assert.equal(result.errors.length, 1);
          assert.equal(result.errors[0].kind, "syntax");
          assert.equal(result.errors[0].line, expected);
          assert.ok(result.errors[0].message.includes('device must be "phone" or "browser"'));
        },
      ),
      { numRuns: 200 },
    );
  });
});

describe("viewerReducer: event sequences", () => {
  const launch = (entryId, missing = []) => ({ type: "LAUNCH", entryId, missing });
  // Folds events through the reducer and returns the state after each one.
  const trace = (events, from = initialState) => {
    const states = [];
    let s = from;
    for (const ev of events) states.push((s = viewerReducer(s, ev)));
    return states;
  };
  const last = (events, from) => trace(events, from).at(-1);
  // Goes through launch + load, so the result is a running state for `entryId`.
  const running = (entryId = 0) => last([launch(entryId), { type: "LOADED", sessionId: 1 }]);

  test("launch then load: closed -> loading -> running (Req 2.6)", () => {
    const [loading, run] = trace([launch(2), { type: "LOADED", sessionId: 1 }]);
    assert.deepEqual(loading, { status: "loading", entryId: 2, sessionId: 1, seq: 1, restarting: false });
    assert.deepEqual(run, { status: "running", entryId: 2, sessionId: 1, seq: 1 });
  });

  test("restart from running starts a restarting load with a fresh session, then returns to running (Req 3.1)", () => {
    const [loading, run] = trace([{ type: "RESTART" }, { type: "LOADED", sessionId: 2 }], running(3));
    assert.deepEqual(loading, { status: "loading", entryId: 3, sessionId: 2, seq: 2, restarting: true });
    assert.deepEqual(run, { status: "running", entryId: 3, sessionId: 2, seq: 2 });
  });

  test("restart failure: TIMEOUT or FAILED while restarting gives restartFailed, not timeout/failed (Req 3.2)", () => {
    for (const type of ["TIMEOUT", "FAILED"]) {
      const [, err] = trace([{ type: "RESTART" }, { type, sessionId: 2 }], running(1));
      assert.equal(err.status, "error");
      assert.equal(err.reason, "restartFailed");
      assert.equal(err.entryId, 1);
      assert.equal(err.sessionId, 2);
    }
  });

  test("from restartFailed, RETRY is ignored and RESTART starts a new restarting load (Req 3.2)", () => {
    const failed = last([{ type: "RESTART" }, { type: "TIMEOUT", sessionId: 2 }], running(1));
    assert.equal(viewerReducer(failed, { type: "RETRY" }), failed);
    const again = viewerReducer(failed, { type: "RESTART" });
    assert.deepEqual(again, { status: "loading", entryId: 1, sessionId: 3, seq: 3, restarting: true });
  });

  test("restart failure keeps Close available (Req 3.2)", () => {
    const failed = last([{ type: "RESTART" }, { type: "FAILED", sessionId: 2 }], running(1));
    assert.equal(viewerReducer(failed, { type: "CLOSE" }).status, "closed");
  });

  test("timeout then RETRY: error(timeout) -> loading, not restarting, fresh session (Req 4.1, 4.2)", () => {
    const [loading, err, retry] = trace([launch(0), { type: "TIMEOUT", sessionId: 1 }, { type: "RETRY" }]);
    assert.equal(loading.status, "loading");
    assert.deepEqual(err, { status: "error", entryId: 0, sessionId: 1, seq: 1, reason: "timeout" });
    assert.deepEqual(retry, { status: "loading", entryId: 0, sessionId: 2, seq: 2, restarting: false });
  });

  test("failed then RETRY: error(failed) -> loading with a fresh session (Req 4.3)", () => {
    const [, err, retry] = trace([launch(5), { type: "FAILED", sessionId: 1 }, { type: "RETRY" }]);
    assert.equal(err.reason, "failed");
    assert.equal(retry.status, "loading");
    assert.equal(retry.entryId, 5);
    assert.equal(retry.sessionId, 2);
    assert.equal(retry.restarting, false);
  });

  test("RETRY and RESTART are ignored where they do not apply", () => {
    const loading = last([launch(0)]);
    assert.equal(viewerReducer(initialState, { type: "RETRY" }), initialState);
    assert.equal(viewerReducer(initialState, { type: "RESTART" }), initialState);
    assert.equal(viewerReducer(loading, { type: "RETRY" }), loading);
    assert.equal(viewerReducer(loading, { type: "RESTART" }), loading);
    const run = running();
    assert.equal(viewerReducer(run, { type: "RETRY" }), run);
    const timedOut = last([launch(0), { type: "TIMEOUT", sessionId: 1 }]);
    assert.equal(viewerReducer(timedOut, { type: "RESTART" }), timedOut);
  });

  test("unsupported launch is an error with the missing names, and RETRY is ignored (Req 4.4)", () => {
    const [err, afterRetry] = trace([launch(4, ["webgl", "wasm"]), { type: "RETRY" }]);
    assert.deepEqual(err, { status: "error", entryId: 4, sessionId: 1, seq: 1, reason: "unsupported", missing: ["webgl", "wasm"] });
    assert.equal(afterRetry, err);
  });

  test("unsupported ignores RESTART, LOADED, and TIMEOUT for its own sessionId (Req 4.4)", () => {
    const err = last([launch(4, ["webgl"])]);
    for (const ev of [{ type: "RESTART" }, { type: "LOADED", sessionId: 1 }, { type: "TIMEOUT", sessionId: 1 }, { type: "FAILED", sessionId: 1 }]) {
      assert.equal(viewerReducer(err, ev), err);
    }
  });

  test("after unsupported, launching a supported entry loads it with a new session", () => {
    const next = last([launch(4, ["webgl"]), launch(1)]);
    assert.deepEqual(next, { status: "loading", entryId: 1, sessionId: 2, seq: 2, restarting: false });
  });

  test("switch to another entry while running discards the old session (Req 2.6, 3.4)", () => {
    const next = viewerReducer(running(0), launch(1));
    assert.deepEqual(next, { status: "loading", entryId: 1, sessionId: 2, seq: 2, restarting: false });
  });

  test("switch to another entry while loading discards the old session (Req 2.6, 3.4)", () => {
    const [, next] = trace([launch(0), launch(1)]);
    assert.equal(next.status, "loading");
    assert.equal(next.entryId, 1);
    assert.equal(next.sessionId, 2);
  });

  test("switch while a restart is loading resets restarting to false", () => {
    const next = last([{ type: "RESTART" }, launch(7)], running(0));
    assert.equal(next.entryId, 7);
    assert.equal(next.restarting, false);
  });

  test("switch from an error state loads the other entry", () => {
    const next = last([launch(0), { type: "TIMEOUT", sessionId: 1 }, launch(1)]);
    assert.equal(next.status, "loading");
    assert.equal(next.entryId, 1);
    assert.equal(next.sessionId, 2);
  });

  test("close from running, loading, and error gives closed with no entry or session", () => {
    const states = [running(0), last([launch(0)]), last([launch(0), { type: "FAILED", sessionId: 1 }]), last([launch(0, ["wasm"])])];
    for (const s of states) {
      const closed = viewerReducer(s, { type: "CLOSE" });
      assert.deepEqual(closed, { status: "closed", seq: s.seq });
    }
  });

  test("relaunch after close gets a session id never used before", () => {
    const states = trace([launch(0), { type: "LOADED", sessionId: 1 }, { type: "CLOSE" }, launch(0)]);
    assert.deepEqual(states[3], { status: "loading", entryId: 0, sessionId: 2, seq: 2, restarting: false });
  });

  test("events for a closed viewer are ignored", () => {
    const closed = last([launch(0), { type: "CLOSE" }]);
    for (const ev of [{ type: "LOADED", sessionId: 1 }, { type: "TIMEOUT", sessionId: 1 }, { type: "FAILED", sessionId: 1 }, { type: "RETRY" }, { type: "RESTART" }]) {
      assert.equal(viewerReducer(closed, ev), closed);
    }
  });

  test("stale LOADED from before a RETRY is ignored (Req 4.2)", () => {
    const afterRetry = last([launch(0), { type: "TIMEOUT", sessionId: 1 }, { type: "RETRY" }]);
    assert.equal(viewerReducer(afterRetry, { type: "LOADED", sessionId: 1 }), afterRetry);
    assert.equal(viewerReducer(afterRetry, { type: "LOADED", sessionId: 2 }).status, "running");
  });

  test("stale LOADED from before a RESTART is ignored (Req 3.1)", () => {
    const restarting = viewerReducer(running(0), { type: "RESTART" });
    assert.equal(viewerReducer(restarting, { type: "LOADED", sessionId: 1 }), restarting);
    assert.equal(viewerReducer(restarting, { type: "LOADED", sessionId: 2 }).status, "running");
  });

  test("stale LOADED and TIMEOUT from a discarded launch are ignored after switching entries (Req 2.6, 3.4)", () => {
    const switched = last([launch(0), launch(1)]);
    assert.equal(viewerReducer(switched, { type: "LOADED", sessionId: 1 }), switched);
    assert.equal(viewerReducer(switched, { type: "TIMEOUT", sessionId: 1 }), switched);
    assert.equal(viewerReducer(switched, { type: "FAILED", sessionId: 1 }), switched);
  });

  test("stale LOADED after close and relaunch of the same entry is ignored", () => {
    const relaunched = last([launch(0), { type: "CLOSE" }, launch(0)]);
    assert.equal(viewerReducer(relaunched, { type: "LOADED", sessionId: 1 }), relaunched);
  });

  test("a second LOADED for the running session does not change the state", () => {
    const run = running(0);
    assert.equal(viewerReducer(run, { type: "LOADED", sessionId: 1 }), run);
  });

  test("sessionIds strictly increase across a long sequence", () => {
    const events = [launch(0), { type: "LOADED", sessionId: 1 }, { type: "RESTART" }, { type: "FAILED", sessionId: 2 }, { type: "RESTART" },
      { type: "LOADED", sessionId: 3 }, launch(1), { type: "TIMEOUT", sessionId: 4 }, { type: "RETRY" }];
    const ids = trace(events).map((s) => s.sessionId).filter((id, i, a) => id !== a[i - 1]);
    assert.deepEqual(ids, [1, 2, 3, 4, 5]);
  });
});
