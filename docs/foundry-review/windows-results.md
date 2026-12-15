# Windows results

**Not run.** The reviewing session has no Windows shell. A read-only probe (`windows/probe.js`) is committed and was verified on Linux (all byte-hash comparisons with `linux-reference.json` pass; the three reserved-name checks "fail" there because Linux accepts those names, which is expected). A Remote Control request to run it on the owner's Windows machine (Node 24.23) was posted and was awaiting the owner's approval when this report was published. Until its output is posted on #63/#65, Windows compatibility of the Foundry is **unverified**; section 6 of REPORT.md lists the inferred risks.

Run it yourself on Windows: `git clone --depth 1 --branch claude/foundry-independent-review-1215 https://github.com/QuanKing20/Republic %TEMP%\rv-probe` then `node %TEMP%\rv-probe\docs\foundry-review\windows\probe.js`. It clones its own temp copy, deletes it, and changes nothing else.
