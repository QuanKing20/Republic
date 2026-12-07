# Isolated session-hook pilot

This is an additive candidate, not an installed hook or a replacement for the registry.
Only public metadata is read. Each actor has its own private (0700) directory, snapshot, cache and bounded metadata records (at most 64 sessions per lane, one file per session and event; Stop keeps the latest turn end, SessionStart and SessionEnd keep the first; the oldest session is dropped whole). Neither a turn nor a session ending proves that a task is complete. The adapter cannot update the shared registry or authorize release.

## First trial (one local Claude Code session)
Review the pinned checkout and effective Claude settings first; do not modify existing client or shared settings. Use a fresh absolute pilot root outside Git. 
1. Run node --test tests/coordination-session-pilot.test.js.
2. Run node tools/coordination/session-pilot.js prepare claude1 <absolute-pilot-root>. This reads the public registry and generates a temporary settings file. It rejects non-shared context. The snapshot expires after 15 minutes.
3. Inspect the resulting settings, then start one new Claude Code CLI session with claude --settings <absolute-pilot-root>/claude1/settings.json. This requires a client supporting exec-form hooks. Do not use --activity yet. Other settings can merge; inspect /hooks and /status.
4. Ask Claude to report its injected actor, task identifiers and registry revision without using tools. Compare to the prepared brief. Then exit normally and run node tools/coordination/session-pilot.js summary claude1 <absolute-pilot-root>. Verify only a SessionStart record and no shared writes. Close the session to remove the temporary configuration.
5. If the pilot passes, independently review activity handling. A separate fresh pilot with --activity adds local Stop, StopFailure and SessionEnd observations. Do not infer task completion from these or ingest them through the old shared spool. Registry ingestion, cross-provider adapters and authenticated completion evidence require separate implementation and acceptance.

Cloud Claude sessions, Freebuff and ChatGPT Work have not been exercised. Do not apply a Claude settings file to another provider. Do not install global settings or use shared REPUBLIC_DEV. Capture actual startup time, context bytes, correct task IDs, owner prompts avoided, false completion claims and missed events. Do not compare context size alone as proof of time savings.

## Lane binding, verification and completion reporting (hardening)
- Launch each session with its own lane for that one process only, e.g. `REPUBLIC_LANE=claude2 claude --settings <root>/claude2/settings.json`. If `REPUBLIC_LANE` is set and differs from the settings file's lane, the hook records nothing and injects a one-line mismatch notice instead of another lane's brief. Unset is allowed. Never set it globally.
- `node tools/coordination/session-pilot.js verify <root>` exits 1 when one session appears in two lanes or a lane has turn/end records with no start (a settings file applied to the wrong session).
- Hook input is read in 8 KB chunks and refused above 64 KB without being held in memory.
- `node tools/coordination/lifecycle-report.js <actor> <root> --registry=<registry.json>` separates what the hooks saw (turn ended, session ended) from what the registry can prove. A task is "tested" only when its required evidence passes on its current revision **and was read from GitHub**, and "completed" only when it is accepted and the accept gate still passes. A turn that ended while the task is open is reported as exactly that.
- The startup brief names a blocked integration task ("Integration hold: ...") even though the graph does not count it as pending work.
