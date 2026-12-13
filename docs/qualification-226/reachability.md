# Historical lock exposure

All 30 filelock 4.2.4 matches are shared by primary and ComfyUI. OS and API categories describe the observed Windows path. Custom nodes and other installed software may use additional APIs.

## Other OS or POSIX filesystem requirement

| Advisory | Condition | Fixed |
|---|---|---|
| [GHSA-22wc-j8c9-7gxg](https://osv.dev/vulnerability/GHSA-22wc-j8c9-7gxg) | ReadWriteLock can overwrite victim-owned files through a directory swap | 4.3.0 |
| [GHSA-386w-3w6q-9c53](https://osv.dev/vulnerability/GHSA-386w-3w6q-9c53) | FileLock on Unix lets two processes hold one lock after another user removes the lock file | 4.2.12 |
| [GHSA-5qxg-3g64-7g62](https://osv.dev/vulnerability/GHSA-5qxg-3g64-7g62) | Shared-directory entries delay read-write locks beyond timeout | 4.3.0 |
| [GHSA-69rv-9gxw-r2jh](https://osv.dev/vulnerability/GHSA-69rv-9gxw-r2jh) | SoftFileLock recovery can admit two holders through a foreign-owned record | 4.3.0 |
| [GHSA-6w8w-m5rc-xhvp](https://osv.dev/vulnerability/GHSA-6w8w-m5rc-xhvp) | Mixed strict and soft locks can overlap after foreign sentinel removal | 4.3.0 |
| [GHSA-7mx6-8qvh-pvc4](https://osv.dev/vulnerability/GHSA-7mx6-8qvh-pvc4) | Linux overflow UID can admit attacker-owned lock trees | 4.3.0 |
| [GHSA-8f2v-28m2-26xx](https://osv.dev/vulnerability/GHSA-8f2v-28m2-26xx) | Temporary-directory exhaustion can expose files through strict lock publication | 4.3.0 |
| [GHSA-cx2x-xp53-fq3w](https://osv.dev/vulnerability/GHSA-cx2x-xp53-fq3w) | Failed async lock construction disables fork resets for other locks | 4.3.0 |
| [GHSA-fff3-xpx8-wvvv](https://osv.dev/vulnerability/GHSA-fff3-xpx8-wvvv) | SoftReadWriteLock admits overlapping writers after directory inode reuse | 4.3.0 |
| [GHSA-gvhc-qmqx-22pq](https://osv.dev/vulnerability/GHSA-gvhc-qmqx-22pq) | SoftFileLock recovery can admit two holders through a live break name | 4.3.0 |
| [GHSA-h4mc-mqxc-5vrm](https://osv.dev/vulnerability/GHSA-h4mc-mqxc-5vrm) | Soft locks admit overlapping holders with a foreign procfs mount | 4.3.0 |
| [GHSA-jcf5-mpj4-xfg8](https://osv.dev/vulnerability/GHSA-jcf5-mpj4-xfg8) | ReadWriteLock can remove unrelated empty directories | 4.3.0 |
| [GHSA-jw9g-h6rh-jp8v](https://osv.dev/vulnerability/GHSA-jw9g-h6rh-jp8v) | SoftReadWriteLock admits overlapping writers through a moved writable tree | 4.3.0 |
| [GHSA-q5j8-xrw5-8mhf](https://osv.dev/vulnerability/GHSA-q5j8-xrw5-8mhf) | Writable strict sentinel can admit a soft lock beside its holder | 4.3.0 |

## Windows native or fallback lock, check ACL and cache provenance

| Advisory | Condition | Fixed |
|---|---|---|
| [GHSA-57mc-wxv7-332q](https://osv.dev/vulnerability/GHSA-57mc-wxv7-332q) | Read-handle oplock stalls unrelated async tasks on Windows | 4.3.0 |
| [GHSA-6hxh-7x44-pwfg](https://osv.dev/vulnerability/GHSA-6hxh-7x44-pwfg) | Windows read-handle oplock holds stale soft-lock recovery past timeout | 4.3.0 |
| [GHSA-fmp2-7mgr-gp5h](https://osv.dev/vulnerability/GHSA-fmp2-7mgr-gp5h) | Planted Windows path prevents private soft-lock recovery | 4.3.0 |

## Strict soft lock required, no direct use observed

| Advisory | Condition | Fixed |
|---|---|---|
| [GHSA-f37p-fqrx-f498](https://osv.dev/vulnerability/GHSA-f37p-fqrx-f498) | Read-only oplock can hold strict lock acquisition past its timeout | 4.3.0 |
| [GHSA-f65c-c2qh-wf3m](https://osv.dev/vulnerability/GHSA-f65c-c2qh-wf3m) | Planted claims delay bounded StrictSoftFileLock acquires | 4.3.0 |
| [GHSA-gqj6-5294-r46r](https://osv.dev/vulnerability/GHSA-gqj6-5294-r46r) | Strict soft lock can chmod unrelated directory | 4.3.0 |
| [GHSA-jcqr-c9r9-vgjh](https://osv.dev/vulnerability/GHSA-jcqr-c9r9-vgjh) | Read-only local account can stall strict lock acquisition on Windows | 4.3.0 |
| [GHSA-qhq2-c99f-cqjv](https://osv.dev/vulnerability/GHSA-qhq2-c99f-cqjv) | Read-only handles can strand strict lock claims on Windows | 4.3.0 |

## Async API required, no direct use observed

| Advisory | Condition | Fixed |
|---|---|---|
| [GHSA-8gxc-gmm5-cjc4](https://osv.dev/vulnerability/GHSA-8gxc-gmm5-cjc4) | Failed async release can unlock under a later holder | 4.3.0 |
| [GHSA-c7vg-7rqj-fjhq](https://osv.dev/vulnerability/GHSA-c7vg-7rqj-fjhq) | Untrusted lock waits can stall release of private async locks | 4.3.0 |

## Read/write protocol required, no direct use observed

| Advisory | Condition | Fixed |
|---|---|---|
| [GHSA-hjx8-83j4-9x3q](https://osv.dev/vulnerability/GHSA-hjx8-83j4-9x3q) | ReadWriteLock can delete a private file from a leftover SQLite journal | 4.3.0 |
| [GHSA-j77v-qg7h-37qr](https://osv.dev/vulnerability/GHSA-j77v-qg7h-37qr) | SoftReadWriteLock timeout overrun on growing generation log | 4.3.0 |
| [GHSA-qg3h-xpfc-449f](https://osv.dev/vulnerability/GHSA-qg3h-xpfc-449f) | Crafted lock database delays free ReadWriteLock acquisition | 4.3.0 |
| [GHSA-v72p-9mx4-gh3c](https://osv.dev/vulnerability/GHSA-v72p-9mx4-gh3c) | ReadWriteLock write holds overlap on read-only SQLite header | 4.3.0 |
| [GHSA-vggp-mrgc-7g8j](https://osv.dev/vulnerability/GHSA-vggp-mrgc-7g8j) | ReadWriteLock write holds overlap after WAL header race | 4.3.0 |
| [GHSA-x3f4-g3q6-f985](https://osv.dev/vulnerability/GHSA-x3f4-g3q6-f985) | SoftReadWriteLock heartbeat overwrites victim-owned files after inode reuse | 4.3.0 |
