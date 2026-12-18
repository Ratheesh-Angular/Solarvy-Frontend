import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { ApiError } from "../lib/api";
import {
  getAssessmentDraft,
  updateAssessmentDraft,
} from "../lib/assessmentApi";
import { applyAssessmentFormData } from "../lib/assessmentFormHelpers";
import {
  formatIntegerWithCommas,
  formatUsageFromSpend,
  parseFormattedNumber,
} from "../lib/assessmentConstants";
import { extractBillValues, getExcelCatalogs } from "../lib/excelApi";
import {
  DEFAULT_GRID_TARIFF,
  type AssessmentFormData,
  type LoadTableRow,
} from "../types/assessment";
import BillDetailsPanel from "./assessment/loadDetails/BillDetailsPanel";
import EquipmentTable from "./assessment/loadDetails/EquipmentTable";
import { useEquipmentTable } from "./assessment/loadDetails/useEquipmentTable";
import {
  catalogFromEquipment,
  CUSTOM_EXCEL_START,
  defaultRowFromCatalog,
  FALLBACK_EQUIPMENT_CATALOG,
  sumDailyKwh,
  visibleEquipmentRows,
  type ApplianceCatalogItem,
} from "./assessment/loadDetails/equipmentRows";

export type LoadDetailsMethod = "bill" | "appliance" | "custom";

type DraftFormData = AssessmentFormData & { chatAsked?: string[] };

const METHOD_COPY: Record<LoadDetailsMethod, { title: string; desc: string }> =
  {
    bill: {
      title: "Monthly Bill",
      desc: "Upload a bill and let AI fill your usage values, or enter them manually.",
    },
    appliance: {
      title: "Appliance Calculator",
      desc: "Add your typical appliances to estimate your daily energy use. This is the easiest way if you don't know your kWh.",
    },
    custom: {
      title: "Custom Equipment",
      desc: "Upload information to match custom equipment.",
    },
  };

const noop = () => {};

type Props = {
  draftId: number;
  method: LoadDetailsMethod;
  onClose: () => void;
  onSaved: (formData: AssessmentFormData, summary: string) => void;
};

/** Step 4 of the assessment form, opened from the chatbot. */
export default function ChatLoadDetailsModal({
  draftId,
  method,
  onClose,
  onSaved,
}: Props) {
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const [notice, setNotice] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [draftForm, setDraftForm] = useState<DraftFormData | null>(null);
  const [catalog, setCatalog] = useState<ApplianceCatalogItem[]>(
    FALLBACK_EQUIPMENT_CATALOG,
  );

  const [billFile, setBillFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState("No file chosen");
  const [billNotes, setBillNotes] = useState("");
  const [billAiApplied, setBillAiApplied] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [monthlyUsage, setMonthlyUsage] = useState("");
  const [usageUnit, setUsageUnit] = useState("kWh");
  const [monthlySpend, setMonthlySpend] = useState("");
  const [gridTariff, setGridTariff] = useState(DEFAULT_GRID_TARIFF);
  const [monthlyElectricityBill, setMonthlyElectricityBill] = useState("");
  const monthlyUsageTouchedRef = useRef(false);

  const [applianceRows, setApplianceRows] = useState<LoadTableRow[]>([]);
  const [customRows, setCustomRows] = useState<LoadTableRow[]>([]);

  const isCustom = method === "custom";
  const activeRows = isCustom ? customRows : applianceRows;
  const table = useEquipmentTable({
    rows: activeRows,
    setRows: isCustom ? setCustomRows : setApplianceRows,
    isCustom,
    catalog,
    onEdit: () => setError(undefined),
  });

  useEffect(() => {
    document.body.classList.add("sv-load-modal-open");
    return () => document.body.classList.remove("sv-load-modal-open");
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const [draft, catalogs] = await Promise.all([
          getAssessmentDraft(draftId),
          getExcelCatalogs().catch(() => null),
        ]);
        if (cancelled) return;
        const nextCatalog = catalogs?.equipmentCatalog?.length
          ? catalogFromEquipment(catalogs.equipmentCatalog)
          : FALLBACK_EQUIPMENT_CATALOG;
        setCatalog(nextCatalog);

        const formData = draft.formData as DraftFormData;
        setDraftForm(formData);
        let hydratedCustom: LoadTableRow[] = [];
        applyAssessmentFormData(formData, {
          setSelectedProperty: noop,
          setSelectedTemplate: noop,
          setSelectedPower: noop,
          setInputMethod: noop,
          setSelectedObjective: noop,
          setFormData: noop,
          setFileName,
          setBillNotes,
          setMonthlyUsage,
          setUsageUnit,
          setMonthlySpend,
          setGridTariff,
          setMonthlyElectricityBill,
          setApplianceRows,
          setCustomRows: (value) => {
            if (typeof value !== "function") hydratedCustom = value;
            setCustomRows(value);
          },
          setRoofArea: noop,
          setBackupDuration: noop,
          setGridUnavailableBand: noop,
          setMonthlyGeneratorFuelSpend: noop,
        });
        if (formData.bill?.monthlyUsage) monthlyUsageTouchedRef.current = true;
        if (!formData.bill?.fileName) setFileName("No file chosen");
        if (method === "custom" && !hydratedCustom.length) {
          setCustomRows([
            {
              ...defaultRowFromCatalog("ce", nextCatalog),
              excelRow: CUSTOM_EXCEL_START,
              source: "user" as const,
            },
          ]);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof ApiError
              ? err.message
              : "Could not load your assessment details. Please try again.",
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [draftId, method]);

  useEffect(() => {
    if (isLoading || isExtracting) return;
    if (monthlyUsageTouchedRef.current) return;
    const usage = formatUsageFromSpend(monthlySpend, gridTariff);
    if (usage) {
      setMonthlyUsage((prev) => (prev === usage ? prev : usage));
    }
  }, [monthlySpend, gridTariff, isLoading, isExtracting]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSaving) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isSaving, onClose]);

  const buildPayload = (): DraftFormData | null => {
    if (!draftForm) return null;
    return {
      ...draftForm,
      inputMethod: method,
      monthlyElectricityBill,
      bill: {
        ...draftForm.bill,
        fileName: fileName === "No file chosen" ? "" : fileName,
        notes: billNotes,
        monthlyUsage,
        usageUnit,
        monthlySpend,
        gridTariff,
      },
      appliance: { rows: applianceRows },
      custom: { rows: customRows },
    };
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setFileName("No file chosen");
      setBillFile(null);
      return;
    }
    setFileName(file.name);
    setBillFile(file);
    setBillAiApplied(false);
    setNotice(null);
  };

  const handleAnalyzeBill = async () => {
    if (!billFile) {
      setNotice({ tone: "error", text: "Choose a bill image or PDF first." });
      return;
    }
    setIsExtracting(true);
    setBillAiApplied(false);
    setNotice(null);
    try {
      const extracted = await extractBillValues(billFile, {
        formData: buildPayload() ?? undefined,
      });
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
        setError(undefined);
      }
      setNotice(
        extracted.lowConfidence || filled === 0
          ? {
              tone: "error",
              text: "We couldn't confidently extract all values. Please verify or enter manually.",
            }
          : {
              tone: "success",
              text: "Bill values extracted — review and edit if needed.",
            },
      );
    } catch (err) {
      setNotice({
        tone: "error",
        text:
          err instanceof ApiError
            ? err.message
            : "Could not read values from the bill automatically — please enter them below.",
      });
    } finally {
      setIsExtracting(false);
    }
  };

  const validate = (): string | undefined => {
    if (method === "bill") {
      const usageVal = parseFormattedNumber(monthlyUsage);
      const spendVal = parseFormattedNumber(monthlySpend);
      const hasUsage = Number.isFinite(usageVal) && usageVal > 0;
      const hasSpend = Number.isFinite(spendVal) && spendVal > 0;
      return hasUsage || hasSpend
        ? undefined
        : "Please enter your monthly electricity usage (kWh) or average monthly electricity spend (₦).";
    }
    const visible = visibleEquipmentRows(activeRows).length;
    if (visible === 0 || sumDailyKwh(activeRows) <= 0) {
      return method === "appliance"
        ? "Please add at least one appliance with usage greater than 0."
        : "Please add at least one equipment item with usage greater than 0.";
    }
    return undefined;
  };

  const buildSummary = (): string => {
    if (method === "bill") {
      if (parseFormattedNumber(monthlySpend) > 0) {
        return `Bill details saved: ₦${monthlySpend}/month`;
      }
      return `Bill details saved: ${monthlyUsage} ${usageUnit || "kWh"}/month`;
    }
    const count = visibleEquipmentRows(activeRows).length;
    const kwh = sumDailyKwh(activeRows).toFixed(2);
    const noun = method === "appliance" ? "Appliances" : "Custom equipment";
    return `${noun} saved: ${count} ${count === 1 ? "item" : "items"}, ${kwh} kWh/day`;
  };

  const handleSave = async () => {
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }
    const payload = buildPayload();
    if (!payload) return;
    const chatAsked = Array.isArray(payload.chatAsked) ? payload.chatAsked : [];
    const next: DraftFormData = {
      ...payload,
      chatAsked: chatAsked.includes("loadDetails")
        ? chatAsked
        : [...chatAsked, "loadDetails"],
    };
    setIsSaving(true);
    try {
      const updated = await updateAssessmentDraft(draftId, next);
      onSaved(updated.formData ?? next, buildSummary());
    } catch (err) {
      setNotice({
        tone: "error",
        text:
          err instanceof ApiError
            ? err.message
            : "Could not save your details. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const copy = METHOD_COPY[method];

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="sv-load-modal-overlay"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isSaving) onClose();
      }}
    >
      <div
        className="sv-load-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sv-load-modal-title"
      >
        <div className="sv-load-modal-header">
          <div>
            <h2 id="sv-load-modal-title" className="sv-load-modal-title">
              {copy.title}
            </h2>
            <p className="sv-load-modal-desc">{copy.desc}</p>
          </div>
          <button
            type="button"
            className="sv-load-modal-close"
            aria-label="Close"
            onClick={onClose}
            disabled={isSaving}
          >
            <X size={18} strokeWidth={2} aria-hidden />
          </button>
        </div>

        <div className="sv-load-modal-body">
          {notice && (
            <div
              className={`sv-load-modal-notice is-${notice.tone}`}
              role="status"
            >
              {notice.text}
            </div>
          )}

          {isLoading ? (
            <p className="sv-load-modal-status">Loading your details…</p>
          ) : loadError ? (
            <p className="sv-load-modal-status is-error">{loadError}</p>
          ) : method === "bill" ? (
            <BillDetailsPanel
              billFile={billFile}
              fileName={fileName}
              isExtracting={isExtracting}
              onFileChange={handleFileChange}
              onAnalyze={handleAnalyzeBill}
              billNotes={billNotes}
              onBillNotesChange={setBillNotes}
              billAiApplied={billAiApplied}
              monthlyUsage={monthlyUsage}
              onMonthlyUsageChange={(value) => {
                monthlyUsageTouchedRef.current = true;
                setMonthlyUsage(value);
                setError(undefined);
              }}
              usageUnit={usageUnit}
              onUsageUnitChange={setUsageUnit}
              monthlySpend={monthlySpend}
              onMonthlySpendChange={(value) => {
                const spend = formatIntegerWithCommas(value);
                setMonthlySpend(spend);
                setMonthlyElectricityBill(spend);
                setError(undefined);
              }}
              gridTariff={gridTariff}
              onGridTariffChange={setGridTariff}
              error={error}
              showStepBox={false}
            />
          ) : (
            <div className="p-4 shadow-sm rounded-4 ass-first">
              <EquipmentTable
                variant={method}
                catalog={catalog}
                selectedTemplate={draftForm?.template || ""}
                error={error}
                {...table}
              />
            </div>
          )}
        </div>

        <div className="sv-load-modal-footer">
          <button
            type="button"
            className="sv-load-modal-btn is-ghost"
            onClick={onClose}
            disabled={isSaving}
          >
            Cancel
          </button>
          <button
            type="button"
            className="sv-load-modal-btn is-primary"
            onClick={() => void handleSave()}
            disabled={isSaving || isLoading || Boolean(loadError) || isExtracting}
          >
            {isSaving ? "Saving…" : "Save & continue"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
