# Security decisions and open work

## Priority 1 · protect the development environments

The [December 6 sanitized snapshot](https://github.com/QuanKing20/Republic/blob/50e913561422a8e09639a7fc012289f73bb93403/latest.json) describes historical installations. The new scan matched the [prior offline JSON](https://github.com/QuanKing20/Republic/blob/f42399f923cf777084d9b43992ac6b3c4b7c4c30/docs/security-222/offline.json) byte for byte using the same bulk archive digests. No private package list was submitted. Results reflect the available archive snapshot. Repeating the match does not establish a newer advisory feed.

| Installation | Result | Decision |
|---|---|---|
| Primary 3.12.10 · 56 packages | 36 records, 34 groups | 30 lock records shared with ComfyUI. Five setuptools records reduce to three groups, plus one Torch JIT group |
| ComfyUI 0.47.0 · Python 3.13.14 · 88 packages | 30 shared records | Retain installation and workflows, avoid shared writable caches. Custom node dependencies outside the snapshot remain unverified |
| Older QA · 36 packages | 44 matched records in [30 groups](https://github.com/QuanKing20/Republic/blob/f42399f923cf777084d9b43992ac6b3c4b7c4c30/docs/security-222/advisories.md) plus one uncertain record | Keep retired from untrusted workloads |
| New Windows candidate · 55 packages | Zero matches in these archives | Provisional isolation only. Pip bootstrap, the OS, model files and custom nodes are outside this count |
| Historical npm inventories | Zero matches | No inference about other branches, new installs or private GitHub alerts |

**Lock reachability.** [All 30 mapped records](reachability.md) include 14 platform or filesystem constraints, 3 Windows native or fallback lock risks, 5 strict lock, 2 async and 6 read/write protocol issues. [Static wheel inspection](wheel-inspection.json) of historical huggingface-hub 2.3.0 and 2.6.0 shows download paths using WeakFileLock, with FileLock and possible SoftFileLock fallback. The 2.7.0 candidate also uses locks. No direct repository calls to the strict, async or database protocols were identified. Exposure depends on cache directory permissions and local accounts. Read access alone can matter for some Windows lock delays. Treat GHSA-57mc-wxv7-332q, GHSA-6hxh-7x44-pwfg and GHSA-fmp2-7mgr-gp5h as conditional Windows risks. No malicious activity established.

Keep model caches private to the user. Avoid shared writable or broadly readable lock trees. Test filelock 4.5.3 only in disposable environments. The last fixed event among these records is 4.3.0. The [benign lock control](lock_control.py) confirmed blocking and recovery after normal exit and terminated ownership with the secured Linux stack. [Result](linux-lock.json). This test establishes basic concurrency behavior only. Repeat on a separate Windows clone before changing a production cache or ComfyUI dependency.

**Primary packaging.** The Windows [legacy installer advisory](https://github.com/advisories/GHSA-xmj3-9gf7-h52w) is conditional on that install path, fixed at 84.1.0. [PackageIndex downloads](https://github.com/advisories/GHSA-5rjg-fvgr-3xxf) are fixed at 78.1.1. [MANIFEST exclusions](https://github.com/advisories/GHSA-h35f-9h28-mq5c) concern source archive creation, fixed at 83.0.0. The proposed 84.2.1 clears all three. The toolkit uses pip with hash-verified wheels and no source builds. None of those three old setuptools operations was identified in the game.

**Torch.** Historical 2.11.0+cu128 matches [CVE-2025-3000](https://github.com/advisories/GHSA-rrmf-rvhw-rf47) by upstream version. No direct torch.jit.script call was found in tracked Python. No demonstrated project trigger. The candidate pins 2.13.0+cu130 with torchvision 0.28.0+cu130. [PYSEC-2025-210](https://osv.dev/vulnerability/PYSEC-2025-210) has malformed last-affected events but explicitly names 2.7.1. Keep the old QA profiler item under manual review. No direct profiler call exists in the tested tree. The separate older SDXL benchmark used a scoped profiler. No version suppression was added.

**ComfyUI compatibility.** Historical torchaudio 2.11.0+cu130 differs from Torch 2.14.1+cu130. Flag this as an [ABI compatibility risk](https://docs.pytorch.org/audio/stable/installation.html), independent of advisory counts. Validate audio imports and actual audio nodes in a clone using a supported paired build if needed. Avoid installing the narrower artwork lock over embedded Python. Do not downgrade a working ComfyUI torch build to match the candidate.

## Priority 2 · reconcile live alerts privately

The GitHub integration exposed no security alert inventory operation. The private Dependabot page returned 404. Counts and resolution remain unknown across [Dependabot](https://github.com/QuanKing20/Republic/security/dependabot), [code scanning](https://github.com/QuanKing20/Republic/security/code-scanning) and [secret scanning](https://github.com/QuanKing20/Republic/security/secret-scanning). No alerts dismissed or closed. Repository inventory CI cannot establish clean private alerts or a fresh default-branch CodeQL result.

The optional -GitHub flag uses a preauthorized GitHub CLI, GET only, pagination, numeric IDs only, no sign-in flow. Unknown remains null. No tokens, snippets or raw alerts go to the report. Protect these IDs. Review each privately against its default-branch path and revision. Prioritize any live secret with owner-controlled rotation and incident review. For code findings verify the source-to-sink path. For dependencies compare the manifest and deployed versions against patched versions. Attach remediation evidence before resolution. The script does not publish or upload results.

## Priority 3 · separate release and tooling exposure

Only developer tools and the existing Windows dependency workflow changed against #222. The distributed desktop game excludes Python under the inherited [package checks](https://github.com/QuanKing20/Republic/blob/f42399f923cf777084d9b43992ac6b3c4b7c4c30/docs/security-222/README.md). This review found no new distributed risk from these Python matches. The preview workflow's transitive lock remains incomplete. Keep this draft separate from frozen candidates and all integration or graphics branches.
