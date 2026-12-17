"use strict";
// CH38 isolated opt-in ruleset routing prototype. QA/prototype only; production is unchanged.
// Legacy plain saves are routed to the original production loader and returned byte-for-byte.
// Portable opt-in saves use an explicit envelope with an exact payload string and fail closed
// on unknown, incomplete or mismatched metadata. No save is migrated or rewritten here.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api;
  else root.RepublicRouting = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const SPEC = Object.freeze({
    schema: "republic-route/1",
    ruleset: "portable",
    version: "ch32-experiment-1",
    saveVersion: 11,
    legacyApp: "republic",
    routedApp: "republic-route"
  });
  const ENVELOPE_KEYS = Object.freeze(["app", "schema", "route", "payload"]);
  const ROUTE_KEYS = Object.freeze(["ruleset", "version", "seed"]);
  const LEGACY_KEYS = Object.freeze(["app", "v", "G", "R"]);
  const EXPECTED_KEYS = Object.freeze(["ruleset", "version", "seed"]);
  const RESERVED = Object.freeze(["route", "ruleset", "version", "schema", "payload", "rules", "routeVersion"]);

  const isPlain = x => !!x && typeof x === "object" && !Array.isArray(x);
  const sameKeys = (obj, keys) => {
    const got = Object.keys(obj).sort(), want = keys.slice().sort();
    return got.length === want.length && got.every((k, i) => k === want[i]);
  };
  const fail = (code, message) => ({ ok: false, code, message: message || code });
  const validSeed = x => typeof x === "number" && Number.isSafeInteger(x) && x > 0;
  // Match production parseSave: "__proto__" keys are data, never prototype pollution.
  const parse = text => JSON.parse(text, /__proto__|\\u[0-9a-f]{4}/i.test(text)
    ? (k, v) => k === "__proto__" ? undefined : v : undefined);
  const copyRoute = r => Object.freeze({ ruleset: r.ruleset, version: r.version, seed: r.seed });

  function validateRoute(meta) {
    if (!isPlain(meta)) return fail("ROUTE_METADATA_INVALID", "route metadata must be an object");
    if (!sameKeys(meta, ROUTE_KEYS)) return fail("ROUTE_METADATA_UNKNOWN", "route metadata has missing or unknown keys");
    if (meta.ruleset !== SPEC.ruleset) return fail("UNKNOWN_RULESET", "unknown ruleset: " + String(meta.ruleset));
    if (meta.version !== SPEC.version) return fail("UNKNOWN_VERSION", "unknown rules version: " + String(meta.version));
    if (!validSeed(meta.seed)) return fail("INVALID_SEED", "seed must be a positive safe integer");
    return { ok: true, route: copyRoute(meta) };
  }

  function validateExpected(expected) {
    if (expected === undefined || expected === null) return { ok: true, expected: null };
    if (!isPlain(expected)) return fail("EXPECTED_INVALID", "expected route must be an object");
    if (!Object.keys(expected).every(k => EXPECTED_KEYS.includes(k))) return fail("EXPECTED_UNKNOWN", "expected route has unknown keys");
    if ("ruleset" in expected && expected.ruleset !== "legacy" && expected.ruleset !== SPEC.ruleset) {
      return fail("UNKNOWN_RULESET", "unknown expected ruleset");
    }
    if ("version" in expected && (typeof expected.version !== "string" || !expected.version)) {
      return fail("EXPECTED_INVALID", "expected version must be a nonempty string");
    }
    if ("ruleset" in expected && expected.ruleset === "legacy" && ("version" in expected || "seed" in expected)) {
      return fail("EXPECTED_INVALID", "legacy expectation cannot carry portable version or seed");
    }
    if ("seed" in expected && !validSeed(expected.seed)) return fail("INVALID_SEED", "expected seed must be a positive safe integer");
    return { ok: true, expected: Object.freeze({ ...expected }) };
  }

  function inspectPortablePayload(text) {
    if (typeof text !== "string" || !text.length) return fail("PAYLOAD_INVALID", "payload must be a nonempty save string");
    let obj;
    try { obj = parse(text); } catch (e) { return fail("PAYLOAD_INVALID_JSON", "payload is not JSON"); }
    if (!isPlain(obj)) return fail("PAYLOAD_INVALID_OBJECT", "payload must be an object");
    if (obj.app !== SPEC.legacyApp) return fail("PAYLOAD_APP_MISMATCH", "payload is not a Republic save");
    if (!sameKeys(obj, LEGACY_KEYS)) {
      const keys = Object.keys(obj);
      if (keys.some(k => RESERVED.includes(k))) return fail("PAYLOAD_METADATA_CONFLICT", "payload carries routing metadata");
      return fail("PAYLOAD_UNKNOWN_KEYS", "payload has missing or unknown top-level keys");
    }
    if (obj.v !== SPEC.saveVersion) return fail("PAYLOAD_VERSION_MISMATCH", "routed payload must be current save version " + SPEC.saveVersion);
    return { ok: true };
  }

  // Decision only. Never calls a loader and never mutates text or a live game.
  function open(text, options) {
    const exp = validateExpected(options && options.expected);
    if (!exp.ok) return exp;
    const expected = exp.expected;
    if (typeof text !== "string" || !text.length) return fail("INVALID_TEXT", "save text must be a nonempty string");
    let obj;
    try { obj = parse(text); } catch (e) { return fail("INVALID_JSON", "save text is not JSON"); }
    if (!isPlain(obj)) return fail("INVALID_OBJECT", "save text must be an object");
    if (obj.app === SPEC.legacyApp) {
      if (!sameKeys(obj, LEGACY_KEYS)) {
        const keys = Object.keys(obj);
        if (keys.some(k => RESERVED.includes(k))) return fail("LEGACY_METADATA_INJECTED", "plain legacy save carries routing metadata");
        return fail("UNKNOWN_METADATA", "plain legacy save has missing or unknown top-level keys");
      }
      if (expected) {
        if (expected.ruleset === SPEC.ruleset) return fail("MISSING_ROUTE_METADATA", "portable was required but save is unversioned legacy");
        if ("version" in expected) return fail("MISSING_ROUTE_METADATA", "version was required but save is unversioned legacy");
        if ("seed" in expected) return fail("MISSING_ROUTE_METADATA", "seed was required but save is unversioned legacy");
      }
      return { ok: true, route: "legacy", ruleset: "legacy", version: null, seed: null, payload: text, envelope: false };
    }
    if (obj.app === SPEC.routedApp) {
      if (!sameKeys(obj, ENVELOPE_KEYS)) {
        const unknown = Object.keys(obj).find(k => !ENVELOPE_KEYS.includes(k));
        return fail(unknown ? "ENVELOPE_UNKNOWN_FIELD" : "ENVELOPE_MISSING_FIELD", "route envelope keys are not exact");
      }
      if (obj.schema !== SPEC.schema) return fail("UNKNOWN_SCHEMA", "unknown route schema: " + String(obj.schema));
      const rv = validateRoute(obj.route);
      if (!rv.ok) return rv;
      const route = rv.route;
      const payloadCheck = inspectPortablePayload(obj.payload);
      if (!payloadCheck.ok) return payloadCheck;
      if (expected) {
        if (expected.ruleset === "legacy" || ("ruleset" in expected && expected.ruleset !== SPEC.ruleset)) {
          return fail("RULESET_MISMATCH", "caller expected legacy but save is portable");
        }
        if ("version" in expected && expected.version !== route.version) return fail("VERSION_MISMATCH", "caller expected a different rules version");
        if ("seed" in expected && expected.seed !== route.seed) return fail("SEED_MISMATCH", "caller expected a different seed");
      }
      return { ok: true, route: "portable", ruleset: route.ruleset, version: route.version, seed: route.seed, metadata: route, payload: obj.payload, envelope: true, schema: obj.schema };
    }
    return fail("UNKNOWN_APP", "unknown save application");
  }

  // Saving: no route metadata means the untouched legacy default. Explicit metadata wraps the
  // exact production payload text in the versioned envelope; the payload is never re-serialized.
  function save(payloadText, routeMeta) {
    if (routeMeta === undefined || routeMeta === null) {
      if (typeof payloadText !== "string" || !payloadText.length) return fail("PAYLOAD_INVALID", "save payload must be a nonempty string");
      return { ok: true, route: "legacy", text: payloadText, payload: payloadText, metadata: null };
    }
    const rv = validateRoute(routeMeta);
    if (!rv.ok) return rv;
    const payloadCheck = inspectPortablePayload(payloadText);
    if (!payloadCheck.ok) return payloadCheck;
    const route = rv.route;
    const envelope = {
      app: SPEC.routedApp,
      schema: SPEC.schema,
      route: { ruleset: route.ruleset, version: route.version, seed: route.seed },
      payload: payloadText
    };
    const text = JSON.stringify(envelope);
    return { ok: true, route: "portable", text, payload: payloadText, metadata: route, schema: SPEC.schema };
  }

  function createRoute(meta) {
    const rv = validateRoute(meta);
    if (!rv.ok) return rv;
    return { ok: true, route: rv.route };
  }

  // Production-shaped dispatcher. Rejected metadata never reaches either backend.
  function createRouter(backends) {
    if (!isPlain(backends) || typeof backends.loadLegacy !== "function" || typeof backends.loadPortable !== "function") {
      throw new TypeError("routing backends must provide loadLegacy and loadPortable functions");
    }
    const calls = { legacy: 0, portable: 0 };
    return Object.freeze({
      calls,
      open(text, options) {
        const decision = open(text, options);
        if (!decision.ok) return decision;
        if (decision.route === "legacy") {
          calls.legacy++;
          return { ...decision, loaded: backends.loadLegacy(decision.payload) };
        }
        calls.portable++;
        return { ...decision, loaded: backends.loadPortable(decision.payload, decision.metadata) };
      },
      save(payloadText, routeMeta) {
        return save(payloadText, routeMeta);
      }
    });
  }

  return Object.freeze({ SPEC, validateRoute, validateExpected, open, save, createRoute, createRouter });
});
