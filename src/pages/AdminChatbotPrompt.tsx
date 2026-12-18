import { useEffect, useState } from "react";
import FeedbackToast from "../components/FeedbackToast";
import { useFeedbackToast } from "../hooks/useFeedbackToast";
import {
  adminGetChatbotAssessmentPrompt,
  adminGetChatbotPrompt,
  adminSaveChatbotAssessmentPrompt,
  adminSaveChatbotPrompt,
  type AiPromptSetting,
} from "../lib/adminApi";

type PromptTab = "faq" | "assessment";

const TAB_INFO: Record<
  PromptTab,
  { label: string; title: string; description: string; saveLabel: string }
> = {
  faq: {
    label: "Ask a question (FAQ)",
    title: "FAQ chat prompt",
    description:
      "Used when a visitor asks general questions. Active FAQ entries are added to this prompt automatically.",
    saveLabel: "Save FAQ prompt",
  },
  assessment: {
    label: "Help with my assessment",
    title: "Assessment guidance prompt",
    description:
      "Used when the chatbot guides a visitor through their solar assessment. FAQ entries are not added here.",
    saveLabel: "Save assessment prompt",
  },
};

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString();
}

export default function AdminChatbotPrompt() {
  const { toast, showError, showSuccess, clearToast } = useFeedbackToast();
  const [activeTab, setActiveTab] = useState<PromptTab>("faq");
  const [faqPrompt, setFaqPrompt] = useState("");
  const [faqMeta, setFaqMeta] = useState<AiPromptSetting | null>(null);
  const [assessmentPrompt, setAssessmentPrompt] = useState("");
  const [assessmentMeta, setAssessmentMeta] = useState<AiPromptSetting | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [savingFaq, setSavingFaq] = useState(false);
  const [savingAssessment, setSavingAssessment] = useState(false);

  const loadPrompts = async () => {
    setIsLoading(true);
    try {
      const [faq, assessment] = await Promise.all([
        adminGetChatbotPrompt(),
        adminGetChatbotAssessmentPrompt(),
      ]);
      setFaqMeta(faq);
      setFaqPrompt(faq.value);
      setAssessmentMeta(assessment);
      setAssessmentPrompt(assessment.value);
    } catch (error) {
      showError(
        error instanceof Error ? error.message : "Unable to load AI prompts.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPrompts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveFaq = async () => {
    const value = faqPrompt.trim();
    if (!value) {
      showError("FAQ prompt cannot be empty.");
      return;
    }
    setSavingFaq(true);
    clearToast();
    try {
      const saved = await adminSaveChatbotPrompt(value);
      setFaqMeta(saved);
      setFaqPrompt(saved.value);
      showSuccess(
        "FAQ / Ask-a-question mode will use this prompt on the next visitor message.",
        "FAQ prompt saved",
      );
    } catch (error) {
      showError(
        error instanceof Error ? error.message : "Unable to save FAQ prompt.",
        "Save failed",
      );
    } finally {
      setSavingFaq(false);
    }
  };

  const handleSaveAssessment = async () => {
    const value = assessmentPrompt.trim();
    if (!value) {
      showError("Assessment prompt cannot be empty.");
      return;
    }
    setSavingAssessment(true);
    clearToast();
    try {
      const saved = await adminSaveChatbotAssessmentPrompt(value);
      setAssessmentMeta(saved);
      setAssessmentPrompt(saved.value);
      showSuccess(
        "Assessment mode will use this prompt on the next guided turn.",
        "Assessment prompt saved",
      );
    } catch (error) {
      showError(
        error instanceof Error
          ? error.message
          : "Unable to save assessment prompt.",
        "Save failed",
      );
    } finally {
      setSavingAssessment(false);
    }
  };

  const faqDirty = faqMeta !== null && faqPrompt !== faqMeta.value;
  const assessmentDirty =
    assessmentMeta !== null && assessmentPrompt !== assessmentMeta.value;

  const isFaq = activeTab === "faq";
  const info = TAB_INFO[activeTab];
  const value = isFaq ? faqPrompt : assessmentPrompt;
  const meta = isFaq ? faqMeta : assessmentMeta;
  const dirty = isFaq ? faqDirty : assessmentDirty;
  const saving = isFaq ? savingFaq : savingAssessment;
  const lineCount = value ? value.split("\n").length : 0;

  const setValue = (next: string) =>
    isFaq ? setFaqPrompt(next) : setAssessmentPrompt(next);
  const handleSave = isFaq ? handleSaveFaq : handleSaveAssessment;
  const handleRevert = () => setValue(meta?.value ?? "");

  return (
    <div className="admin-page-inner">
      <FeedbackToast toast={toast} onClose={clearToast} />

      <div className="admin-page-header">
        <h1 className="admin-page-title">Chatbot prompts</h1>
        <p className="admin-page-subtitle">
          Edit the instructions the chatbot follows in each mode. Changes apply
          to the next visitor message after saving.
        </p>
      </div>

      <div className="admin-prompt-tabs" role="tablist">
        {(Object.keys(TAB_INFO) as PromptTab[]).map((tab) => {
          const tabDirty = tab === "faq" ? faqDirty : assessmentDirty;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              className={`admin-prompt-tab${activeTab === tab ? " is-active" : ""}`}
              onClick={() => setActiveTab(tab)}
            >
              {TAB_INFO[tab].label}
              {tabDirty && (
                <span
                  className="admin-prompt-dirty-dot"
                  title="Unsaved changes"
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="admin-panel admin-prompt-card">
        <div className="admin-prompt-card-head">
          <div>
            <h2 className="admin-prompt-card-title">{info.title}</h2>
            <p className="admin-prompt-card-desc">{info.description}</p>
          </div>
          <div className="admin-prompt-status">
            <span
              className={`admin-prompt-badge${dirty ? " is-dirty" : " is-saved"}`}
            >
              {dirty ? "Unsaved changes" : "Saved"}
            </span>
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
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
                e.preventDefault();
                if (dirty && !saving) void handleSave();
              }
            }}
            spellCheck={false}
            disabled={saving}
            aria-label={info.title}
          />
        )}

        <div className="admin-prompt-card-foot">
          <span className="admin-prompt-count">
            {value.length.toLocaleString()} characters · {lineCount} lines
            <span className="admin-prompt-hint"> · Ctrl+S to save</span>
          </span>
          <div className="admin-panel-actions">
            <button
              type="button"
              className="admin-btn admin-btn-ghost"
              disabled={isLoading || saving}
              onClick={loadPrompts}
              title="Reload both prompts from the server"
            >
              Reload
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              disabled={isLoading || saving || !dirty}
              onClick={handleRevert}
            >
              Discard changes
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              disabled={isLoading || saving || !dirty}
              onClick={handleSave}
            >
              {saving ? "Saving..." : info.saveLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
