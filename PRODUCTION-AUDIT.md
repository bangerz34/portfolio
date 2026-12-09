# Production audit, December 9, 2026

## Release decision

Hold for authenticated acceptance testing. The audit branch improves editorial workflows without a database migration. All public testing used read-only requests. No production content or inquiries were created during testing.

## Public pages and copy

Chromium loaded all nine sitemap pages plus admin login at 360, 390, 430, 768, 1024, 1280, 1440 and 1920 pixels in both system themes. Each route returned HTTP 200 and one H1. No document-level overflow or browser page exceptions were observed. Each public page had a canonical link. These checks do not establish visual perfection, contrast compliance or screen-reader usability.

The homepage now supplies ProfilePage and Person structured data using the owner name and canonical site URL. The original technology and career headings now read “Tools I use” and “Experience and education.” The CMS homepage preview now respects the public four-project limit.

## CMS

The prior case study collection requested every complete record, drafts and revision summaries, then mounted nine editor forms for the eight existing records and the new-item form. Its 1.6-second timer serialized even idle forms. The collection now makes one summary query, mounts zero editors, and loads a single full editor on selection. The editor debounces draft writes after changes and observes hidden inputs used for visual edits and media selection. Clearing the final category is preserved as an explicit empty selection. Closing a page with unsaved edits triggers the browser's native warning.

The overview displays database counts. Studies, media and inquiries have search and filters. The media collection includes lazy image previews. Search operates over loaded records. Large collections will need server pagination. Browser back/forward and in-app navigation while a draft is pending still require authenticated testing.

## Benchmarks and limitations

| Measure | Before | Audit branch |
| --- | --- | --- |
| Case study collection data queries after authorization, code path | 3 | 1 |
| Full editors mounted on collection, current record count | 9 | 0 |
| Periodic snapshots on an idle collection | One per editor every 1.6 s | 0 |
| Public loading and navigation, current comparison | Not measured | Not measured |
| Authenticated dashboard load, navigation and typing latency | Not measured | Not measured |
| Save, publish, restore and upload latency | Not measured | Not measured |
| JS transfer and Lighthouse, current comparison | Not measured | Not measured |

The separate V2 report contains earlier Lighthouse results and test conditions. They do not measure this branch.

## Data integrity and security

Public campaign copy comes from the supplied studies. The Dolphin click counts imply about 89% growth while the supplied report cites 86%. The Kavach total spend and conversation count imply about $0.07 per conversation while the reported blended figure is $0.03. The owner should confirm the underlying reporting windows and denominators. Original campaign exports, signed endorsements and employment records were unavailable for independent verification.

Anonymous admin access redirected to login. The public robots and sitemap endpoints returned 200. The production dependency audit reported zero known vulnerabilities. Existing isolated PostgreSQL tests cover RLS, draft visibility, media visibility and inquiry limits. An authenticated browser session on a non-production CMS is still needed to accept real editing, media uploads, revision restore, permissions and publishing end to end. A successful build or policy test alone does not establish that these browser workflows pass.

## Release and rollback

Branch: `production-audit`. The PR Files changed view contains the full source diff. No production merge is authorized. Revert the merge commit and redeploy if rollback is needed following a future approved release.
