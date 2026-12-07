# Isolated session-hook pilot

This is an additive candidate, not an installed hook or a replacement for the registry.
Only public metadata is read. Each actor has its own directory, snapshot, cache, and bounded metadata event slots. Neither a turn nor a session ending proves that a task is complete. The adapter cannot update the shared registry or authorize release.

## First trial (one local Claude Code session)
Review the pinned checkout and effective Claude settings first; do not modify existing client or shared settings. Use a fresh absolute pilot root outside Git. 
1. Run node --test tests/coordination-session-pilot.test.js.
2. Run node tools/coordination/session-pilot.js prepare claude1 <absolute-pilot-root>. This reads the public registry and generates a temporary settings file. It rejects non-shared context. The snapshot expires after 15 minutes.
3. Inspect the resulting settings, then start one new Claude Code CLI session with claude --settings <absolute-pilot-root>/claude1/settings.json. This requires a client supporting exec-form hooks. Do not use --activity yet. Other settings can merge; inspect /hooks and /status.
4. Ask Claude to report its injected actor, task identifiers and registry revision without using tools. Compare to the prepared brief. Then exit normally and run node tools/coordination/session-pilot.js summary claude1 <absolute-pilot-root>. Verify only a SessionStart record and no shared writes. Close the session to remove the temporary configuration.
5. If the pilot passes, independently review activity handling. A separate fresh pilot with --activity adds local Stop, StopFailure and SessionEnd observations. Do not infer task completion from these or ingest them through the old shared spool. Registry ingestion, cross-provider adapters and authenticated completion evidence require separate implementation and acceptance.

Cloud Claude sessions, Freebuff and ChatGPT Work have not been exercised. Do not apply a Claude settings file to another provider. Do not install global settings or use shared REPUBLIC_DEV. Capture actual startup time, context bytes, correct task IDs, owner prompts avoided, false completion claims and missed events. Do not compare context size alone as proof of time savings.
