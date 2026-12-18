import { apiGet } from "./api";

type Envelope<T> = { success: boolean; message?: string; data?: T };

/** Saved text overrides for a public page, keyed by content key. */
export async function getSiteContent(
  page: string,
): Promise<Record<string, string>> {
  const res = await apiGet<Envelope<Record<string, string>>>(
    `/site-content/${encodeURIComponent(page)}`,
  );
  return res.data ?? {};
}
