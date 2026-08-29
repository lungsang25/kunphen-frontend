import { QueryClient } from "@tanstack/react-query";

// The browser's query cache. Lives in its own module so `src/main.tsx` can seed
// it from the prerendered page before the first render, without App.tsx having
// to export a non-component (which would break Fast Refresh).
export const queryClient = new QueryClient();
