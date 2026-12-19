"use strict";
// Text that leaves a QA tool (a console line, a status file, a report) must not carry a credential. git quotes the remote URL in its errors, and a CI log or a header
// can hold a bearer token; this removes URL credentials and the common token shapes. It is deliberately a strict superset of what git already hides, so a future git or
// remote helper that prints the URL again does not leak.
const PATTERNS = [
  [/([a-z][a-z0-9+.-]*:\/\/)[^\s/@'"]+@/gi, "$1***@"],                // scheme://user:password@host
  [/\b(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/g, "***"], // GitHub tokens
  [/\b(Authorization:\s*(?:Bearer|Basic|token)\s+)[^\s'"]+/gi, "$1***"],   // an Authorization header
  [/\b((?:api[_-]?key|access[_-]?token|secret|password|passwd)\s*[=:]\s*)[^\s&'"]+/gi, "$1***"], // key=value pairs
];
const redact = x => PATTERNS.reduce((s, [re, to]) => s.replace(re, to), String(x));
module.exports = { redact };
