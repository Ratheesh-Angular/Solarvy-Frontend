import { useEffect, useMemo, useRef, useState } from "react";
import FeedbackToast from "../components/FeedbackToast";
import { useFeedbackToast } from "../hooks/useFeedbackToast";
import {
  adminCreateFaq,
  adminDeleteFaq,
  adminListFaqs,
  adminUpdateFaq,
  type FaqEntry,
} from "../lib/adminApi";

type FaqFormState = {
  question: string;
  answer: string;
  sortOrder: string;
  isActive: boolean;
};

type StatusFilter = "all" | "active" | "inactive";

const emptyForm = (): FaqFormState => ({
  question: "",
  answer: "",
  sortOrder: "0",
  isActive: true,
});

export default function AdminFaqs() {
  const { toast, showError, showSuccess, clearToast } = useFeedbackToast();
  const [faqs, setFaqs] = useState<FaqEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FaqFormState>(emptyForm);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());
  const editorRef = useRef<HTMLDivElement>(null);

  const loadFaqs = async () => {
    setIsLoading(true);
    try {
      const data = await adminListFaqs();
      setFaqs(data);
    } catch (error) {
      showError(
        error instanceof Error ? error.message : "Unable to load FAQs.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadFaqs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!editorOpen) return;
    editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [editorOpen, editingId]);

  const closeEditor = () => {
    setEditorOpen(false);
    setEditingId(null);
    setForm(emptyForm());
  };

  const startCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setEditorOpen(true);
  };

  const startEdit = (faq: FaqEntry) => {
    setEditingId(faq.id);
    setForm({
      question: faq.question,
      answer: faq.answer,
      sortOrder: String(faq.sortOrder),
      isActive: faq.isActive,
    });
    setEditorOpen(true);
  };

  const handleSave = async () => {
    const question = form.question.trim();
    const answer = form.answer.trim();
    const sortOrder = Number(form.sortOrder);

    if (!question || !answer) {
      showError("Question and answer are required.");
      return;
    }
    if (!Number.isFinite(sortOrder)) {
      showError("Sort order must be a number.");
      return;
    }

    setIsSaving(true);
    clearToast();
    try {
      if (editingId == null) {
        await adminCreateFaq({
          question,
          answer,
          sortOrder,
          isActive: form.isActive,
        });
        showSuccess("FAQ created.", "Saved");
      } else {
        await adminUpdateFaq(editingId, {
          question,
          answer,
          sortOrder,
          isActive: form.isActive,
        });
        showSuccess("FAQ updated.", "Saved");
      }
      closeEditor();
      await loadFaqs();
    } catch (error) {
      showError(
        error instanceof Error ? error.message : "Unable to save FAQ.",
        "Save failed",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (faq: FaqEntry) => {
    const ok = window.confirm(`Delete FAQ: “${faq.question}”?`);
    if (!ok) return;

    clearToast();
    try {
      await adminDeleteFaq(faq.id);
      if (editingId === faq.id) {
        closeEditor();
      }
      showSuccess("FAQ deleted.");
      await loadFaqs();
    } catch (error) {
      showError(
        error instanceof Error ? error.message : "Unable to delete FAQ.",
        "Delete failed",
      );
    }
  };

  const handleToggleActive = async (faq: FaqEntry) => {
    clearToast();
    try {
      await adminUpdateFaq(faq.id, { isActive: !faq.isActive });
      await loadFaqs();
    } catch (error) {
      showError(
        error instanceof Error ? error.message : "Unable to update FAQ.",
      );
    }
  };

  const toggleExpanded = (id: number) =>
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const activeCount = faqs.filter((f) => f.isActive).length;

  const visibleFaqs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return faqs.filter((faq) => {
      if (statusFilter === "active" && !faq.isActive) return false;
      if (statusFilter === "inactive" && faq.isActive) return false;
      if (!q) return true;
      return (
        faq.question.toLowerCase().includes(q) ||
        faq.answer.toLowerCase().includes(q)
      );
    });
  }, [faqs, search, statusFilter]);

  const isFiltering = search.trim() !== "" || statusFilter !== "all";

  return (
    <div className="admin-page-inner">
      <FeedbackToast toast={toast} onClose={clearToast} />

      <div className="admin-page-header">
        <h1 className="admin-page-title">Chatbot FAQs</h1>
        <p className="admin-page-subtitle">
          Questions and answers the chatbot can use when replying to visitors.
          Turn an entry off to hide it from the chatbot without deleting it.
        </p>
      </div>

      {editorOpen && (
        <div
          ref={editorRef}
          className="admin-panel admin-faqx-editor admin-faq-editor-card"
        >
          <div className="admin-faqx-editor-head">
            <h2 className="admin-faqx-editor-title">
              {editingId == null ? "New FAQ" : `Edit FAQ #${editingId}`}
            </h2>
            <button
              type="button"
              className="admin-btn admin-btn-ghost"
              disabled={isSaving}
              onClick={closeEditor}
            >
              Cancel
            </button>
          </div>

          <div className="admin-faq-form">
            <label className="admin-field">
              <span>Question</span>
              <input
                type="text"
                className="admin-input"
                placeholder="e.g. How much does a solar system cost?"
                value={form.question}
                autoFocus
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, question: e.target.value }))
                }
                disabled={isSaving}
              />
            </label>
            <label className="admin-field">
              <span>Answer</span>
              <textarea
                className="admin-prompt-textarea"
                rows={5}
                placeholder="Write the answer the chatbot should give."
                value={form.answer}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, answer: e.target.value }))
                }
                disabled={isSaving}
              />
            </label>
            <div className="admin-faq-form-row">
              <label className="admin-field admin-field-checkbox">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      isActive: e.target.checked,
                    }))
                  }
                  disabled={isSaving}
                />
                <span>Active (used by chatbot)</span>
              </label>
            </div>
          </div>

          <div className="admin-faqx-editor-foot">
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              disabled={isSaving}
              onClick={closeEditor}
            >
              Cancel
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              disabled={isSaving}
              onClick={handleSave}
            >
              {isSaving
                ? "Saving..."
                : editingId == null
                  ? "Create FAQ"
                  : "Update FAQ"}
            </button>
          </div>
        </div>
      )}

      <div className="admin-panel admin-faqx-panel">
        <div className="admin-faqx-toolbar">
          <input
            type="search"
            className="admin-input admin-faqx-search"
            placeholder="Search questions or answers"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search FAQs"
          />
          <div className="admin-faqx-filters" role="group" aria-label="Status">
            {(
              [
                ["all", `All (${faqs.length})`],
                ["active", `Active (${activeCount})`],
                ["inactive", `Inactive (${faqs.length - activeCount})`],
              ] as [StatusFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`admin-faqx-chip${statusFilter === key ? " is-active" : ""}`}
                onClick={() => setStatusFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="admin-faqx-toolbar-actions">
            <button
              type="button"
              className="admin-btn admin-btn-ghost"
              disabled={isLoading}
              onClick={loadFaqs}
            >
              Reload
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              onClick={startCreate}
            >
              + New FAQ
            </button>
          </div>
        </div>

        {isLoading ? (
          <p className="admin-muted">Loading FAQs...</p>
        ) : faqs.length === 0 ? (
          <div className="admin-faqx-empty">
            <p>No FAQs yet.</p>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              onClick={startCreate}
            >
              Add the first FAQ
            </button>
          </div>
        ) : visibleFaqs.length === 0 ? (
          <div className="admin-faqx-empty">
            <p>No FAQs match your search or filter.</p>
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
              }}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="admin-faqx-list">
            {visibleFaqs.map((faq) => {
              const expanded = expandedIds.has(faq.id);
              const isEditing = editorOpen && editingId === faq.id;
              return (
                <article
                  key={faq.id}
                  className={`admin-faqx-item${faq.isActive ? "" : " is-inactive"}${isEditing ? " is-editing" : ""}`}
                >
                  <button
                    type="button"
                    className="admin-faqx-switch"
                    role="switch"
                    aria-checked={faq.isActive}
                    aria-label={
                      faq.isActive
                        ? "Active. Click to deactivate"
                        : "Inactive. Click to activate"
                    }
                    title={
                      faq.isActive
                        ? "Active. Click to deactivate"
                        : "Inactive. Click to activate"
                    }
                    onClick={() => handleToggleActive(faq)}
                  >
                    <span className="admin-faqx-switch-knob" />
                  </button>

                  <div className="admin-faqx-body">
                    <button
                      type="button"
                      className="admin-faqx-question"
                      onClick={() => toggleExpanded(faq.id)}
                      aria-expanded={expanded}
                    >
                      {faq.question}
                    </button>
                    <p
                      className={`admin-faqx-answer${expanded ? " is-expanded" : ""}`}
                    >
                      {faq.answer}
                    </p>
                    <div className="admin-faqx-meta">
                      <span
                        className={`admin-faqx-status${faq.isActive ? " is-on" : ""}`}
                      >
                        {faq.isActive ? "Active" : "Inactive"}
                      </span>
                      <span>Order {faq.sortOrder}</span>
                    </div>
                  </div>

                  <div className="admin-faqx-actions">
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary"
                      onClick={() => startEdit(faq)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-danger"
                      onClick={() => handleDelete(faq)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!isLoading && faqs.length > 0 && (
          <div className="admin-faqx-foot">
            Showing {visibleFaqs.length} of {faqs.length}
            {isFiltering ? " (filtered)" : ""}
          </div>
        )}
      </div>
    </div>
  );
}
