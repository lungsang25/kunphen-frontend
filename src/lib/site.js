// Single source of truth for the site's canonical origin and primary navigation.
//
// Imported by the React app (Navbar, SEO) AND by the Node build scripts
// (scripts/prerender.mjs, scripts/generate-sitemap.mjs). Keeping the domain and
// route list here means they can never drift between the app and the scripts —
// which is exactly the bug that shipped the wrong `kunphen.com` canonical.
//
// Plain ESM `.js` (not `.ts`) on purpose: Node runs the build scripts directly
// and cannot import a `.ts` module, while Vite/esbuild import this from `.tsx`
// without complaint (allowJs + bundler resolution).

export const SITE_URL = "https://www.kunphenherbalclinic.com";

// Human-facing brand name. Must match the Google Business Profile name and the
// JSON-LD `name` in index.html byte-for-byte, so Google binds them to one entity.
export const SITE_NAME = "Kunphen Tibetan Medical Centre";

// Primary navigation. `to` is the route path; `label` is the visible link text.
// Also drives which routes get prerendered and listed in the sitemap.
export const NAV_LINKS = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/medicines", label: "Medicines" },
  { to: "/articles", label: "Articles" },
  { to: "/gallery", label: "Gallery" },
  { to: "/appointments", label: "Appointments" },
];

// Per-route <title>/description/keywords.
//
// Single source of truth, consumed twice: the page components pass these to
// <SEO> at runtime, and scripts/prerender.mjs bakes the same values into each
// route's static HTML at build time. Defining them once is what keeps the
// prerendered <head> and the client-rendered <head> from disagreeing.
export const PAGE_META = {
  "/": {
    title: "Kunphen Tibetan Medical Centre | Tibetan Medicine in Kathmandu, Nepal",
    description:
      "Traditional Tibetan medicine (Sowa Rigpa) in Kathmandu, Nepal: pulse diagnosis, herbal medicines and holistic care. Visit our two clinics or book an appointment.",
    keywords:
      "Kunphen Hospital Kathmandu, Kunphen Hospital Nepal, Kunphen Medical Center Kathmandu, Kunphen Herbal Clinic Nepal, Tibetan Medicine Kathmandu, Tibetan Medicine Nepal, Kunphen Kathmandu, Kunphen Nepal, Sowa Rigpa Kathmandu, Traditional Tibetan Medicine Nepal, Herbal Medicine Kathmandu, Pulse Diagnosis Nepal, Holistic Healing Kathmandu, Alternative Medicine Nepal, Tibetan Doctors Kathmandu",
  },
  "/about": {
    title: "About Us | Kunphen Tibetan Medical Centre",
    description:
      "Meet the Tibetan medicine physicians of Kunphen Tibetan Medical Centre in Kathmandu and learn about our Sowa Rigpa tradition, training and history.",
    keywords:
      "Kunphen doctors Kathmandu, Tibetan medicine practitioners Nepal, Dr. Kunsang Phenthok, Sowa Rigpa healers Kathmandu, traditional medicine experts Nepal, Tibetan physicians Kathmandu, holistic healers Nepal, Kunphen Medical Center doctors",
  },
  "/medicines": {
    title: "Tibetan Herbal Medicines | Kunphen Tibetan Medical Centre",
    description:
      "Browse authentic Tibetan herbal medicines such as Agar-35 and Rinchen Ratna Sampel, prepared and prescribed at Kunphen in Kathmandu, Nepal.",
    keywords:
      "Tibetan herbal medicine Kathmandu, Tibetan herbal medicine Nepal, Agar-35 Kathmandu, Kunphen Herbal Clinic Nepal, traditional remedies Kathmandu, Himalayan herbs Nepal, natural medicine Kathmandu, Tibetan pills Nepal, herbal formulations Kathmandu, Kunphen medicines Nepal",
  },
  "/articles": {
    title: "Articles | Kunphen Tibetan Medical Centre",
    description:
      "Articles on Tibetan medicine, Sowa Rigpa, herbal remedies and everyday wellness, written by the practitioners at Kunphen Tibetan Medical Centre.",
    keywords:
      "Tibetan medicine articles, Sowa Rigpa blog, herbal medicine information, holistic wellness articles, traditional medicine resources, Kunphen blog",
  },
  "/gallery": {
    title: "Gallery | Kunphen Tibetan Medical Centre",
    description:
      "Photos of Kunphen Tibetan Medical Centre in Kathmandu: our clinic, practitioners, herbal medicine preparation and traditional healing.",
    keywords:
      "Kunphen gallery, Tibetan medicine photos, hospital facilities, traditional medicine images, herbal preparation, Kunphen hospital photos",
  },
  "/appointments": {
    title: "Book an Appointment | Kunphen Tibetan Medical Centre",
    description:
      "Book a consultation at our main office on Kunphen Marg or our branch inside the Boudha Circle, Kathmandu. Pulse diagnosis and herbal treatment.",
    keywords:
      "book appointment Kunphen Kathmandu, book appointment Kunphen Nepal, Tibetan medicine consultation Kathmandu, schedule appointment Nepal, pulse diagnosis booking Kathmandu, herbal medicine appointment Nepal, holistic health consultation Kathmandu, Kunphen Medical Center appointment",
  },
};
