# Development toolkit runtime memory — Node v26.14.0

Machine: 16 cores, 15805 MB RAM. Baseline heap 4.2 MB, RSS 35 MB; peak heap 18.5 MB, high-water RSS 125 MB.

| Structure | Retained heap | Build time | RSS after |
|---|---|---|---|
| dependency map (default) | +5.2 MB | 214 ms | 66 MB |
| dependency map (scope-aware) | +4.8 MB | 392 ms | 97 MB |
| 24 briefings on the default map | +0.1 MB | 39 ms | 115 MB |
| repository index (intel.js) | +3.8 MB | 262 ms | 122 MB |
| 24 locator queries | +0 MB | 65 ms | 123 MB |
| scheduler queue of 500 jobs | +0.6 MB | 11 ms | 124 MB |

- Retained heap is measured after a forced collection in one process; numbers move with the Node version and the sampled files.
- The queue is built but never run, so its runners and child processes are not included.
- Peak RSS includes the whole Node process, not only the tool's structures.
