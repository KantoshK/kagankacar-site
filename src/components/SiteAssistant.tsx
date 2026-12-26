"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  MessageSquare,
  RotateCcw,
  SendHorizontal,
  X,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import {
  resolveLocalAssistantQuery,
  type AssistantAction,
} from "@/lib/localAssistant";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  actions?: AssistantAction[];
};

type PendingRedirect = {
  action: AssistantAction;
  secondsLeft: number;
};

const AUTO_OPEN_STORAGE_KEY = "site_assistant_auto_open";

function applyThemeCommand(target: "dark" | "light" | "toggle") {
  const root = document.documentElement;
  let nextDark: boolean;
  if (target === "dark") {
    root.classList.add("dark");
    nextDark = true;
  } else if (target === "light") {
    root.classList.remove("dark");
    nextDark = false;
  } else {
    nextDark = root.classList.toggle("dark");
  }
  try {
    localStorage.setItem("theme", nextDark ? "dark" : "light");
  } catch {}
}

/** Safely renders simple **bold** spans without dangerouslySetInnerHTML */
function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-medium text-fg">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export default function SiteAssistant() {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, setLocale, t } = useLanguage();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [autoOpen, setAutoOpen] = useState(true);
  const [pendingRedirect, setPendingRedirect] = useState<PendingRedirect | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearRedirectTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setPendingRedirect(null);
  }, []);

  // Load persisted auto-open preference
  useEffect(() => {
    try {
      const saved = localStorage.getItem(AUTO_OPEN_STORAGE_KEY);
      if (saved === "false") setAutoOpen(false);
      else if (saved === "true") setAutoOpen(true);
    } catch {}
  }, []);

  // Cleanup redirect timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Cmd/Ctrl+K shortcut & Escape to close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        if (pathname === "/admin" || pathname.startsWith("/admin/")) return;
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape" && open) {
        clearRedirectTimer();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, pathname, clearRedirectTimer]);

  // Focus input when opened
  useEffect(() => {
    if (open) {
      const id = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(id);
    }
  }, [open]);

  // Scroll to bottom when messages or pending redirect change
  useEffect(() => {
    if (!open || !scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, pendingRedirect, open]);

  const executeAction = useCallback(
    (action: AssistantAction) => {
      clearRedirectTimer();

      if (action.kind === "theme" && action.themeTarget) {
        applyThemeCommand(action.themeTarget);
        return;
      }

      if (action.kind === "locale" && action.localeTarget) {
        setLocale(action.localeTarget);
        return;
      }

      if (!action.href) return;

      if (action.external) {
        window.open(action.href, "_blank", "noopener,noreferrer");
        return;
      }

      if (action.href.startsWith("mailto:")) {
        window.location.href = action.href;
        return;
      }

      const targetPath = action.href.split("?")[0].split("#")[0];
      if (action.toolSlug && action.toolTab && pathname === targetPath) {
        window.dispatchEvent(
          new CustomEvent("site:set-tool-tab", {
            detail: { slug: action.toolSlug, tab: action.toolTab },
          })
        );
        router.replace(action.href);
      } else {
        router.push(action.href);
      }

      setOpen(false);
    },
    [clearRedirectTimer, pathname, router, setLocale]
  );

  const scheduleAutoRedirect = useCallback(
    (action: AssistantAction) => {
      clearRedirectTimer();
      setPendingRedirect({ action, secondsLeft: 2 });

      let remaining = 2;
      timerRef.current = setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
          }
          setPendingRedirect(null);
          executeAction(action);
        } else {
          setPendingRedirect({ action, secondsLeft: remaining });
        }
      }, 1000);
    },
    [clearRedirectTimer, executeAction]
  );

  const handleToggleAutoOpen = () => {
    setAutoOpen((prev) => {
      const next = !prev;
      if (!next) clearRedirectTimer();
      try {
        localStorage.setItem(AUTO_OPEN_STORAGE_KEY, String(next));
      } catch {}
      return next;
    });
  };

  const submitQuery = useCallback(
    (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed) return;

      clearRedirectTimer();

      const reply = resolveLocalAssistantQuery(trimmed, locale, pathname);
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: "user",
        text: trimmed,
      };
      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: "assistant",
        text: reply.text,
        actions: reply.actions,
      };

      setMessages((prev) => [...prev.slice(-18), userMsg, assistantMsg]);
      setInput("");

      if (reply.autoAction) {
        if (reply.autoAction.kind === "theme" || reply.autoAction.kind === "locale") {
          executeAction(reply.autoAction);
        } else if (autoOpen) {
          scheduleAutoRedirect(reply.autoAction);
        }
      }
    },
    [autoOpen, clearRedirectTimer, executeAction, locale, pathname, scheduleAutoRedirect]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitQuery(input);
  };

  const handleReset = () => {
    clearRedirectTimer();
    setMessages([]);
    setInput("");
    inputRef.current?.focus();
  };

  // Hide on admin routes
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return null;
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t.assistant.openAria}
          title={`${t.assistant.buttonLabel} (⌘K)`}
          className="fixed right-4 bottom-4 z-40 inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-line bg-bg px-3 text-xs font-medium text-fg shadow-md transition-colors hover:border-muted sm:right-6 sm:bottom-6 sm:px-3.5"
        >
          <MessageSquare className="size-4 text-muted" aria-hidden />
          <span className="hidden sm:inline">{t.assistant.buttonLabel}</span>
        </button>
      )}

      {open && (
        <section
          role="dialog"
          aria-label={t.assistant.title}
          className="fixed inset-x-3 bottom-3 z-50 flex max-h-[76dvh] flex-col overflow-hidden rounded-xl border border-line bg-bg shadow-xl sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[360px] sm:max-h-[min(540px,calc(100dvh-3rem))]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-line px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <MessageSquare className="size-4 shrink-0 text-muted" aria-hidden />
              <div className="min-w-0">
                <h2 className="truncate text-xs font-semibold text-fg">
                  {t.assistant.title}
                </h2>
                <p className="truncate text-[11px] text-muted">
                  {t.assistant.subtitle}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={handleToggleAutoOpen}
                aria-pressed={autoOpen}
                title={autoOpen ? t.assistant.autoOpenTitleOn : t.assistant.autoOpenTitleOff}
                className={`h-7 cursor-pointer rounded-md border px-2 text-[11px] font-medium transition-colors ${
                  autoOpen
                    ? "border-fg bg-fg text-bg"
                    : "border-line bg-bg text-muted hover:border-muted hover:text-fg"
                }`}
              >
                {t.assistant.autoOpenLabel}
              </button>

              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label={t.assistant.resetAria}
                  title={t.assistant.resetAria}
                  className="grid size-7 cursor-pointer place-items-center rounded-md border border-transparent text-muted transition-colors hover:border-line hover:text-fg"
                >
                  <RotateCcw className="size-3.5" aria-hidden />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  clearRedirectTimer();
                  setOpen(false);
                }}
                aria-label={t.assistant.closeAria}
                className="grid size-7 cursor-pointer place-items-center rounded-md border border-transparent text-muted transition-colors hover:border-line hover:text-fg"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-3 overflow-y-auto px-3.5 py-3"
          >
            {/* Welcome bubble */}
            <div className="space-y-2">
              <div className="max-w-[92%] rounded-xl rounded-bl-sm border border-line bg-bg px-3 py-2 text-[13px] leading-relaxed text-muted">
                {t.assistant.welcome}
              </div>

              {messages.length === 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {t.assistant.quickPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => submitQuery(prompt)}
                      className="cursor-pointer rounded-full border border-line bg-bg px-2.5 py-1 text-[11px] text-muted transition-colors hover:border-muted hover:text-fg"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Conversation history */}
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col gap-1.5 ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={
                    msg.role === "user"
                      ? "max-w-[85%] rounded-xl rounded-br-sm bg-fg px-3 py-2 text-[13px] leading-snug text-bg"
                      : "max-w-[92%] rounded-xl rounded-bl-sm border border-line bg-bg px-3 py-2 text-[13px] leading-relaxed text-muted"
                  }
                >
                  {msg.role === "assistant" ? renderFormattedText(msg.text) : msg.text}
                </div>

                {msg.actions && msg.actions.length > 0 && (
                  <div className="w-full space-y-1.5">
                    {msg.actions.map((action) => (
                      <button
                        key={`${msg.id}-${action.id}`}
                        type="button"
                        onClick={() => executeAction(action)}
                        className="group flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg border border-line bg-bg px-3 py-2 text-left transition-colors hover:border-muted"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-xs font-medium text-fg">
                              {action.title}
                            </span>
                            {action.badge && (
                              <span className="shrink-0 rounded border border-line px-1.5 py-0.5 text-[10px] text-muted">
                                {action.badge}
                              </span>
                            )}
                          </div>
                          {action.description && (
                            <p className="mt-0.5 truncate text-[11px] text-muted">
                              {action.description}
                            </p>
                          )}
                        </div>
                        {action.external ? (
                          <ArrowUpRight
                            className="size-3.5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-fg"
                            aria-hidden
                          />
                        ) : (
                          <ArrowRight
                            className="size-3.5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-fg"
                            aria-hidden
                          />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Cancellable auto-open status bar */}
          {pendingRedirect && (
            <div className="flex items-center justify-between gap-2 border-t border-line bg-bg px-3.5 py-2 text-[11px]">
              <span className="truncate text-muted">
                {t.assistant.redirectingIn(
                  pendingRedirect.action.title,
                  pendingRedirect.secondsLeft
                )}
              </span>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => executeAction(pendingRedirect.action)}
                  className="cursor-pointer rounded border border-fg bg-fg px-2 py-0.5 text-[11px] font-medium text-bg transition-opacity hover:opacity-90"
                >
                  {t.assistant.openNow}
                </button>
                <button
                  type="button"
                  onClick={clearRedirectTimer}
                  className="cursor-pointer rounded border border-line px-2 py-0.5 text-[11px] text-muted transition-colors hover:border-muted hover:text-fg"
                >
                  {t.assistant.cancel}
                </button>
              </div>
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-line px-3 py-2.5"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.assistant.placeholder}
              maxLength={200}
              className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 py-1.5 text-base text-fg placeholder:text-muted focus:border-muted focus:outline-none sm:text-[13px]"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label={t.assistant.sendAria}
              className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg border border-fg bg-fg text-bg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <SendHorizontal className="size-3.5" aria-hidden />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
