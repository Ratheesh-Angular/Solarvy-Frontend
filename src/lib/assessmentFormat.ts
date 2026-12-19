/**
 * Display formatters for assessment results (same rules as the result page).
 * Used by the chatbot result summary card.
 */

export const MISSING = "N/A";

export const toNum = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(String(value).replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? n : null;
};

/** Whole naira with thousands grouping. */
export const formatNaira = (value: unknown): string => {
  const n = toNum(value);
  if (n === null) return MISSING;
  return `₦${Math.round(n).toLocaleString("en-NG", {
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  })}`;
};

/** Payback years — one decimal when non-integer, otherwise whole number. */
export const formatPaybackYears = (value: unknown): string => {
  const n = toNum(value);
  if (n === null) return MISSING;
  if (Math.abs(n - Math.round(n)) < 1e-6) {
    return String(Math.round(n));
  }
  return (Math.round(n * 10) / 10).toLocaleString("en-IN", {
    maximumFractionDigits: 1,
    minimumFractionDigits: 0,
  });
};

/** One-decimal number for system sizing (kWp / kWh / kW). */
export const formatOneDecimal = (value: unknown): string => {
  const n = toNum(value);
  return n === null ? MISSING : n.toFixed(1);
};

/** Values may be fractions (0.68) or whole numbers (68). 0% is valid. */
export const toPercent = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return 0;
  if (value === "-" || value === "—") return 0;
  const n = toNum(value);
  if (n === null) return null;
  return Math.round(n <= 1 ? n * 100 : n);
};
