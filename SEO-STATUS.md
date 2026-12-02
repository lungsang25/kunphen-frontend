# Kunphen SEO — status & action list

Supersedes the earlier `SEO-*.md` / `QUICK-START-SEO.md` / `KEYWORDS-STRATEGY.md`
notes. Updated 2026-08-29 after Search Console reported
**"Duplicate, Google chose different canonical than user"** (17 Aug 2026).

## Why that message appeared

The site already ranks #1 for brand searches, so indexing was never the problem.
Three things kept it from earning the sitelinks + knowledge panel a competitor
like tibet417.com has:

1. Every route served the same SPA `index.html`. **Fixed twice** — see below.
2. Every page declared its canonical on the wrong domain (`kunphen.com`, left
   over from the domain migration). **Fixed 2026-08-12.**
3. The Google Business Profile was thought to point at a lapsed domain.
   **Not true as of 2026-08-29** — verified via *Suggest an edit*, the website
   field already reads `https://www.kunphenherbalclinic.com/`. The listing is
   still unclaimed, which is a different and smaller problem — see the manual
   list.

The 12 Aug change rewrote each route's `<head>` (unique title, description,
canonical, JSON-LD) but left the `<body>` as an empty `<div id="root">`. So all
eight URLs were still byte-identical below `</head>`. Google clusters pages by
their raw HTML before it renders JavaScript; identical bodies read as
duplicates, and it picked the home page as the canonical for the whole set —
which is exactly the message that arrived on 17 Aug. A same-stack comparison
made it obvious: tibet417.com is also a Vite SPA, but its `/en/about` ships
~2,800 characters of real text in the HTML, while `/about` here shipped none.

## Done in code

**2026-08-12**

- **Canonical domain fixed.** `src/lib/site.js` is the single source of truth for
  `SITE_URL`; `src/components/SEO.tsx` and both build scripts import it. The old
  `kunphen.com` string is gone from the bundle.
- **Assets:** real `og-image.jpg` and `logo.png`; `favicon.ico` shrunk from
  964 KB → ~5 KB; favicon/apple-touch links added.
- **Schema name aligned** to `Kunphen Tibetan Medical Centre`, keyword variants
  moved to `alternateName`; `geo` and real `sameAs` added.

**2026-08-29 — the actual duplicate fix**

- **Real prerendering, body included.** `src/entry-server.tsx` renders the same
  React tree (`AppContent` from `App.tsx`, under a `StaticRouter`) through
  `renderToString`. `scripts/prerender.mjs` runs it per route and writes the
  markup into `<div id="root">`. `/medicines` now ships its medicine list, and
  each article ships its full text, as HTML — no JavaScript required.
  Still no headless browser: driving Chrome in a Vercel build is the
  "Failed to launch the browser process: Code 127" class of failure, and
  `renderToString` needs none of it.
- **Data seeded at build time.** The prerenderer fetches medicines, articles,
  gallery albums and hero slides from the backend, seeds a react-query cache,
  and serialises it into the page as `window.__KUNPHEN_QUERY_STATE__`.
  `src/main.tsx` reads it back and calls `hydrateRoot`, so the browser hydrates
  the exact markup the crawler saw — no mismatch, no loading flash.
- **Medicine detail pages are prerendered and in the sitemap** (`/medicines/:id`).
  They have their own description, uses, dosage and notes, so they are real
  indexable pages; more distinct pages is also what a sitelinks set is built from.
- **Soft-404s are gone.** The catch-all SPA rewrite used to answer *every* URL
  with a 200 and the home page's HTML. `vercel.json` now rewrites only
  `/articles/:slug` and `/medicines/:id`; anything else gets `dist/404.html`,
  which is prerendered with `noindex` and **no** canonical.
- **Duplicate URL variants closed.** `trailingSlash: false` collapses `/about/`
  → `/about`; `/index.html` and `/:path/index.html` 301 to their clean form.
- **Regression test.** `src/test/hydration.test.tsx` replays a real browser
  load — take the shipped HTML for a route, seed the cache from the same file,
  hydrate the real `App` over it — and fails on a React mismatch or if the
  static content is replaced. Skips itself when `dist/` is not built.
- **Structured data per page:** sitewide `Hospital` + `WebSite` +
  `SiteNavigationElement`; `BreadcrumbList` per page; `Article` on articles
  (with the CMS `author` as a `Person`), `MedicalWebPage` on the medicines list
  and on each medicine, `ImageGallery` on gallery.

## Manual — off-page (highest impact, not doable in code)

Ranked by impact:

1. **Claim the Google Business Profile.** The website field is already correct
   (`https://www.kunphenherbalclinic.com/`, confirmed 2026-08-29), so the
   knowledge panel links to the right place. But the panel still offers
   *Own this business?*, meaning the listing is **unclaimed** — nobody can add
   photos, set categories, post updates, or reply to reviews until it is
   verified. Verification is usually by postcard or phone to the business
   address, so whoever is physically at Kunphen Marg can do it.
   Once claimed:
   - Set the business name to match the schema exactly:
     **`Kunphen Tibetan Medical Centre`** (the American "Center" spelling is
     listed as an `alternateName`, so either resolves — but pick one and use it
     everywhere). It currently reads "Kunphen Tibetan Medical Center".
   - Confirm address (`Kunphen Marg, Chhetrapati, Kathmandu 44600`), phone
     (`+977 1-5351920`), hours (Mon–Sun 9–5, closed Saturday).
   - Upload 10+ photos; set primary category — it is currently the vague
     "Health consultant"; "Alternative Medicine Practitioner" is closer.
2. **Publish more, longer articles.** This is the real limiter on sitelinks now.
   The site has two articles (475 and 663 characters of body text) and two
   medicines. Google builds a sitelinks set from several substantial, clearly
   distinct sections; the pages are now technically correct but thin.
3. **Reviews.** Move from 12 toward 25+. Review count/recency drives local
   ranking more than almost anything on-site.
4. **Search Console.** Resubmit `https://www.kunphenherbalclinic.com/sitemap.xml`
   and use *Validate fix* on the "Duplicate, Google chose different canonical
   than user" report once the prerender change is deployed. Add Bing Webmaster
   Tools too.
5. **NAP consistency.** Keep name/address/phone byte-identical across the site,
   GBP, LinkedIn, Facebook, Instagram, Mindtrip, and Nepal health directories.
6. **`kunphenmedical.com` is gone for good.** It now redirects to
   `sagedesertdreams.com`, an unrelated site someone else owns. Nothing in this
   repo references it, and the GBP no longer does — but check Mindtrip,
   Facebook, LinkedIn and any Nepal health directories for stale copies.
7. **Curate `sameAs`** in `index.html`: there appear to be separate Chhetrapati
   and Boudha branch profiles on Facebook/Instagram — confirm the listed handles
   are the Chhetrapati location before relying on them.

## Target keywords (reference)

- Primary: Kunphen Hospital · Kunphen Tibetan Medicine · Tibetan Medicine
  Kathmandu · Tibetan Hospital Nepal
- Secondary: Sowa Rigpa Kathmandu · Traditional Tibetan Medicine Nepal · Pulse
  Diagnosis Kathmandu · Alternative Medicine Kathmandu

## What to expect

Deployed and verified live on 2026-08-29: every route serves distinct
prerendered content, unknown URLs return a real 404, and `/about/` and
`/index.html` 301 to their clean form.

Recrawl and the canonical merge clear within days to a couple of weeks of
deploying. Sitelinks are granted at Google's discretion — they cannot be
requested, and typically follow several weeks of stable, distinctly indexed
pages *with enough substance to distinguish them*, which is why item 2 in the
manual list matters more than anything left in code.

## Notes for maintainers

- `npm run build` is now four steps: `vite build` → `vite build --ssr` →
  `scripts/prerender.mjs` → `scripts/generate-sitemap.mjs`. The prerenderer
  **fails the build** if a route renders under 500 bytes, so a regression back
  to empty pages cannot ship silently.
- The prerenderer reads live CMS data from `VITE_API_BASE_URL` (default
  `https://kunphen-backend.vercel.app`). If the backend is down at build time it
  warns and still emits every page — the pages just fall back to client-side
  data for that build.
- Publishing a new article or medicine in the CMS won't be prerendered until the
  next build. Add a Vercel Deploy Hook and call it from kunphen-studio on
  publish. Until then a new item still resolves and renders client-side via the
  `/articles/:slug` and `/medicines/:id` rewrites — it just lacks a snapshot.
- Adding a route means adding it to `NAV_LINKS`/`PAGE_META` in `src/lib/site.js`
  **and** to the rewrites in `vercel.json` if it is dynamic; otherwise it will
  correctly 404.
