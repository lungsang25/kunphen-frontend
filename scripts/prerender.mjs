// Post-build prerenderer — static HTML for every route, head *and* body.
//
// `vite build` emits a single-page app whose routes all resolve to one
// index.html with an empty <div id="root">. Head-only prerendering fixed the
// titles and canonicals but left every URL byte-identical below </head>, so
// Google clustered the routes as duplicates and picked one canonical for all of
// them ("Duplicate, Google chose different canonical than user" in Search
// Console). Sitelinks need the opposite: several URLs that are visibly distinct
// documents in the raw HTML, before any JavaScript runs.
//
// So this script does two things per route:
//
//   1. Rewrites <head> — title, description, canonical, OG/Twitter, JSON-LD —
//      from PAGE_META plus live CMS data.
//   2. Renders the real React tree through dist-ssr/entry-server.js and writes
//      it into <div id="root">, with the react-query cache that produced it
//      serialised alongside so the browser hydrates the same markup.
//
// Data-driven pages are seeded from the backend at build time, so /medicines
// ships its medicine list as HTML rather than a spinner.
//
// Deliberately no headless browser: driving Chrome during a Vercel build is
// fragile (no system Chrome, and serverless Chromium builds are pinned to a
// specific Amazon Linux/glibc generation — the "Failed to launch the browser
// process: Code 127" class of failure). renderToString needs none of that.
//
// Runs as the third step of `npm run build`, after the SSR bundle is built.

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { SITE_URL, SITE_NAME, NAV_LINKS, PAGE_META } from "../src/lib/site.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST = join(__dirname, "..", "dist");
const SSR_ENTRY = join(__dirname, "..", "dist-ssr", "entry-server.js");

const API_BASE =
  process.env.VITE_API_BASE_URL || "https://kunphen-backend.vercel.app";

const OG_IMAGE = `${SITE_URL}/og-image.jpg`;

// ---- escaping ---------------------------------------------------------------

const escapeHtml = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// JSON sits inside <script>; the only sequence that can break out is "</".
const escapeJsonInScript = (json) => json.replace(/</g, "\\u003c");

const ld = (obj) =>
  `<script type="application/ld+json">${escapeJsonInScript(JSON.stringify(obj))}</script>`;

// Strip tags/entities so CMS HTML can be used as a meta description.
const toPlainText = (html, limit = 300) => {
  const text = String(html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > limit ? `${text.slice(0, limit - 1).trimEnd()}…` : text;
};

// ---- data -------------------------------------------------------------------

async function getJson(path) {
  try {
    const res = await fetch(`${API_BASE}${path}`);
    if (!res.ok) {
      console.warn(`  ! ${path} → ${res.status}; continuing without it`);
      return null;
    }
    return await res.json();
  } catch (err) {
    console.warn(`  ! ${path} failed (${err.message}); continuing without it`);
    return null;
  }
}

// ---- JSON-LD builders -------------------------------------------------------

const siteNavigation = () =>
  ld({
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${SITE_NAME} navigation`,
    itemListElement: NAV_LINKS.map((l, i) => ({
      "@type": "SiteNavigationElement",
      position: i + 1,
      name: l.label,
      url: `${SITE_URL}${l.to === "/" ? "" : l.to}`,
    })),
  });

const website = () =>
  ld({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    alternateName: ["Kunphen Hospital", "Kunphen Herbal Clinic", "Kunphen"],
    url: SITE_URL,
  });

const breadcrumb = (trail) =>
  ld({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((t, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: t.name,
      item: `${SITE_URL}${t.path}`,
    })),
  });

const articleSchema = (a, url) =>
  ld({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.title,
    description: a.excerpt,
    image: a.image_url ? [a.image_url] : undefined,
    datePublished: a.published_at,
    articleSection: a.category,
    author: { "@type": a.author ? "Person" : "Organization", name: a.author || SITE_NAME },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      logo: { "@type": "ImageObject", url: `${SITE_URL}/logo.png` },
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
  });

const medicineSchema = (m, url) =>
  ld({
    "@context": "https://schema.org",
    "@type": "MedicalWebPage",
    name: m.name,
    description: toPlainText(m.description || m.full_description),
    url,
    about: {
      "@type": "Substance",
      name: m.name,
      alternateName: m.tibetan_name || undefined,
      description: toPlainText(m.full_description || m.description),
    },
    provider: { "@type": "MedicalBusiness", name: SITE_NAME, url: SITE_URL },
  });

// Home already carries the Hospital schema statically in index.html, so it only
// adds the sitewide WebSite + navigation blocks.
function schemaForRoute(route, url) {
  const blocks = [website(), siteNavigation()];
  if (route.path !== "/") blocks.push(breadcrumb(route.breadcrumb));
  if (route.type === "medicines") {
    blocks.push(
      ld({
        "@context": "https://schema.org",
        "@type": "MedicalWebPage",
        name: "Tibetan Herbal Medicines",
        about: { "@type": "MedicalBusiness", name: SITE_NAME },
        url,
      }),
    );
  } else if (route.type === "gallery") {
    blocks.push(
      ld({
        "@context": "https://schema.org",
        "@type": "ImageGallery",
        name: `${SITE_NAME} Gallery`,
        url,
      }),
    );
  } else if (route.type === "article") {
    blocks.push(articleSchema(route.article, url));
  } else if (route.type === "medicine") {
    blocks.push(medicineSchema(route.medicine, url));
  }
  return blocks.join("");
}

// ---- head rewriting ---------------------------------------------------------

// Replace the value of an existing tag when present, otherwise append to <head>.
function upsert(html, matcher, replacement) {
  return matcher.test(html)
    ? html.replace(matcher, replacement)
    : html.replace("</head>", `    ${replacement}\n  </head>`);
}

function renderHead(html, route) {
  const url = `${SITE_URL}${route.path === "/" ? "/" : route.path}`;
  const title = escapeHtml(route.meta.title);
  const description = escapeHtml(route.meta.description);
  const keywords = route.meta.keywords ? escapeHtml(route.meta.keywords) : null;
  const image = escapeHtml(route.meta.image || OG_IMAGE);

  let out = html;
  out = out.replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`);
  out = upsert(
    out,
    /<meta name="title" content="[^"]*"\s*\/?>/,
    `<meta name="title" content="${title}" />`,
  );
  out = upsert(
    out,
    /<meta name="description" content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${description}" />`,
  );
  if (keywords) {
    out = upsert(
      out,
      /<meta name="keywords" content="[^"]*"\s*\/?>/,
      `<meta name="keywords" content="${keywords}" />`,
    );
  }

  if (route.noIndex) {
    // A 404 must not be indexed, and must not claim a canonical — pointing one
    // at the home page is what turns every bad URL into a home-page duplicate.
    out = out.replace(
      /<meta name="robots" content="[^"]*"\s*\/?>/,
      `<meta name="robots" content="noindex, follow" />`,
    );
    out = out.replace(/\n?\s*<link rel="canonical" href="[^"]*"\s*\/?>/, "");
  } else {
    out = upsert(
      out,
      /<link rel="canonical" href="[^"]*"\s*\/?>/,
      `<link rel="canonical" href="${url}" />`,
    );
  }

  // Open Graph + Twitter
  const og = [
    ["og:url", url],
    ["og:title", title],
    ["og:description", description],
    ["og:image", image],
  ];
  for (const [prop, val] of og) {
    out = upsert(
      out,
      new RegExp(`<meta property="${prop}" content="[^"]*"\\s*/?>`),
      `<meta property="${prop}" content="${val}" />`,
    );
  }
  const tw = [
    ["twitter:url", url],
    ["twitter:title", title],
    ["twitter:description", description],
    ["twitter:image", image],
  ];
  for (const [name, val] of tw) {
    out = upsert(
      out,
      new RegExp(`<meta name="${name}" content="[^"]*"\\s*/?>`),
      `<meta name="${name}" content="${val}" />`,
    );
  }

  // Article pages describe an article, not the site itself.
  if (route.type === "article") {
    out = out.replace(
      /<meta property="og:type" content="[^"]*"\s*\/?>/,
      `<meta property="og:type" content="article" />`,
    );
  }

  if (route.noIndex) return out;
  return out.replace("</head>", `${schemaForRoute(route, url)}</head>`);
}

// ---- body rendering ---------------------------------------------------------

const ROOT_PLACEHOLDER = '<div id="root"></div>';

function injectBody(html, body, state) {
  if (!html.includes(ROOT_PLACEHOLDER)) {
    throw new Error(
      `Could not find ${ROOT_PLACEHOLDER} in dist/index.html — the prerendered ` +
        `body has nowhere to go. Did index.html change?`,
    );
  }
  const payload = escapeJsonInScript(JSON.stringify(state));
  return html.replace(
    ROOT_PLACEHOLDER,
    `<div id="root">${body}</div>\n    <script>window.__KUNPHEN_QUERY_STATE__=${payload}</script>`,
  );
}

// ---- route list -------------------------------------------------------------

const STATIC_TYPE = { "/medicines": "medicines", "/gallery": "gallery" };

async function buildRoutes() {
  const [heroSlides, medicines, articleList, gallery] = await Promise.all([
    getJson("/api/hero-slides"),
    getJson("/api/medicines"),
    getJson("/api/articles"),
    getJson("/api/gallery"),
  ]);

  // Query cache entries each route needs, keyed exactly as the components ask
  // for them — see the `queryKey`s in src/pages and src/components.
  const SEEDS = {
    "/": heroSlides ? [{ key: ["hero-slides"], data: heroSlides }] : [],
    "/medicines": medicines ? [{ key: ["medicines"], data: medicines }] : [],
    "/articles": articleList ? [{ key: ["articles"], data: articleList }] : [],
    "/gallery": gallery ? [{ key: ["gallery"], data: gallery }] : [],
  };

  const routes = NAV_LINKS.map((l) => ({
    path: l.to,
    type: STATIC_TYPE[l.to] || "static",
    meta: PAGE_META[l.to],
    seeds: SEEDS[l.to] || [],
    breadcrumb:
      l.to === "/"
        ? [{ name: "Home", path: "/" }]
        : [
            { name: "Home", path: "/" },
            { name: l.label, path: l.to },
          ],
  }));

  const missing = routes.filter((r) => !r.meta).map((r) => r.path);
  if (missing.length) {
    throw new Error(`PAGE_META missing entries for: ${missing.join(", ")}`);
  }

  // Article detail pages. The list endpoint omits `content`, so each article is
  // fetched in full — that body text is the whole point of the static page.
  if (articleList) {
    for (const summary of articleList) {
      const article = (await getJson(`/api/articles/${summary.slug}`)) || summary;
      routes.push({
        path: `/articles/${article.slug}`,
        type: "article",
        article,
        seeds: [{ key: ["article", article.slug], data: article }],
        meta: {
          title: `${article.title} | Kunphen Tibetan Medical Centre`,
          description:
            article.excerpt ||
            toPlainText(article.content) ||
            "Tibetan medicine article from Kunphen Hospital.",
          image: article.image_url || OG_IMAGE,
        },
        breadcrumb: [
          { name: "Home", path: "/" },
          { name: "Articles", path: "/articles" },
          { name: article.title, path: `/articles/${article.slug}` },
        ],
      });
    }
    console.log(`  + ${articleList.length} article routes`);
  }

  // Medicine detail pages. Each has its own description, uses, dosage and
  // notes, so they are real pages worth indexing rather than list fragments.
  if (medicines) {
    for (const medicine of medicines) {
      const id = String(medicine.id);
      routes.push({
        path: `/medicines/${id}`,
        type: "medicine",
        medicine,
        // useParams() hands the component a string, so the key must be one too.
        seeds: [{ key: ["medicine", id], data: medicine }],
        meta: {
          title: `${medicine.name} | Kunphen Tibetan Medical Centre`,
          description:
            toPlainText(medicine.description || medicine.full_description) ||
            `${medicine.name}, a traditional Tibetan herbal medicine from Kunphen Hospital, Kathmandu.`,
          image: medicine.image_url || OG_IMAGE,
        },
        breadcrumb: [
          { name: "Home", path: "/" },
          { name: "Medicines", path: "/medicines" },
          { name: medicine.name, path: `/medicines/${id}` },
        ],
      });
    }
    console.log(`  + ${medicines.length} medicine routes`);
  }

  // Vercel serves dist/404.html with a real 404 status for anything unmatched.
  routes.push({
    path: "/404",
    file: "404.html",
    type: "static",
    noIndex: true,
    seeds: [],
    meta: {
      title: "Page Not Found - Kunphen Tibetan Medical Centre",
      description: "The page you are looking for could not be found.",
    },
    breadcrumb: [{ name: "Home", path: "/" }],
  });

  // Every page also carries the list data of every *other* page (~10 KB). A
  // visitor who lands on / and clicks "Medicines" then renders from the cache
  // immediately instead of waiting on the API — which, cold, can take seconds.
  // Only the current route renders, so the markup is unchanged; the browser's
  // default staleTime of 0 still refetches in the background on mount, so
  // studio edits made after the build appear moments later.
  const listSeeds = Object.values(SEEDS).flat();
  for (const route of routes) {
    const own = new Set(route.seeds.map((s) => JSON.stringify(s.key)));
    route.seeds = [
      ...route.seeds,
      ...listSeeds.filter((s) => !own.has(JSON.stringify(s.key))),
    ];
  }

  return routes;
}

// ---- main -------------------------------------------------------------------

async function prerender() {
  const indexHtml = await readFile(join(DIST, "index.html"), "utf8");

  let render;
  try {
    ({ render } = await import(pathToFileURL(SSR_ENTRY).href));
  } catch (err) {
    throw new Error(
      `Could not load the SSR bundle at ${SSR_ENTRY} (${err.message}). ` +
        `Run \`vite build --ssr src/entry-server.tsx --outDir dist-ssr\` first — ` +
        `\`npm run build\` does this for you.`,
    );
  }

  console.log("Prerendering routes:");
  const routes = await buildRoutes();

  for (const route of routes) {
    const { html: body, state } = render(route.path, route.seeds);
    if (body.length < 500) {
      throw new Error(
        `Route ${route.path} rendered only ${body.length} bytes of HTML — ` +
          `the page is effectively empty, which is the bug this script exists to fix.`,
      );
    }

    const html = injectBody(renderHead(indexHtml, route), body, state);
    const outPath = route.file
      ? join(DIST, route.file)
      : join(route.path === "/" ? DIST : join(DIST, route.path), "index.html");
    await mkdir(dirname(outPath), { recursive: true });
    await writeFile(outPath, html, "utf8");
    console.log(`  ✓ ${route.path.padEnd(48)} ${(body.length / 1024).toFixed(1)} KB`);
  }

  console.log(`Prerendered ${routes.length} routes.`);
}

prerender().catch((err) => {
  console.error(err);
  process.exit(1);
});
