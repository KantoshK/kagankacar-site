"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { Undo2, Redo2, RotateCcw, ShieldCheck } from "lucide-react";
import type { SiteContent, Project, Tool, Link as SiteLink, ToolKind, LinkIcon } from "@/data/items";
import type { LocalizedText } from "@/lib/i18n";
import { isSafeGitHubCommitUrl } from "@/lib/urlSafety";
import { useLanguage } from "@/components/LanguageProvider";
import ConfirmDialog from "@/components/ConfirmDialog";
import AnalyticsTab from "./AnalyticsTab";
import SecurityTab from "./SecurityTab";

type AdminTab = "projects" | "tools" | "site" | "analytics" | "security";
const MAX_HISTORY = 50;

function cloneContent(data: SiteContent): SiteContent {
  return JSON.parse(JSON.stringify(data)) as SiteContent;
}

function LocalizedInputs({
  label,
  value,
  onChange,
  multiline = false,
}: {
  label: string;
  value: LocalizedText;
  onChange: (next: LocalizedText) => void;
  multiline?: boolean;
}) {
  const langs: { code: keyof LocalizedText; tag: string }[] = [
    { code: "en", tag: "EN" },
    { code: "tr", tag: "TR" },
    { code: "de", tag: "DE" },
  ];

  return (
    <div className="space-y-2">
      <span className="block text-xs font-medium text-muted">{label}</span>
      <div className="grid gap-2 sm:grid-cols-3">
        {langs.map(({ code, tag }) => (
          <div key={code} className="space-y-1">
            <label className="block font-mono text-[11px] text-muted">{tag}</label>
            {multiline ? (
              <textarea
                rows={2}
                value={value[code] || ""}
                onChange={(e) => onChange({ ...value, [code]: e.target.value })}
                className="w-full rounded-md border border-line bg-bg px-2.5 py-1.5 text-sm text-fg focus:border-accent focus:outline-none"
              />
            ) : (
              <input
                type="text"
                value={value[code] || ""}
                onChange={(e) => onChange({ ...value, [code]: e.target.value })}
                className="w-full rounded-md border border-line bg-bg px-2.5 py-1.5 text-sm text-fg focus:border-accent focus:outline-none"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminPanel() {
  const { locale, t } = useLanguage();
  const a = t.admin;
  const c = t.confirm;

  const [checking, setChecking] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [storage, setStorage] = useState<"github" | "local">("local");
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);

  const [password, setPassword] = useState("");
  const [twoFactorStep, setTwoFactorStep] = useState(false);
  const [totpCode, setTotpCode] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [content, setContent] = useState<SiteContent | null>(null);
  const [contentSha, setContentSha] = useState<string | undefined>(undefined);
  const [savedSnapshot, setSavedSnapshot] = useState<SiteContent | null>(null);
  const [history, setHistory] = useState<SiteContent[]>([]);
  const [future, setFuture] = useState<SiteContent[]>([]);
  const [undoToast, setUndoToast] = useState<string | null>(null);
  const lastEditRef = useRef<{ groupKey: string | null; at: number }>({ groupKey: null, at: 0 });

  const [activeTab, setActiveTab] = useState<AdminTab>("projects");
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
    commitUrl?: string;
  } | null>(null);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  const dirty = Boolean(
    content && savedSnapshot && JSON.stringify(content) !== JSON.stringify(savedSnapshot)
  );

  const loadContent = useCallback(async () => {
    const res = await fetch("/api/admin/content", { cache: "no-store" });
    if (res.status === 401) {
      setAuthenticated(false);
      return;
    }
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.content) {
      throw new Error(data?.error || "Failed to load content");
    }
    const loaded = cloneContent(data.content);
    setContent(loaded);
    setContentSha(typeof data.sha === "string" ? data.sha : undefined);
    setSavedSnapshot(cloneContent(loaded));
    setHistory([]);
    setFuture([]);
    setUndoToast(null);
    lastEditRef.current = { groupKey: null, at: 0 };
    setStorage(data.storage === "github" ? "github" : "local");
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/admin/session", { cache: "no-store" });
        const data = await res.json().catch(() => null);
        if (!active || !data) return;
        setConfigured(Boolean(data.configured));
        if (data.authenticated) {
          setStorage(data.storage === "github" ? "github" : "local");
          setTwoFactorEnabled(Boolean(data.twoFactorEnabled));
          setAuthenticated(true);
          await loadContent();
        }
      } catch (err: unknown) {
        if (active) {
          setAuthError(err instanceof Error ? err.message : "Connection error");
        }
      } finally {
        if (active) setChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadContent]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setAuthError(null);
    try {
      const payload = twoFactorStep ? { code: totpCode } : { password };
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        if (data?.expiredChallenge) {
          setTwoFactorStep(false);
          setTotpCode("");
        }
        setAuthError(data?.error || "Login failed");
        return;
      }

      if (data?.requiresTwoFactor) {
        setPassword("");
        setTotpCode("");
        setTwoFactorStep(true);
        return;
      }

      setPassword("");
      setTotpCode("");
      setTwoFactorEnabled(twoFactorStep);
      setTwoFactorStep(false);
      setAuthenticated(true);
      await loadContent();
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleCancelTwoFactor = () => {
    setTwoFactorStep(false);
    setTotpCode("");
    setAuthError(null);
    fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cancelChallenge: true }),
    }).catch(() => {});
  };

  const handleLogout = async () => {
    try {
      const res = await fetch("/api/admin/logout", { method: "POST" });
      if (!res.ok) {
        setStatusMsg({ type: "error", text: "Sign out failed. Please try again." });
        return;
      }
      setAuthenticated(false);
      setTwoFactorStep(false);
      setTotpCode("");
      setContent(null);
      setContentSha(undefined);
      setSavedSnapshot(null);
      setHistory([]);
      setFuture([]);
      setUndoToast(null);
      setStatusMsg(null);
    } catch {
      setStatusMsg({ type: "error", text: "Sign out failed. Please try again." });
    }
  };

  const updateContent = (
    updater: (prev: SiteContent) => SiteContent,
    options?: { groupKey?: string; deletedLabel?: string }
  ) => {
    setContent((prev) => {
      if (!prev) return prev;
      const now = Date.now();
      const shouldCoalesce =
        Boolean(options?.groupKey) &&
        lastEditRef.current.groupKey === options?.groupKey &&
        now - lastEditRef.current.at < 1200;

      if (!shouldCoalesce) {
        const snapshot = cloneContent(prev);
        setHistory((h) => [...h.slice(-(MAX_HISTORY - 1)), snapshot]);
      }
      lastEditRef.current = { groupKey: options?.groupKey ?? null, at: now };
      setFuture([]);
      return updater(prev);
    });
    setStatusMsg(null);
    setUndoToast(options?.deletedLabel ?? null);
  };

  const handleUndo = useCallback(() => {
    if (!content || history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [cloneContent(content), ...f.slice(0, MAX_HISTORY - 1)]);
    setContent(cloneContent(previous));
    setUndoToast(null);
    setStatusMsg(null);
    lastEditRef.current = { groupKey: null, at: 0 };
  }, [content, history]);

  const handleRedo = useCallback(() => {
    if (!content || future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h.slice(-(MAX_HISTORY - 1)), cloneContent(content)]);
    setContent(cloneContent(next));
    setUndoToast(null);
    setStatusMsg(null);
    lastEditRef.current = { groupKey: null, at: 0 };
  }, [content, future]);

  const handleDiscard = () => {
    if (!content || !savedSnapshot || !dirty) return;
    setConfirmState({
      title: c.discardTitle,
      message: c.discardMessage,
      confirmLabel: c.discardButton,
      onConfirm: () => {
        setHistory((h) => [...h.slice(-(MAX_HISTORY - 1)), cloneContent(content)]);
        setFuture([]);
        setContent(cloneContent(savedSnapshot));
        setUndoToast(null);
        lastEditRef.current = { groupKey: null, at: 0 };
        setStatusMsg({ type: "success", text: a.discardedNotice });
        setConfirmState(null);
      },
    });
  };

  useEffect(() => {
    if (!authenticated) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || target?.isContentEditable) return;

      const isMod = e.metaKey || e.ctrlKey;
      if (!isMod) return;
      if (e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (
        (e.key.toLowerCase() === "z" && e.shiftKey) ||
        e.key.toLowerCase() === "y"
      ) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [authenticated, handleUndo, handleRedo]);

  const handleSave = async () => {
    if (!content) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, sha: contentSha }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setStatusMsg({ type: "error", text: data?.error || "Save failed" });
        return;
      }
      if (typeof data?.sha === "string") {
        setContentSha(data.sha);
      }
      setSavedSnapshot(cloneContent(content));
      setUndoToast(null);
      setStatusMsg({
        type: "success",
        text: data?.storage === "github" ? a.savedMessageGithub : a.savedMessageLocal,
        commitUrl:
          typeof data?.commitUrl === "string" && isSafeGitHubCommitUrl(data.commitUrl)
            ? data.commitUrl
            : undefined,
      });
    } catch (err: unknown) {
      setStatusMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Save failed",
      });
    } finally {
      setSaving(false);
    }
  };

  const moveItem = <T,>(arr: T[], index: number, delta: -1 | 1): T[] => {
    const next = [...arr];
    const target = index + delta;
    if (target < 0 || target >= next.length) return next;
    [next[index], next[target]] = [next[target], next[index]];
    return next;
  };

  if (checking) {
    return <p className="text-sm text-muted">{a.checkingSession}</p>;
  }

  if (!authenticated) {
    return (
      <div className="mx-auto max-w-sm">
        {twoFactorStep ? (
          <>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 shrink-0 text-accent" />
              <h1>{a.twoFactorTitle}</h1>
            </div>
            <p className="mt-3 text-sm text-muted">{a.twoFactorSubtitle}</p>

            <form onSubmit={handleLogin} className="mt-8 space-y-4">
              <div>
                <label htmlFor="admin-totp" className="block text-sm text-muted">
                  {a.twoFactorCodeLabel}
                </label>
                <input
                  id="admin-totp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  autoFocus
                  value={totpCode}
                  onChange={(e) => {
                    setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                    setAuthError(null);
                  }}
                  placeholder="000000"
                  required
                  disabled={loggingIn}
                  className="mt-1.5 w-full rounded-lg border border-line bg-bg px-3 py-2.5 text-center font-mono text-lg tracking-[0.35em] text-fg focus:border-accent focus:outline-none disabled:opacity-50"
                />
              </div>

              {authError && (
                <p className="text-xs text-rose-500" role="alert">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={loggingIn || totpCode.length !== 6}
                className="w-full cursor-pointer rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {loggingIn ? a.twoFactorVerifying : a.twoFactorVerifyButton}
              </button>

              <button
                type="button"
                onClick={handleCancelTwoFactor}
                disabled={loggingIn}
                className="w-full cursor-pointer rounded-lg border border-line px-4 py-2 text-sm text-muted transition-colors hover:border-muted hover:text-fg disabled:opacity-40"
              >
                {a.twoFactorBack}
              </button>
            </form>
          </>
        ) : (
          <>
            <h1>{a.loginTitle}</h1>
            <p className="mt-3 text-sm text-muted">{a.loginSubtitle}</p>

            {!configured && (
              <div className="mt-6 rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-fg">
                Admin access is not configured on this server yet. Set the required environment
                variables in your deployment settings.
              </div>
            )}

            <form onSubmit={handleLogin} className="mt-8 space-y-4">
              <div>
                <label htmlFor="admin-password" className="block text-sm text-muted">
                  {a.passwordLabel}
                </label>
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={a.passwordPlaceholder}
                  required
                  disabled={!configured || loggingIn}
                  className="mt-1.5 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-fg focus:border-accent focus:outline-none disabled:opacity-50"
                />
              </div>

              {authError && (
                <p className="text-xs text-rose-500" role="alert">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={!configured || loggingIn || !password}
                className="w-full cursor-pointer rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {loggingIn ? a.loggingIn : a.loginButton}
              </button>
            </form>
          </>
        )}
      </div>
    );
  }

  if (!content) {
    return <p className="text-sm text-muted">{a.checkingSession}</p>;
  }

  const addProject = () => {
    const newProj: Project = {
      id: `project-${Date.now()}`,
      title: { en: "New project", tr: "Yeni proje", de: "Neues Projekt" },
      description: { en: "", tr: "", de: "" },
      tags: [],
    };
    updateContent((prev) => ({ ...prev, projects: [newProj, ...prev.projects] }));
  };

  const addTool = () => {
    const newTool: Tool = {
      slug: `new-tool-${content.tools.length + 1}`,
      title: { en: "New tool", tr: "Yeni araç", de: "Neues Werkzeug" },
      description: { en: "", tr: "", de: "" },
      kind: "external",
      url: "https://",
    };
    updateContent((prev) => ({ ...prev, tools: [...prev.tools, newTool] }));
  };

  const addLink = () => {
    const newLink: SiteLink = {
      label: "New Link",
      handle: "",
      href: "https://",
      icon: "github",
    };
    updateContent((prev) => ({ ...prev, links: [...prev.links, newLink] }));
  };

  return (
    <div className="space-y-6 lg:-mx-12">
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
        <div className="min-w-0">
          <h1>{a.title}</h1>
          <p className="mt-2 text-sm text-muted">{a.subtitle}</p>
          <p className="mt-2 break-words font-mono text-xs text-muted">
            {storage === "github" ? a.storageGithub : a.storageLocal}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {dirty && (
            <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs text-amber-600 dark:text-amber-300">
              {a.unsavedChanges}
            </span>
          )}

          {/* Undo / Redo / Discard controls */}
          <div className="inline-flex items-center overflow-hidden rounded-lg border border-line bg-bg">
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0}
              title={`${a.undo} (Ctrl+Z)`}
              aria-label={a.undo}
              className="inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-muted transition-colors hover:bg-line/30 hover:text-fg disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{a.undo}</span>
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={future.length === 0}
              title={`${a.redo} (Ctrl+Shift+Z)`}
              aria-label={a.redo}
              className="inline-flex cursor-pointer items-center gap-1.5 border-l border-line px-2.5 py-2 text-xs font-medium text-muted transition-colors hover:bg-line/30 hover:text-fg disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Redo2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{a.redo}</span>
            </button>
          </div>

          {dirty && (
            <button
              type="button"
              onClick={handleDiscard}
              disabled={saving}
              title={a.discard}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-medium text-muted transition-colors hover:border-muted hover:text-fg disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{a.discard}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !dirty}
            className="cursor-pointer rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {saving ? a.saving : a.saveAll}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="cursor-pointer rounded-lg border border-line px-3 py-2 text-sm text-muted transition-colors hover:border-muted hover:text-fg"
          >
            {a.logoutButton}
          </button>
        </div>
      </div>

      {/* Inline Undo Toast for Deletions */}
      {undoToast && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-bg px-4 py-2.5 text-sm text-fg"
        >
          <span className="min-w-0 truncate text-xs sm:text-sm">
            <span className="text-muted">{a.itemDeleted}</span>{" "}
            <strong className="font-medium">{undoToast}</strong>
          </span>
          <button
            type="button"
            onClick={handleUndo}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-line px-2.5 py-1 text-xs font-medium text-fg transition-colors hover:border-accent hover:text-accent"
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span>{a.undo}</span>
          </button>
        </div>
      )}

      {/* Status Toast */}
      {statusMsg && (
        <div
          role="status"
          className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-3 text-sm ${
            statusMsg.type === "success"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          }`}
        >
          <span>{statusMsg.text}</span>
          {statusMsg.commitUrl && isSafeGitHubCommitUrl(statusMsg.commitUrl) && (
            <a
              href={statusMsg.commitUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:opacity-80"
            >
              Commit ↗
            </a>
          )}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto border-b border-line">
        {(
          [
            ["projects", `${a.tabProjects} (${content.projects.length})`],
            ["tools", `${a.tabTools} (${content.tools.length})`],
            ["site", a.tabSite],
            ["analytics", a.tabAnalytics],
            ["security", a.tabSecurity],
          ] as [AdminTab, string][]
        ).map(([tabKey, label]) => (
          <button
            key={tabKey}
            type="button"
            onClick={() => setActiveTab(tabKey)}
            className={`cursor-pointer whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === tabKey
                ? "border-accent text-fg"
                : "border-transparent text-muted hover:text-fg"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB: PROJECTS */}
      {activeTab === "projects" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={addProject}
              className="cursor-pointer rounded-lg border border-line px-3.5 py-1.5 text-sm font-medium transition-colors hover:border-accent hover:text-accent"
            >
              + {a.addProject}
            </button>
          </div>

          {content.projects.length === 0 ? (
            <p className="text-sm text-muted">{a.noProjects}</p>
          ) : (
            content.projects.map((proj, idx) => (
              <div key={proj.id || idx} className="space-y-4 rounded-xl border border-line p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                  <span className="min-w-0 truncate font-mono text-xs text-muted">
                    #{idx + 1} · {proj.title.en || "Untitled"}
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5 text-xs">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() =>
                        updateContent((prev) => ({
                          ...prev,
                          projects: moveItem(prev.projects, idx, -1),
                        }))
                      }
                      title={a.moveUp}
                      className="cursor-pointer rounded border border-line px-2 py-1 text-muted hover:text-fg disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === content.projects.length - 1}
                      onClick={() =>
                        updateContent((prev) => ({
                          ...prev,
                          projects: moveItem(prev.projects, idx, 1),
                        }))
                      }
                      title={a.moveDown}
                      className="cursor-pointer rounded border border-line px-2 py-1 text-muted hover:text-fg disabled:opacity-30"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const label =
                          proj.title[locale] || proj.title.en || proj.title.tr || `#${idx + 1}`;
                        setConfirmState({
                          title: c.areYouSure,
                          message: c.deleteItemMessage(label),
                          confirmLabel: c.deleteButton,
                          onConfirm: () => {
                            updateContent(
                              (prev) => ({
                                ...prev,
                                projects: prev.projects.filter((_, i) => i !== idx),
                              }),
                              { deletedLabel: label }
                            );
                            setConfirmState(null);
                          },
                        });
                      }}
                      className="cursor-pointer rounded border border-line px-2.5 py-1 text-rose-500 hover:border-rose-500/60"
                    >
                      {a.delete}
                    </button>
                  </div>
                </div>

                <LocalizedInputs
                  label={a.titleLabel}
                  value={proj.title}
                  onChange={(title) =>
                    updateContent(
                      (prev) => ({
                        ...prev,
                        projects: prev.projects.map((p, i) => (i === idx ? { ...p, title } : p)),
                      }),
                      { groupKey: `proj-${idx}-title` }
                    )
                  }
                />

                <LocalizedInputs
                  label={a.descriptionLabel}
                  value={proj.description}
                  multiline
                  onChange={(description) =>
                    updateContent(
                      (prev) => ({
                        ...prev,
                        projects: prev.projects.map((p, i) => (i === idx ? { ...p, description } : p)),
                      }),
                      { groupKey: `proj-${idx}-desc` }
                    )
                  }
                />

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <label className="block text-xs text-muted">{a.tagsLabel}</label>
                    <input
                      type="text"
                      value={proj.tags.join(", ")}
                      placeholder={a.tagsHint}
                      onChange={(e) => {
                        const tags = e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean);
                        updateContent(
                          (prev) => ({
                            ...prev,
                            projects: prev.projects.map((p, i) => (i === idx ? { ...p, tags } : p)),
                          }),
                          { groupKey: `proj-${idx}-tags` }
                        );
                      }}
                      className="w-full rounded-md border border-line bg-bg px-2.5 py-1.5 text-sm text-fg focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs text-muted">{a.demoUrlLabel}</label>
                    <input
                      type="url"
                      value={proj.demo || ""}
                      placeholder="https://..."
                      onChange={(e) =>
                        updateContent(
                          (prev) => ({
                            ...prev,
                            projects: prev.projects.map((p, i) =>
                              i === idx ? { ...p, demo: e.target.value || undefined } : p
                            ),
                          }),
                          { groupKey: `proj-${idx}-demo` }
                        )
                      }
                      className="w-full rounded-md border border-line bg-bg px-2.5 py-1.5 text-sm text-fg focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs text-muted">{a.repoUrlLabel}</label>
                    <input
                      type="url"
                      value={proj.repo || ""}
                      placeholder="https://github.com/..."
                      onChange={(e) =>
                        updateContent(
                          (prev) => ({
                            ...prev,
                            projects: prev.projects.map((p, i) =>
                              i === idx ? { ...p, repo: e.target.value || undefined } : p
                            ),
                          }),
                          { groupKey: `proj-${idx}-repo` }
                        )
                      }
                      className="w-full rounded-md border border-line bg-bg px-2.5 py-1.5 text-sm text-fg focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: TOOLS */}
      {activeTab === "tools" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-xl text-xs text-muted">{a.builtinNote}</p>
            <button
              type="button"
              onClick={addTool}
              className="cursor-pointer rounded-lg border border-line px-3.5 py-1.5 text-sm font-medium transition-colors hover:border-accent hover:text-accent"
            >
              + {a.addTool}
            </button>
          </div>

          {content.tools.length === 0 ? (
            <p className="text-sm text-muted">{a.noTools}</p>
          ) : (
            content.tools.map((tool, idx) => (
              <div key={`${tool.slug}-${idx}`} className="space-y-4 rounded-xl border border-line p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                  <span className="min-w-0 truncate font-mono text-xs text-muted">
                    #{idx + 1} · /tools/{tool.slug}
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5 text-xs">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() =>
                        updateContent((prev) => ({
                          ...prev,
                          tools: moveItem(prev.tools, idx, -1),
                        }))
                      }
                      title={a.moveUp}
                      className="cursor-pointer rounded border border-line px-2 py-1 text-muted hover:text-fg disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === content.tools.length - 1}
                      onClick={() =>
                        updateContent((prev) => ({
                          ...prev,
                          tools: moveItem(prev.tools, idx, 1),
                        }))
                      }
                      title={a.moveDown}
                      className="cursor-pointer rounded border border-line px-2 py-1 text-muted hover:text-fg disabled:opacity-30"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const label =
                          tool.title[locale] || tool.title.en || tool.slug || `#${idx + 1}`;
                        setConfirmState({
                          title: c.areYouSure,
                          message: c.deleteItemMessage(label),
                          confirmLabel: c.deleteButton,
                          onConfirm: () => {
                            updateContent(
                              (prev) => ({
                                ...prev,
                                tools: prev.tools.filter((_, i) => i !== idx),
                              }),
                              { deletedLabel: label }
                            );
                            setConfirmState(null);
                          },
                        });
                      }}
                      className="cursor-pointer rounded border border-line px-2.5 py-1 text-rose-500 hover:border-rose-500/60"
                    >
                      {a.delete}
                    </button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <label className="block text-xs text-muted">{a.slugLabel}</label>
                    <input
                      type="text"
                      value={tool.slug}
                      placeholder={a.slugHint}
                      onChange={(e) =>
                        updateContent(
                          (prev) => ({
                            ...prev,
                            tools: prev.tools.map((item, i) =>
                              i === idx ? { ...item, slug: e.target.value } : item
                            ),
                          }),
                          { groupKey: `tool-${idx}-slug` }
                        )
                      }
                      className="w-full rounded-md border border-line bg-bg px-2.5 py-1.5 font-mono text-sm text-fg focus:border-accent focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs text-muted">{a.toolKindLabel}</label>
                    <select
                      value={tool.kind || "builtin"}
                      onChange={(e) =>
                        updateContent((prev) => ({
                          ...prev,
                          tools: prev.tools.map((item, i) =>
                            i === idx ? { ...item, kind: e.target.value as ToolKind } : item
                          ),
                        }))
                      }
                      className="w-full rounded-md border border-line bg-bg px-2.5 py-1.5 text-sm text-fg focus:border-accent focus:outline-none"
                    >
                      <option value="builtin">{a.toolKindBuiltin}</option>
                      <option value="external">{a.toolKindExternal}</option>
                      <option value="embed">{a.toolKindEmbed}</option>
                    </select>
                  </div>

                  <div className="flex items-end pb-1.5">
                    <label className="flex cursor-pointer items-center gap-2 text-xs text-muted">
                      <input
                        type="checkbox"
                        checked={Boolean(tool.hidden)}
                        onChange={(e) =>
                          updateContent((prev) => ({
                            ...prev,
                            tools: prev.tools.map((item, i) =>
                              i === idx ? { ...item, hidden: e.target.checked } : item
                            ),
                          }))
                        }
                      />
                      <span>{a.toolHiddenLabel}</span>
                    </label>
                  </div>
                </div>

                {(tool.kind === "external" || tool.kind === "embed") && (
                  <div className="space-y-1">
                    <label className="block text-xs text-muted">{a.toolUrlLabel}</label>
                    <input
                      type="url"
                      value={tool.url || ""}
                      placeholder="https://..."
                      onChange={(e) =>
                        updateContent(
                          (prev) => ({
                            ...prev,
                            tools: prev.tools.map((item, i) =>
                              i === idx ? { ...item, url: e.target.value } : item
                            ),
                          }),
                          { groupKey: `tool-${idx}-url` }
                        )
                      }
                      className="w-full rounded-md border border-line bg-bg px-2.5 py-1.5 text-sm text-fg focus:border-accent focus:outline-none"
                    />
                  </div>
                )}

                <LocalizedInputs
                  label={a.titleLabel}
                  value={tool.title}
                  onChange={(title) =>
                    updateContent(
                      (prev) => ({
                        ...prev,
                        tools: prev.tools.map((item, i) =>
                          i === idx ? { ...item, title } : item
                        ),
                      }),
                      { groupKey: `tool-${idx}-title` }
                    )
                  }
                />

                <LocalizedInputs
                  label={a.descriptionLabel}
                  value={tool.description}
                  multiline
                  onChange={(description) =>
                    updateContent(
                      (prev) => ({
                        ...prev,
                        tools: prev.tools.map((item, i) =>
                          i === idx ? { ...item, description } : item
                        ),
                      }),
                      { groupKey: `tool-${idx}-desc` }
                    )
                  }
                />
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: SITE & LINKS */}
      {activeTab === "site" && (
        <div className="space-y-8">
          <div className="space-y-4 rounded-xl border border-line p-4 sm:p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="block text-xs text-muted">{a.siteNameLabel}</label>
                <input
                  type="text"
                  value={content.site.name}
                  onChange={(e) =>
                    updateContent(
                      (prev) => ({
                        ...prev,
                        site: { ...prev.site, name: e.target.value },
                      }),
                      { groupKey: "site-name" }
                    )
                  }
                  className="w-full rounded-md border border-line bg-bg px-2.5 py-1.5 text-sm text-fg focus:border-accent focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs text-muted">{a.siteUrlLabel}</label>
                <input
                  type="url"
                  value={content.site.url}
                  onChange={(e) =>
                    updateContent(
                      (prev) => ({
                        ...prev,
                        site: { ...prev.site, url: e.target.value },
                      }),
                      { groupKey: "site-url" }
                    )
                  }
                  className="w-full rounded-md border border-line bg-bg px-2.5 py-1.5 text-sm text-fg focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <LocalizedInputs
              label={a.siteIntroLabel}
              value={content.site.intro}
              onChange={(intro) =>
                updateContent(
                  (prev) => ({ ...prev, site: { ...prev.site, intro } }),
                  { groupKey: "site-intro" }
                )
              }
            />

            <LocalizedInputs
              label={a.siteDescLabel}
              value={content.site.description}
              multiline
              onChange={(description) =>
                updateContent(
                  (prev) => ({ ...prev, site: { ...prev.site, description } }),
                  { groupKey: "site-desc" }
                )
              }
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium">{a.linksSectionTitle}</h2>
              <button
                type="button"
                onClick={addLink}
                className="cursor-pointer rounded-lg border border-line px-3 py-1 text-xs font-medium hover:border-accent hover:text-accent"
              >
                + {a.addLink}
              </button>
            </div>

            {content.links.map((link, idx) => (
              <div key={idx} className="space-y-3 rounded-xl border border-line p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
                  <span className="min-w-0 truncate font-mono text-xs text-muted">
                    #{idx + 1} · {link.label || link.href || "Link"}
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5 text-xs">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() =>
                        updateContent((prev) => ({
                          ...prev,
                          links: moveItem(prev.links, idx, -1),
                        }))
                      }
                      title={a.moveUp}
                      aria-label={a.moveUp}
                      className="cursor-pointer rounded border border-line px-2 py-1 text-muted hover:text-fg disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === content.links.length - 1}
                      onClick={() =>
                        updateContent((prev) => ({
                          ...prev,
                          links: moveItem(prev.links, idx, 1),
                        }))
                      }
                      title={a.moveDown}
                      aria-label={a.moveDown}
                      className="cursor-pointer rounded border border-line px-2 py-1 text-muted hover:text-fg disabled:opacity-30"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const label = link.label || link.href || `#${idx + 1}`;
                        setConfirmState({
                          title: c.areYouSure,
                          message: c.deleteItemMessage(label),
                          confirmLabel: c.deleteButton,
                          onConfirm: () => {
                            updateContent(
                              (prev) => ({
                                ...prev,
                                links: prev.links.filter((_, i) => i !== idx),
                              }),
                              { deletedLabel: label }
                            );
                            setConfirmState(null);
                          },
                        });
                      }}
                      title={a.delete}
                      aria-label={a.delete}
                      className="cursor-pointer rounded border border-line px-2.5 py-1 text-rose-500 hover:border-rose-500/60"
                    >
                      {a.delete}
                    </button>
                  </div>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-12">
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] text-muted">{a.linkLabel}</label>
                    <input
                      type="text"
                      value={link.label}
                      onChange={(e) =>
                        updateContent(
                          (prev) => ({
                            ...prev,
                            links: prev.links.map((l, i) =>
                              i === idx ? { ...l, label: e.target.value } : l
                            ),
                          }),
                          { groupKey: `link-${idx}-label` }
                        )
                      }
                      className="mt-1 w-full rounded-md border border-line bg-bg px-2.5 py-1.5 text-sm text-fg focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] text-muted">{a.linkHandle}</label>
                    <input
                      type="text"
                      value={link.handle}
                      onChange={(e) =>
                        updateContent(
                          (prev) => ({
                            ...prev,
                            links: prev.links.map((l, i) =>
                              i === idx ? { ...l, handle: e.target.value } : l
                            ),
                          }),
                          { groupKey: `link-${idx}-handle` }
                        )
                      }
                      className="mt-1 w-full rounded-md border border-line bg-bg px-2.5 py-1.5 text-sm text-fg focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] text-muted">{a.linkHref}</label>
                    <input
                      type="text"
                      value={link.href}
                      onChange={(e) =>
                        updateContent(
                          (prev) => ({
                            ...prev,
                            links: prev.links.map((l, i) =>
                              i === idx ? { ...l, href: e.target.value } : l
                            ),
                          }),
                          { groupKey: `link-${idx}-href` }
                        )
                      }
                      className="mt-1 w-full rounded-md border border-line bg-bg px-2.5 py-1.5 text-sm text-fg focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-muted">{a.linkIcon}</label>
                    <select
                      value={link.icon}
                      onChange={(e) =>
                        updateContent((prev) => ({
                          ...prev,
                          links: prev.links.map((l, i) =>
                            i === idx ? { ...l, icon: e.target.value as LinkIcon } : l
                          ),
                        }))
                      }
                      className="mt-1 w-full rounded-md border border-line bg-bg px-2.5 py-1.5 text-sm text-fg focus:border-accent focus:outline-none"
                    >
                      <option value="instagram">instagram</option>
                      <option value="linkedin">linkedin</option>
                      <option value="github">github</option>
                      <option value="email">email</option>
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: ANALYTICS */}
      {activeTab === "analytics" && <AnalyticsTab />}

      {/* TAB: SECURITY */}
      {activeTab === "security" && <SecurityTab twoFactorEnabled={twoFactorEnabled} />}

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || c.areYouSure}
        message={confirmState?.message || ""}
        confirmLabel={confirmState?.confirmLabel || c.deleteButton}
        cancelLabel={c.cancelButton}
        onConfirm={() => confirmState?.onConfirm()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
