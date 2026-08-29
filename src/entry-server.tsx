// Build-time server entry. Not shipped to the browser.
//
// `vite build --ssr` compiles this to dist-ssr/entry-server.js, which
// scripts/prerender.mjs imports to render each route's real HTML into the
// static file it writes. That is what makes /about, /medicines, /articles …
// distinct documents to a crawler instead of eight copies of an empty
// <div id="root">.

import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { QueryClient, dehydrate } from "@tanstack/react-query";
import { AppContent, AppProviders } from "./App";

export interface Seed {
  key: unknown[];
  data: unknown;
}

/**
 * Render one route to HTML.
 *
 * `seeds` are query-cache entries the prerenderer already fetched from the API
 * (medicines, articles, gallery albums, hero slides). They are written into a
 * fresh QueryClient before rendering, so data-driven pages come out with their
 * content in the markup rather than a spinner — and the dehydrated cache is
 * returned alongside so the browser hydrates from the same data with no
 * loading flash.
 */
export function render(url: string, seeds: Seed[] = []) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  for (const seed of seeds) client.setQueryData(seed.key, seed.data);

  const html = renderToString(
    <AppProviders client={client}>
      <StaticRouter location={url}>
        <AppContent />
      </StaticRouter>
    </AppProviders>,
  );

  return { html, state: dehydrate(client) };
}
