// CH60 isolated candidate persistence helpers (QA candidate build only).
// Legacy mode returns every text byte-for-byte unchanged and keeps production loadText behavior.
// Candidate mode requires the explicit route envelope on storage, export and import; mixed or
// unversioned candidate states fail closed before the active career is touched.
var CH60_OPTIN = { attempted: false, ok: false, error: null, route: null };
function ch60RouteMeta() {
  if (RULESET !== "candidate") return null;
  return { ruleset: ROUTE_SPEC.ruleset, version: ROUTE_SPEC.version, seed: RULE_SEED };
}
function ch60PersistText(payloadText) {
  if (RULESET === "legacy") return payloadText;
  const d = RepublicRouting.save(payloadText, ch60RouteMeta());
  if (!d.ok) throw Error("Route save rejected: " + d.code + ": " + d.message);
  return d.text;
}
function ch60ExportText(payloadText) { return ch60PersistText(payloadText); }
function ch60OptInFromUrl(search) {
  CH60_OPTIN = { attempted: false, ok: false, error: null, route: null };
  let params;
  try { params = new URLSearchParams(search == null ? (typeof location !== "undefined" ? location.search : "") : search); }
  catch (e) { CH60_OPTIN.error = "URL_QUERY_INVALID"; return CH60_OPTIN; }
  const hasRules = params.has("rules") || params.has("seed");
  if (!hasRules) return CH60_OPTIN;
  CH60_OPTIN.attempted = true;
  const rules = params.get("rules"), seedText = params.get("seed");
  if (!rules || !seedText || !/^[1-9][0-9]*$/.test(seedText)) { CH60_OPTIN.error = "ROUTE_OPTIN_INVALID"; return CH60_OPTIN; }
  const seed = Number(seedText);
  if (!Number.isSafeInteger(seed)) { CH60_OPTIN.error = "ROUTE_OPTIN_INVALID"; return CH60_OPTIN; }
  if (rules !== ROUTE_SPEC.version) { CH60_OPTIN.error = "UNKNOWN_VERSION"; return CH60_OPTIN; }
  try {
    const cur = RepublicRouting.enable({ ruleset: ROUTE_SPEC.ruleset, version: rules, seed });
    CH60_OPTIN.ok = true; CH60_OPTIN.route = cur;
  } catch (e) { CH60_OPTIN.error = String(e && e.message || e); }
  return CH60_OPTIN;
}
// Display metadata only: unwrap a candidate envelope that matches the active route. Never loads state.
function ch60MetaPayload(rawText) {
  if (RULESET !== "candidate" || typeof rawText !== "string") return rawText;
  try {
    const obj = JSON.parse(rawText);
    if (!obj || obj.app !== ROUTE_SPEC.routedApp || obj.schema !== ROUTE_SPEC.schema) return rawText;
    const keys = Object.keys(obj).sort(), want = ROUTE_SPEC.envelopeKeys.slice().sort();
    if (keys.length !== want.length || keys.some((k, i) => k !== want[i])) return rawText;
    const r = obj.route;
    if (!r || typeof r !== "object" || Array.isArray(r)) return rawText;
    const rk = Object.keys(r).sort(), rw = ROUTE_SPEC.routeKeys.slice().sort();
    if (rk.length !== rw.length || rk.some((k, i) => k !== rw[i])) return rawText;
    if (r.ruleset !== ROUTE_SPEC.ruleset || r.version !== ROUTE_SPEC.version || r.seed !== RULE_SEED) return rawText;
    return typeof obj.payload === "string" ? obj.payload : rawText;
  } catch (e) { return rawText; }
}
function ch60RouteLoad(rawText) {
  if (RULESET !== "candidate") {
    // Legacy default: preserve production loadText behavior for plain saves (including older versions).
    if (typeof rawText === "string" && /^\s*\{\s*"app"\s*:\s*"republic-route"/.test(rawText)) {
      msg = "This save uses a different rules version. This career is in legacy mode; your current game is untouched.";
      return false;
    }
    return loadText(rawText);
  }
  const expected = ch60RouteMeta();
  const d = RepublicRouting.open(rawText, { expected });
  if (!d.ok) {
    const why = {
      MISSING_ROUTE_METADATA: "This save has no rules version. Candidate mode will not load an unversioned legacy save.",
      UNKNOWN_VERSION: "This save uses another rules version. This candidate will not load it.",
      VERSION_MISMATCH: "This save uses another rules version. This candidate will not load it.",
      SEED_MISMATCH: "This save belongs to a different seed. This candidate will not load it as a mixed state.",
      RULESET_MISMATCH: "This save uses another ruleset."
    }[d.code] || ("This save was rejected by the route check (" + d.code + ").");
    msg = why + " Your current game is untouched.";
    return false;
  }
  if (d.route !== "candidate") { msg = "This save has no rules version; your current game is untouched."; return false; }
  return loadText(d.payload);
}
function ch60RouteActive() { return RULESET === "candidate"; }
function ch60RouteState() { return { current: RepublicRouting.current(), optIn: CH60_OPTIN }; }
