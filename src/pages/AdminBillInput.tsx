import { useEffect, useState } from "react";
import FeedbackToast from "../components/FeedbackToast";
import { useFeedbackToast } from "../hooks/useFeedbackToast";
import {
  adminGetBillPrompt,
  adminSaveBillPrompt,
  type AiPromptSetting,
} from "../lib/adminApi";

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString();
}

export default function AdminBillInput() {
  const { toast, showError, showSuccess, clearToast } = useFeedbackToast();
  const [prompt, setPrompt] = useState("");
  const [meta, setMeta] = useState<AiPromptSetting | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const loadPrompt = async () => {
    setIsLoading(true);
    try {
      const data = await adminGetBillPrompt();
      setMeta(data);
      setPrompt(data.value);
    } catch (error) {
      showError(
        error instanceof Error ? error.message : "Unable to load AI prompt.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPrompt();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async () => {
    const value = prompt.trim();
    if (!value) {
      showError("Prompt cannot be empty.");
      return;
    }

    setIsSaving(true);
    clearToast();
    try {
      const saved = await adminSaveBillPrompt(value);
      setMeta(saved);
      setPrompt(saved.value);
      showSuccess(
        "Bill analyzer will use this prompt on the next Analyze Bill request.",
        "Prompt saved",
      );
    } catch (error) {
      showError(
        error instanceof Error ? error.message : "Unable to save prompt.",
        "Save failed",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="admin-page-inner">
      <FeedbackToast toast={toast} onClose={clearToast} />

      <div className="admin-page-header">
        <h1 className="admin-page-title">
          Bill Input Analyzer : AI training prompt
        </h1>
        <p className="admin-page-subtitle">
          This system prompt trains the OpenAI bill analyzer used on the
          assessment Monthly Bill upload. Changes apply to the next Analyze Bill
          request.
        </p>
      </div>

      <div className="admin-panel admin-prompt-card admin-prompt-card-solo">
        <div className="admin-prompt-card-head">
          <div>
            <h2 className="admin-prompt-card-title">Bill analyzer prompt</h2>
            <p className="admin-prompt-card-desc">
              System prompt used when a visitor uploads a monthly bill and
              clicks Analyze Bill.
            </p>
          </div>
          <div className="admin-prompt-status">
            {!isLoading && meta && (
              <span
                className={`admin-prompt-badge${prompt !== meta.value ? " is-dirty" : " is-saved"}`}
              >
                {prompt !== meta.value ? "Unsaved changes" : "Saved"}
              </span>
            )}
            <span className="admin-prompt-updated">
              Last updated: {formatDate(meta?.updatedAt ?? null)}
            </span>
          </div>
        </div>

        {isLoading ? (
          <p className="admin-muted">Loading prompt...</p>
        ) : (
          <textarea
            className="admin-prompt-textarea admin-chatbot-prompt-editor"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={22}
            spellCheck={false}
            disabled={isSaving}
            aria-label="Bill analyzer prompt"
          />
        )}

        <div className="admin-prompt-card-foot">
          <span className="admin-prompt-count">
            {prompt.length.toLocaleString()} characters ·{" "}
            {prompt ? prompt.split("\n").length : 0} lines
          </span>
          <div className="admin-panel-actions">
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              disabled={isLoading || isSaving}
              onClick={loadPrompt}
            >
              Reload
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              disabled={isLoading || isSaving}
              onClick={handleSave}
            >
              {isSaving ? "Saving..." : "Save prompt"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
