import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import "./index.css";
import App from "./App.tsx";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import "bootstrap-icons/font/bootstrap-icons.css";

// Crawler-only head tags written by scripts/prerender-pages.mjs and scripts/prerender-blogs.mjs;
// PageSeo renders the live ones. Keep <style> so .seo-prerender stays hidden until React mounts.
document.querySelectorAll("head [data-prerender]:not(style)").forEach((el) => el.remove());

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HelmetProvider>
      <App />
    </HelmetProvider>
  </StrictMode>,
);
