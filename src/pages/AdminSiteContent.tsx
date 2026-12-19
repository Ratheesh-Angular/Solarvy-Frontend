import { useEffect, useMemo, useState, type FormEvent } from "react";
import FeedbackToast from "../components/FeedbackToast";
import { useFeedbackToast } from "../hooks/useFeedbackToast";
import {
  adminListSiteContent,
  adminResetSiteContent,
  adminUpdateSiteContent,
  type SiteContentOverride,
} from "../lib/adminApi";
import {
  SITE_CONTENT_PAGES,
  type SiteContentField,
} from "../content/siteContentDefaults";

const PUBLIC_PATHS: Record<string, string> = {
  home: "/",
  assessment: "/start-assessment",
  result: "/assessment-result",
};

type RestoreTarget = { keys?: string[]; label: string };

function isMultiline(field: SiteContentField) {
  return (
    field.tag === "p" || field.default.includes("\n") || field.default.length > 70
  );
}

function formatDate(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString();
}

export default function AdminSiteContent({ page }: { page: string }) {
  const def = SITE_CONTENT_PAGES[page];
  const fields = useMemo(() => def?.fields ?? [], [def]);
  const { toast, showError, showSuccess, clearToast } = useFeedbackToast();

  const [overrides, setOverrides] = useState<
    Record<string, SiteContentOverride>
  >({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const [restoreTarget, setRestoreTarget] = useState<RestoreTarget | null>(
    null,
  );
  const [credentials, setCredentials] = useState({ username: "", password: "" });
  const [restoreError, setRestoreError] = useState("");
  const [isRestoring, setIsRestoring] = useState(false);

  const currentText = (field: SiteContentField) =>
    overrides[field.key]?.value ?? field.default;

  const applyOverrides = (rows: SiteContentOverride[]) => {
    const map: Record<string, SiteContentOverride> = {};
    for (const row of rows) map[row.key] = row;
    setOverrides(map);
    const nextDrafts: Record<string, string> = {};
    for (const field of fields) {
      nextDrafts[field.key] = map[field.key]?.value ?? field.default;
    }
    setDrafts(nextDrafts);
  };

  const load = async () => {
    setIsLoading(true);
    try {
      applyOverrides(await adminListSiteContent(page));
    } catch (error) {
      showError(
        error instanceof Error ? error.message : "Unable to load page text.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  useEffect(() => {
    if (!restoreTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isRestoring) setRestoreTarget(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [restoreTarget, isRestoring]);

  const sections = useMemo(() => {
    const groups: { name: string; fields: SiteContentField[] }[] = [];
    for (const field of fields) {
      let group = groups.find((g) => g.name === field.section);
      if (!group) {
        group = { name: field.section, fields: [] };
        groups.push(group);
      }
      group.fields.push(field);
    }
    return groups;
  }, [fields]);

  const modifiedKeys = fields
    .filter((field) => overrides[field.key])
    .map((field) => field.key);

  const handleUpdate = async (event: FormEvent, field: SiteContentField) => {
    event.preventDefault();
    const value = (drafts[field.key] ?? "").trim();
    if (!value || value === currentText(field)) return;

    setSavingKey(field.key);
    try {
      const row = await adminUpdateSiteContent(page, field.key, value);
      setOverrides((prev) => ({ ...prev, [field.key]: row }));
      setDrafts((prev) => ({ ...prev, [field.key]: row.value }));
      showSuccess(`${field.section} - ${field.label} updated.`, "Text updated");
    } catch (error) {
      showError(error instanceof Error ? error.message : "Unable to update text.");
    } finally {
      setSavingKey(null);
    }
  };

  const openRestore = (target: RestoreTarget) => {
    setCredentials({ username: "", password: "" });
    setRestoreError("");
    setRestoreTarget(target);
  };

  const handleRestore = async (event: FormEvent) => {
    event.preventDefault();
    if (!restoreTarget) return;
    if (!credentials.username.trim() || !credentials.password) {
      setRestoreError("Enter your username and password.");
      return;
    }

    setIsRestoring(true);
    setRestoreError("");
    try {
      await adminResetSiteContent(page, credentials, restoreTarget.keys);
      applyOverrides(await adminListSiteContent(page));
      setRestoreTarget(null);
      showSuccess("Original text restored.", "Restored");
    } catch (error) {
      setRestoreError(
        error instanceof Error ? error.message : "Unable to restore text.",
      );
    } finally {
      setIsRestoring(false);
      setCredentials((prev) => ({ ...prev, password: "" }));
    }
  };

  if (!def) {
    return (
      <div className="admin-page-inner">
        <p className="admin-muted">Unknown page.</p>
      </div>
    );
  }

  return (
    <div className="admin-page-inner admin-sc">
      <FeedbackToast toast={toast} onClose={clearToast} />

      <div className="admin-sc-header">
        <div className="admin-page-header">
          <h1 className="admin-page-title">{def.title}</h1>
          <p className="admin-page-subtitle">
            Edit the text shown on the public page. Layout, forms and
            functionality are not affected.
          </p>
        </div>
        <div className="admin-sc-header-actions">
          <span className="admin-sc-count">
            {modifiedKeys.length} of {fields.length} modified
          </span>
          {PUBLIC_PATHS[page] && (
            <a
              className="admin-btn admin-btn-ghost admin-sc-btn"
              href={PUBLIC_PATHS[page]}
              target="_blank"
              rel="noopener noreferrer"
            >
              View page
            </a>
          )}
          <button
            type="button"
            className="admin-btn admin-btn-secondary admin-sc-btn"
            disabled={modifiedKeys.length === 0}
            onClick={() =>
              openRestore({ label: `all ${modifiedKeys.length} modified texts` })
            }
          >
            Restore all original text
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="admin-panel admin-sc-panel">
          <p className="admin-muted admin-sc-empty">Loading page text...</p>
        </div>
      ) : (
        sections.map((section) => (
          <section key={section.name} className="admin-panel admin-sc-panel">
            <h2 className="admin-sc-section-title">{section.name}</h2>

            <div className="admin-sc-head-row" aria-hidden="true">
              <span>Element</span>
              <span>Current text</span>
              <span>New text</span>
              <span />
            </div>

            {section.fields.map((field) => {
              const override = overrides[field.key];
              const current = currentText(field);
              const draft = drafts[field.key] ?? current;
              const trimmed = draft.trim();
              const canUpdate =
                trimmed.length > 0 &&
                trimmed !== current &&
                savingKey !== field.key;
              const inputId = `sc-${field.key}`;

              return (
                <form
                  key={field.key}
                  className={`admin-sc-row${override ? " is-modified" : ""}`}
                  onSubmit={(e) => handleUpdate(e, field)}
                >
                  <div className="admin-sc-meta">
                    <span className={`admin-sc-tag admin-sc-tag-${field.tag}`}>
                      {field.tag}
                    </span>
                    <label className="admin-sc-label" htmlFor={inputId}>
                      {field.label}
                    </label>
                    {override && (
                      <span className="admin-sc-badge">Modified</span>
                    )}
                  </div>

                  <div className="admin-sc-current">
                    <p className="admin-sc-current-text">{current}</p>
                    {override && (
                      <div className="admin-sc-original">
                        <span className="admin-sc-original-label">
                          Original:
                        </span>{" "}
                        <span className="admin-sc-original-text">
                          {field.default}
                        </span>
                        <div className="admin-sc-original-foot">
                          {formatDate(override.updatedAt) && (
                            <span>
                              Updated {formatDate(override.updatedAt)}
                              {override.updatedBy
                                ? ` by ${override.updatedBy}`
                                : ""}
                            </span>
                          )}
                          <button
                            type="button"
                            className="admin-sc-link"
                            onClick={() =>
                              openRestore({
                                keys: [field.key],
                                label: `"${field.section} - ${field.label}"`,
                              })
                            }
                          >
                            Restore
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="admin-sc-input-wrap">
                    {isMultiline(field) ? (
                      <textarea
                        id={inputId}
                        className="admin-input admin-sc-input admin-sc-textarea"
                        value={draft}
                        rows={field.default.length > 120 ? 3 : 2}
                        maxLength={2000}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                      />
                    ) : (
                      <input
                        id={inputId}
                        className="admin-input admin-sc-input"
                        type="text"
                        value={draft}
                        maxLength={2000}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                      />
                    )}
                    {field.default.includes("\n") && (
                      <span className="admin-sc-hint">
                        Each new line shows as a line break.
                      </span>
                    )}
                  </div>

                  <div className="admin-sc-actions">
                    <button
                      type="submit"
                      className="admin-btn admin-btn-primary admin-sc-btn"
                      disabled={!canUpdate}
                    >
                      {savingKey === field.key ? "Saving..." : "Update"}
                    </button>
                  </div>
                </form>
              );
            })}
          </section>
        ))
      )}

      {restoreTarget && (
        <div
          className="admin-sc-overlay"
          role="presentation"
          onClick={() => !isRestoring && setRestoreTarget(null)}
        >
          <form
            className="admin-panel admin-sc-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-sc-dialog-title"
            onClick={(event) => event.stopPropagation()}
            onSubmit={handleRestore}
          >
            <h2 id="admin-sc-dialog-title" className="admin-sc-dialog-title">
              Restore original text
            </h2>
            <p className="admin-sc-dialog-text">
              This will restore {restoreTarget.label} to the original wording.
              Confirm with your admin username and password.
            </p>

            <label className="admin-sc-dialog-label" htmlFor="admin-sc-user">
              Username or email
            </label>
            <input
              id="admin-sc-user"
              className="admin-input admin-sc-input"
              type="text"
              autoComplete="username"
              autoFocus
              value={credentials.username}
              onChange={(e) =>
                setCredentials((prev) => ({ ...prev, username: e.target.value }))
              }
            />

            <label className="admin-sc-dialog-label" htmlFor="admin-sc-pass">
              Password
            </label>
            <input
              id="admin-sc-pass"
              className="admin-input admin-sc-input"
              type="password"
              autoComplete="current-password"
              value={credentials.password}
              onChange={(e) =>
                setCredentials((prev) => ({ ...prev, password: e.target.value }))
              }
            />

            {restoreError && (
              <p className="admin-sc-dialog-error" role="alert">
                {restoreError}
              </p>
            )}

            <div className="admin-sc-dialog-actions">
              <button
                type="button"
                className="admin-btn admin-btn-secondary admin-sc-btn"
                disabled={isRestoring}
                onClick={() => setRestoreTarget(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="admin-btn admin-btn-danger admin-sc-btn"
                disabled={isRestoring}
              >
                {isRestoring ? "Restoring..." : "Restore"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
