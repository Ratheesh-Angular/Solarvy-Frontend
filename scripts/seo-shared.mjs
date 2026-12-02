/**
 * Helpers shared by the build-time prerender scripts (prerender-pages.mjs, prerender-blogs.mjs).
 * Page metadata comes from src/seo/seoPages.json, the same file the React app reads via PageSeo.
 */
import { copyFile, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const distDir = path.join(root, "dist");

export async function loadSeoConfig() {
  const raw = await readFile(path.join(root, "src", "seo", "seoPages.json"), "utf8");
  const config = JSON.parse(raw);
  return { siteOrigin: config.siteOrigin, pages: config.pages };
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Returns the pristine SPA shell (dist/index.html as emitted by Vite).
 * The first caller saves a copy to dist/index.shell.html; later callers read that copy, so
 * re-running a prerender script after dist/index.html was overwritten still starts from a clean shell.
 */
export async function readShellTemplate() {
  const shellPath = path.join(distDir, "index.shell.html");
  try {
    return await readFile(shellPath, "utf8");
  } catch {
    // no saved shell yet
  }
  const indexPath = path.join(distDir, "index.html");
  const html = await readFile(indexPath, "utf8");
  if (html.includes("data-prerender")) {
    throw new Error("dist/index.html is already prerendered and dist/index.shell.html is missing; run `vite build` again.");
  }
  await copyFile(indexPath, shellPath);
  return html;
}
