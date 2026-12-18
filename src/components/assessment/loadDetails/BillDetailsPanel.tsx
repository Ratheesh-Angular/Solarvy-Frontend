import type { ChangeEvent } from "react";
import { Receipt, Sparkles, Upload } from "lucide-react";
import { useSimulatedProgress } from "../../../lib/useSimulatedProgress";

export type BillDetailsPanelProps = {
  billFile: File | null;
  fileName: string;
  isExtracting: boolean;
  onFileChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onAnalyze: () => void;
  billNotes: string;
  onBillNotesChange: (value: string) => void;
  billAiApplied: boolean;
  monthlyUsage: string;
  onMonthlyUsageChange: (value: string) => void;
  usageUnit: string;
  onUsageUnitChange: (value: string) => void;
  monthlySpend: string;
  onMonthlySpendChange: (value: string) => void;
  gridTariff: string;
  onGridTariffChange: (value: string) => void;
  error?: string;
  showStepBox?: boolean;
  texts?: Partial<BillDetailsPanelTexts>;
};

export type BillDetailsPanelTexts = {
  title: string;
  badge: string;
  description: string;
  helper: string;
};

const DEFAULT_TEXTS: BillDetailsPanelTexts = {
  title: "AI bill assist",
  badge: "AI",
  description:
    "Upload a bill image or PDF. AI reads it and pre-fills your monthly usage, spend, and tariff below.",
  helper: "AI extracts monthly usage, spend, and tariff",
};

/** Step 4 Monthly Bill: AI bill assist + Bill information (shared by form and chat). */
export default function BillDetailsPanel({
  billFile,
  fileName,
  isExtracting,
  onFileChange,
  onAnalyze,
  billNotes,
  onBillNotesChange,
  billAiApplied,
  monthlyUsage,
  onMonthlyUsageChange,
  usageUnit,
  onUsageUnitChange,
  monthlySpend,
  onMonthlySpendChange,
  gridTariff,
  onGridTariffChange,
  error,
  showStepBox = true,
  texts,
}: BillDetailsPanelProps) {
  const progress = useSimulatedProgress(isExtracting, 9000);
  const copy = { ...DEFAULT_TEXTS, ...texts };
  return (
    <div className="monthbill-section-tab-1">
      <div className="p-4 shadow-sm rounded-4 ass-first mt-3 bill-ai-panel">
        <div className="d-flex align-items-start mb-3">
          <div className="bill-ai-icon-wrap me-3" aria-hidden>
            <Sparkles size={18} strokeWidth={2} />
          </div>
          <div className="flex-grow-1">
            <div className="d-flex align-items-center flex-wrap gap-2 mb-1">
              <h5 className="fw-bold mb-0 heading-ass">{copy.title}</h5>
              <span className="bill-ai-badge">{copy.badge}</span>
            </div>
            <p className="text-muted small mb-0 para-ass">{copy.description}</p>
          </div>
        </div>

        <div className="row g-3 align-items-stretch">
          <div className="col-md-6 d-flex">
            <div className="bill-ai-upload-col w-100">
              <label className="form-label ass-field-label ass-field-label--section mb-2">
                Upload bill
              </label>
              <label
                className={`bill-ai-upload${billFile ? " has-file" : ""}${isExtracting ? " is-busy" : ""}`}
              >
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={onFileChange}
                  disabled={isExtracting}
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
                    {billFile ? "Bill ready to analyze" : "Choose PDF or image"}
                  </span>
                  <span className="bill-ai-upload-name">{fileName}</span>
                </span>
              </label>

              <button
                type="button"
                className={`bill-ai-analyze-btn sv-progress-btn${progress.visible ? " is-busy" : ""}`}
                disabled={!billFile || progress.visible}
                onClick={onAnalyze}
                aria-busy={progress.visible}
              >
                {progress.visible && (
                  <span
                    className="sv-progress-fill"
                    style={{ width: `${progress.pct}%` }}
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress.pct}
                    aria-label="Analyzing bill"
                  />
                )}
                <span className="sv-progress-label">
                  <Sparkles size={16} strokeWidth={2} aria-hidden />
                  <span>
                    {progress.visible
                      ? progress.pct >= 100
                        ? "Done 100%"
                        : `Analyzing… ${progress.pct}%`
                      : "Analyze with AI"}
                  </span>
                </span>
              </button>
              <p className="bill-ai-helper mb-0">{copy.helper}</p>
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
                onChange={(e) => onBillNotesChange(e.target.value)}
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
          {showStepBox && (
            <div
              className="step-box me-3"
              style={{ position: "relative", top: "0px" }}
            >
              4
            </div>
          )}
          <div>
            <h5 className="fw-bold mb-1 heading-ass">Bill information</h5>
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
              AI filled usage, spend, and tariff from your bill. Double-check
              before calculating.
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
                  error ? " is-invalid" : ""
                }`}
                placeholder=""
                value={monthlyUsage}
                aria-invalid={Boolean(error)}
                onChange={(e) => onMonthlyUsageChange(e.target.value)}
              />
            </div>

            <div className="col-md-6">
              <label className="form-label ass-field-label">UNIT</label>
              <select
                className="form-select ass-field-control"
                value={usageUnit}
                onChange={(e) => onUsageUnitChange(e.target.value)}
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
                  error ? " is-invalid" : ""
                }`}
                placeholder=""
                value={monthlySpend}
                aria-invalid={Boolean(error)}
                onChange={(e) => onMonthlySpendChange(e.target.value)}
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
                onChange={(e) => onGridTariffChange(e.target.value)}
              />
            </div>
          </div>
        </div>
        {error && (
          <p className="ass-field-error mt-3 mb-0" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
