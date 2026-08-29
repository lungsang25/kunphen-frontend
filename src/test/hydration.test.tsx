// Guards the prerender → hydrate contract.
//
// scripts/prerender.mjs writes real HTML into <div id="root"> so crawlers see a
// distinct document per route. That only helps if the browser can hydrate that
// markup: a mismatch would throw the static content away and flash the page.
// This test replays exactly what a visitor's browser does — take the shipped
// HTML for a route, seed the query cache from the same file, hydrate the real
// App over it — and fails if React reports a mismatch or the content vanishes.
//
// Skips itself when dist/ has not been built (plain `npm test` on a clean
// checkout); `npm run build && npm test` exercises it.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { hydrateRoot } from "react-dom/client";
import { hydrate as hydrateQueryCache } from "@tanstack/react-query";
import { act } from "react-dom/test-utils";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import App from "@/App";
import { queryClient } from "@/lib/queryClient";

const DIST = join(process.cwd(), "dist");

const ROUTES: { path: string; file: string; expect: string }[] = [
  { path: "/", file: "index.html", expect: "Kunphen" },
  { path: "/about", file: "about/index.html", expect: "About Kunphen" },
  { path: "/medicines", file: "medicines/index.html", expect: "Our Medicines" },
  { path: "/articles", file: "articles/index.html", expect: "Articles" },
];

const built = existsSync(join(DIST, "index.html"));

/** Pull the prerendered root markup and query cache out of a shipped page. */
function readPrerendered(file: string) {
  const html = readFileSync(join(DIST, file), "utf8");
  const root = html.match(/<div id="root">([\s\S]*?)<\/div>\n\s*<script>/);
  const state = html.match(/window\.__KUNPHEN_QUERY_STATE__=([\s\S]*?)<\/script>/);
  if (!root) throw new Error(`${file} has no prerendered root markup`);
  return {
    markup: root[1],
    state: state ? JSON.parse(state[1].replace(/\\u003c/g, "<")) : undefined,
  };
}

describe.skipIf(!built)("prerendered pages hydrate", () => {
  beforeAll(() => {
    // Tells React that act() may flush effects here; without it React warns and
    // effects run outside act, so a post-hydration replacement could slip past.
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

    // framer-motion's whileInView needs an observer jsdom does not ship.
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
        takeRecords() {
          return [];
        }
      },
    );
    // Hydration seeds the cache from the page, so nothing should need the
    // network — but react-query revalidates on mount, and an unhandled fetch
    // would surface as a console error and mask a real mismatch.
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
  });

  afterEach(() => {
    queryClient.clear();
    document.body.innerHTML = "";
  });

  it.each(ROUTES)("$path", async ({ path, file, expect: needle }) => {
    const { markup, state } = readPrerendered(file);

    expect(markup.length).toBeGreaterThan(500);
    expect(markup).toContain(needle);

    window.history.pushState({}, "", path);
    document.body.innerHTML = `<div id="root">${markup}</div>`;
    const container = document.getElementById("root")!;

    if (state) hydrateQueryCache(queryClient, state);

    const errors: unknown[][] = [];
    const spy = vi.spyOn(console, "error").mockImplementation((...args) => {
      errors.push(args);
    });

    let root: ReturnType<typeof hydrateRoot>;
    await act(async () => {
      root = hydrateRoot(container, <App />);
    });

    const messages = errors.map((a) => String(a[0])).join("\n");
    expect(messages).not.toMatch(/hydrat|did not match|Text content does not match/i);

    // The static content must survive hydration rather than be replaced by a
    // loading state — that replacement is the flash this test exists to catch.
    expect(container.textContent).toContain(needle);

    spy.mockRestore();
    await act(async () => root!.unmount());
  });
});
