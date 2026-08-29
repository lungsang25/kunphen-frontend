import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import type { ReactNode } from "react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Index from "./pages/Index";
import About from "./pages/About";
import Medicines from "./pages/Medicines";
import MedicineDetail from "./pages/MedicineDetail";
import Articles from "./pages/Articles";
import ArticleDetail from "./pages/ArticleDetail";
import Gallery from "./pages/Gallery";
import Appointments from "./pages/Appointments";
import NotFound from "./pages/NotFound";
import AIAssistantChat from "./components/AIAssistantChat";
import Analytics from "./components/Analytics";

/**
 * Everything that lives *inside* the router.
 *
 * Split out so `src/entry-server.tsx` can render the identical tree under a
 * StaticRouter at build time. Keeping one definition is what guarantees the
 * prerendered HTML and the hydrated app are the same markup — a second,
 * hand-written "SEO version" of the page would be cloaking and would drift.
 */
export const AppContent = () => (
  <>
    <Analytics />
    <Navbar />
    <Routes>
      <Route path="/" element={<Index />} />
      <Route path="/about" element={<About />} />
      <Route path="/medicines" element={<Medicines />} />
      <Route path="/medicines/:id" element={<MedicineDetail />} />
      <Route path="/articles" element={<Articles />} />
      <Route path="/articles/:slug" element={<ArticleDetail />} />
      <Route path="/gallery" element={<Gallery />} />
      <Route path="/appointments" element={<Appointments />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
    <Footer />
    <AIAssistantChat />
  </>
);

/** Providers that sit outside the router. Shared with the prerenderer. */
export const AppProviders = ({
  client,
  children,
}: {
  client: QueryClient;
  children: ReactNode;
}) => (
  <QueryClientProvider client={client}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      {children}
    </TooltipProvider>
  </QueryClientProvider>
);

const App = () => (
  <AppProviders client={queryClient}>
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  </AppProviders>
);

export default App;
