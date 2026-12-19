import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ApiError, sendChatMessage, type ChatMode } from "../lib/api";
import {
  completeAssessmentDraft,
  getAssessmentDraft,
} from "../lib/assessmentApi";
import { formatIntegerWithCommas } from "../lib/assessmentConstants";
import { useSimulatedProgress } from "../lib/useSimulatedProgress";
import ChatLoadDetailsModal, {
  type LoadDetailsMethod,
} from "./ChatLoadDetailsModal";
import ChatResultSummary from "./ChatResultSummary";
import type { AssessmentResults } from "../types/assessment";
import { useOptionalAssessmentDraftBridge } from "../contexts/AssessmentDraftBridge";
import solarvyMark from "../assets/images/favicon.png";
import "../css/chatbot.css";

/** Legacy single-session key (shared by both modes); only cleared now. */
const LEGACY_CHAT_SESSION_KEY = "solarvy_chat_session_id";
const CHAT_SESSION_KEYS: Record<ChatMode, string> = {
  faq: "solarvy_chat_session_id_faq",
  assessment: "solarvy_chat_session_id_assessment",
};

const LOAD_FIELD_ACTIONS: Record<
  string,
  { method: LoadDetailsMethod; label: string }
> = {
  monthlyElectricityBill: { method: "bill", label: "Add bill details" },
  "appliance.rows": { method: "appliance", label: "Review appliances" },
  "custom.rows": { method: "custom", label: "Add custom equipment" },
};
const MAX_INPUT_LENGTH = 1000;

/** Known site paths → visitor-facing labels (never show the raw path). */
const CHAT_PATH_LABELS: Record<string, string> = {
  "/start-assessment": "Start assessment",
  "/how-it-works": "How it works",
  "/sample-results": "Sample results",
  "/who-its-for": "Who it's for",
  "/matched-installers": "Matched installers",
  "/expert-review": "Expert review",
  "/request-intro": "Request intro",
  "/contact": "Contact",
};

const CHAT_LABEL_TO_PATH: Record<string, string> = Object.fromEntries(
  Object.entries(CHAT_PATH_LABELS).map(([path, label]) => [
    label.toLowerCase(),
    path,
  ]),
);

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const CHAT_PATH_PATTERN = Object.keys(CHAT_PATH_LABELS)
  .sort((a, b) => b.length - a.length)
  .map(escapeRegExp)
  .join("|");

/** Multi-word labels only — avoids linking everyday words like "Contact". */
const CHAT_LABEL_PATTERN = Object.values(CHAT_PATH_LABELS)
  .filter((label) => label.includes(" "))
  .sort((a, b) => b.length - a.length)
  .map(escapeRegExp)
  .join("|");

/** Match markdown links, bolded/bare paths, or multi-word friendly labels. */
const CHAT_LINK_TOKEN_RE = new RegExp(
  `\\[([^\\]]+)\\]\\((${CHAT_PATH_PATTERN})(?:\\?[^\\s\\)]*)?\\)|` +
    `\\*\\*(${CHAT_PATH_PATTERN})(?:\\?[^\\s\\*]*)?\\*\\*|` +
    `(${CHAT_PATH_PATTERN})(?:\\?[^\\s\\*\\)\\].,;:!?]*)?|` +
    `\\*\\*(${CHAT_LABEL_PATTERN})\\*\\*|` +
    `(${CHAT_LABEL_PATTERN})`,
  "gi",
);

function stripMarkdownNoise(text: string): string {
  return text.replace(/\*\*/g, "");
}

function renderChatContent(
  content: string,
  onNavigate: () => void,
): ReactNode {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  CHAT_LINK_TOKEN_RE.lastIndex = 0;

  while ((match = CHAT_LINK_TOKEN_RE.exec(content)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(stripMarkdownNoise(content.slice(lastIndex, match.index)));
    }

    const mdLabel = match[1]?.trim();
    const pathname = (match[2] || match[3] || match[4] || "").toLowerCase();
    const namedLabel = match[5] || match[6];
    const queryMatch = match[0].match(/\?[^)\s*]*/);
    const linkTo = pathname
      ? pathname + (queryMatch ? queryMatch[0] : "")
      : (namedLabel && CHAT_LABEL_TO_PATH[namedLabel.toLowerCase()]) || "/";
    const label =
      (mdLabel && stripMarkdownNoise(mdLabel)) ||
      (namedLabel && stripMarkdownNoise(namedLabel)) ||
      CHAT_PATH_LABELS[pathname] ||
      "Open page";

    nodes.push(
      <Link
        key={`chat-link-${key++}`}
        to={linkTo}
        className="sv-chatbot-inline-link"
        onClick={onNavigate}
      >
        {label}
      </Link>,
    );

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    nodes.push(stripMarkdownNoise(content.slice(lastIndex)));
  }

  return nodes.length > 0 ? nodes : stripMarkdownNoise(content);
}

type ChatRole = "user" | "assistant";

type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  isError?: boolean;
  /** Set on the post-completion summary card message. */
  resultSummary?: {
    assessmentId: string;
    results: AssessmentResults | null;
  };
};

const FAQ_SUGGESTIONS = [
  "How does Solarvy work?",
  "What does the assessment cover?",
  "Who is Solarvy for?",
];

/** One independent conversation per chat mode. */
type ChatThread = {
  messages: ChatMessage[];
  sessionId: string | null;
  suggestedReplies: string[];
  missingFields: string[];
  readyToComplete: boolean;
  lastFailedMessage: string | null;
};

function createThread(sessionId: string | null = null): ChatThread {
  return {
    messages: [],
    sessionId,
    suggestedReplies: [],
    missingFields: [],
    readyToComplete: false,
    lastFailedMessage: null,
  };
}

function loadInitialThreads(): Record<ChatMode, ChatThread> {
  try {
    // Drop the old shared session so its mixed history never resurfaces.
    localStorage.removeItem(LEGACY_CHAT_SESSION_KEY);
  } catch {
    /* ignore */
  }
  return {
    faq: createThread(loadSessionId("faq")),
    assessment: createThread(loadSessionId("assessment")),
  };
}

function loadSessionId(mode: ChatMode): string | null {
  try {
    return localStorage.getItem(CHAT_SESSION_KEYS[mode]);
  } catch {
    return null;
  }
}

function saveSessionId(mode: ChatMode, id: string) {
  try {
    localStorage.setItem(CHAT_SESSION_KEYS[mode], id);
  } catch {
    /* ignore */
  }
}

function clearSessionId() {
  try {
    localStorage.removeItem(LEGACY_CHAT_SESSION_KEY);
    localStorage.removeItem(CHAT_SESSION_KEYS.faq);
    localStorage.removeItem(CHAT_SESSION_KEYS.assessment);
  } catch {
    /* ignore */
  }
}

function ChatIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M19 3H5a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h1.2v3.35a.85.85 0 0 0 1.35.69L12.1 17H19a3 3 0 0 0 3-3V6a3 3 0 0 0-3-3Z"
        fill="currentColor"
      />
    </svg>
  );
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M7 7l10 10M17 7 7 17"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 12h12M13 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function ChatbotWidget() {
  const location = useLocation();
  const navigate = useNavigate();
  const draftBridge = useOptionalAssessmentDraftBridge();
  const panelId = useId();
  const titleId = useId();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [threads, setThreads] = useState<Record<ChatMode, ChatThread>>(
    loadInitialThreads,
  );
  const [isSending, setIsSending] = useState(false);
  const [mode, setMode] = useState<ChatMode | null>(null);
  const [draftId, setDraftId] = useState<number | null>(
    () => draftBridge?.draftId ?? null,
  );
  const [fuelSpend, setFuelSpend] = useState("");
  const [loadModalMethod, setLoadModalMethod] =
    useState<LoadDetailsMethod | null>(null);
  const [isCompleting, setIsCompleting] = useState(false);
  const [roofArea, setRoofArea] = useState("");
  const completeProgress = useSimulatedProgress(isCompleting, 5000);

  // The visible conversation is always the active mode's own thread.
  const {
    messages,
    suggestedReplies,
    missingFields,
    readyToComplete,
    lastFailedMessage,
  } = threads[mode ?? "faq"];

  const updateThread = useCallback(
    (
      target: ChatMode,
      patch:
        | Partial<ChatThread>
        | ((thread: ChatThread) => Partial<ChatThread>),
    ) => {
      setThreads((prev) => ({
        ...prev,
        [target]: {
          ...prev[target],
          ...(typeof patch === "function" ? patch(prev[target]) : patch),
        },
      }));
    },
    [],
  );

  const isAdminRoute = location.pathname.startsWith("/admin");

  useEffect(() => {
    if (draftBridge?.draftId != null) {
      setDraftId(draftBridge.draftId);
    }
  }, [draftBridge?.draftId]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 180);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, isSending, open, suggestedReplies, readyToComplete]);

  useEffect(() => {
    if (!open || loadModalMethod) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, loadModalMethod]);

  const assessmentStarted = threads.assessment.messages.length > 0;

  const selectMode = useCallback(
    (next: ChatMode) => {
      setMode(next);
      // Each mode keeps its own thread; only seed the FAQ intro once.
      if (next === "faq") {
        // Only mention the saved draft once the assessment chat has been opened.
        const introContent = `Ask me anything about Solarvy, solar energy, or next steps.${
          assessmentStarted
            ? " Your assessment draft is still saved if you need it."
            : ""
        }`;
        updateThread("faq", (thread) =>
          thread.messages.length > 0
            ? {
                messages: thread.messages.map((message) =>
                  message.id.startsWith("sys-")
                    ? { ...message, content: introContent }
                    : message,
                ),
              }
            : {
                messages: [
                  {
                    id: `sys-${Date.now()}`,
                    role: "assistant",
                    content: introContent,
                  },
                ],
              },
        );
      }
    },
    [updateThread, assessmentStarted],
  );

  const sendMessage = useCallback(
    async (rawText: string, activeMode: ChatMode = mode || "faq") => {
      const text = rawText.trim();
      if (!text || isSending) return;

      if (text.length > MAX_INPUT_LENGTH) {
        updateThread(activeMode, (thread) => ({
          messages: [
            ...thread.messages,
            {
              id: `err-${Date.now()}`,
              role: "assistant",
              content: `Please keep your message under ${MAX_INPUT_LENGTH} characters.`,
              isError: true,
            },
          ],
        }));
        return;
      }

      if (!mode) setMode(activeMode);

      const userMessage: ChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        content: text,
      };

      const sessionId = threads[activeMode].sessionId;

      updateThread(activeMode, (thread) => ({
        messages: [...thread.messages, userMessage],
        lastFailedMessage: null,
      }));
      setInput("");
      setIsSending(true);

      try {
        const result = await sendChatMessage({
          sessionId: sessionId ?? undefined,
          message: text,
          mode: activeMode,
          draftId: draftId ?? draftBridge?.draftId ?? undefined,
        });

        if (result.sessionId && result.sessionId !== sessionId) {
          updateThread(activeMode, { sessionId: result.sessionId });
          saveSessionId(activeMode, result.sessionId);
        }

        if (result.mode === "assessment") {
          if (result.draftId != null) {
            setDraftId(result.draftId);
            draftBridge?.setDraft(
              result.draftId,
              result.formData ?? null,
              "chat",
            );
          }
          updateThread(activeMode, {
            missingFields: result.missingFields ?? [],
            suggestedReplies: result.suggestedReplies ?? [],
            readyToComplete: Boolean(result.readyToComplete),
          });
        } else {
          updateThread(activeMode, {
            suggestedReplies: [],
            readyToComplete: false,
          });
        }

        updateThread(activeMode, (thread) => ({
          messages: [
            ...thread.messages,
            {
              id: `a-${Date.now()}`,
              role: "assistant",
              content: result.reply,
            },
          ],
        }));
      } catch (error) {
        const message =
          error instanceof ApiError
            ? error.message
            : "Sorry — I couldn't reach Solarvy support right now. Please try again in a moment.";

        updateThread(activeMode, (thread) => ({
          lastFailedMessage: text,
          messages: [
            ...thread.messages,
            {
              id: `err-${Date.now()}`,
              role: "assistant",
              content: message,
              isError: true,
            },
          ],
        }));
      } finally {
        setIsSending(false);
      }
    },
    [isSending, threads, mode, draftId, draftBridge, updateThread],
  );

  const startAssessmentMode = useCallback(() => {
    setMode("assessment");
    // Returning to an existing assessment thread restores it as-is.
    if (threads.assessment.messages.length > 0) return;
    void sendMessage(
      "I'd like help completing my solar assessment.",
      "assessment",
    );
  }, [sendMessage, threads.assessment.messages.length]);

  const clearChat = useCallback(() => {
    setThreads({ faq: createThread(), assessment: createThread() });
    setMode(null);
    setInput("");
    clearSessionId();
  }, []);

  const handleComplete = useCallback(async () => {
    const id = draftId ?? draftBridge?.draftId;
    if (!id || isCompleting || completeProgress.visible) return;
    setIsCompleting(true);
    try {
      const draft = await getAssessmentDraft(id);
      const result = await completeAssessmentDraft(id, draft.formData);
      // Let the progress bar reach 100% before leaving the chat.
      setIsCompleting(false);
      await new Promise((resolve) => window.setTimeout(resolve, 700));
      // Swap the stale "tap See results" prompt for the results summary.
      updateThread("assessment", (thread) => {
        const messages = [...thread.messages];
        for (let i = messages.length - 1; i >= 0; i--) {
          if (messages[i].role !== "assistant") continue;
          if (/see results/i.test(messages[i].content)) messages.splice(i, 1);
          break;
        }
        messages.push({
          id: `result-${Date.now()}`,
          role: "assistant",
          content: "",
          resultSummary: {
            assessmentId: String(result.id),
            results: result.results ?? null,
          },
        });
        return { messages, readyToComplete: false };
      });
      setOpen(false);
      navigate(`/assessment-result?assessment=${result.id}`);
    } catch (error) {
      updateThread("assessment", (thread) => ({
        messages: [
          ...thread.messages,
          {
            id: `err-${Date.now()}`,
            role: "assistant",
            content:
              error instanceof ApiError
                ? error.message
                : "Unable to complete the assessment from chat. Open the form to finish, or try again.",
            isError: true,
          },
        ],
      }));
    } finally {
      setIsCompleting(false);
    }
  }, [
    draftId,
    draftBridge?.draftId,
    isCompleting,
    completeProgress.visible,
    navigate,
    updateThread,
  ]);

  const goToNextStep = useCallback(
    (path: string, assessmentId: string) => {
      setOpen(false);
      navigate(`${path}?assessment=${encodeURIComponent(assessmentId)}`, {
        state: { from: "assessment-result" },
      });
    },
    [navigate],
  );

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!mode) {
      selectMode("faq");
      void sendMessage(input, "faq");
      return;
    }
    void sendMessage(input, mode);
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSubmit(event);
    }
  };

  if (isAdminRoute) return null;

  // "See results" is shown once, as the progress button (readyToComplete).
  const visibleSuggestions = suggestedReplies.filter(
    (suggestion) =>
      !/^(see results|complete my assessment|complete assessment)$/i.test(
        suggestion.trim(),
      ),
  );

  const showWelcome = messages.length === 0 && !isSending && mode == null;
  return (
    <div className="sv-chatbot">
      <div
        ref={panelRef}
        id={panelId}
        className={`sv-chatbot-panel${open ? " is-open" : ""}`}
        role="dialog"
        aria-modal="false"
        aria-hidden={!open}
        inert={!open ? true : undefined}
        aria-labelledby={titleId}
      >
        <header className="sv-chatbot-header">
          <div className="sv-chatbot-avatar">
            <img
              src={solarvyMark}
              alt=""
              className="sv-chatbot-avatar-logo"
              width={22}
              height={22}
            />
          </div>
          <div className="sv-chatbot-header-text">
            <h2 id={titleId} className="sv-chatbot-title">
              SolarVy Assistant
            </h2>
          </div>
          {import.meta.env.DEV && (
            <button
              type="button"
              className="sv-chatbot-header-clear"
              aria-label="Clear chat"
              onClick={clearChat}
            >
              Clear
            </button>
          )}
          <button
            type="button"
            className="sv-chatbot-header-close"
            aria-label="Close chat"
            onClick={() => setOpen(false)}
          >
            <CloseIcon className="sv-chatbot-fab-icon" />
          </button>
        </header>

        {mode != null && (
          <div className="sv-chatbot-modebar" role="tablist" aria-label="Chat mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "faq"}
              className={`sv-chatbot-mode${mode === "faq" ? " is-active" : ""}`}
              disabled={isSending}
              onClick={() => selectMode("faq")}
            >
              Ask a question
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "assessment"}
              className={`sv-chatbot-mode${mode === "assessment" ? " is-active" : ""}`}
              disabled={isSending}
              onClick={() => {
                if (mode !== "assessment") startAssessmentMode();
              }}
            >
              Help with my assessment
            </button>
          </div>
        )}

        <div className="sv-chatbot-messages" ref={listRef} aria-live="polite">
          {showWelcome && (
            <div className="sv-chatbot-welcome">
              <strong>Hi, how can I help you today?</strong>
              <div className="sv-chatbot-suggestions">
                <button
                  type="button"
                  className="sv-chatbot-suggestion is-primary"
                  disabled={isSending}
                  onClick={() => startAssessmentMode()}
                >
                  Help with my assessment
                </button>
                <button
                  type="button"
                  className="sv-chatbot-suggestion is-primary"
                  disabled={isSending}
                  onClick={() => selectMode("faq")}
                >
                  Ask a question
                </button>
              </div>
            </div>
          )}

          {mode === "faq" && messages.length <= 1 && (
            <div className="sv-chatbot-suggestions sv-chatbot-suggestions-inline">
              {FAQ_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className="sv-chatbot-suggestion"
                  disabled={isSending}
                  onClick={() => void sendMessage(suggestion, "faq")}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          {messages.map((message) =>
            message.resultSummary ? (
              <ChatResultSummary
                key={message.id}
                results={message.resultSummary.results}
                onViewInstallers={() =>
                  goToNextStep(
                    "/matched-installers",
                    message.resultSummary!.assessmentId,
                  )
                }
                onGetFinanceHelp={() =>
                  goToNextStep(
                    "/explore-financing",
                    message.resultSummary!.assessmentId,
                  )
                }
              />
            ) : (
            <div
              key={message.id}
              className={`sv-chatbot-bubble-row is-${message.role}`}
            >
              <div
                className={`sv-chatbot-bubble${message.isError ? " is-error" : ""}`}
              >
                {renderChatContent(message.content, () => setOpen(false))}
              </div>
            </div>
            ),
          )}

          {isSending && (
            <div
              className="sv-chatbot-bubble-row is-assistant"
              aria-label="Assistant is typing"
            >
              <div className="sv-chatbot-typing">
                <span />
                <span />
                <span />
              </div>
            </div>
          )}

          {mode === "assessment" &&
            missingFields[0] === "city" &&
            suggestedReplies.length > 0 &&
            !isSending && (
              <select
                className="sv-chatbot-select"
                aria-label="Select state"
                value=""
                onChange={(event) => {
                  const value = event.target.value;
                  if (value) void sendMessage(value, "assessment");
                }}
              >
                <option value="">Select state</option>
                {suggestedReplies.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            )}

          {mode === "assessment" &&
            LOAD_FIELD_ACTIONS[missingFields[0]] &&
            draftId != null &&
            !isSending && (
              <div className="sv-chatbot-complete-row">
                <button
                  type="button"
                  className="sv-chatbot-complete"
                  onClick={() =>
                    setLoadModalMethod(LOAD_FIELD_ACTIONS[missingFields[0]].method)
                  }
                >
                  {LOAD_FIELD_ACTIONS[missingFields[0]].label}
                </button>
              </div>
            )}

          {mode === "assessment" &&
            missingFields[0] === "monthlyGeneratorFuelSpend" &&
            !isSending && (
              <form
                className="sv-chatbot-naira-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  const value = fuelSpend.trim();
                  if (!value) return;
                  setFuelSpend("");
                  void sendMessage(value, "assessment");
                }}
              >
                <div className="sv-chatbot-naira">
                  <span className="sv-chatbot-naira-prefix" aria-hidden>
                    ₦
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    className="sv-chatbot-naira-input"
                    placeholder="0"
                    aria-label="Monthly generator fuel spend in naira"
                    value={fuelSpend}
                    onChange={(event) =>
                      setFuelSpend(formatIntegerWithCommas(event.target.value))
                    }
                  />
                  <button
                    type="submit"
                    className="sv-chatbot-naira-submit"
                    disabled={!fuelSpend.trim()}
                    aria-label="Submit fuel spend"
                  >
                    Add
                  </button>
                </div>
              </form>
            )}

          {mode === "assessment" &&
            missingFields[0] === "roofArea" &&
            !isSending && (
              <form
                className="sv-chatbot-naira-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  const value = roofArea.trim();
                  if (!value) return;
                  setRoofArea("");
                  void sendMessage(value, "assessment");
                }}
              >
                <div className="sv-chatbot-naira">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="sv-chatbot-naira-input"
                    placeholder="1000"
                    aria-label="Roof area in square metres"
                    value={roofArea}
                    onChange={(event) =>
                      setRoofArea(
                        event.target.value.replace(/[^\d.]/g, "").slice(0, 8),
                      )
                    }
                  />
                  <span className="sv-chatbot-naira-suffix" aria-hidden>
                    m²
                  </span>
                  <button
                    type="submit"
                    className="sv-chatbot-naira-submit"
                    disabled={!roofArea.trim()}
                    aria-label="Submit roof area"
                  >
                    Add
                  </button>
                </div>
              </form>
            )}

          {mode === "assessment" &&
            missingFields[0] !== "city" &&
            visibleSuggestions.length > 0 &&
            !isSending && (
              <div className="sv-chatbot-suggestions sv-chatbot-suggestions-inline sv-chatbot-suggestions-assessment">
                {visibleSuggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    className="sv-chatbot-suggestion"
                    disabled={isSending}
                    onClick={() => void sendMessage(suggestion, "assessment")}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}

          {mode === "assessment" && readyToComplete && !isSending && (
            <div className="sv-chatbot-complete-row">
              <button
                type="button"
                className={`sv-chatbot-complete sv-progress-btn${completeProgress.visible ? " is-busy" : ""}`}
                disabled={completeProgress.visible}
                aria-busy={completeProgress.visible}
                onClick={() => void handleComplete()}
              >
                {completeProgress.visible && (
                  <span
                    className="sv-progress-fill"
                    style={{ width: `${completeProgress.pct}%` }}
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={completeProgress.pct}
                    aria-label="Preparing your results"
                  />
                )}
                <span className="sv-progress-label">
                  {completeProgress.visible
                    ? completeProgress.pct >= 100
                      ? "Done 100%"
                      : `Completing… ${completeProgress.pct}%`
                    : "See results"}
                </span>
              </button>
            </div>
          )}

          {lastFailedMessage && !isSending && (
            <div className="sv-chatbot-complete-row">
              <button
                type="button"
                className="sv-chatbot-suggestion"
                onClick={() =>
                  void sendMessage(lastFailedMessage, mode || "faq")
                }
              >
                Retry last message
              </button>
            </div>
          )}
        </div>

        <form className="sv-chatbot-composer" onSubmit={handleSubmit}>
          <div className="sv-chatbot-composer-bar">
            <textarea
              ref={inputRef}
              className="sv-chatbot-input"
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value.slice(0, MAX_INPUT_LENGTH))}
              onKeyDown={handleInputKeyDown}
              placeholder="Ask a question…"
              disabled={isSending}
              aria-label="Chat message"
              maxLength={MAX_INPUT_LENGTH}
            />
            <button
              type="submit"
              className="sv-chatbot-send"
              disabled={isSending || !input.trim()}
              aria-label="Send message"
            >
              <SendIcon />
            </button>
          </div>
        </form>
      </div>

      <button
        type="button"
        className={`sv-chatbot-fab${open ? " is-open" : ""}`}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Close SolarVy chat" : "Open SolarVy chat"}
        onClick={() => setOpen((value) => !value)}
      >
        <ChatIcon className="sv-chatbot-fab-icon sv-chatbot-fab-open" />
        <CloseIcon className="sv-chatbot-fab-icon sv-chatbot-fab-close" />
      </button>

      {loadModalMethod && draftId != null && (
        <ChatLoadDetailsModal
          draftId={draftId}
          method={loadModalMethod}
          onClose={() => setLoadModalMethod(null)}
          onSaved={(formData, summary) => {
            setLoadModalMethod(null);
            draftBridge?.setDraft(draftId, formData, "chat");
            void sendMessage(summary, "assessment");
          }}
        />
      )}
    </div>
  );
}
