# Discovery benchmark — 8172feb76 (Node v26.14.0)

Corpus: 61 source files, 4137 definitions, 200 tests, 27 names declared in more than one file.

| Query set | System | Top-1 file | Top-3 / coverage |
|---|---|---|---|
| 15 symbols | text search | 46.7% | 86.7% |
| | intel.js | 100% | 100% |
| | depmap | 100% | 100% |
| 8 task briefs | text search | 37.5% | 75.0% |
| | intel.js | 37.5% | 38.0% |
| | depmap | 37.5% | 56.0% |

Index build: depmap 337.1 ms, intel.js 397.89 ms.

Query: 0.289 ms (depmap), 0.577 ms (intel.js), 37.74 ms (text search) per query, median of 3.

Retained heap: depmap ~8.6 MB, intel.js ~33.71440887451172 MB (approximate, no forced GC).
