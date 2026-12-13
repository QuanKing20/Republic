# Additional historical records

December 6 snapshot. Package records overlap across environments. Confirm current versions before action. See README for priorities. Fixed event values come from OSV ecosystem ranges.

| Environment | Version | Record | Subject | Fixed events |
|---|---|---|---|---|
| ComfyUI, primary | filelock 4.2.4 | [GHSA-22wc-j8c9-7gxg](https://osv.dev/vulnerability/GHSA-22wc-j8c9-7gxg) | filelock: ReadWriteLock can overwrite victim-owned files through a directory swap | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-386w-3w6q-9c53](https://osv.dev/vulnerability/GHSA-386w-3w6q-9c53) | FileLock on Unix lets two processes hold one lock after another user removes the lock file | 4.2.12 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-57mc-wxv7-332q](https://osv.dev/vulnerability/GHSA-57mc-wxv7-332q) | filelock: Read-handle oplock stalls unrelated async tasks on Windows | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-5qxg-3g64-7g62](https://osv.dev/vulnerability/GHSA-5qxg-3g64-7g62) | filelock: Shared-directory entries delay read-write locks beyond timeout | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-69rv-9gxw-r2jh](https://osv.dev/vulnerability/GHSA-69rv-9gxw-r2jh) | filelock: SoftFileLock recovery can admit two holders through a foreign-owned record | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-6hxh-7x44-pwfg](https://osv.dev/vulnerability/GHSA-6hxh-7x44-pwfg) | filelock: Windows read-handle oplock holds stale soft-lock recovery past timeout | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-6w8w-m5rc-xhvp](https://osv.dev/vulnerability/GHSA-6w8w-m5rc-xhvp) | filelock: Mixed strict and soft locks can overlap after foreign sentinel removal | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-7mx6-8qvh-pvc4](https://osv.dev/vulnerability/GHSA-7mx6-8qvh-pvc4) | filelock: Linux overflow UID can admit attacker-owned lock trees | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-8f2v-28m2-26xx](https://osv.dev/vulnerability/GHSA-8f2v-28m2-26xx) | filelock: Temporary-directory exhaustion can expose files through strict lock publication | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-8gxc-gmm5-cjc4](https://osv.dev/vulnerability/GHSA-8gxc-gmm5-cjc4) | filelock: Failed async release can unlock under a later holder | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-c7vg-7rqj-fjhq](https://osv.dev/vulnerability/GHSA-c7vg-7rqj-fjhq) | filelock: Untrusted lock waits can stall release of private async locks | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-cx2x-xp53-fq3w](https://osv.dev/vulnerability/GHSA-cx2x-xp53-fq3w) | filelock: Failed async lock construction disables fork resets for other locks | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-f37p-fqrx-f498](https://osv.dev/vulnerability/GHSA-f37p-fqrx-f498) | filelock: Read-only oplock can hold strict lock acquisition past its timeout | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-f65c-c2qh-wf3m](https://osv.dev/vulnerability/GHSA-f65c-c2qh-wf3m) | filelock: Planted claims delay bounded StrictSoftFileLock acquires | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-fff3-xpx8-wvvv](https://osv.dev/vulnerability/GHSA-fff3-xpx8-wvvv) | filelock: SoftReadWriteLock admits overlapping writers after directory inode reuse | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-fmp2-7mgr-gp5h](https://osv.dev/vulnerability/GHSA-fmp2-7mgr-gp5h) | filelock: Planted Windows path prevents private soft-lock recovery | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-gqj6-5294-r46r](https://osv.dev/vulnerability/GHSA-gqj6-5294-r46r) | filelock: Strict soft lock can chmod unrelated directory | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-gvhc-qmqx-22pq](https://osv.dev/vulnerability/GHSA-gvhc-qmqx-22pq) | filelock: SoftFileLock recovery can admit two holders through a live break name | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-h4mc-mqxc-5vrm](https://osv.dev/vulnerability/GHSA-h4mc-mqxc-5vrm) | filelock: Soft locks admit overlapping holders with a foreign procfs mount | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-hjx8-83j4-9x3q](https://osv.dev/vulnerability/GHSA-hjx8-83j4-9x3q) | filelock: ReadWriteLock can delete a private file from a leftover SQLite journal | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-j77v-qg7h-37qr](https://osv.dev/vulnerability/GHSA-j77v-qg7h-37qr) | filelock: SoftReadWriteLock timeout overrun on growing generation log | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-jcf5-mpj4-xfg8](https://osv.dev/vulnerability/GHSA-jcf5-mpj4-xfg8) | filelock: ReadWriteLock can remove unrelated empty directories | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-jcqr-c9r9-vgjh](https://osv.dev/vulnerability/GHSA-jcqr-c9r9-vgjh) | filelock: Read-only local account can stall strict lock acquisition on Windows | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-jw9g-h6rh-jp8v](https://osv.dev/vulnerability/GHSA-jw9g-h6rh-jp8v) | filelock: SoftReadWriteLock admits overlapping writers through a moved writable tree | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-q5j8-xrw5-8mhf](https://osv.dev/vulnerability/GHSA-q5j8-xrw5-8mhf) | filelock: Writable strict sentinel can admit a soft lock beside its holder | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-qg3h-xpfc-449f](https://osv.dev/vulnerability/GHSA-qg3h-xpfc-449f) | filelock: Crafted lock database delays free ReadWriteLock acquisition | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-qhq2-c99f-cqjv](https://osv.dev/vulnerability/GHSA-qhq2-c99f-cqjv) | filelock: Read-only handles can strand strict lock claims on Windows | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-v72p-9mx4-gh3c](https://osv.dev/vulnerability/GHSA-v72p-9mx4-gh3c) | filelock: ReadWriteLock write holds overlap on read-only SQLite header | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-vggp-mrgc-7g8j](https://osv.dev/vulnerability/GHSA-vggp-mrgc-7g8j) | filelock: ReadWriteLock write holds overlap after WAL header race | 4.3.0 |
| ComfyUI, primary | filelock 4.2.4 | [GHSA-x3f4-g3q6-f985](https://osv.dev/vulnerability/GHSA-x3f4-g3q6-f985) | filelock: SoftReadWriteLock heartbeat overwrites victim-owned files after inode reuse | 4.3.0 |
| primary | setuptools 78.1.0 | [GHSA-5rjg-fvgr-3xxf](https://osv.dev/vulnerability/GHSA-5rjg-fvgr-3xxf) | setuptools has a path traversal vulnerability in PackageIndex.download that leads to Arbitrary File Write | 78.1.1 |
| primary | setuptools 78.1.0 | [GHSA-h35f-9h28-mq5c](https://osv.dev/vulnerability/GHSA-h35f-9h28-mq5c) | setuptools: MANIFEST.in exclusion bypass in sdist via Unicode normalization collision (NFC/NFD) on macOS APFS/HFS+ | 83.0.0 |
| primary | setuptools 78.1.0 | [GHSA-xmj3-9gf7-h52w](https://osv.dev/vulnerability/GHSA-xmj3-9gf7-h52w) | setuptools: Windows path escape via namespace_packages.txt during legacy wheel installation  Description | 84.1.0 |
| primary | setuptools 78.1.0 | [PYSEC-2025-49](https://osv.dev/vulnerability/PYSEC-2025-49) | See linked record | 78.1.1 |
| primary | setuptools 78.1.0 | [PYSEC-2026-3447](https://osv.dev/vulnerability/PYSEC-2026-3447) | See linked record | 83.0.0 |
| primary | torch 2.11.0+cu128 | [GHSA-rrmf-rvhw-rf47](https://osv.dev/vulnerability/GHSA-rrmf-rvhw-rf47) | PyTorch is vulnerable to memory corruption through its torch.jit.script function | 2.13.0 |
| QA | torch 2.7.1+cu128 | [PYSEC-2025-210](https://osv.dev/vulnerability/PYSEC-2025-210) | See linked record | — |
