"use client";

import React from 'react';
import {
  FileText,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Eye,
  Clock,
  Layers,
  FileCheck2,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import type { Locale } from '@/lib/i18n';
import { PDFFileItem } from '../types';

interface PDFFileCardProps {
  item: PDFFileItem;
  index: number;
  totalCount: number;
  onRemove: (id: string) => void;
  onPreview: (item: PDFFileItem) => void;
  onMoveUp?: (index: number) => void;
  onMoveDown?: (index: number) => void;
}

const DATE_LOCALES: Record<Locale, string> = {
  en: 'en-US',
  tr: 'tr-TR',
  de: 'de-DE',
};

const COPY: Record<
  Locale,
  {
    moveUp: string;
    moveDown: string;
    orderTitle: (n: number) => string;
    invalidPdf: string;
    ready: string;
    merged: string;
    pages: (count: number) => string;
    previewTitle: string;
    removeTitle: string;
  }
> = {
  en: {
    moveUp: 'Move up',
    moveDown: 'Move down',
    orderTitle: (n) => `Order: ${n}`,
    invalidPdf: 'Invalid PDF',
    ready: 'Ready',
    merged: 'Merged',
    pages: (count) => (count === 1 ? '1 Page' : `${count} Pages`),
    previewTitle: 'Preview / Inspect',
    removeTitle: 'Remove from list',
  },
  tr: {
    moveUp: 'Yukarı taşı',
    moveDown: 'Aşağı taşı',
    orderTitle: (n) => `Sıra: ${n}`,
    invalidPdf: 'Hatalı PDF',
    ready: 'Hazır',
    merged: 'Birleştirildi',
    pages: (count) => `${count} Sayfa`,
    previewTitle: 'Önizle / İncele',
    removeTitle: 'Listeden Çıkar',
  },
  de: {
    moveUp: 'Nach oben verschieben',
    moveDown: 'Nach unten verschieben',
    orderTitle: (n) => `Position: ${n}`,
    invalidPdf: 'Ungültiges PDF',
    ready: 'Bereit',
    merged: 'Zusammengeführt',
    pages: (count) => (count === 1 ? '1 Seite' : `${count} Seiten`),
    previewTitle: 'Vorschau / Prüfen',
    removeTitle: 'Aus Liste entfernen',
  },
};

export const PDFFileCard: React.FC<PDFFileCardProps> = ({
  item,
  index,
  totalCount,
  onRemove,
  onPreview,
  onMoveUp,
  onMoveDown,
}) => {
  const { locale } = useLanguage();
  const copy = COPY[locale];
  const isError = !item.isValid || item.errors.length > 0;
  const isCompleted = item.status === 'completed';

  const formattedDate = new Date(item.lastModified).toLocaleDateString(DATE_LOCALES[locale], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div
      id={`file-card-${item.id}`}
      className={`
        relative rounded-xl border p-3.5 sm:p-4 transition-all duration-200
        ${
          isError
            ? 'bg-rose-950/20 border-rose-900/60 text-neutral-200'
            : isCompleted
            ? 'bg-emerald-950/15 border-emerald-800/50 text-neutral-200'
            : 'bg-neutral-900/90 border-neutral-800 hover:border-neutral-700 text-neutral-200'
        }
      `}
    >
      <div className="flex items-center justify-between gap-3">
        {/* Reordering handle & Number order badge */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <div className="flex flex-col items-center justify-center space-y-0.5">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => onMoveUp && onMoveUp(index)}
              title={copy.moveUp}
              className="p-1 rounded text-neutral-400 hover:text-white hover:bg-neutral-800 disabled:opacity-20 disabled:hover:bg-transparent disabled:hover:text-neutral-400 transition-colors"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={index === totalCount - 1}
              onClick={() => onMoveDown && onMoveDown(index)}
              title={copy.moveDown}
              className="p-1 rounded text-neutral-400 hover:text-white hover:bg-neutral-800 disabled:opacity-20 disabled:hover:bg-transparent disabled:hover:text-neutral-400 transition-colors"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>

          <div
            className={`
              w-7 h-7 rounded-lg flex items-center justify-center font-mono text-xs font-bold border
              ${
                isError
                  ? 'bg-rose-900/50 text-rose-300 border-rose-800'
                  : 'bg-indigo-950/80 text-indigo-300 border-indigo-800/80'
              }
            `}
            title={copy.orderTitle(index + 1)}
          >
            #{index + 1}
          </div>
        </div>

        {/* File Type Icon */}
        <div
          className={`
            w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0
            ${
              isError
                ? 'bg-rose-900/40 text-rose-400 border border-rose-800/50'
                : isCompleted
                ? 'bg-emerald-900/40 text-emerald-400 border border-emerald-800/50'
                : 'bg-neutral-800 text-indigo-400 border border-neutral-700'
            }
          `}
        >
          {isError ? (
            <AlertTriangle className="w-5 h-5" />
          ) : isCompleted ? (
            <FileCheck2 className="w-5 h-5" />
          ) : (
            <FileText className="w-5 h-5" />
          )}
        </div>

        {/* File Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h4
              className="text-sm font-semibold text-neutral-100 truncate max-w-[200px] sm:max-w-md"
              title={item.name}
            >
              {item.name}
            </h4>

            {/* Status Pills */}
            {isError && (
              <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-rose-950 text-rose-300 border border-rose-800">
                {copy.invalidPdf}
              </span>
            )}
            {item.isValid && !isCompleted && (
              <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-indigo-950/80 text-indigo-300 border border-indigo-800/60 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                {copy.ready}
              </span>
            )}
            {isCompleted && (
              <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-950 text-emerald-300 border border-emerald-800 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                {copy.merged}
              </span>
            )}
          </div>

          {/* Sub-meta details */}
          <div className="flex flex-wrap items-center gap-2.5 mt-1 text-xs text-neutral-400">
            <span>{item.formattedSize}</span>

            {item.pageCount !== undefined && item.pageCount > 0 && (
              <>
                <span className="text-neutral-600">•</span>
                <span className="inline-flex items-center gap-1 text-indigo-300 bg-indigo-950/40 px-2 py-0.5 rounded border border-indigo-900/50 font-medium">
                  <Layers className="w-3 h-3 text-indigo-400" />
                  {copy.pages(item.pageCount)}
                </span>
              </>
            )}

            <span className="text-neutral-600 hidden sm:inline">•</span>
            <span className="hidden sm:inline-flex items-center gap-1">
              <Clock className="w-3 h-3 text-neutral-500" />
              {formattedDate}
            </span>

            {item.extractedMetadata?.headerVersion && (
              <>
                <span className="text-neutral-600 hidden md:inline">•</span>
                <span className="font-mono text-[11px] text-neutral-500 hidden md:inline">
                  {item.extractedMetadata.headerVersion}
                </span>
              </>
            )}
          </div>

          {/* Validation Errors List */}
          {item.errors.length > 0 && (
            <div className="mt-2 p-2 rounded-lg bg-rose-950/40 border border-rose-900/50 space-y-1">
              {item.errors.map((err, i) => (
                <div key={i} className="flex items-start gap-1.5 text-xs text-rose-300">
                  <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-rose-400" />
                  <span>{err.message}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 flex-shrink-0">
          {item.isValid && item.previewUrl && (
            <button
              id={`btn-preview-${item.id}`}
              type="button"
              onClick={() => onPreview(item)}
              title={copy.previewTitle}
              className="p-2 rounded-lg text-neutral-400 hover:text-neutral-100 hover:bg-neutral-800 transition-colors"
            >
              <Eye className="w-4 h-4" />
            </button>
          )}

          <button
            id={`btn-remove-${item.id}`}
            type="button"
            onClick={() => onRemove(item.id)}
            title={copy.removeTitle}
            className="p-2 rounded-lg text-neutral-400 hover:text-rose-400 hover:bg-rose-950/30 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
