import { Fragment, useCallback, useEffect, useState, type ReactNode } from "react";
import { getSiteContentDefaults } from "../content/siteContentDefaults";
import { getSiteContent } from "../lib/siteContentApi";

const CACHE_PREFIX = "solarvy_site_content_";

function readCache(page: string): Record<string, string> {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + page);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeCache(page: string, overrides: Record<string, string>) {
  try {
    localStorage.setItem(CACHE_PREFIX + page, JSON.stringify(overrides));
  } catch {
    // ignore
  }
}

/**
 * Public page text: admin overrides layered on top of the original defaults.
 * Falls back to the defaults whenever an override is missing or the API fails.
 */
export function useSiteContent(page: string) {
  const [overrides, setOverrides] = useState<Record<string, string>>(() =>
    readCache(page),
  );

  useEffect(() => {
    let cancelled = false;
    getSiteContent(page)
      .then((data) => {
        if (cancelled) return;
        setOverrides(data);
        writeCache(page, data);
      })
      .catch(() => {
        // keep cached/default text
      });
    return () => {
      cancelled = true;
    };
  }, [page]);

  const [defaults] = useState(() => getSiteContentDefaults(page));

  /** Saved admin text, else `fallback` (e.g. an Excel-driven value), else the original default. */
  const t = useCallback(
    (key: string, fallback?: string): string => {
      const value = overrides[key];
      if (typeof value === "string" && value.trim()) return value;
      if (fallback) return fallback;
      return defaults[key] ?? "";
    },
    [overrides, defaults],
  );

  /** Same as t(), but renders "\n" as <br />. */
  const lines = useCallback(
    (key: string): ReactNode => {
      const parts = t(key).split("\n");
      return parts.map((part, index) => (
        <Fragment key={index}>
          {index > 0 && <br />}
          {part}
        </Fragment>
      ));
    },
    [t],
  );

  return { t, lines };
}
