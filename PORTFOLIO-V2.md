# Portfolio V2 review

## Architecture

Next.js renders the public pages from published Supabase records. React deduplicates reads within each request. V2 also caches anonymous portfolio reads between requests for up to five minutes. Successful CMS publishing and media visibility changes invalidate the cache. Authentication, inquiry submission and private media handlers retain their existing request paths. No database migration is required.

The shared Tailwind color roles resolve to RGB variables for white/lavender and midnight lavender. Appearance follows system preferences until a visitor chooses a mode. The public header and CMS offer the same preference. Existing saved CMS markup inherits the palette through the same utility classes.

## Homepage benchmarks

Single Lighthouse runs on this Mac using Chrome for Testing, local production servers, published Supabase content and Lighthouse's mobile and desktop presets. The baseline used Webpack and V2 used Turbopack. Local warm server response times exclude visitor network and Vercel edge latency.

| Measure | Baseline mobile | V2 mobile | Baseline desktop | V2 desktop |
| --- | ---: | ---: | ---: | ---: |
| Performance | 100 | 100 | 100 | 100 |
| Accessibility | 94 | 100 | 94 | 100 |
| SEO / Best Practices | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 |
| LCP | 833 ms | 904 ms | 552 ms | 586 ms |
| Total blocking time | 6 ms | 19 ms | 0 ms | 0 ms |
| CLS | 0 | 0.027 | 0.005 | 0.005 |
| Server response time | 474 ms | 19 ms | 469 ms | 41 ms |

WebP reduced the local portrait from 177,925 to 149,548 bytes. Geist Latin is self-hosted. Material Symbols still loads through Google Fonts. Field INP requires visitor telemetry. The Vercel preview requires team sign-in.

## Checks and limitations

Production build, lint, type checking and all 14 automated tests passed. The production dependency audit reported zero known vulnerabilities. Browser automation tested the homepage at 360, 390, 768, 1024, 1440 and 1920 pixels with Chromium, Firefox and WebKit, reduced motion and a dark system preference. The saved light selection survived reload. A final wrapping rule resolved a tablet overflow in result badges. WebKit automation is a proxy for Safari. Physical-device behavior, a full WCAG 2.2 AA assessment, authenticated CMS publishing on the hosted preview and field performance require further verification.

## Review and rollback

The Files changed tab of PR 1 lists all source and asset changes. Production approval is required before merging. Close the draft PR to discard the preview, or revert the merge commit and redeploy to roll back after release.
