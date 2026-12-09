# CMS performance investigation

Baseline commit `0fbf7b3`. Local Next.js production server and Chromium, one browser session, loopback service with a fixed 50 ms delay per Supabase HTTP call. Records are isolated synthetic fixtures. The table measures user action through visible destination content. Login includes the dashboard. Sizes indicate case studies / media files. Browser counts include concurrent prefetch. Service counts include Auth and PostgREST requests and are not SQL statement counts. Routes have three samples per workload. Other operations have one. Tail percentiles require more samples.

| Operation | Before median ms | After median ms | Before → after browser requests¹ | Before → after service calls¹ |
|---|---:|---:|---:|---:|
| login | 824 | 812 | 15 → 15 | 22 → 14 |
| 10/100 studies | 318 | 199 | 5 → 1 | 8 → 3 |
| 10/100 media | 319 | 217 | 1 → 1 | 4 → 3 |
| 10/100 site | 827 | 202 | 9 → 4 | 14 → 7 |
| 10/100 overview | 310 | 202 | 1 → 4 | 7 → 6 |
| open editor | 1092 | 484 | 7 → 4 | 11 → 9 |
| edit title | 24 | 8 | 0 → 0 | 0 → 0 |
| save private draft | 319 | 308 | 4 → 4 | 4 → 3 |
| publish fixture | 811 | 817 | 14 → 18 | 20 → 9 |
| 25/500 studies | 339 | 210 | 1 → 1 | 4 → 3 |
| 25/500 media | 313 | 214 | 3 → 1 | 6 → 6 |
| 25/500 site | 827 | 301 | 10 → 4 | 15 → 7 |
| 25/500 overview | 305 | 218 | 1 → 4 | 7 → 6 |
| 50/1000 studies | 313 | 212 | 1 → 1 | 4 → 3 |
| 50/1000 media | 860 | 217 | 1 → 3 | 4 → 3 |
| 50/1000 site | 827 | 319 | 4 → 4 | 9 → 7 |
| 50/1000 overview | 311 | 199 | 1 → 1 | 7 → 6 |
| 100/1000 studies | 307 | 218 | 5 → 1 | 8 → 3 |
| 100/1000 media | 842 | 212 | 1 → 3 | 4 → 3 |
| 100/1000 site | 845 | 316 | 4 → 4 | 9 → 7 |
| 100/1000 overview | 309 | 205 | 1 → 1 | 7 → 6 |

¹ Counts from the median-duration sample. Warm and prefetched responses may overlap. The title test types four characters. It does not measure paint latency inside the visual HTML editor.

## Findings

- Media previously returned all columns and rendered every file. The library now requests four columns and 25 rows, renders 24, and applies filename and MIME filters before pagination. The fixture uses PDFs and excludes original-image decoding costs.
- Study listing retrieved every record and filtered on the server after retrieval. It now projects three columns and paginates matching rows in the database.
- Opening a study waited for the list before loading the full record and revision history. Those reads now overlap with a smaller published slug/category lookup.
- The proxy and protected handler both fetched the Auth user. The proxy now maintains cookies and session expiry, while the protected handler still verifies the user and calls is_admin. No shared data cache was added.
- Site editing fetched unrelated PDFs, pages and published cards, then started history. The history read now overlaps the page read. PDFs are fetched for résumé settings and card reads are restricted to previews that display cards. Search uses Next Form for in-app navigation.

## Database and release scope

Read-only EXPLAIN ANALYZE on the linked production media list query returned two rows. Execution took 0.284 ms, with seven shared buffers hit. This administrative query excludes network and does not benchmark the complete authenticated policy path. No index, migration, infrastructure or production record change was justified by this observation.

## Reproduction

Run npm ci, npx playwright install chromium, npm run build, and npm run test:cms-perf from the repository root. Ports 48731 and 48732 must be available. Use a clean build without production environment files. npm test runs separate PGlite database and rendering regressions.

## Outstanding verification

Local fixture timing does not establish deployed authenticated performance, cold function startup, storage upload speed, RLS request overhead, regional latency, editor input-to-paint p95, JS bundle deltas, main-thread blocking, or resilience under network failure. Draft/publish timings exercise the real Next actions with an emulated service. No staging database publication or live content writes were performed. The release gate remains open. Roll back this branch by reverting the performance commit. There is no migration to reverse.
