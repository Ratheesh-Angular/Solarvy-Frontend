import { useLayoutEffect, useMemo, useRef, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import sunone from "../assets/images/icon/sun.svg";
import sunthree from "../assets/images/icon/sun1.svg";
import save from "../assets/images/icon/save.svg";
import {
  BatteryCharging,
  Building2,
  Calculator,
  Fuel,
  LayoutGrid,
  PlugZap,
  Receipt,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Wallet,
  Wrench,
  ChevronDown,
  Clock,
  Plus,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import FeedbackToast from "../components/FeedbackToast";
import SolarvyLoader from "../components/SolarvyLoader";
import PageSeo from "../components/PageSeo";
import MarketingNav from "../components/MarketingNav";
import Breadcrumbs from "../components/Breadcrumbs";
import { useFeedbackToast } from "../hooks/useFeedbackToast";
import { useSyncedProgress } from "../hooks/useSyncedProgress";
import { ApiError } from "../lib/api";
import { getApplianceIconSrc } from "../lib/applianceIcons";
import { getBuildingIconSrc } from "../lib/buildingIcons";
import { getInputMethodIconSrc } from "../lib/inputMethodIcons";
import {
  getLiveSummaryIconSrc,
  getLiveSummaryPathIconSrc,
} from "../lib/liveSummaryIcons";
import { getObjectiveIconSrc } from "../lib/objectiveIcons";
import { getPowerSetupIconSrc } from "../lib/powerSetupIcons";
import { NIGERIA_STATE_LABELS } from "../lib/nigeriaStates";
import {
  matchNigeriaState,
  resolveUserLocation,
  type DetectedLocation,
} from "../lib/geolocation";
import { ensureTrackingSession } from "../lib/visitorTracking";
import {
  completeAssessment,
  completeAssessmentDraft,
  createAssessmentDraft,
  getAssessment,
  getAssessmentDraft,
  updateAssessmentDraft,
} from "../lib/assessmentApi";
import {
  applyAssessmentFormData,
  buildAssessmentFormData,
} from "../lib/assessmentFormHelpers";
import {
  DRAFT_BRIDGE_EVENT,
  useOptionalAssessmentDraftBridge,
  type DraftBridgeSnapshot,
} from "../contexts/AssessmentDraftBridge";
import {
  DEFAULT_GRID_TARIFF,
  formatIntegerWithCommas,
  formatMetricDisplay,
  formatUsageFromSpend,
  isReduceDieselObjectiveDisabled,
  parseFormattedNumber,
} from "../lib/assessmentConstants";
import {
  extractBillValues,
  getExcelCatalogs,
  getLiveSummary,
  getTemplatePrefill,
} from "../lib/excelApi";
import type {
  AssessmentFormData,
  ExcelCatalogs,
  EquipmentCatalogItem,
  LoadTableRow,
  TemplatePrefillRow,
} from "../types/assessment";
import SeoContentBlock, {
  type SeoContentSection,
} from "../components/SeoContentBlock";
import { getSeoPage, seoProps } from "../seo/seoPages";

const ASSESSMENT_SEO = getSeoPage("/start-assessment");

const ASSESSMENT_DISCLAIMER =
  "Assessment results are preliminary estimates. Final system specifications and installation costs require professional verification and a site survey.";

const ASSESSMENT_SEO_SECTIONS: SeoContentSection[] = [
  {
    heading: "What You’ll Get From Your Free Assessment",
    body: (
      <p>
        An indicative estimate of the solar panel capacity, inverter size and
        battery storage your property may need, based on your appliances,
        electricity usage and generator spending.
      </p>
    ),
  },
  {
    heading: "How We Estimate Your Energy Requirements",
    body: (
      <p>
        Solarvy estimates your energy demand from your electricity bill,
        standard appliances or custom equipment you enter, together with your
        property type and location.
      </p>
    ),
  },
  {
    heading: "Compare Costs and Potential Savings",
    body: (
      <p>
        Your assessment compares indicative system costs with what you
        currently spend on electricity and generator fuel, so you can see
        potential savings and payback.
      </p>
    ),
    link: { to: "/sample-results", label: "See a sample assessment result" },
  },
  {
    heading: "Your Next Steps: Installers and Financing",
    body: (
      <p>
        After your assessment you can explore introductions to vetted
        installers, subject to suitability and availability, and look at
        financing options offered through third-party partners.
      </p>
    ),
    link: { to: "/matched-installers", label: "Learn about vetted installers" },
  },
];

type ApplianceCatalogItem = {
  kind: string;
  label: string;
  defaultPower: number;
  defaultHours: number;
  /** Duty cycle as 0–1 from Equipment Default. */
  defaultDutyCycle: number;
  iconSrc?: string;
};

/** Image URL for a row kind even when Excel library names differ from catalog kinds. */
function resolveApplianceIconSrc(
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

/** Excel-relevant row fields only; omit derived dailyKwhExcel so writeback does not retrigger live-summary. */
function equipmentLiveSummarySignature(rows: LoadTableRow[]) {
  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    qty: row.qty,
    hours: row.hours,
    power: row.power,
    loadFactorPct: row.loadFactorPct ?? 100,
    excelRow: row.excelRow ?? null,
    source: row.source ?? null,
    removed: Boolean(row.removed),
  }));
}

function LiveSummaryCardSkeleton({
  variant,
}: {
  variant: "desktop" | "mobile";
}) {
  if (variant === "mobile") {
    return (
      <div
        className="assessment-summary-mobile-row live-summary-card-skeleton"
        aria-hidden
      >
        <span className="live-summary-skeleton-circle" />
        <div className="live-summary-skeleton-lines">
          <span className="live-summary-skeleton-bar live-summary-skeleton-bar--value" />
          <span className="live-summary-skeleton-bar live-summary-skeleton-bar--label" />
        </div>
      </div>
    );
  }

  return (
    <div
      className="stat-card text-center live-summary-card-skeleton"
      aria-hidden
    >
      <span className="live-summary-skeleton-circle" />
      <span className="live-summary-skeleton-bar live-summary-skeleton-bar--value" />
      <span className="live-summary-skeleton-bar live-summary-skeleton-bar--label" />
    </div>
  );
}

/** Build the appliance dropdown catalog from the Excel equipment list. */
function catalogFromEquipment(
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

const FALLBACK_EQUIPMENT_CATALOG: ApplianceCatalogItem[] = [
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

const PROPERTY_DESCRIPTIONS: Record<string, string> = {
  Home: "Backup and lower energy bills",
  Hotel: "Optimise generator and hybrid power",
  Factory: "Support larger equipment loads",
  Commercial: "Reduce business electricity cost",
  Hospital: "Reliable power for critical systems",
  School: "Maximise daytime solar savings",
};

const PROPERTY_TYPE_FALLBACKS = Object.keys(PROPERTY_DESCRIPTIONS);

const POWER_SETUP_FALLBACKS = [
  "Grid Only",
  "Grid + Generator",
  "Solar + Grid",
];

const POWER_SETUP_ICONS: Record<string, LucideIcon> = {
  "Grid + Generator": PlugZap,
  "Grid Only": Zap,
  "Solar + Grid": Sun,
  "Generator Only": Fuel,
  "No Reliable Grid": BatteryCharging,
};

const POWER_SETUP_DESCRIPTIONS: Record<string, string> = {
  "Grid + Generator": "Grid supply with backup generator",
  "Grid Only": "Utility electricity supply only",
  "Solar + Grid": "Solar connected with utility supply",
  "Generator Only": "Generator is the main power source",
  "No Reliable Grid": "Little or no grid availability",
};

const OBJECTIVE_ICONS: Record<string, LucideIcon> = {
  "Reduce Diesel Use": Fuel,
  "Reduce Electricity Bills": Wallet,
  "Backup During Outages": BatteryCharging,
};

const OBJECTIVE_DESCRIPTIONS: Record<string, string> = {
  "Reduce Diesel Use": "Cut diesel consumption.",
  "Reduce Electricity Bills": "Lower monthly energy costs.",
  "Backup During Outages": "Maintain power when grid fails.",
};

const MIN_EQUIP_ROWS = 1;
/**
 * Appliance_Input: template zone A4:A20 + user extras A21:A40
 * (matches Backend APPLIANCE_TABLE endRow - startRow + 1).
 */
const MAX_EQUIP_ROWS = 37;
const ROWS_PER_PAGE = 5;
const APPLIANCE_USER_EXCEL_START = 21;
const APPLIANCE_USER_EXCEL_END = 40;
const CUSTOM_EXCEL_START = 4;
const CUSTOM_EXCEL_END = 23;

function nextApplianceExcelRow(rows: LoadTableRow[]): number | null {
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

function nextCustomExcelRow(rows: LoadTableRow[]): number | null {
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

function visibleEquipmentRows(rows: LoadTableRow[]): LoadTableRow[] {
  return rows.filter((row) => !row.removed);
}

function isAddedApplianceExtra(row: LoadTableRow): boolean {
  return row.source === "user" && Boolean(row.addedByUser);
}

function getPaginationMeta(totalRows: number, page: number) {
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

type TablePaginationProps = {
  totalRows: number;
  page: number;
  onPageChange: (page: number) => void;
};

function TablePagination({
  totalRows,
  page,
  onPageChange,
}: TablePaginationProps) {
  const { totalPages, safePage, showFrom, showTo } = getPaginationMeta(
    totalRows,
    page,
  );

  if (totalRows <= ROWS_PER_PAGE) return null;

  const label = `${showFrom}–${showTo} of ${totalRows}`;

  return (
    <div className="ass-table-pagination">
      <span className="ass-table-pagination__summary">{label}</span>
      {totalRows > ROWS_PER_PAGE && (
        <div className="ass-table-pagination__controls">
          <button
            type="button"
            className="ass-table-pagination__btn"
            disabled={safePage <= 1}
            aria-label="Previous page"
            onClick={() => onPageChange(safePage - 1)}
          >
            ‹
          </button>
          <span className="ass-table-pagination__page">
            {safePage}/{totalPages}
          </span>
          <button
            type="button"
            className="ass-table-pagination__btn"
            disabled={safePage >= totalPages}
            aria-label="Next page"
            onClick={() => onPageChange(safePage + 1)}
          >
            ›
          </button>
        </div>
      )}
    </div>
  );
}

const newRowId = (prefix: string) =>
  `${prefix}-${typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`}`;

/** Equipment Default duty cycle (0–1, or 0–100) → UI loadFactorPct 0–100. */
const loadFactorPctFromDuty = (duty: number): number => {
  if (!Number.isFinite(duty) || duty <= 0) return 100;
  return Math.round((duty <= 1 ? duty : duty / 100) * 100);
};

const catalogNumericPrefill = (item: ApplianceCatalogItem) => ({
  qty: 1,
  hours: item.defaultHours,
  power: item.defaultPower,
  loadFactorPct: loadFactorPctFromDuty(item.defaultDutyCycle),
});

const rowFromCatalogItem = (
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
const rowsFromAppliancePrefill = (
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

const defaultRowFromCatalog = (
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

function ApplianceKindSelect({
  rowIndex,
  catalog,
  valueKind,
  onPick,
  openRow,
  onOpenChange,
  allowCustomName = false,
}: {
  rowIndex: number;
  catalog: ApplianceCatalogItem[];
  valueKind: string;
  onPick: (kind: string) => void;
  openRow: number | null;
  onOpenChange: (row: number | null) => void;
  allowCustomName?: boolean;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const customNameRef = useRef<HTMLInputElement>(null);
  const [menuPos, setMenuPos] = useState<{
    top: number;
    left: number;
    minWidth: number;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [customNameDraft, setCustomNameDraft] = useState("");
  const selected = catalog.find((o) => o.kind === valueKind);
  const isCustomKind = Boolean(allowCustomName && valueKind && !selected);
  const isOpen = openRow === rowIndex;
  const triggerIconSrc = resolveApplianceIconSrc(valueKind, catalog);
  const triggerLabel = selected?.label ?? (valueKind?.trim() || "—");

  const filteredCatalog = (() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.kind.toLowerCase().includes(q),
    );
  })();

  const commitCustomName = () => {
    const trimmed = customNameDraft.trim();
    if (!trimmed) return;
    onPick(trimmed);
    setCustomNameDraft("");
    onOpenChange(null);
  };

  useLayoutEffect(() => {
    if (!isOpen) {
      setMenuPos(null);
      setSearchQuery("");
      setCustomNameDraft(isCustomKind ? valueKind : "");
      return;
    }
    const update = () => {
      const el = triggerRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const margin = 16;
      const maxMenuW = Math.min(420, vw - margin * 2);
      const minWidth = Math.min(Math.max(r.width, 260), maxMenuW);
      let left = r.left;
      if (left + minWidth > vw - margin) {
        left = vw - margin - minWidth;
      }
      left = Math.max(margin, left);
      setMenuPos({
        top: r.bottom + 4,
        left,
        minWidth,
      });
    };
    update();
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [isOpen, isCustomKind, valueKind]);

  useEffect(() => {
    if (!isOpen) return;
    const id = window.requestAnimationFrame(() => {
      searchRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(id);
  }, [isOpen]);

  return (
    <div
      className={`appliance-select-cell position-relative${isOpen ? " appliance-select-cell--open" : ""}`}
    >
      <button
        ref={triggerRef}
        type="button"
        className="appliance-select-trigger"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        title={triggerLabel !== "—" ? triggerLabel : undefined}
        onClick={(e) => {
          e.stopPropagation();
          onOpenChange(isOpen ? null : rowIndex);
        }}
      >
        <span className="appliance-select-trigger-inner">
          <span className="tables-icon-box-custom appliance-select-icon-wrap">
            {triggerIconSrc ? (
              <img
                src={triggerIconSrc}
                alt=""
                className="appliance-select-trigger-icon"
                aria-hidden
              />
            ) : (
              <PlugZap
                size={18}
                strokeWidth={2}
                aria-hidden
                className="appliance-select-trigger-icon"
              />
            )}
          </span>
          <span className="appliance-select-label">{triggerLabel}</span>
          <ChevronDown
            className="appliance-select-chevron"
            size={18}
            aria-hidden
          />
        </span>
      </button>
      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <>
            <div
              className="appliance-select-backdrop"
              role="presentation"
              onPointerDown={() => onOpenChange(null)}
            />
            {menuPos ? (
              <div
                className="appliance-select-menu appliance-select-menu--portal"
                style={{
                  position: "fixed",
                  top: menuPos.top,
                  left: menuPos.left,
                  minWidth: menuPos.minWidth,
                  width: menuPos.minWidth,
                  maxWidth: "min(420px, calc(100vw - 32px))",
                  zIndex: 1000000,
                }}
                onMouseDown={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <div className="appliance-select-search w-100">
                  <input
                    ref={searchRef}
                    type="search"
                    className="appliance-select-search-input w-100"
                    placeholder="Search appliances…"
                    value={searchQuery}
                    aria-label="Search appliances"
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        e.stopPropagation();
                        onOpenChange(null);
                      }
                    }}
                  />
                </div>
                <ul className="appliance-select-menu-list" role="listbox">
                  {filteredCatalog.length === 0 ? (
                    <li className="appliance-select-empty" role="presentation">
                      No matches
                    </li>
                  ) : (
                    filteredCatalog.map((opt) => {
                      const optionIconSrc =
                        opt.iconSrc ?? getApplianceIconSrc(opt.kind);
                      const active = opt.kind === valueKind;
                      return (
                        <li key={opt.kind} role="none">
                          <button
                            type="button"
                            role="option"
                            aria-selected={active}
                            className={`appliance-select-option${active ? " is-active" : ""}`}
                            title={opt.label}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              onPick(opt.kind);
                              onOpenChange(null);
                            }}
                          >
                            <span className="tables-icon-box-custom appliance-select-icon-wrap">
                              {optionIconSrc ? (
                                <img
                                  src={optionIconSrc}
                                  alt=""
                                  aria-hidden
                                />
                              ) : (
                                <PlugZap
                                  size={18}
                                  strokeWidth={2}
                                  aria-hidden
                                />
                              )}
                            </span>
                            <span className="appliance-select-option-label">
                              {opt.label}
                            </span>
                          </button>
                        </li>
                      );
                    })
                  )}
                </ul>
                {allowCustomName && (
                  <div className="appliance-select-custom">
                    <input
                      ref={customNameRef}
                      type="text"
                      className="appliance-select-search-input"
                      placeholder="custom"
                      aria-label="Custom equipment name"
                      value={customNameDraft}
                      onChange={(e) => setCustomNameDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          e.stopPropagation();
                          onOpenChange(null);
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="appliance-select-custom-add"
                      aria-label="Add custom equipment"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        commitCustomName();
                      }}
                    >
                      <Plus size={18} strokeWidth={2} aria-hidden />
                    </button>
                  </div>
                )}
              </div>
            ) : null}
          </>,
          document.body,
        )}
    </div>
  );
}

function Assesement() {
  const draftBridge = useOptionalAssessmentDraftBridge();
  const draftBridgeRef = useRef(draftBridge);
  draftBridgeRef.current = draftBridge;
  const hydratedFromUrlRef = useRef<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const draftIdParam = searchParams.get("draft");
  const assessmentIdParam = searchParams.get("assessment");
  const [selectedProperty, setSelectedProperty] = useState(
    draftIdParam || assessmentIdParam ? "" : "Home",
  );
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [showTemplatePopup, setShowTemplatePopup] = useState(false);
  const [selectedPower, setSelectedPower] = useState("");
  const [inputMethod, setInputMethod] = useState<
    "bill" | "appliance" | "custom"
  >("appliance");
  const [selectedObjective, setSelectedObjective] = useState("");
  const [catalogs, setCatalogs] = useState<ExcelCatalogs | null>(null);
  const [isLoadingCatalogs, setIsLoadingCatalogs] = useState(true);
  const [isPrefilling, setIsPrefilling] = useState(false);
  const [isExtractingBill, setIsExtractingBill] = useState(false);
  const [draftId, setDraftId] = useState<number | null>(
    draftIdParam ? Number(draftIdParam) : null,
  );
  const [isLoadingDraft, setIsLoadingDraft] = useState(
    Boolean(draftIdParam || assessmentIdParam),
  );
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingLiveSummary, setIsLoadingLiveSummary] = useState(false);
  const isSlowApi = isExtractingBill || isSubmitting;
  const isApiBusy =
    isLoadingCatalogs ||
    isLoadingDraft ||
    isPrefilling ||
    isExtractingBill ||
    isSavingDraft ||
    isSubmitting;
  const loaderExpectedMs = isSubmitting ? 4000 : isExtractingBill ? 6000 : 700;
  const {
    open: loaderOpen,
    progress: loaderProgress,
    finishLoader,
    abortLoader,
  } = useSyncedProgress(isSlowApi, loaderExpectedMs);
  const [excelEstimatedAnnualLoad, setExcelEstimatedAnnualLoad] = useState<
    number | null
  >(null);
  const [excelEstimatedMonthlySpend, setExcelEstimatedMonthlySpend] = useState<
    number | null
  >(null);
  const [excelEstimatedMonthlyEnergy, setExcelEstimatedMonthlyEnergy] =
    useState<number | null>(null);
  const liveSummaryRequestRef = useRef(0);
  const lastLiveSummaryKeyRef = useRef<string | null>(null);
  const { toast, showSuccess, showError, clearToast } = useFeedbackToast();
  const [billNotes, setBillNotes] = useState("");
  const [monthlyUsage, setMonthlyUsage] = useState("");
  const [usageUnit, setUsageUnit] = useState("kWh");
  const [monthlySpend, setMonthlySpend] = useState("");
  const [gridTariff, setGridTariff] = useState(DEFAULT_GRID_TARIFF);
  const [monthlyElectricityBill, setMonthlyElectricityBill] = useState("");
  const monthlyUsageTouchedRef = useRef(false);
  type CalculateFieldErrors = {
    propertyType?: string;
    template?: string;
    country?: string;
    state?: string;
    powerSetup?: string;
    gridUnavailable?: string;
    monthlyGeneratorFuelSpend?: string;
    billInfo?: string;
    applianceLoad?: string;
    customLoad?: string;
    backupDuration?: string;
    mainObjective?: string;
  };
  const [calculateErrors, setCalculateErrors] = useState<CalculateFieldErrors>(
    {},
  );
  const [roofArea, setRoofArea] = useState("1000");
  const [backupDuration, setBackupDuration] = useState("");
  const [gridUnavailableBand, setGridUnavailableBand] = useState("");
  const [showOutagePicker, setShowOutagePicker] = useState(false);
  const isOutagePickerOpen = !gridUnavailableBand || showOutagePicker;
  const [monthlyGeneratorFuelSpend, setMonthlyGeneratorFuelSpend] =
    useState("");
  const templatePromptHandledRef = useRef(false);

  const GRID_UNAVAILABLE_BAND_FALLBACKS = [
    "0-2 hours",
    "3-6 hours",
    "7-12 hours",
    "13-18 hours",
    "19-24 hours",
  ];

  const gridUnavailableOptions =
    catalogs?.gridUnavailableBands?.length
      ? catalogs.gridUnavailableBands
      : GRID_UNAVAILABLE_BAND_FALLBACKS;

  const gridUnavailableQuestion =
    catalogs?.gridUnavailableQuestion ||
    "On a typical day, how many hours is grid power unavailable?";

  const monthlyGeneratorFuelLabel =
    catalogs?.monthlyGeneratorFuelLabel || "Monthly Generator Fuel Spend";
  const navigate = useNavigate();
  const options: {
    id: string;
    title: string;
    desc: string;
    iconSrc?: string;
    Icon: LucideIcon;
  }[] = [
    {
      id: "bill",
      title: "Monthly Bill",
      desc: "Upload a bill and let AI fill your usage values.",
      iconSrc: getInputMethodIconSrc("Monthly Bill"),
      Icon: Receipt,
    },
    {
      id: "appliance",
      title: "Appliance Calculator",
      desc: "Select appliances and hours.",
      iconSrc: getInputMethodIconSrc("Appliance Calculator"),
      Icon: Calculator,
    },
    {
      id: "custom",
      title: "Custom Equipment",
      desc: "For factories, specialist loads.",
      iconSrc: getInputMethodIconSrc("Custom Equipment"),
      Icon: Wrench,
    },
  ];

  /** Property / power / objective cards driven by Excel catalogs (with fallbacks). */
  const propertyOptions = (
    catalogs?.propertyTypes ?? PROPERTY_TYPE_FALLBACKS
  ).map((label) => ({
    title: label,
    desc:
      catalogs?.categoryDescriptions?.[label]?.bestFor ||
      PROPERTY_DESCRIPTIONS[label] ||
      "",
    iconSrc: getBuildingIconSrc(label),
    Icon: Building2 as LucideIcon,
  }));

  const powerOptions = (
    catalogs?.powerSetups?.length
      ? catalogs.powerSetups
      : POWER_SETUP_FALLBACKS
  ).map((label) => ({
    title: label,
    desc: POWER_SETUP_DESCRIPTIONS[label] ?? "",
    iconSrc: getPowerSetupIconSrc(label),
    Icon: POWER_SETUP_ICONS[label] ?? PlugZap,
  }));

  const Objectiveoptions = (
    catalogs?.objectives ?? Object.keys(OBJECTIVE_ICONS)
  ).map((label) => ({
    title: label,
    desc: OBJECTIVE_DESCRIPTIONS[label] ?? "",
    iconSrc: getObjectiveIconSrc(label),
    Icon: OBJECTIVE_ICONS[label] ?? Wallet,
  }));

  const equipmentCatalog: ApplianceCatalogItem[] = catalogs?.equipmentCatalog
    ?.length
    ? catalogFromEquipment(catalogs.equipmentCatalog)
    : FALLBACK_EQUIPMENT_CATALOG;

  const templateOptions =
    selectedProperty && catalogs
      ? (catalogs.templatesByProperty[selectedProperty] ?? [])
      : [];

  const [formData, setFormData] = useState({
    country: "Nigeria",
    state: "",
  });
  const detectedNigeriaLocationRef = useRef<DetectedLocation | null>(null);
  const [detectedNigeriaRegion, setDetectedNigeriaRegion] = useState<
    string | null
  >(null);

  const [fileName, setFileName] = useState("No file chosen");
  const [billFile, setBillFile] = useState<File | null>(null);
  const [billAiApplied, setBillAiApplied] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const location = await resolveUserLocation();
      if (!location || cancelled) return;

      const isNigeria =
        location.countryCode === "NG" ||
        /nigeria/i.test(location.country || "");

      if (isNigeria) {
        detectedNigeriaLocationRef.current = location;
        setDetectedNigeriaRegion(location.state || null);
        setFormData((prev) => {
          if (prev.country && prev.country !== "Nigeria") return prev;
          if (prev.country) return prev;
          return { ...prev, country: "Nigeria" };
        });
      }

      void ensureTrackingSession({
        city: location.city,
        region: location.state,
        country: location.country,
      }).catch(() => {});
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Match state against the options the select actually uses (fallback, then catalog).
  useEffect(() => {
    const region =
      detectedNigeriaRegion ??
      detectedNigeriaLocationRef.current?.state ??
      null;
    if (!region) return;

    const stateOptions = catalogs?.states?.length
      ? catalogs.states
      : NIGERIA_STATE_LABELS;
    const matchedState = matchNigeriaState(region, stateOptions);
    if (!matchedState) return;

    setFormData((prev) => {
      if (prev.country && prev.country !== "Nigeria") return prev;
      if (prev.state && stateOptions.includes(prev.state)) return prev;
      return {
        country: prev.country || "Nigeria",
        state: matchedState,
      };
    });
  }, [detectedNigeriaRegion, catalogs?.states]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;

    setFormData((prev) => {
      if (name === "country") {
        return {
          ...prev,
          country: value,
          state: value === "Nigeria" ? prev.state : "",
        };
      }
      return { ...prev, [name]: value };
    });

    setCalculateErrors((prev) => {
      if (name !== "country" && name !== "state") return prev;
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };

  const clearCalculateError = (key: keyof CalculateFieldErrors) => {
    setCalculateErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const [applianceRows, setApplianceRows] = useState<LoadTableRow[]>([]);
  const [customRows, setCustomRows] = useState<LoadTableRow[]>([]);
  const [appliancePage, setAppliancePage] = useState(1);
  const [customPage, setCustomPage] = useState(1);

  // Load dropdown catalogs from the Excel workbook (auto-refreshes when the
  // client uploads an updated template — backend caches by file mtime).
  useEffect(() => {
    let cancelled = false;

    (async () => {
      setIsLoadingCatalogs(true);
      try {
        const data = await getExcelCatalogs();
        if (!cancelled) setCatalogs(data);
      } catch {
        // fall back to hardcoded options; page stays usable
      } finally {
        if (!cancelled) setIsLoadingCatalogs(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Custom Equipment seeds from Equipment Default once catalogs are known.
  // Appliance Calculator rows come from Appliance_Input via template prefill.
  useEffect(() => {
    if (!equipmentCatalog.length) return;
    if ((draftIdParam || assessmentIdParam) && isLoadingDraft) return;

    setCustomRows((prev) =>
      prev.length
        ? prev
        : [
            {
              ...defaultRowFromCatalog("ce", equipmentCatalog),
              excelRow: CUSTOM_EXCEL_START,
              source: "user" as const,
            },
          ],
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalogs, draftIdParam, assessmentIdParam, isLoadingDraft]);

  /** Open template picker when property is pre-filled (e.g. from Home quick form) but no template yet. */
  useEffect(() => {
    if (isLoadingDraft) return;
    if (templatePromptHandledRef.current) return;
    if (!selectedProperty || selectedTemplate || !catalogs) return;

    const options = catalogs.templatesByProperty[selectedProperty] ?? [];
    if (options.length === 0) return;

    setShowTemplatePopup(true);
    templatePromptHandledRef.current = true;
  }, [selectedProperty, selectedTemplate, catalogs, isLoadingDraft]);

  const closeTemplatePicker = () => {
    setShowTemplatePopup(false);
    templatePromptHandledRef.current = true;
  };

  /**
   * Select a template: write property/template to Excel, recalc, then seed
   * Appliance Calculator from Appliance_Input A4:A20 (available names only).
   * Keep any previously added user (A21+) rows appended.
   */
  const handleTemplateSelect = async (template: string) => {
    setSelectedTemplate(template);
    clearCalculateError("template");
    setShowTemplatePopup(false);
    setIsPrefilling(true);
    clearToast();

    try {
      const prefill = await getTemplatePrefill(selectedProperty, template);
      await finishLoader();
      const templateRows = rowsFromAppliancePrefill(
        prefill.applianceRows || [],
      );
      setApplianceRows((prev) => {
        const userExtras = prev.filter(isAddedApplianceExtra);
        return [...templateRows, ...userExtras].slice(0, MAX_EQUIP_ROWS);
      });
      setAppliancePage(1);
      if (templateRows.length) {
        clearCalculateError("applianceLoad");
      }
      showSuccess(
        templateRows.length
          ? `Loaded ${templateRows.length} appliances from your template.`
          : "Template applied. Add appliances with Add Equipment.",
        "Template applied",
      );
    } catch (error) {
      abortLoader();
      showError(
        error instanceof ApiError
          ? error.message
          : "Unable to apply template from the calculator.",
      );
    } finally {
      setIsPrefilling(false);
    }
  };

  const [openApplianceSelectRow, setOpenApplianceSelectRow] = useState<
    number | null
  >(null);

  const calculateRowDailyKwh = (item: LoadTableRow) => {
    if (
      item.dailyKwhExcel !== undefined &&
      Number.isFinite(item.dailyKwhExcel)
    ) {
      return Number(item.dailyKwhExcel).toFixed(2);
    }
    const q = Number(item.qty) || 0;
    const h = Number(item.hours) || 0;
    const p = Number(item.power) || 0;
    // Custom_Equipment Excel: Watts × Load_Factor × Qty × Hours / 1000 (LF is 0–100).
    // Appliance uses duty as 0–1 fraction (UI stores percent).
    const lf =
      inputMethod === "custom"
        ? Number(item.loadFactorPct) || 0
        : (item.loadFactorPct ?? 100) / 100;
    const live = (q * h * p * lf) / 1000;
    return live.toFixed(2);
  };

  /** Keep cleared qty/hours/power blank in the UI; calcs still coerce "" → 0. */
  const parseOptionalNumberInput = (raw: unknown): number | "" => {
    if (raw === "" || raw === null || raw === undefined) return "";
    if (typeof raw === "number") return Number.isFinite(raw) ? raw : "";
    const trimmed = String(raw).trim();
    if (trimmed === "") return "";
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : "";
  };

  const handleRowChange = (index: any, field: any, value: any) => {
    const setter = inputMethod === "custom" ? setCustomRows : setApplianceRows;
    clearCalculateError(
      inputMethod === "custom" ? "customLoad" : "applianceLoad",
    );

    setter((prevRows) => {
      const updatedRows: LoadTableRow[] = [...prevRows];

      if (!updatedRows[index]) return prevRows;

      if (field === "qty") {
        updatedRows[index] = {
          ...updatedRows[index],
          qty: parseOptionalNumberInput(value),
          dailyKwhExcel: undefined,
        };
      } else if (field === "hours") {
        updatedRows[index] = {
          ...updatedRows[index],
          hours: parseOptionalNumberInput(value),
          dailyKwhExcel: undefined,
        };
      } else if (field === "power") {
        updatedRows[index] = {
          ...updatedRows[index],
          power: parseOptionalNumberInput(value),
          dailyKwhExcel: undefined,
        };
      } else if (field === "loadFactorPct") {
        updatedRows[index] = {
          ...updatedRows[index],
          loadFactorPct: Math.min(100, Math.max(0, Number(value) || 0)),
          dailyKwhExcel: undefined,
        };
      } else if (field === "kind") {
        const nextKind = String(value);
        const next: LoadTableRow = {
          ...updatedRows[index],
          kind: nextKind,
          dailyKwhExcel: undefined,
        };
        // Changing kind on a template row moves it to A21+ so we do not
        // overwrite Appliance_Input name formulas.
        if (next.source === "template") {
          next.source = "user";
          next.addedByUser = true;
          const others = updatedRows.filter((_, i) => i !== index);
          next.excelRow = nextApplianceExcelRow(others) ?? undefined;
        } else {
          next.source = next.source || "user";
        }
        const catalogItem = equipmentCatalog.find(
          (entry) => entry.kind === nextKind,
        );
        if (catalogItem) {
          Object.assign(next, catalogNumericPrefill(catalogItem));
        }
        updatedRows[index] = next;
      }

      return updatedRows;
    });
  };

  const addEquipmentRow = (customEquipment: boolean) => {
    clearCalculateError(customEquipment ? "customLoad" : "applianceLoad");
    const setter = customEquipment ? setCustomRows : setApplianceRows;
    const setPage = customEquipment ? setCustomPage : setAppliancePage;
    setter((prev) => {
      const visible = visibleEquipmentRows(prev);
      if (visible.length >= MAX_EQUIP_ROWS) return prev;

      const usedKinds = new Set(visible.map((row) => row.kind));
      const nextUnused = equipmentCatalog.find(
        (item) => !usedKinds.has(item.kind),
      );

      if (nextUnused) {
        const removedIndex = prev.findIndex(
          (row) => row.removed && row.kind === nextUnused.kind,
        );
        if (removedIndex >= 0) {
          const next = [...prev];
          next[removedIndex] = {
            ...next[removedIndex],
            removed: false,
            ...catalogNumericPrefill(nextUnused),
            dailyKwhExcel: undefined,
            ...(customEquipment ? {} : { addedByUser: true }),
          };
          setPage(Math.ceil((visible.length + 1) / ROWS_PER_PAGE));
          return next;
        }
      }

      const excelRow = customEquipment
        ? nextCustomExcelRow(prev)
        : nextApplianceExcelRow(prev);
      if (excelRow === null) return prev;

      const row = nextUnused
        ? rowFromCatalogItem(customEquipment ? "ce" : "ap", nextUnused)
        : defaultRowFromCatalog(
            customEquipment ? "ce" : "ap",
            equipmentCatalog,
          );

      const next = [
        ...prev,
        {
          ...row,
          source: "user" as const,
          excelRow,
          ...(customEquipment ? {} : { addedByUser: true }),
        },
      ];
      setPage(Math.ceil((visible.length + 1) / ROWS_PER_PAGE));
      return next;
    });
    setOpenApplianceSelectRow(null);
  };

  const removeEquipmentRow = (customEquipment: boolean, index: number) => {
    const setter = customEquipment ? setCustomRows : setApplianceRows;
    const setPage = customEquipment ? setCustomPage : setAppliancePage;
    setter((prev) => {
      const visibleCount = visibleEquipmentRows(prev).length;
      if (customEquipment && visibleCount <= MIN_EQUIP_ROWS) return prev;
      if (!prev[index] || prev[index].removed) return prev;

      const next = [...prev];
      next[index] = {
        ...next[index],
        qty: 0,
        removed: true,
        dailyKwhExcel: undefined,
      };

      const newVisibleCount = visibleEquipmentRows(next).length;
      setPage((currentPage) =>
        Math.min(
          currentPage,
          Math.max(1, Math.ceil(newVisibleCount / ROWS_PER_PAGE) || 1),
        ),
      );
      return next;
    });
    setOpenApplianceSelectRow((open) => {
      if (open === null) return null;
      if (open === index) return null;
      return open;
    });
  };

  useEffect(() => {
    setOpenApplianceSelectRow(null);
    setAppliancePage(1);
    setCustomPage(1);
  }, [inputMethod]);

  useEffect(() => {
    const visibleCount = visibleEquipmentRows(applianceRows).length;
    setAppliancePage((currentPage) =>
      Math.min(
        currentPage,
        Math.max(1, Math.ceil(visibleCount / ROWS_PER_PAGE) || 1),
      ),
    );
  }, [applianceRows]);

  useEffect(() => {
    const visibleCount = visibleEquipmentRows(customRows).length;
    setCustomPage((currentPage) =>
      Math.min(
        currentPage,
        Math.max(1, Math.ceil(visibleCount / ROWS_PER_PAGE) || 1),
      ),
    );
  }, [customRows]);

  /** Bill upload: store file only; Analyze Bill runs OpenAI extraction. */
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setFileName("No file chosen");
      setBillFile(null);
      return;
    }
    setFileName(file.name);
    setBillFile(file);
    setBillAiApplied(false);
    clearToast();
  };

  const handleAnalyzeBill = async () => {
    if (!billFile) {
      showError("Choose a bill image or PDF first.");
      return;
    }

    setIsExtractingBill(true);
    setBillAiApplied(false);
    clearToast();

    try {
      const extracted = await extractBillValues(billFile, {
        formData: getFormPayload(),
        monthlyEnergyKwh: excelEstimatedMonthlyEnergy,
      });
      await finishLoader();
      let filled = 0;

      if (extracted.monthlyUsage !== null) {
        setMonthlyUsage(String(extracted.monthlyUsage));
        monthlyUsageTouchedRef.current = true;
        setUsageUnit("kWh");
        filled += 1;
      }
      if (extracted.monthlySpend !== null) {
        setMonthlySpend(String(extracted.monthlySpend));
        setMonthlyElectricityBill(String(extracted.monthlySpend));
        filled += 1;
      }
      if (extracted.gridTariff !== null) {
        setGridTariff(String(extracted.gridTariff));
        filled += 1;
      }

      if (filled > 0) {
        setBillAiApplied(true);
        clearCalculateError("billInfo");
      }

      if (extracted.lowConfidence || filled === 0) {
        showError(
          "We couldn't confidently extract all values. Please verify or enter manually.",
          "Review bill values",
        );
      } else {
        showSuccess(
          "Bill values extracted — review and edit if needed.",
          "Bill processed",
        );
      }
    } catch (error) {
      abortLoader();
      showError(
        error instanceof ApiError
          ? error.message
          : "Could not read values from the bill automatically — please enter them below.",
      );
    } finally {
      setIsExtractingBill(false);
    }
  };




  useEffect(() => {
    if (isLoadingDraft || isExtractingBill) return;
    if (monthlyUsageTouchedRef.current) return;
    const usage = formatUsageFromSpend(monthlySpend, gridTariff);
    if (usage) {
      setMonthlyUsage((prev) => (prev === usage ? prev : usage));
    }
  }, [monthlySpend, gridTariff, isLoadingDraft, isExtractingBill]);

  useEffect(() => {
    if (
      isReduceDieselObjectiveDisabled(selectedPower) &&
      selectedObjective === "Reduce Diesel Use"
    ) {
      setSelectedObjective("");
    }
  }, [selectedPower, selectedObjective]);

  const getFormPayload = () =>
    buildAssessmentFormData({
      selectedProperty,
      selectedTemplate,
      selectedPower,
      inputMethod,
      selectedObjective,
      formData,
      fileName,
      billNotes,
      monthlyUsage,
      usageUnit,
      monthlySpend,
      gridTariff,
      monthlyElectricityBill,
      applianceRows,
      customRows,
      roofArea,
      backupDuration,
      gridUnavailableBand,
      monthlyGeneratorFuelSpend,
    });

  const liveSummaryKey = useMemo(
    () =>
      JSON.stringify({
        selectedProperty,
        selectedTemplate,
        selectedPower,
        gridUnavailableBand,
        monthlyGeneratorFuelSpend,
        inputMethod,
        selectedObjective,
        country: formData.country,
        state: formData.state,
        fileName,
        billNotes,
        monthlyUsage,
        usageUnit,
        monthlySpend,
        gridTariff,
        monthlyElectricityBill,
        applianceRows: equipmentLiveSummarySignature(applianceRows),
        customRows: equipmentLiveSummarySignature(customRows),
        roofArea,
        backupDuration,
        gridUnavailableBand,
        monthlyGeneratorFuelSpend,
      }),
    [
      selectedProperty,
      selectedTemplate,
      selectedPower,
      gridUnavailableBand,
      monthlyGeneratorFuelSpend,
      inputMethod,
      selectedObjective,
      formData.country,
      formData.state,
      fileName,
      billNotes,
      monthlyUsage,
      usageUnit,
      monthlySpend,
      gridTariff,
      monthlyElectricityBill,
      applianceRows,
      customRows,
      roofArea,
      backupDuration,
      gridUnavailableBand,
      monthlyGeneratorFuelSpend,
    ],
  );

  const hasBillLiveSummaryInputs =
    Boolean(selectedProperty) &&
    (Boolean(monthlyUsage && parseFormattedNumber(monthlyUsage) > 0) ||
      Boolean(monthlySpend && parseFormattedNumber(monthlySpend) > 0));
  const hasLiveSummaryMinimumInputs =
    inputMethod === "bill"
      ? hasBillLiveSummaryInputs
      : Boolean(selectedProperty && selectedTemplate) &&
        (inputMethod === "appliance"
          ? applianceRows.some((row) => !row.removed)
          : customRows.some((row) => !row.removed));

  useEffect(() => {
    if (
      isLoadingCatalogs ||
      isLoadingDraft ||
      isPrefilling ||
      isSubmitting ||
      isExtractingBill
    ) {
      setIsLoadingLiveSummary(false);
      return;
    }

    if (!hasLiveSummaryMinimumInputs) {
      lastLiveSummaryKeyRef.current = null;
      setIsLoadingLiveSummary(false);
      setExcelEstimatedAnnualLoad(null);
      setExcelEstimatedMonthlySpend(null);
      setExcelEstimatedMonthlyEnergy(null);
      return;
    }

    if (lastLiveSummaryKeyRef.current === liveSummaryKey) {
      liveSummaryRequestRef.current += 1;
      setIsLoadingLiveSummary(false);
      return;
    }

    const requestId = ++liveSummaryRequestRef.current;
    const timer = window.setTimeout(async () => {
      setIsLoadingLiveSummary(true);
      try {
        const summary = await getLiveSummary(getFormPayload());
        if (liveSummaryRequestRef.current !== requestId) return;
        lastLiveSummaryKeyRef.current = liveSummaryKey;
        setExcelEstimatedAnnualLoad(summary.estimatedAnnualLoadKwh);
        setExcelEstimatedMonthlySpend(summary.estimatedMonthlySpend ?? null);
        setExcelEstimatedMonthlyEnergy(
          summary.estimatedMonthlyEnergyKwh ?? null,
        );

        const rowDaily = summary.rowDailyKwh;
        if (
          Array.isArray(rowDaily) &&
          rowDaily.length > 0 &&
          (inputMethod === "custom" || inputMethod === "appliance")
        ) {
          const byExcelRow = new Map(
            rowDaily.map((entry) => [entry.excelRow, entry.dailyKwh]),
          );
          const applyDaily = (rows: LoadTableRow[]) =>
            rows.map((row) => {
              if (!Number.isFinite(row.excelRow)) return row;
              if (!byExcelRow.has(Number(row.excelRow))) return row;
              const daily = byExcelRow.get(Number(row.excelRow));
              const nextDaily =
                daily === null || daily === undefined
                  ? undefined
                  : Number(daily);
              if (
                nextDaily === row.dailyKwhExcel ||
                (nextDaily === undefined && row.dailyKwhExcel === undefined)
              ) {
                return row;
              }
              return {
                ...row,
                dailyKwhExcel: Number.isFinite(nextDaily)
                  ? nextDaily
                  : undefined,
              };
            });

          if (inputMethod === "custom") {
            setCustomRows((prev) => {
              const next = applyDaily(prev);
              return next.some((row, i) => row !== prev[i]) ? next : prev;
            });
          } else {
            setApplianceRows((prev) => {
              const next = applyDaily(prev);
              return next.some((row, i) => row !== prev[i]) ? next : prev;
            });
          }
        }
      } catch {
        if (liveSummaryRequestRef.current !== requestId) return;
        setExcelEstimatedAnnualLoad(null);
        setExcelEstimatedMonthlySpend(null);
        setExcelEstimatedMonthlyEnergy(null);
      } finally {
        if (liveSummaryRequestRef.current === requestId) {
          setIsLoadingLiveSummary(false);
        }
      }
    }, 400);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    isLoadingCatalogs,
    isLoadingDraft,
    isPrefilling,
    isSubmitting,
    isExtractingBill,
    hasLiveSummaryMinimumInputs,
    liveSummaryKey,
  ]);

  useEffect(() => {
    if (!draftIdParam && !assessmentIdParam) {
      hydratedFromUrlRef.current = null;
      setIsLoadingDraft(false);
      return;
    }

    const hydrateKey = draftIdParam
      ? `draft:${draftIdParam}`
      : `assessment:${assessmentIdParam}`;
    if (hydratedFromUrlRef.current === hydrateKey) {
      setIsLoadingDraft(false);
      return;
    }

    const draftNumericId = draftIdParam ? Number(draftIdParam) : NaN;
    if (draftIdParam && !Number.isFinite(draftNumericId)) {
      setIsLoadingDraft(false);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        let formData;
        let publishedDraftId: number | null = null;
        if (draftIdParam) {
          const draft = await getAssessmentDraft(draftNumericId);
          if (cancelled) return;
          setDraftId(draft.id);
          publishedDraftId = draft.id;
          formData = draft.formData;
        } else {
          const assessment = await getAssessment(assessmentIdParam!);
          if (cancelled) return;
          if (assessment.draftId != null) {
            setDraftId(assessment.draftId);
            publishedDraftId = assessment.draftId;
          }
          formData = assessment.formData;
        }

        applyAssessmentFormData(formData, {
          setSelectedProperty,
          setSelectedTemplate,
          setSelectedPower,
          setInputMethod,
          setSelectedObjective,
          setFormData,
          setFileName,
          setBillNotes,
          setMonthlyUsage,
          setUsageUnit,
          setMonthlySpend,
          setGridTariff,
          setMonthlyElectricityBill,
          setApplianceRows,
          setCustomRows,
          setRoofArea,
          setBackupDuration,
          setGridUnavailableBand,
          setMonthlyGeneratorFuelSpend,
        });
        if (publishedDraftId != null) {
          draftBridgeRef.current?.setDraft(
            publishedDraftId,
            formData as AssessmentFormData,
            "hydrate",
          );
        }
        if (!cancelled) {
          hydratedFromUrlRef.current = hydrateKey;
        }
        if (formData?.template) {
          templatePromptHandledRef.current = true;
        }
        const hydratedSpend =
          formData?.bill?.monthlySpend ||
          formData?.monthlyElectricityBill ||
          "";
        const hydratedUsage = formData?.bill?.monthlyUsage || "";
        const derivedUsage = formatUsageFromSpend(
          hydratedSpend,
          formData?.bill?.gridTariff || DEFAULT_GRID_TARIFF,
        );
        monthlyUsageTouchedRef.current =
          Boolean(hydratedUsage) && hydratedUsage !== derivedUsage;

        const savedApplianceRows = formData?.appliance?.rows;
        const property = formData?.propertyType;
        const template = formData?.template;
        if (
          (!savedApplianceRows || savedApplianceRows.length === 0) &&
          property &&
          template
        ) {
          try {
            setIsPrefilling(true);
            const prefill = await getTemplatePrefill(property, template);
            if (!cancelled) {
              setApplianceRows(
                rowsFromAppliancePrefill(prefill.applianceRows || []),
              );
            }
          } catch {
            // Draft still usable without prefill
          } finally {
            if (!cancelled) setIsPrefilling(false);
          }
        }
      } catch (error) {
        if (!cancelled) {
          abortLoader();
          showError(
            error instanceof ApiError
              ? error.message
              : "Unable to load saved assessment.",
          );
        }
      } finally {
        if (!cancelled) setIsLoadingDraft(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [draftIdParam, assessmentIdParam, showError]);

  // Apply chatbot assessment updates into the open form without losing draft id.
  useEffect(() => {
    const onBridge = (event: Event) => {
      const detail = (event as CustomEvent<DraftBridgeSnapshot>).detail;
      if (!detail || detail.source !== "chat" || !detail.formData) return;

      if (detail.draftId != null && detail.draftId !== draftId) {
        setDraftId(detail.draftId);
        setSearchParams({ draft: String(detail.draftId) });
      }

      applyAssessmentFormData(detail.formData, {
        setSelectedProperty,
        setSelectedTemplate,
        setSelectedPower,
        setInputMethod,
        setSelectedObjective,
        setFormData,
        setFileName,
        setBillNotes,
        setMonthlyUsage,
        setUsageUnit,
        setMonthlySpend,
        setGridTariff,
        setMonthlyElectricityBill,
        setApplianceRows,
        setCustomRows,
        setRoofArea,
        setBackupDuration,
        setGridUnavailableBand,
        setMonthlyGeneratorFuelSpend,
      });
    };

    window.addEventListener(DRAFT_BRIDGE_EVENT, onBridge as EventListener);
    return () =>
      window.removeEventListener(DRAFT_BRIDGE_EVENT, onBridge as EventListener);
  }, [draftId, setSearchParams]);

  const handleSaveDraft = async () => {
    setIsSavingDraft(true);
    clearToast();

    try {
      const payload = getFormPayload();

      if (draftId) {
        await updateAssessmentDraft(draftId, payload);
        draftBridge?.setDraft(draftId, payload, "form");
        await finishLoader();
        showSuccess("Draft saved successfully.");
      } else {
        const draft = await createAssessmentDraft(payload);
        await finishLoader();
        setDraftId(draft.id);
        setSearchParams({ draft: String(draft.id) });
        draftBridge?.setDraft(draft.id, payload, "form");
        showSuccess("Draft created and saved.");
      }
    } catch (error) {
      abortLoader();
      showError(
        error instanceof ApiError
          ? error.message
          : "Unable to save draft. Please try again.",
      );
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleCompleteAssessment = async () => {
    const errors: CalculateFieldErrors = {};
    if (!selectedProperty.trim()) {
      errors.propertyType = "Please select a building type.";
    }
    if (selectedProperty.trim() && !selectedTemplate.trim()) {
      errors.template = "Please select a template for your property.";
    }
    if (!formData.country.trim()) {
      errors.country = "Please select a country.";
    }
    if (!formData.state.trim()) {
      errors.state = "Please select a state.";
    }
    if (!selectedPower) {
      errors.powerSetup = "Please select your current power setup.";
    }
    if (selectedPower && !gridUnavailableBand) {
      errors.gridUnavailable =
        "Please select how many hours grid power is unavailable.";
    }
    if (inputMethod === "bill") {
      const usageVal = parseFormattedNumber(monthlyUsage);
      const spendVal = parseFormattedNumber(monthlySpend);
      const hasUsage = Number.isFinite(usageVal) && usageVal > 0;
      const hasSpend = Number.isFinite(spendVal) && spendVal > 0;
      if (!hasUsage && !hasSpend) {
        errors.billInfo =
          "Please enter your monthly electricity usage (kWh) or average monthly electricity spend (₦).";
      }
    } else if (inputMethod === "appliance") {
      if (visibleApplianceCount === 0 || liveDailyKwh <= 0) {
        errors.applianceLoad =
          "Please select a property template or add at least one appliance with usage greater than 0.";
      }
    } else if (inputMethod === "custom") {
      if (visibleCustomCount === 0 || liveDailyKwh <= 0) {
        errors.customLoad =
          "Please add at least one equipment item with usage greater than 0.";
      }
    }
    if (!backupDuration) {
      errors.backupDuration = "Please select a backup duration.";
    }
    if (!selectedObjective) {
      errors.mainObjective = "Please select a main objective.";
    }

    if (Object.keys(errors).length > 0) {
      setCalculateErrors(errors);
      if (errors.template) {
        setShowTemplatePopup(true);
      }
      const firstKey = (
        [
          "propertyType",
          "template",
          "country",
          "state",
          "powerSetup",
          "gridUnavailable",
          "monthlyGeneratorFuelSpend",
          "billInfo",
          "applianceLoad",
          "customLoad",
          "backupDuration",
          "mainObjective",
        ] as const
      ).find((key) => errors[key]);
      if (firstKey) {
        document
          .getElementById(`ass-field-${firstKey}`)
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }

    setCalculateErrors({});
    setIsSubmitting(true);
    clearToast();

    try {
      const payload = getFormPayload();
      const result = draftId
        ? await completeAssessmentDraft(draftId, payload)
        : await completeAssessment(payload);

      await finishLoader();
      navigate(`/start-assessment?assessment=${encodeURIComponent(result.id)}`, {
        replace: true,
      });
      navigate(`/assessment-result?assessment=${result.id}`);
    } catch (error) {
      abortLoader();
      showError(
        error instanceof ApiError
          ? error.message
          : "Unable to complete assessment. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };
  const summaryAssessmentPathTitle =
    inputMethod === "bill"
      ? "Bill"
      : inputMethod === "appliance"
        ? "Appliance"
        : "Custom";

  const summaryEnergyIconSrc = getLiveSummaryIconSrc("energy");
  const summaryStatisticsIconSrc = getLiveSummaryIconSrc("statistics");
  const summaryAnnualReportIconSrc = getLiveSummaryIconSrc("annual-report");
  const summaryPathIconSrc = getLiveSummaryPathIconSrc(inputMethod);

  const summaryFirstMetricLabel =
    inputMethod === "bill" ? "MONTHLY USAGE" : "Daily Energy";
  const summaryFirstMetricUnit =
    inputMethod === "bill" ? "kWh/month" : "kWh/day";

  const summarySecondMetricLabel =
    inputMethod === "bill" ? "ESTIMATED MONTHLY SPEND" : "Monthly Energy";

  /**
   * Live summary: appliance/custom energy from client row math for instant feedback;
   * bill monthly spend + estimated annual load from Outputs B36 / B34 via live-summary.
   */
  const sumDailyKwh = (rows: LoadTableRow[]) =>
    rows.reduce((total, row) => {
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

  const activeRows = inputMethod === "custom" ? customRows : applianceRows;
  const applianceRowsWithIndex = applianceRows
    .map((row, index) => ({ row, index }))
    .filter(({ row }) => !row.removed);
  const visibleApplianceCount = applianceRowsWithIndex.length;
  const appliancePagination = getPaginationMeta(
    visibleApplianceCount,
    appliancePage,
  );
  const paginatedApplianceEntries = applianceRowsWithIndex.slice(
    appliancePagination.startIndex,
    appliancePagination.endIndex,
  );
  const customRowsWithIndex = customRows
    .map((row, index) => ({ row, index }))
    .filter(({ row }) => !row.removed);
  const visibleCustomCount = customRowsWithIndex.length;
  const customPagination = getPaginationMeta(visibleCustomCount, customPage);
  const paginatedCustomEntries = customRowsWithIndex.slice(
    customPagination.startIndex,
    customPagination.endIndex,
  );
  const liveDailyKwh = sumDailyKwh(activeRows);
  const liveMonthlyKwh = liveDailyKwh * 30;

  const clientAnnualLoad =
    inputMethod === "bill"
      ? parseFormattedNumber(monthlyUsage) * 12
      : liveMonthlyKwh * 12;

  const firstMetricRaw =
    inputMethod === "bill"
      ? parseFormattedNumber(monthlyUsage || "0")
      : liveDailyKwh;
  const firstMetric = formatMetricDisplay(
    Number.isFinite(firstMetricRaw) ? firstMetricRaw : 0,
    "number",
    inputMethod === "bill" ? undefined : 2,
  );
  const summaryFirstMetricValue = firstMetric.display;
  const summaryFirstMetricTitle = firstMetric.full;

  const safeMonthlySpend = Number(excelEstimatedMonthlySpend);
  const safeMonthlyKwh = Number(liveMonthlyKwh);
  const secondMetric = formatMetricDisplay(
    inputMethod === "bill"
      ? Number.isFinite(safeMonthlySpend)
        ? safeMonthlySpend
        : 0
      : Number.isFinite(safeMonthlyKwh)
        ? safeMonthlyKwh
        : 0,
    inputMethod === "bill" ? "currency" : "number",
    inputMethod === "bill" ? undefined : 1,
  );
  const summarySecondMetricValue = secondMetric.display;
  const summarySecondMetricTitle = secondMetric.full;

  const annualLoadRaw =
    excelEstimatedAnnualLoad !== null &&
    Number.isFinite(Number(excelEstimatedAnnualLoad))
      ? Math.round(Number(excelEstimatedAnnualLoad))
      : Number.isFinite(clientAnnualLoad) && clientAnnualLoad > 0
        ? Math.round(clientAnnualLoad)
        : null;
  const annualMetric =
    annualLoadRaw === null
      ? { display: "N/A", full: "N/A" }
      : formatMetricDisplay(annualLoadRaw, "number");
  const summaryEstimatedAnnualLoad = annualMetric.display;
  const summaryEstimatedAnnualLoadTitle = annualMetric.full;

  const loaderMessage = isSubmitting
    ? "Calculating your system..."
    : isExtractingBill
      ? "AI is analyzing your bill…"
      : isSavingDraft
        ? "Saving draft..."
        : isPrefilling
          ? "Loading template..."
          : isLoadingDraft
            ? "Loading your saved assessment..."
            : isLoadingCatalogs
              ? "Loading form options..."
              : "Please wait...";

  const loaderDetail = isExtractingBill
    ? "Reading usage, spend, and tariff from your upload."
    : undefined;

  const assessmentCtaBar = (
    <div className="d-flex gap-3 flex-wrap mt-3 mb-4 assessment-cta-bar">
      <button
        type="button"
        className="btn-primary-custom calu"
        onClick={handleCompleteAssessment}
        disabled={isApiBusy || loaderOpen}
      >
        <span className="icon-sun">
          <img src={sunone} alt="icon" />
        </span>
        <span>
          {isSubmitting ? "Calculating..." : "Calculate My Energy System"}
        </span>
        <span className="arrows">
          <img src={sunthree} alt="icon" />
        </span>
      </button>

      <button
        type="button"
        className="btn-outline-custom2 calu-2"
        onClick={handleSaveDraft}
        disabled={isApiBusy || loaderOpen}
      >
        <span className="icon-sun">
          <img src={save} alt="icon" />
        </span>
        <span>{isSavingDraft ? "Saving..." : "Save Draft"}</span>
      </button>
    </div>
  );

  return (
    <div>
      <PageSeo {...seoProps("/start-assessment")} />
      <SolarvyLoader
        open={loaderOpen || (!isSlowApi && isApiBusy)}
        message={loaderMessage}
        detail={loaderDetail}
        progress={isSlowApi || loaderOpen ? loaderProgress : undefined}
      />
      <FeedbackToast toast={toast} onClose={clearToast} />
      <div className="full-body-color">
        <section className="hero d-flex align-items-center ass-bannr start-assessment-hero">
          <div className="overlay"></div>

          <div className="container-fluid px-lg-4 px-3 position-relative z-1 menu-div ass-div">
            <div className="row align-items-start text-divs gx-3 gx-lg-4">
              <MarketingNav />
              <div className="nav-bottom-section row align-items-center">
                <div className="col-12 col-lg-12 text-white ">
                  <h1 className="bannr-text start-assesement-banner-text display-5 ass-page ">
                    {ASSESSMENT_SEO.h1}
                  </h1>

                  <p className="bannr-text-s text-light mt-2 mb-5 ass-page-two">
                    {ASSESSMENT_SEO.intro}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="container-fluid px-lg-4 py-4">
          <Breadcrumbs />
          <div className="row g-4 align-items-start">
            <div className="col-lg-8">
              <div
                className="p-4 shadow-sm rounded-4 ass-first"
                id="ass-field-propertyType"
              >
                <div className="d-flex align-items-center mb-3">
                  <div className="step-box me-3">1</div>
                  <div>
                    <h5 className="fw-bold mb-1 heading-ass">
                      Building Information
                    </h5>
                    <p className="text-muted small mb-0 para-ass">
                      Tell us about your property so we can tailor the
                      assessment.
                    </p>
                  </div>
                </div>

                <div className="row g-3 mb-3 start-assesement-cards">
                  {propertyOptions.map((item) => (
                    <div className="col-6 col-lg-4 d-flex" key={item.title}>
                      <div
                        className={`property-card w-100 ${selectedProperty === item.title ? "active" : ""}`}
                        onClick={() => {
                          setSelectedProperty(item.title);
                          clearCalculateError("propertyType");
                          clearCalculateError("template");
                          setSelectedTemplate("");
                          setAppliancePage(1);
                          setApplianceRows((prev) =>
                            prev.filter(isAddedApplianceExtra),
                          );
                          setShowTemplatePopup(true);
                        }}
                      >
                        <div className="d-flex gap-2 building-info-cards-content">
                          <div className="icon-box-tops">
                            {item.iconSrc ? (
                              <img
                                src={item.iconSrc}
                                alt=""
                                className="building-type-icon mobile-iconssss"
                                aria-hidden
                              />
                            ) : (
                              <item.Icon
                                className="mobile-iconssss"
                                size={22}
                                strokeWidth={2}
                                aria-hidden
                              />
                            )}
                          </div>

                          <div>
                            <h6 className="mb-1 fw-semibold ass-semi">
                              {item.title}
                            </h6>
                            <p className="mb-0 text-muted power-descss">
                              {item.desc}
                            </p>
                          </div>

                          {selectedProperty === item.title && (
                            <div className="check-icon-homss">✔</div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {calculateErrors.propertyType && (
                  <p className="ass-field-error mb-3" role="alert">
                    {calculateErrors.propertyType}
                  </p>
                )}

                {selectedProperty && (
                  <div id="ass-field-template">
                    {showTemplatePopup && (
                      <div className="template-picker-panel mb-3">
                        <div className="template-picker-header">
                          <div className="template-picker-header-main">
                            <div className="template-picker-icon" aria-hidden>
                              <LayoutGrid size={14} strokeWidth={2} />
                            </div>
                            <div>
                              <h6 className="template-picker-title ass-semi mb-1">
                                {catalogs?.templatesTitle || "Templates"}
                              </h6>
                              <p className="template-picker-subtitle para-ass mb-0">
                                Choose the closest match for{" "}
                                <strong>{selectedProperty}</strong>
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            className="template-picker-close"
                            aria-label="Close templates"
                            onClick={closeTemplatePicker}
                          >
                            ×
                          </button>
                        </div>

                        <div className="template-picker-grid" role="list">
                          {templateOptions.length === 0 && (
                            <span className="template-picker-loading para-ass">
                              Loading templates...
                            </span>
                          )}
                          {templateOptions.map((template) => {
                            const isSelected = selectedTemplate === template;
                            return (
                              <button
                                key={template}
                                type="button"
                                role="listitem"
                                className={`template-picker-option${
                                  isSelected
                                    ? " template-picker-option--selected"
                                    : ""
                                }`}
                                onClick={() => handleTemplateSelect(template)}
                              >
                                {template}
                              </button>
                            );
                          })}
                        </div>

                        {calculateErrors.template && (
                          <p className="ass-field-error mt-2 mb-0" role="alert">
                            {calculateErrors.template}
                          </p>
                        )}
                      </div>
                    )}

                    {selectedTemplate && !showTemplatePopup && (
                      <div className="template-picker-summary mb-3">
                        <span className="template-picker-summary-label ass-field-label">
                          Template
                        </span>
                        <span className="template-picker-summary-value ass-semi">
                          {selectedTemplate}
                        </span>
                        {isPrefilling && (
                          <span className="template-picker-summary-status">
                            Loading...
                          </span>
                        )}
                        <button
                          type="button"
                          className="template-picker-change-btn"
                          onClick={() => setShowTemplatePopup(true)}
                        >
                          Change
                        </button>
                      </div>
                    )}

                    {!showTemplatePopup && calculateErrors.template && (
                      <p className="ass-field-error mb-3" role="alert">
                        {calculateErrors.template}
                      </p>
                    )}
                  </div>
                )}

                <div className="row g-3 align-items-center">
                  <div className="col-md-6" id="ass-field-country">
                    <label className="form-label ass-field-label">
                      COUNTRY
                    </label>
                    <input
                      type="text"
                      name="country"
                      value={formData.country || "Nigeria"}
                      readOnly
                      className={`form-control ass-field-control${
                        calculateErrors.country ? " is-invalid" : ""
                      }`}
                      aria-invalid={Boolean(calculateErrors.country)}
                    />
                    {calculateErrors.country && (
                      <p className="ass-field-error" role="alert">
                        {calculateErrors.country}
                      </p>
                    )}
                  </div>

                  <div className="col-md-6" id="ass-field-state">
                    <label className="form-label ass-field-label">State</label>
                    <select
                      name="state"
                      value={formData.state}
                      onChange={handleChange}
                      className={`form-select ass-field-control${
                        calculateErrors.state ? " is-invalid" : ""
                      }`}
                      aria-invalid={Boolean(calculateErrors.state)}
                    >
                      <option value="">Select State</option>
                      {(catalogs?.states?.length
                        ? catalogs.states
                        : NIGERIA_STATE_LABELS
                      ).map((label) => (
                        <option key={label} value={label}>
                          {label}
                        </option>
                      ))}
                    </select>
                    {calculateErrors.state && (
                      <p className="ass-field-error" role="alert">
                        {calculateErrors.state}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div
                className="p-4 shadow-sm rounded-4 ass-first mt-3"
                id="ass-field-powerSetup"
              >
                <div className="d-flex align-items-center mb-3">
                  <div className="step-box me-3">2</div>
                  <div>
                    <h5 className="fw-bold mb-1 heading-ass">
                      Current Power Setup
                    </h5>
                    <p className="text-muted small mb-0 para-ass">
                      This helps us understand your current energy
                      infrastructure.
                    </p>
                  </div>
                </div>

                {powerOptions.map((item, index) => {
                  const isActive = selectedPower === item.title;
                  const isThirdPowerIcon = index === 2;
                  return (
                    <div className="parent-container onlt-this" key={item.title}>
                      <div
                        className={`property-card power-setup-card${isActive ? " active power-setup-card--expanded" : ""}`}
                        onClick={() => {
                          if (item.title !== selectedPower) {
                            setGridUnavailableBand("");
                            setMonthlyGeneratorFuelSpend("");
                            setShowOutagePicker(false);
                          }
                          setSelectedPower(item.title);
                          clearCalculateError("powerSetup");
                          clearCalculateError("gridUnavailable");
                          clearCalculateError("monthlyGeneratorFuelSpend");
                        }}
                      >
                        <div className="d-flex align-items-center justify-content-between w-100">
                          <div className="d-flex align-items-center gap-3">
                            <div className="icon-boxs">
                              {item.iconSrc ? (
                                <img
                                  src={item.iconSrc}
                                  alt=""
                                  className={`power-setup-icon mobile-iconssss${
                                    isThirdPowerIcon
                                      ? " power-setup-icon--third"
                                      : ""
                                  }`}
                                  aria-hidden
                                />
                              ) : (
                                <item.Icon
                                  size={isThirdPowerIcon ? 39 : 36}
                                  strokeWidth={2}
                                  aria-hidden
                                />
                              )}
                            </div>

                            <div>
                              <h6 className="mb-1 fw-semibold curr-ass">
                                {item.title}
                              </h6>
                              <p className="mb-0 text-muted curr-ass-semi-hide power-descss">
                                {item.desc}
                              </p>
                            </div>
                          </div>

                          <div className="radio-circle ms-auto">
                            {isActive && <div className="radio-dot"></div>}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {selectedPower && (
                  <div
                    className={`${
                      isOutagePickerOpen ? "template-picker-panel " : ""
                    }power-setup-panel${
                      selectedPower === "Grid + Generator"
                        ? " power-setup-panel--with-fuel"
                        : ""
                    } mt-3 mb-3`}
                    id="ass-field-gridUnavailable"
                  >
                    <div className="power-setup-panel-main">
                      {isOutagePickerOpen ? (
                        <>
                          <div className="template-picker-header">
                            <div className="template-picker-header-main">
                              <div className="template-picker-icon" aria-hidden>
                                <Clock size={14} strokeWidth={2} />
                              </div>
                              <div>
                                <h6 className="template-picker-title ass-semi mb-1">
                                  {gridUnavailableQuestion}
                                </h6>
                                <p className="template-picker-subtitle para-ass mb-0">
                                  For <strong>{selectedPower}</strong>
                                </p>
                              </div>
                            </div>
                          </div>

                          <div
                            className="template-picker-grid"
                            role="list"
                            aria-label={gridUnavailableQuestion}
                          >
                            {gridUnavailableOptions.map((band) => {
                              const isBandSelected = gridUnavailableBand === band;
                              return (
                                <button
                                  key={band}
                                  type="button"
                                  role="listitem"
                                  className={`template-picker-option${
                                    isBandSelected
                                      ? " template-picker-option--selected"
                                      : ""
                                  }`}
                                  onClick={() => {
                                    setGridUnavailableBand(band);
                                    clearCalculateError("gridUnavailable");
                                    setShowOutagePicker(false);
                                  }}
                                >
                                  {band}
                                </button>
                              );
                            })}
                          </div>
                          {calculateErrors.gridUnavailable && (
                            <p className="ass-field-error mt-2 mb-0" role="alert">
                              {calculateErrors.gridUnavailable}
                            </p>
                          )}
                        </>
                      ) : (
                        <div className="template-picker-summary">
                          <span className="template-picker-summary-label ass-field-label">
                            Outage Hours
                          </span>
                          <span className="template-picker-summary-value ass-semi">
                            {gridUnavailableBand}
                          </span>
                          <button
                            type="button"
                            className="template-picker-change-btn"
                            onClick={() => setShowOutagePicker(true)}
                          >
                            Change
                          </button>
                        </div>
                      )}
                    </div>

                    {selectedPower === "Grid + Generator" && (
                      <div
                        className="power-setup-fuel"
                        id="ass-field-monthlyGeneratorFuelSpend"
                      >
                        <div className="power-setup-fuel-row">
                          <label
                            className="form-label ass-field-label mb-0"
                            htmlFor="ass-monthly-generator-fuel"
                          >
                            {monthlyGeneratorFuelLabel} (optional)
                          </label>
                          <div
                            className={`fin-naira-input${
                              calculateErrors.monthlyGeneratorFuelSpend
                                ? " is-invalid"
                                : ""
                            }`}
                          >
                            <span className="fin-naira-prefix" aria-hidden>
                              ₦
                            </span>
                            <input
                              id="ass-monthly-generator-fuel"
                              type="text"
                              inputMode="numeric"
                              className="form-control ass-field-control"
                              placeholder="0"
                              value={monthlyGeneratorFuelSpend}
                              aria-invalid={Boolean(
                                calculateErrors.monthlyGeneratorFuelSpend,
                              )}
                              onChange={(e) => {
                                setMonthlyGeneratorFuelSpend(
                                  formatIntegerWithCommas(e.target.value),
                                );
                                clearCalculateError(
                                  "monthlyGeneratorFuelSpend",
                                );
                              }}
                            />
                          </div>
                        </div>
                        {calculateErrors.monthlyGeneratorFuelSpend && (
                          <p className="ass-field-error mt-1 mb-0" role="alert">
                            {calculateErrors.monthlyGeneratorFuelSpend}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
                {calculateErrors.powerSetup && (
                  <p className="ass-field-error mt-2 mb-0" role="alert">
                    {calculateErrors.powerSetup}
                  </p>
                )}
              </div>
              <div className="p-4 shadow-sm rounded-4 ass-first mt-3">
                <div className="d-flex align-items-center">
                  <div className="step-box me-3">3</div>
                  <div>
                    <h5 className="fw-bold mb-1 heading-ass">
                      Choose Input Method
                    </h5>
                    <p className="text-muted small mb-0 para-ass">
                      Pick the easiest path - no need to know technical values.
                    </p>
                  </div>
                </div>

                <div className="container mt-2 p-1 align-items-stretch">
                  <div className="row g-3">
                    {options.map((item) => (
                      <div
                        className="col-12 col-md-6 col-lg-4 d-flex"
                        key={item.id}
                      >
                        <div
                          className={`option-card w-100 ${
                            inputMethod === item.id ? "active" : ""
                          }`}
                          onClick={() => {
                            const next = item.id as
                              | "bill"
                              | "appliance"
                              | "custom";
                            if (next === inputMethod) return;
                            setInputMethod(next);
                            clearCalculateError("billInfo");
                            clearCalculateError("applianceLoad");
                            clearCalculateError("customLoad");
                          }}
                        >
                          <div className="d-flex align-items-start">
                            <div className="icon-box-topss me-2 icon-box-topss-choose-input-method">
                              {item.iconSrc ? (
                                <img
                                  src={item.iconSrc}
                                  alt=""
                                  className="input-method-icon mobile-iconssss"
                                  aria-hidden
                                />
                              ) : (
                                <item.Icon
                                  size={20}
                                  strokeWidth={2}
                                  aria-hidden
                                />
                              )}
                            </div>

                            <div className="flex-grow-1">
                              <h6 className="mb-1 fw-semibold ass-semiss">
                                {item.title}
                              </h6>
                              <p className="mb-0 text-muted power-descss">
                                {item.desc}
                              </p>
                            </div>

                            {inputMethod === item.id && (
                              <div className="check-icon">✔</div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {inputMethod === "bill" && (
                <div className="monthbill-section-tab-1">
                  <div className="p-4 shadow-sm rounded-4 ass-first mt-3 bill-ai-panel">
                    <div className="d-flex align-items-start mb-3">
                      <div className="bill-ai-icon-wrap me-3" aria-hidden>
                        <Sparkles size={18} strokeWidth={2} />
                      </div>
                      <div className="flex-grow-1">
                        <div className="d-flex align-items-center flex-wrap gap-2 mb-1">
                          <h5 className="fw-bold mb-0 heading-ass">
                            AI bill assist
                          </h5>
                          <span className="bill-ai-badge">AI</span>
                        </div>
                        <p className="text-muted small mb-0 para-ass">
                          Upload a bill image or PDF. AI reads it and pre-fills
                          your monthly usage, spend, and tariff below.
                        </p>
                      </div>
                    </div>

                    <div className="row g-3 align-items-stretch">
                      <div className="col-md-6 d-flex">
                        <div className="bill-ai-upload-col w-100">
                          <label className="form-label ass-field-label ass-field-label--section mb-2">
                            Upload bill
                          </label>
                          <label
                            className={`bill-ai-upload${billFile ? " has-file" : ""}${isExtractingBill ? " is-busy" : ""}`}
                          >
                            <input
                              type="file"
                              accept="image/*,.pdf"
                              onChange={handleFileChange}
                              disabled={isExtractingBill}
                            />
                            <span className="bill-ai-upload-icon" aria-hidden>
                              {billFile ? (
                                <Receipt size={22} strokeWidth={2} />
                              ) : (
                                <Upload size={22} strokeWidth={2} />
                              )}
                            </span>
                            <span className="bill-ai-upload-text">
                              <span className="bill-ai-upload-title">
                                {billFile
                                  ? "Bill ready to analyze"
                                  : "Choose PDF or image"}
                              </span>
                              <span className="bill-ai-upload-name">
                                {fileName}
                              </span>
                            </span>
                          </label>

                          <button
                            type="button"
                            className="bill-ai-analyze-btn"
                            disabled={!billFile || isExtractingBill}
                            onClick={handleAnalyzeBill}
                          >
                            <Sparkles size={16} strokeWidth={2} aria-hidden />
                            <span>
                              {isExtractingBill
                                ? "Analyzing…"
                                : "Analyze with AI"}
                            </span>
                          </button>
                          <p className="bill-ai-helper mb-0">
                            AI extracts monthly usage, spend, and tariff
                          </p>
                        </div>
                      </div>

                      <div className="col-md-6 d-flex">
                        <div className="bill-ai-notes-col w-100">
                          <label className="form-label ass-field-label ass-field-label--section mb-2">
                            Notes
                          </label>
                          <textarea
                            className="form-control ass-field-control notes-box ass-text-area bill-ai-notes"
                            placeholder="Any additional notes about the site, bill pattern, or load profile..."
                            value={billNotes}
                            onChange={(e) => setBillNotes(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div
                    className="p-4 shadow-sm rounded-4 ass-first mt-3"
                    id="ass-field-billInfo"
                  >
                    <div className="d-flex align-items-start mb-3">
                      <div
                        className="step-box me-3"
                        style={{ position: "relative", top: "0px" }}
                      >
                        4
                      </div>
                      <div>
                        <h5 className="fw-bold mb-1 heading-ass">
                          Bill information
                        </h5>
                        <p className="text-muted small mb-0 para-ass">
                          {billAiApplied
                            ? "These fields were filled by AI from your bill — review and edit if needed."
                            : "Enter values manually, or use AI bill assist above to fill them."}
                        </p>
                      </div>
                    </div>

                    {billAiApplied && (
                      <div className="bill-ai-banner mb-3" role="status">
                        <Sparkles size={16} strokeWidth={2} aria-hidden />
                        <span>
                          AI filled usage, spend, and tariff from your bill.
                          Double-check before calculating.
                        </span>
                      </div>
                    )}

                    <div className="container mt-4">
                      <div className="row g-3">
                        <div className="col-md-6">
                          <label className="form-label ass-field-label">
                            MONTHLY ELECTRICITY USAGE (kWh)
                          </label>
                          <input
                            type="text"
                            className={`form-control ass-field-control${
                              calculateErrors.billInfo ? " is-invalid" : ""
                            }`}
                            placeholder=""
                            value={monthlyUsage}
                            aria-invalid={Boolean(calculateErrors.billInfo)}
                            onChange={(e) => {
                              monthlyUsageTouchedRef.current = true;
                              setMonthlyUsage(e.target.value);
                              clearCalculateError("billInfo");
                            }}
                          />
                        </div>

                        <div className="col-md-6">
                          <label className="form-label ass-field-label">
                            UNIT
                          </label>
                          <select
                            className="form-select ass-field-control"
                            value={usageUnit}
                            onChange={(e) => setUsageUnit(e.target.value)}
                          >
                            <option value="">Select unit</option>
                            <option value="kWh">kWh</option>
                            <option value="units">Units</option>
                          </select>
                        </div>

                        <div className="col-md-6">
                          <label className="form-label ass-field-label">
                            AVERAGE MONTHLY ELECTRICITY SPEND (₦)
                          </label>
                          <input
                            type="text"
                            className={`form-control ass-field-control${
                              calculateErrors.billInfo ? " is-invalid" : ""
                            }`}
                            placeholder=""
                            value={monthlySpend}
                            aria-invalid={Boolean(calculateErrors.billInfo)}
                            onChange={(e) => {
                              const spend = formatIntegerWithCommas(
                                e.target.value,
                              );
                              setMonthlySpend(spend);
                              setMonthlyElectricityBill(spend);
                              clearCalculateError("billInfo");
                            }}
                          />
                        </div>

                        <div className="col-md-6">
                          <label className="form-label ass-field-label">
                            GRID TARIFF PER KWH
                          </label>
                          <input
                            type="text"
                            className="form-control ass-field-control"
                            value={gridTariff}
                            onChange={(e) => setGridTariff(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                    {calculateErrors.billInfo && (
                      <p className="ass-field-error mt-3 mb-0" role="alert">
                        {calculateErrors.billInfo}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {inputMethod === "appliance" && (
                <div className="Appliance Calculator-section-tab-2">
                  <div
                    className="p-4 shadow-sm rounded-4 ass-first mt-3"
                    id="ass-field-applianceLoad"
                  >
                    <div className="d-flex align-items-center mb-3">
                      <div className="step-box me-3">4</div>
                      <div>
                        <h5 className="fw-bold mb-1 heading-ass">
                          Appliance Calculator
                        </h5>
                        <p className="text-muted small mb-0 para-ass">
                          Add your typical appliances to estimate your daily
                          energy use. This is the easiest way if you don't know
                          your kWh.{" "}
                        </p>
                      </div>
                    </div>
                    <div className="mt-1">
                      {isPrefilling && (
                        <div
                          className="alert alert-info py-2 small"
                          role="status"
                        >
                          Loading typical appliances for {selectedTemplate}...
                        </div>
                      )}
                      <div className="table-container appliance-table-allow-dropdown">
                        <table className="appliance-table mt-2">
                          <thead>
                            <tr>
                              <th>APPLIANCE</th>
                              <th>QTY</th>
                              <th>HRS/DAY</th>
                              <th>POWER (W)</th>
                              <th>DAILY KWH</th>
                              <th>ACTION</th>
                              <th
                                className="appliance-table-th-actions"
                                scope="col"
                                aria-label="Remove row"
                              />
                            </tr>
                          </thead>
                          <tbody>
                            {visibleApplianceCount === 0 && !isPrefilling && (
                              <tr>
                                <td
                                  colSpan={6}
                                  className="text-muted small py-3"
                                >
                                  {selectedTemplate
                                    ? "No appliances for this template yet. Use Add Equipment to add your own."
                                    : "Select a property template first to load appliances from the calculator."}
                                </td>
                              </tr>
                            )}
                            {paginatedApplianceEntries.map(
                              ({ row: item, index }) => (
                                <tr
                                  key={item.id}
                                  className={
                                    openApplianceSelectRow === index
                                      ? "appliance-select-row-is-open"
                                      : undefined
                                  }
                                >
                                  <td className="appliance-cell">
                                    <ApplianceKindSelect
                                      rowIndex={index}
                                      catalog={equipmentCatalog}
                                      valueKind={item.kind}
                                      onPick={(kind) =>
                                        handleRowChange(index, "kind", kind)
                                      }
                                      openRow={openApplianceSelectRow}
                                      onOpenChange={setOpenApplianceSelectRow}
                                      allowCustomName
                                    />
                                  </td>

                                  <td>
                                    <input
                                      className="form-control ass-field-control ass-field-control--table"
                                      type="number"
                                      value={item.qty}
                                      onChange={(e) =>
                                        handleRowChange(
                                          index,
                                          "qty",
                                          e.target.value,
                                        )
                                      }
                                    />
                                  </td>

                                  <td>
                                    <input
                                      className="form-control ass-field-control ass-field-control--table"
                                      type="number"
                                      value={item.hours}
                                      onChange={(e) =>
                                        handleRowChange(
                                          index,
                                          "hours",
                                          e.target.value,
                                        )
                                      }
                                    />
                                  </td>

                                  <td>
                                    <div className="inputs-text-bluess">
                                      <input
                                        type="number"
                                        className="form-control ass-field-control ass-field-control--table"
                                        value={item.power}
                                        onChange={(e) =>
                                          handleRowChange(
                                            index,
                                            "power",
                                            e.target.value,
                                          )
                                        }
                                      />
                                    </div>
                                  </td>

                                  <td className="col-md-2 ">
                                    <div className="inputs-text-bluess inputs-text-bluess--computed">
                                      {calculateRowDailyKwh(item)}
                                    </div>
                                  </td>
                                  <td className="appliance-table-td-actions text-center align-middle">
                                    <button
                                      type="button"
                                      className="ass-row-remove-btn"
                                      disabled={visibleApplianceCount <= 0}
                                      aria-label="Remove equipment row"
                                      onClick={() =>
                                        removeEquipmentRow(false, index)
                                      }
                                    >
                                      <Trash2
                                        size={18}
                                        strokeWidth={2}
                                        aria-hidden
                                      />
                                    </button>
                                  </td>
                                </tr>
                              ),
                            )}
                          </tbody>
                        </table>
                      </div>
                      <TablePagination
                        totalRows={visibleApplianceCount}
                        page={appliancePage}
                        onPageChange={setAppliancePage}
                      />
                      <div className="buttons-actions bottom-bttns d-flex flex-wrap gap-3 mt-3">
                        <button
                          type="button"
                          className="dashed-btn"
                          onClick={() => addEquipmentRow(false)}
                        >
                          <span className="plus">+</span> Add Equipment
                        </button>
                      </div>
                      {calculateErrors.applianceLoad && (
                        <p className="ass-field-error mt-3 mb-0" role="alert">
                          {calculateErrors.applianceLoad}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {inputMethod === "custom" && (
                <div
                  className="p-4 shadow-sm rounded-4 ass-first mt-3"
                  id="ass-field-customLoad"
                >
                  <div className="d-flex align-items-center mb-3">
                    <div className="step-box me-3">4</div>
                    <div>
                      <h5 className="fw-bold mb-1 heading-ass">
                        Custom Equipment
                      </h5>
                      <p className="text-muted small mb-0 para-ass">
                        Upload information to match custom equipment.
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="table-container appliance-table-allow-dropdown">
                      <table className="appliance-table">
                        <thead>
                          <tr>
                            <th>EQUIPMENT</th>
                            <th>RATED POWER (W)</th>
                            <th>QTY</th>
                            <th>Hrs/Day</th>
                            <th>DAILY KWH</th>
                            <th>ACTION</th>
                            <th
                              className="appliance-table-th-actions"
                              scope="col"
                              aria-label="Remove row"
                            />
                          </tr>
                        </thead>
                        <tbody>
                          {paginatedCustomEntries.map(
                            ({ row: item, index }) => (
                              <tr
                                key={item.id}
                                className={
                                  openApplianceSelectRow === index
                                    ? "appliance-select-row-is-open"
                                    : undefined
                                }
                              >
                                <td className="appliance-cell">
                                  <ApplianceKindSelect
                                    rowIndex={index}
                                    catalog={equipmentCatalog}
                                    valueKind={item.kind}
                                    onPick={(kind) =>
                                      handleRowChange(index, "kind", kind)
                                    }
                                    openRow={openApplianceSelectRow}
                                    onOpenChange={setOpenApplianceSelectRow}
                                    allowCustomName
                                  />
                                </td>

                                <td>
                                  <input
                                    className="form-control ass-field-control ass-field-control--table"
                                    type="number"
                                    value={item.power}
                                    onChange={(e) =>
                                      handleRowChange(
                                        index,
                                        "power",
                                        e.target.value,
                                      )
                                    }
                                  />
                                </td>

                                <td>
                                  <input
                                    className="form-control ass-field-control ass-field-control--table"
                                    type="number"
                                    value={item.qty}
                                    onChange={(e) =>
                                      handleRowChange(
                                        index,
                                        "qty",
                                        e.target.value,
                                      )
                                    }
                                  />
                                </td>

                                <td>
                                  <input
                                    className="form-control ass-field-control ass-field-control--table"
                                    type="number"
                                    value={item.hours}
                                    onChange={(e) =>
                                      handleRowChange(
                                        index,
                                        "hours",
                                        e.target.value,
                                      )
                                    }
                                  />
                                </td>

                                <td className="col-md-2">
                                  <div className="inputs-text-bluess inputs-text-bluess--computed">
                                    {calculateRowDailyKwh(item)}
                                  </div>
                                </td>

                                <td className="appliance-table-td-actions text-center align-middle">
                                  <button
                                    type="button"
                                    className="ass-row-remove-btn"
                                    disabled={
                                      visibleCustomCount <= MIN_EQUIP_ROWS
                                    }
                                    aria-label="Remove equipment row"
                                    onClick={() =>
                                      removeEquipmentRow(true, index)
                                    }
                                  >
                                    <Trash2
                                      size={18}
                                      strokeWidth={2}
                                      aria-hidden
                                    />
                                  </button>
                                </td>
                              </tr>
                            ),
                          )}
                        </tbody>
                      </table>
                    </div>

                    <TablePagination
                      totalRows={visibleCustomCount}
                      page={customPage}
                      onPageChange={setCustomPage}
                    />

                    <div className="buttons-actions bottom-bttns d-flex flex-wrap gap-3 mt-3">
                      <button
                        type="button"
                        className="dashed-btn"
                        onClick={() => addEquipmentRow(true)}
                      >
                        <span className="plus">+</span> Add Equipment
                      </button>
                    </div>
                    {calculateErrors.customLoad && (
                      <p className="ass-field-error mt-3 mb-0" role="alert">
                        {calculateErrors.customLoad}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="p-4 shadow-sm rounded-4 ass-first mt-3">
                <div className="d-flex align-items-center mb-3">
                  <div className="step-box me-3 step-box-main-objective">5</div>
                  <div>
                    <h5 className="fw-bold mb-1 heading-ass">
                      Site and Goal Inputs
                    </h5>
                    <p className="text-muted small mb-0 para-ass">
                      These details improve the recommendation without
                      overwhelming you
                    </p>
                  </div>
                </div>

                <div className="container mt-4">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label ass-field-label">
                        ROOF AREA
                      </label>
                      <div className="input-wrapper">
                        <input
                          type="number"
                          className="form-control ass-field-control"
                          placeholder="400"
                          value={roofArea}
                          onChange={(e) => setRoofArea(e.target.value)}
                        />
                        <span className="unit">m²</span>
                      </div>
                    </div>

                    <div className="col-md-6" id="ass-field-backupDuration">
                      <label className="form-label ass-field-label">
                        Backup Duration Required
                      </label>
                      <select
                        name="backupDuration"
                        className={`form-select ass-field-control${
                          calculateErrors.backupDuration ? " is-invalid" : ""
                        }`}
                        value={backupDuration}
                        aria-invalid={Boolean(calculateErrors.backupDuration)}
                        onChange={(e) => {
                          setBackupDuration(e.target.value);
                          clearCalculateError("backupDuration");
                        }}
                      >
                        <option value="">Select Duration Required</option>
                        {(catalogs?.backupDurations?.length
                          ? catalogs.backupDurations
                          : ["1", "2", "3", "4", "5", "6", "7", "8"]
                        ).map((duration) => (
                          <option key={duration} value={duration}>
                            {duration}{" "}
                            {Number(duration) === 1 ? "hour" : "hours"}
                          </option>
                        ))}
                      </select>
                      {calculateErrors.backupDuration && (
                        <p className="ass-field-error" role="alert">
                          {calculateErrors.backupDuration}
                        </p>
                      )}
                    </div>
                    <p
                      className="text-muted small mb-0 para-ass"
                      id="ass-field-mainObjective"
                    >
                      Main Objective
                    </p>

                    {Objectiveoptions.map((item) => {
                      const dieselDisabled =
                        item.title === "Reduce Diesel Use" &&
                        isReduceDieselObjectiveDisabled(selectedPower);
                      return (
                      <div className="col-md-4" key={item.title}>
                        <div
                          className={`option-card option-card-main-objective ${
                            selectedObjective === item.title ? "active" : ""
                          }${dieselDisabled ? " option-card--disabled" : ""}`}
                          aria-disabled={dieselDisabled}
                          onClick={() => {
                            if (dieselDisabled) return;
                            setSelectedObjective(item.title);
                            clearCalculateError("mainObjective");
                          }}
                        >
                          <div className="d-flex option-card-main-objective-individual">
                            <div className="icon-box-topsss me-2 ">
                              {item.iconSrc ? (
                                <img
                                  src={item.iconSrc}
                                  alt=""
                                  className="main-objective-icon mobile-iconssss"
                                  aria-hidden
                                />
                              ) : (
                                <item.Icon
                                  size={20}
                                  strokeWidth={2}
                                  aria-hidden
                                />
                              )}
                            </div>

                            <div className="flex-grow-1">
                              <h6 className="mb-1 fw-semibold ass-semi clears">
                                {item.title}
                              </h6>
                              <p className="mb-0 text-muted power-descss">
                                {item.desc}
                              </p>
                            </div>

                            {selectedObjective === item.title && (
                              <div className="check-icon">✔</div>
                            )}
                          </div>
                        </div>
                      </div>
                      );
                    })}
                    {calculateErrors.mainObjective && (
                      <div className="col-12">
                        <p className="ass-field-error mb-0" role="alert">
                          {calculateErrors.mainObjective}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="d-none d-lg-block">{assessmentCtaBar}</div>
            </div>

            <div className="col-lg-4 align-self-stretch">
              <div
                className="assessment-summary-metrics-mobile d-lg-none"
                aria-busy={isLoadingLiveSummary}
              >
                <div
                  className={`assessment-summary-mobile-live-head${
                    isLoadingLiveSummary ? " is-updating" : ""
                  }`}
                  role="status"
                  aria-live="polite"
                >
                  <span
                    className="assessment-summary-mobile-live-dot"
                    aria-hidden
                  />
                  <span className="assessment-summary-mobile-live-title">
                    {isLoadingLiveSummary
                      ? "Updating live summary"
                      : "Live summary"}
                  </span>
                </div>
                <p className="assessment-summary-mobile-live-hint">
                  Key figures update as you enter your assessment.
                </p>

                {isLoadingLiveSummary ? (
                  <>
                    <LiveSummaryCardSkeleton variant="mobile" />
                    <LiveSummaryCardSkeleton variant="mobile" />
                    <LiveSummaryCardSkeleton variant="mobile" />
                    <LiveSummaryCardSkeleton variant="mobile" />
                  </>
                ) : (
                  <>
                    <div className="assessment-summary-mobile-row">
                      <div className="assessment-summary-mobile-icon-wrap">
                        <img src={summaryEnergyIconSrc} alt="" />
                      </div>
                      <div className="assessment-summary-mobile-body">
                        <div
                          className="assessment-summary-mobile-value"
                          title={summaryFirstMetricTitle}
                        >
                          {summaryFirstMetricValue}
                        </div>
                        <div className="assessment-summary-mobile-labels">
                          <span>{summaryFirstMetricUnit}</span>
                          <span className="fw-bold">
                            {summaryFirstMetricLabel}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="assessment-summary-mobile-row">
                      <div className="assessment-summary-mobile-icon-wrap">
                        <img src={summaryStatisticsIconSrc} alt="" />
                      </div>
                      <div className="assessment-summary-mobile-body">
                        <div
                          className="assessment-summary-mobile-value"
                          title={summarySecondMetricTitle}
                        >
                          {summarySecondMetricValue}
                        </div>
                        <div className="assessment-summary-mobile-labels">
                          {inputMethod !== "bill" && <span>kWh/month</span>}
                          <span className="fw-bold">
                            {summarySecondMetricLabel}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="assessment-summary-mobile-row">
                      <div className="assessment-summary-mobile-icon-wrap">
                        <img src={summaryAnnualReportIconSrc} alt="" />
                      </div>
                      <div className="assessment-summary-mobile-body">
                        <div
                          className="assessment-summary-mobile-value"
                          title={summaryEstimatedAnnualLoadTitle}
                        >
                          {summaryEstimatedAnnualLoad}
                        </div>
                        <div className="assessment-summary-mobile-labels">
                          <span className="fw-bold text-uppercase">
                            ESTIMATED ANNUAL LOAD
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="assessment-summary-mobile-row">
                      <div className="assessment-summary-mobile-icon-wrap">
                        <img src={summaryPathIconSrc} alt="" />
                      </div>
                      <div className="assessment-summary-mobile-body">
                        <div
                          className="assessment-summary-mobile-value"
                          title={summaryAssessmentPathTitle}
                        >
                          {summaryAssessmentPathTitle}
                        </div>
                        <div className="assessment-summary-mobile-labels">
                          <span className="fw-bold text-uppercase">
                            ASSESSMENT PATH
                          </span>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="d-lg-none">{assessmentCtaBar}</div>

              <div className="d-none d-lg-block p-4 rounded-4 shadow-sm right-panel assts-right">
                <div className="botton-line mb-4">
                  <div className="step-item active">
                    <span className="step-circle">✔</span>
                    <span>Building & energy context</span>
                  </div>

                  <div className="step-item active">
                    <span className="step-circle">2</span>
                    <span>Load estimate from bill or appliances</span>
                  </div>

                  <div className="step-item disabled">
                    <span className="step-circle">3</span>
                    <span>System size & savings recommendation</span>
                  </div>
                </div>

                <div
                  className="row g-3 flex-wrap"
                  aria-busy={isLoadingLiveSummary}
                >
                  {isLoadingLiveSummary ? (
                    [0, 1, 2, 3].map((key) => (
                      <div className="col-6" key={key}>
                        <LiveSummaryCardSkeleton variant="desktop" />
                      </div>
                    ))
                  ) : (
                    <>
                      <div className="col-6">
                        <div className="stat-card text-center">
                          <div className="icon-box-build-right mb-2">
                            <img src={summaryEnergyIconSrc} alt="icon" />
                          </div>
                          <h5
                            className="asst-h"
                            title={summaryFirstMetricTitle}
                          >
                            {summaryFirstMetricValue}
                          </h5>
                          <div className="usage-wrapper">
                            <small>{summaryFirstMetricUnit}</small>
                            <small>
                              <b>{summaryFirstMetricLabel}</b>
                            </small>
                          </div>
                        </div>
                      </div>

                      <div className="col-6">
                        <div className="stat-card text-center">
                          <div className="icon-box-build-right  mb-2">
                            <img src={summaryStatisticsIconSrc} alt="icon" />
                          </div>
                          <h5
                            className="asst-h"
                            title={summarySecondMetricTitle}
                          >
                            {summarySecondMetricValue}
                          </h5>
                          <div className="usage-wrapper">
                            {inputMethod !== "bill" && <small>kWh/month</small>}
                            <small>
                              <b>{summarySecondMetricLabel}</b>
                            </small>
                          </div>
                        </div>
                      </div>
                      <div className="col-6">
                        <div className="stat-card text-center">
                          <div className="icon-box-build-right mb-2">
                            <img src={summaryAnnualReportIconSrc} alt="icon" />
                          </div>
                          <h5
                            className="asst-h"
                            title={summaryEstimatedAnnualLoadTitle}
                          >
                            {summaryEstimatedAnnualLoad}
                          </h5>
                          <div className="usage-wrapper">
                            {summaryEstimatedAnnualLoad !== "N/A" && (
                              <small>kWh</small>
                            )}
                            <small>
                              <b>ESTIMATED ANNUAL LOAD</b>
                            </small>
                          </div>
                        </div>
                      </div>
                      <div className="col-6">
                        <div className="stat-card text-center">
                          <div className="icon-box-build-right mb-2">
                            <img src={summaryPathIconSrc} alt="icon" />
                          </div>
                          <h5
                            className="asst-h"
                            title={summaryAssessmentPathTitle}
                          >
                            {summaryAssessmentPathTitle}
                          </h5>
                          <div className="usage-wrapper">
                            <small>
                              <b>ASSESSMENT PATH</b>
                            </small>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <div className="summary-box">
                  <div
                    className={`live-header${
                      isLoadingLiveSummary ? " is-updating" : ""
                    }`}
                  >
                    <span className="dot"></span>
                    <span className="live-text">
                      {isLoadingLiveSummary
                        ? "Updating live summary…"
                        : "Live summary panel"}
                    </span>
                  </div>

                  <p className="summary-desc">
                    Solarvy updates your estimated energy and system size in
                    real time as you enter information. These values form the
                    basis for your solar, battery, and hybrid recommendations.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="container-fluid px-lg-4 pb-4">
          <SeoContentBlock
            sections={ASSESSMENT_SEO_SECTIONS}
            disclaimer={ASSESSMENT_DISCLAIMER}
            cta={{
              label: "Start Free Assessment",
              href: "#ass-field-propertyType",
            }}
          />
        </section>
      </div>
    </div>
  );
}

export default Assesement;
