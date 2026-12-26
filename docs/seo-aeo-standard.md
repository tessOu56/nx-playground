# SEO + AEO standard (2026)

**類型**：spec | **權重**：1

This is the **implementation spec** for search-engine optimization (SEO) and answer-engine optimization (AEO) on **NX Exhibition Portal** (`event-portal`, Next.js App Router, SSR on Cloudflare Workers via OpenNext). Production origin comes from the typed helper `apps/event-portal/src/libs/seo/site-origin.ts` (`NEXT_PUBLIC_SITE_URL`, production fallback `DEPLOYMENT_URL_DEFAULTS.eventPortalWorker` = `https://nx.tess-portfolio.workers.dev`).

Do not treat Lighthouse SEO scores, `llms.txt` presence, or valid JSON-LD as ranking or citation guarantees. This spec exists so crawlers (Google, Bing, LinkedIn Post Inspector, ChatGPT search, Perplexity, Claude search) receive **complete, factual, JavaScript-free** document metadata.

The portal is a **labelled exhibition-discovery demo**. Catalog rows include sample fixtures and open-data summaries. Registration issues e-tickets (free / pay on site); there is no live card capture. Structured data must stay strictly factual. **No** fake Organization employer claims, fake `aggregateRating`, fake reviews, or invented visitor/install metrics.

Cross-product: AI Search Portal (Product 1) and The Plinth Gallery / metalcraft-platform (Product 2) ship the same 2026 SEO + AEO bar. This is Product 3.

---

## 1. Non-negotiables

| Rule | Detail |
| --- | --- |
| SSR only | `<title>`, description, canonical, Open Graph, Twitter Card, and JSON-LD **must** be in the first HTML response. Crawlers must not need JS. |
| One origin | All absolute SEO URLs come from `getSiteOrigin()` / `absoluteUrl()` / `absoluteLocaleUrl()` in `libs/seo/site-origin.ts`. **Zero** origin string literals in pages or components. |
| Production fallback | `NEXT_PUBLIC_SITE_URL` → `https://nx.tess-portfolio.workers.dev`. Loopback / `localhost` / `*.vercel.app` preview hosts never leak into canonical, OG, or JSON-LD. |
| Canonical is path-only | `canonical` / `og:url` never include `?q=` or other query strings. Faceted catalog URLs are `noindex, follow`. |
| Factual structured data | `WebSite`, `WebApplication`, `WebPage` / `CollectionPage`, `BreadcrumbList`, `ExhibitionEvent` / `Event` only when the page shows that catalog content. |
| Wallet / tickets / checkout | `/{locale}/account`, `/{locale}/login`, `/{locale}/orders`, `/{locale}/tickets`, checkout, check-in, registration, vendors, feedback are `noindex, nofollow`. |
| OG image | `apps/event-portal/public/og-image.png` is **1200×630 PNG**, served at `/og-image.png` with `Content-Type: image/png`. |

---

## 2. Site origin (typed)

```ts
import { getSiteOrigin, absoluteUrl, absoluteLocaleUrl } from '@/libs/seo/site-origin';
import { portalMetadata, getDefaultOgImageUrl } from '@/libs/seo/metadata';
```

| Helper | Returns |
| --- | --- |
| `getSiteOrigin()` | Configured origin, never `request.url` / `Host` |
| `absoluteUrl("/path")` | `{origin}/path` |
| `absoluteLocaleUrl("en", "/events")` | `{origin}/en/events` |
| `getDefaultOgImageUrl()` | `{origin}/og-image.png` |

`resolveSiteOrigin(env)` is the testable form. It reads `NEXT_PUBLIC_SITE_URL`, then `PORTAL_PUBLIC_URL`, then `NEXT_PUBLIC_EVENT_PORTAL_BASE_URL`. Unusable values (loopback, `*.vercel.app`, `*.pages.dev`) fall through to `DEPLOYMENT_URL_DEFAULTS.eventPortalWorker`.

Preview, localhost, and Worker `Host` headers must **not** leak into `og:url` / `og:image`. LinkedIn Featured and other inspectors fetch the absolute production image URL.

Public locales are `zh-TW` (default), `en`, and `ja` (`next-intl` locale prefix always; `/` → `/zh-TW`). `hreflang` includes all three plus `x-default` → `/zh-TW…`.

`resolveEventPortalBaseUrl` in `@nx-playground/constants` remains the runtime helper for auth / LINE / CORS and **may** be localhost in development. SEO helpers never use it for canonical URLs.

---

## 3. Document meta (every indexable HTML route)

Use `routeMetadata()` / `portalMetadata()` from the route `generateMetadata` export. Required tags in the SSR `<head>`:

| Tag | Example |
| --- | --- |
| `<title>` | `Exhibitions in Taipei and Tokyo · NX Exhibition Portal` |
| `description` | Product sentence, unique per template |
| `rel="canonical"` | Absolute path-only URL |
| `hreflang` | `en`, `zh-TW`, `ja`, `x-default` → `/zh-TW…` |
| Open Graph | `og:type`, `og:site_name`, `og:title`, `og:description`, `og:url`, `og:locale`, `og:image`, `og:image:secure_url`, `og:image:type`, `og:image:width`, `og:image:height`, `og:image:alt` |
| Twitter Card | `twitter:card=summary_large_image`, `twitter:title`, `twitter:description`, `twitter:image` |

`og:image` is always the absolute PNG URL. `og:image:width` / `height` are `1200` / `630`. `og:image:type` is `image/png`. Exhibition detail pages may append the catalog hero as a secondary image; the branded PNG stays primary.

---

## 4. Open Graph image

| Property | Value |
| --- | --- |
| File | `apps/event-portal/public/og-image.png` |
| URL | `{origin}/og-image.png` |
| Size | 1200×630, 8-bit RGB PNG |
| Source | `apps/event-portal/scripts/generate-og-image.py` (Pillow; not a runtime / npm dependency) |
| Brand | Portal tile: background `#1b2211`, accent `#a85751`, cream `#f4f0e6` (matches `public/icon.svg`) |
| Copy | Product name + wrapped English tagline. No truncated line. No URL hardcoding. |

Regenerate after copy/brand changes:

```bash
python3 -m pip install --user pillow
python3 apps/event-portal/scripts/generate-og-image.py
```

LinkedIn Post Inspector, Slack, and Twitter fetch this URL **without executing JS**.

---

## 5. JSON-LD (AEO)

Emitted server-side (`JsonLdScript`). Validate with [Google Rich Results Test](https://search.google.com/test/rich-results) after deploy. Passing syntax ≠ eligibility.

| Type | Where | Required fields we emit |
| --- | --- | --- |
| `WebSite` | Locale layout | `name`, `description`, `url` (`/{locale}`), `image`, `author` (Person + sameAs), `potentialAction.SearchAction` targeting `/{locale}/events?q={search_term_string}`, `inLanguage` |
| `WebApplication` | Locale layout | Same identity fields, `applicationCategory=TravelApplication`, `operatingSystem=Web`, `isAccessibleForFree=true`. **No** `offers` / ratings |
| `WebPage` + `BreadcrumbList` | Home, catalog, nested public pages | `itemListElement[].position/name/item` with `new URL(path, origin)` (never regex-collapse `https://`) |
| `ExhibitionEvent` / `Event` | `/events/{eventId}` | Real `startDate` / `endDate` / `location` from the catalog row. `offers.url` only when `sourceUrl` exists. **No** fake `InStock` / `aggregateRating` |

`author.sameAs` is Tess Ou’s public LinkedIn and GitHub (software author of this demo). Do **not** add Organization markup that claims NX Exhibition Portal is a real employer.

`SearchAction` targets the real catalog search (`/{locale}/events?q=`). There is no `/search` route.

---

## 6. robots.txt

Served at `/robots.txt` (`text/plain; charset=utf-8`) from `app/robots.txt/route.ts`.

| Group | Policy |
| --- | --- |
| `*` (default) | Allow `/`. Disallow `/api/`, account, login, orders/wallet, tickets, vendors, feedback, checkout, check-in, registration, and faceted `?` catalog URLs. Allow `/og-image.png`, `/llms.txt`, `/sitemap.xml`, `/robots.txt` |
| Answer engines | `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Claude-SearchBot`, `Claude-User`, `Google-Extended` — **same public rules** (allowed to fetch HTML) |
| Social preview | `LinkedInBot`, `Twitterbot` — same public rules |
| Training / bulk | `GPTBot`, `CCBot`, `Bytespider`, `ClaudeBot`, `Amazonbot`, `anthropic-ai` — `Disallow: /` except `/llms.txt`, `/robots.txt`, `/sitemap.xml`, `/og-image.png` |

`Sitemap:` line uses the configured origin. Training vs search bots are **not** the same; do not blanket-block answer crawlers.

---

## 7. sitemap.xml

`/sitemap.xml` lists **canonical, indexable** URLs from `buildSitemapPaths()` (`libs/seo/sitemap-paths.ts`).

Include: `/{locale}`, `/{locale}/events`, and published catalog `/{locale}/events/{eventId}` (fixture ids at build time).

Exclude: account, login, orders, tickets, checkout, check-in, registration, vendors, feedback, any URL with a query string, and the unprefixed `/` redirect.

Marketing paths include `hreflang` alternates for `zh-TW`, `en`, `ja`, plus `x-default` → `zh-TW`.

---

## 8. `/llms.txt` (AEO)

Convention: [llmstxt.org](https://llmstxt.org/). Served as `text/plain; charset=utf-8` from `app/llms.txt/route.ts`.

Required sections:

1. H1 product name + blockquote purpose
2. Site / author / sitemap / OG image URLs
3. **Purpose** — what the product is
4. **Capabilities** — what an assistant can expect
5. **Scope** — labelled demo, mocks, do-not-cite ratings, private URL policy
6. **Locales**
7. **Pages** — locale home + catalog URLs; exhibition detail URLs live in `/sitemap.xml`

`llms.txt` is **not** a ranking factor. It is a bounded machine brief so answer engines do not ingest demo checkout or ticket wallet pages as facts.

---

## 9. Semantic HTML

| Landmark | Rule |
| --- | --- |
| `<html lang>` | `zh-TW` / `en` / `ja` from the locale segment (SSR in `app/[locale]/layout.tsx`) |
| Skip link | First focusable control, `href="#main-content"` |
| `<header>` | App chrome (`PublicSiteHeader`) |
| `<nav>` | Primary directory (exhibitions / tickets) |
| `<main id="main-content">` | **One** per document (in `app/[locale]/layout.tsx`). Nested routes must not wrap another `<main>` |
| `<h1>` | One primary heading per view |
| `<footer>` | Site footer (`role="contentinfo"`) |

---

## 10. Route checklist

When adding a public HTML route:

1. Export `generateMetadata` via `routeMetadata({ params, path, title, description })`.
2. Auth / wallet / checkout routes pass `robots: "private"`.
3. Faceted indexes pass `robots: "faceted-if-query"` when `searchParams` can be non-empty.
4. Add the path to `STATIC_PATHS` / fixture loops in `libs/seo/sitemap-paths.ts` if it should appear in sitemap / llms.txt.
5. One `<main>`. No extra `<main>`. One `<h1>`.
6. Do not `fetch()` in the client for metadata.

---

## 11. Verification commands

Run against the **built** Next.js server (`pnpm exec nx build @nx-playground/event-portal --skip-nx-cache && NEXT_PUBLIC_SITE_URL=https://nx.tess-portfolio.workers.dev pnpm --filter @nx-playground/event-portal start`). Replace `ORIGIN` with `http://127.0.0.1:3000` (or the port the server prints). HTML assertions use the **configured** public origin inside tags.

```bash
ORIGIN=http://127.0.0.1:3000
PUBLIC=https://nx.tess-portfolio.workers.dev

# Document meta is in the first HTML byte stream (no JS)
curl -sS "$ORIGIN/" | grep -E '<title>|rel="canonical"|og:title|og:description|og:image|twitter:card|application/ld\+json'
curl -sS "$ORIGIN/en/events" | grep -E '<title>|rel="canonical"|hreflang|og:image|twitter:card'
curl -sS "$ORIGIN/zh-TW/events" | grep -E '<title>|rel="canonical"|hreflang|og:image'

# Absolute production OG image (not localhost)
curl -sS "$ORIGIN/en/events" | grep -F "og:image" | grep -F "$PUBLIC/og-image.png"

# JSON-LD parses
curl -sS "$ORIGIN/en/events" | python3 -c "
import sys,re,json
html=sys.stdin.read()
blocks=re.findall(r'<script type=\"application/ld\+json\"[^>]*>(.*?)</script>', html, re.S)
assert blocks, 'missing JSON-LD'
for b in blocks:
    json.loads(b)
    print('ok', json.loads(b).get('@type'))
"

# Landmarks
curl -sS "$ORIGIN/en/events" | grep -E '<header|<nav |<main id="main-content"|<h1|<footer'

# OG PNG
curl -sSI "$ORIGIN/og-image.png" | grep -Ei 'HTTP/|content-type|content-length'
python3 -c "
import struct,urllib.request,os
url=os.environ.get('OG', '$ORIGIN/og-image.png')
data=urllib.request.urlopen(url).read()
assert data[:8]==b'\x89PNG\r\n\x1a\n'
w,h=struct.unpack('>II', data[16:24])
assert (w,h)==(1200,630), (w,h)
print('png', w, h, 'bytes', len(data))
"

# Discovery files
curl -sSI "$ORIGIN/robots.txt" | grep -Ei 'HTTP/|content-type'
curl -sS "$ORIGIN/robots.txt" | grep -E 'OAI-SearchBot|Sitemap:|LinkedInBot|GPTBot'
curl -sSI "$ORIGIN/sitemap.xml" | grep -Ei 'HTTP/|content-type'
curl -sS "$ORIGIN/sitemap.xml" | grep -F "$PUBLIC/"
curl -sSI "$ORIGIN/llms.txt" | grep -Ei 'HTTP/|content-type'
curl -sS "$ORIGIN/llms.txt" | grep -E '^# |^## Purpose|^## Capabilities|^## Scope'
```

Project gates before PR:

```bash
pnpm exec nx test @nx-playground/constants --skip-nx-cache
pnpm exec nx test @nx-playground/event-portal --skip-nx-cache
pnpm exec tsc --noEmit -p apps/event-portal/tsconfig.typecheck.json
pnpm exec nx build @nx-playground/event-portal --skip-nx-cache
```

(`event-portal` has no separate lint target.) GitHub Actions billing limits may skip CI runners — still verify locally.

LinkedIn: after production deploy, re-run [Post Inspector](https://www.linkedin.com/post-inspector/) on `$PUBLIC/zh-TW/events` and confirm title, description, and 1200×630 image. Inspector cache can lag; use “Inspect” after purge.

---

## 12. What this spec does not claim

- Rankings, snippet text, or AI citations
- That `llms.txt` is read by every vendor (it is optional / experimental)
- That blocking `GPTBot` (training) equals blocking `OAI-SearchBot` (search)
- That a Lighthouse SEO score predicts Search Console outcomes
- That NX Exhibition Portal is a live ticketing marketplace, employer, or official museum site
- That catalog rows are complete official records (open-data summaries + labelled fixtures)

---

## Related

- Implementation: `apps/event-portal/src/libs/seo/site-origin.ts`, `metadata.ts`, `json-ld.ts`, `robots-body.ts`, `llms-txt.ts`, `sitemap-paths.ts`
- Routes: `app/robots.txt/route.ts`, `app/sitemap.ts`, `app/llms.txt/route.ts`
- Hosted URLs: [HOSTED-DEMO.md](./HOSTED-DEMO.md)
- Architecture: [architecture/system-overview.md](./architecture/system-overview.md)
- Tech spec deployment URLs: [tech-spec.md](./tech-spec.md) §5.5
- Cross-product: metalcraft-platform `docs/seo-aeo-standard.md` (Product 2 of 3)
