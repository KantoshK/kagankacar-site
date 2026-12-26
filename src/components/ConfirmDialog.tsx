"use client";

import { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive = true,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      onClick={onCancel}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-xl border border-line bg-bg p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <span
              aria-hidden
              className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border ${
                destructive
                  ? "border-rose-500/30 bg-rose-500/10 text-rose-500"
                  : "border-line bg-bg text-fg"
              }`}
            >
              <AlertTriangle className="size-4" />
            </span>
            <div className="min-w-0">
              <h3
                id="confirm-dialog-title"
                className="text-sm font-semibold text-fg"
              >
                {title}
              </h3>
              <p
                id="confirm-dialog-message"
                className="mt-1.5 break-words text-xs leading-relaxed text-muted"
              >
                {message}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label={cancelLabel}
            className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-md text-muted transition-colors hover:bg-line/40 hover:text-fg"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-lg border border-line bg-bg px-3.5 py-1.5 text-xs font-medium text-fg transition-colors hover:border-muted"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-medium transition-opacity hover:opacity-90 ${
              destructive
                ? "bg-rose-600 text-white dark:bg-rose-500"
                : "bg-fg text-bg"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
