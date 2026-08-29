import { createRoot, hydrateRoot } from "react-dom/client";
import { hydrate as hydrateQueryCache } from "@tanstack/react-query";
import App from "./App.tsx";
import { queryClient } from "@/lib/queryClient";
import "./index.css";

const container = document.getElementById("root")!;

// scripts/prerender.mjs bakes each route's markup and the query cache that
// produced it into the static HTML. Seeding the cache before the first render
// means hydration reproduces exactly what the crawler was served — no
// mismatch, and no flash of loading skeletons on a warm page.
const dehydratedState = (
  window as unknown as { __KUNPHEN_QUERY_STATE__?: unknown }
).__KUNPHEN_QUERY_STATE__;
if (dehydratedState) {
  hydrateQueryCache(queryClient, dehydratedState);
}

if (container.firstElementChild) {
  hydrateRoot(container, <App />);
} else {
  createRoot(container).render(<App />);
}
