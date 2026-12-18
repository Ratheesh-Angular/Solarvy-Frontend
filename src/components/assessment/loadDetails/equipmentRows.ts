import { getApplianceIconSrc } from "../../../lib/applianceIcons";
import type {
  EquipmentCatalogItem,
  LoadTableRow,
  TemplatePrefillRow,
} from "../../../types/assessment";

export type ApplianceCatalogItem = {
  kind: string;
  label: string;
  defaultPower: number;
  defaultHours: number;
  /** Duty cycle as 0–1 from Equipment Default. */
  defaultDutyCycle: number;
  iconSrc?: string;
};

/** Image URL for a row kind even when Excel library names differ from catalog kinds. */
export function resolveApplianceIconSrc(
  kind: string,
  catalog: ApplianceCatalogItem[],
): string | undefined {
  const trimmed = kind.trim();
  if (!trimmed) return undefined;
  const exact = catalog.find((o) => o.kind === trimmed);
  if (exact?.iconSrc) return exact.iconSrc;
  const lower = trimmed.toLowerCase();
  const ci = catalog.find((o) => o.kind.toLowerCase() === lower);
  if (ci?.iconSrc) return ci.iconSrc;
  return getApplianceIconSrc(trimmed);
}

/** Build the appliance dropdown catalog from the Excel equipment list. */
export function catalogFromEquipment(
  items: EquipmentCatalogItem[],
): ApplianceCatalogItem[] {
  return items.map((item) => ({
    kind: item.name,
    label: item.name,
    defaultPower: item.watts,
    defaultHours: item.hoursPerDay || 8,
    defaultDutyCycle:
      Number.isFinite(item.dutyCycle) && item.dutyCycle > 0
        ? item.dutyCycle
        : 1,
    iconSrc: getApplianceIconSrc(item.name),
  }));
}

export const FALLBACK_EQUIPMENT_CATALOG: ApplianceCatalogItem[] = [
  {
    kind: "LED bulb",
    label: "LED bulb",
    defaultPower: 10,
    defaultHours: 6,
    defaultDutyCycle: 1,
    iconSrc: getApplianceIconSrc("LED bulb"),
  },
  {
    kind: "Fan",
    label: "Fan",
    defaultPower: 60,
    defaultHours: 8,
    defaultDutyCycle: 1,
    iconSrc: getApplianceIconSrc("Fan"),
  },
  {
    kind: "TV",
    label: "TV",
    defaultPower: 100,
    defaultHours: 6,
    defaultDutyCycle: 1,
    iconSrc: getApplianceIconSrc("TV"),
  },
  {
    kind: "AC 1HP",
    label: "AC 1HP",
    defaultPower: 900,
    defaultHours: 5,
    defaultDutyCycle: 0.6,
    iconSrc: getApplianceIconSrc("AC 1HP"),
  },
];

export const MIN_EQUIP_ROWS = 1;
/**
 * Appliance_Input: template zone A4:A20 + user extras A21:A40
 * (matches Backend APPLIANCE_TABLE endRow - startRow + 1).
 */
export const MAX_EQUIP_ROWS = 37;
export const ROWS_PER_PAGE = 5;
export const APPLIANCE_USER_EXCEL_START = 21;
export const APPLIANCE_USER_EXCEL_END = 40;
export const CUSTOM_EXCEL_START = 4;
export const CUSTOM_EXCEL_END = 23;

export function nextApplianceExcelRow(rows: LoadTableRow[]): number | null {
  const occupied = new Set<number>();
  for (const row of rows) {
    const slot = row.excelRow;
    if (
      typeof slot === "number" &&
      slot >= APPLIANCE_USER_EXCEL_START &&
      slot <= APPLIANCE_USER_EXCEL_END
    ) {
      occupied.add(slot);
    }
  }
  for (let r = APPLIANCE_USER_EXCEL_START; r <= APPLIANCE_USER_EXCEL_END; r++) {
    if (!occupied.has(r)) return r;
  }
  return null;
}

export function nextCustomExcelRow(rows: LoadTableRow[]): number | null {
  const occupied = new Set<number>();
  for (const row of rows) {
    const slot = row.excelRow;
    if (
      typeof slot === "number" &&
      slot >= CUSTOM_EXCEL_START &&
      slot <= CUSTOM_EXCEL_END
    ) {
      occupied.add(slot);
    }
  }
  for (let r = CUSTOM_EXCEL_START; r <= CUSTOM_EXCEL_END; r++) {
    if (!occupied.has(r)) return r;
  }
  return null;
}

export function visibleEquipmentRows(rows: LoadTableRow[]): LoadTableRow[] {
  return rows.filter((row) => !row.removed);
}

export function isAddedApplianceExtra(row: LoadTableRow): boolean {
  return row.source === "user" && Boolean(row.addedByUser);
}

export function getPaginationMeta(totalRows: number, page: number) {
  if (totalRows === 0) {
    return {
      totalPages: 1,
      safePage: 1,
      startIndex: 0,
      endIndex: 0,
      showFrom: 0,
      showTo: 0,
    };
  }
  const totalPages = Math.max(1, Math.ceil(totalRows / ROWS_PER_PAGE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (safePage - 1) * ROWS_PER_PAGE;
  const endIndex = Math.min(startIndex + ROWS_PER_PAGE, totalRows);
  return {
    totalPages,
    safePage,
    startIndex,
    endIndex,
    showFrom: startIndex + 1,
    showTo: endIndex,
  };
}

export const newRowId = (prefix: string) =>
  `${prefix}-${typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`}`;

/** Equipment Default duty cycle (0–1, or 0–100) → UI loadFactorPct 0–100. */
export const loadFactorPctFromDuty = (duty: number): number => {
  if (!Number.isFinite(duty) || duty <= 0) return 100;
  return Math.round((duty <= 1 ? duty : duty / 100) * 100);
};

export const catalogNumericPrefill = (item: ApplianceCatalogItem) => ({
  qty: 1,
  hours: item.defaultHours,
  power: item.defaultPower,
  loadFactorPct: loadFactorPctFromDuty(item.defaultDutyCycle),
});

export const rowFromCatalogItem = (
  prefix: string,
  item: ApplianceCatalogItem,
): LoadTableRow => {
  return {
    id: newRowId(prefix),
    kind: item.kind,
    ...catalogNumericPrefill(item),
    source: "user",
  };
};

const EXCEL_ERROR_NAME_RE =
  /^#(REF|N\/A|VALUE|DIV\/0|NAME\?|NUM|NULL|GETTING_DATA)!?$/i;

function isUsableAppliancePrefillName(name: unknown): boolean {
  if (name === null || name === undefined) return false;
  const trimmed = String(name).trim();
  if (!trimmed) return false;
  if (EXCEL_ERROR_NAME_RE.test(trimmed)) return false;
  return true;
}

/** Map Appliance_Input prefill rows into UI table rows. */
export const rowsFromAppliancePrefill = (
  prefillRows: TemplatePrefillRow[],
): LoadTableRow[] =>
  prefillRows
    .filter((row) => isUsableAppliancePrefillName(row.name))
    .map((row) => {
      return {
        id: newRowId("ap"),
        kind: row.name,
        qty: Number(row.qty) || 0,
        hours: Number(row.hours) || 0,
        power: Number(row.watts) || 0,
        loadFactorPct: loadFactorPctFromDuty(Number(row.dutyCycle)),
        excelRow: row.excelRow,
        source: "template" as const,
        dailyKwhExcel:
          row.dailyKwh === null || row.dailyKwh === undefined
            ? undefined
            : Number(row.dailyKwh),
      };
    });

export const defaultRowFromCatalog = (
  prefix: string,
  catalog: ApplianceCatalogItem[],
  preferredKind?: string,
): LoadTableRow => {
  const source = catalog.length ? catalog : FALLBACK_EQUIPMENT_CATALOG;
  const item =
    (preferredKind
      ? source.find((entry) => entry.kind === preferredKind)
      : undefined) ??
    source[0] ??
    FALLBACK_EQUIPMENT_CATALOG[0];
  return rowFromCatalogItem(prefix, item);
};

/** Daily kWh shown in the table: Excel value when present, else live row math. */
export function calculateRowDailyKwh(
  item: LoadTableRow,
  isCustom: boolean,
): string {
  if (
    item.dailyKwhExcel !== undefined &&
    Number.isFinite(item.dailyKwhExcel)
  ) {
    return Number(item.dailyKwhExcel).toFixed(2);
  }
  const q = Number(item.qty) || 0;
  const h = Number(item.hours) || 0;
  const p = Number(item.power) || 0;
  // Excel Load_Factor / duty is 0–1; UI stores percent for both custom and appliance.
  const lf = isCustom
    ? (Number(item.loadFactorPct) || 0) / 100
    : (item.loadFactorPct ?? 100) / 100;
  const live = (q * h * p * lf) / 1000;
  return live.toFixed(2);
}

export function sumDailyKwh(rows: LoadTableRow[]): number {
  return rows.reduce((total, row) => {
    const lf = (row.loadFactorPct ?? 100) / 100;
    return (
      total +
      ((Number(row.qty) || 0) *
        (Number(row.hours) || 0) *
        (Number(row.power) || 0) *
        lf) /
        1000
    );
  }, 0);
}

/** Keep cleared qty/hours/power blank in the UI; calcs still coerce "" → 0. */
export const parseOptionalNumberInput = (raw: unknown): number | "" => {
  if (raw === "" || raw === null || raw === undefined) return "";
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : "";
  const trimmed = String(raw).trim();
  if (trimmed === "") return "";
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : "";
};
