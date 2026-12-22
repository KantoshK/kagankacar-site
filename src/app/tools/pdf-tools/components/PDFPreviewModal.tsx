"use client";

import React from 'react';
import { X, FileText, Download, ExternalLink, ShieldCheck, HardDrive, Calendar } from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import type { Locale } from '@/lib/i18n';
import { PDFFileItem } from '../types';

interface PDFPreviewModalProps {
  item: PDFFileItem | null;
  onClose: () => void;
}

const DATE_LOCALES: Record<Locale, string> = {
  en: 'en-US',
  tr: 'tr-TR',
  de: 'de-DE',
};

const COPY: Record<
  Locale,
  {
    pages: (count: number) => string;
    pdfDocument: string;
    openNewWindow: string;
    close: string;
    fileSize: string;
    pageCount: string;
    detected: string;
    modified: string;
    formatSignature: string;
    embedFallback: string;
    openDownload: string;
    noPreview: string;
    clientSideNote: string;
  }
> = {
  en: {
    pages: (count) => (count === 1 ? '1 Page' : `${count} Pages`),
    pdfDocument: 'PDF Document',
    openNewWindow: 'Open in new window',
    close: 'Close',
    fileSize: 'File Size',
    pageCount: 'Page Count',
    detected: 'Detected',
    modified: 'Modified',
    formatSignature: 'Format Signature',
    embedFallback: 'Embedded PDF preview could not be opened in your browser, but the file was verified successfully.',
    openDownload: 'Open / Download File',
    noPreview: 'No preview available for this file.',
    clientSideNote: 'Processed client-side (Never uploaded to a server)',
  },
  tr: {
    pages: (count) => `${count} Sayfa`,
    pdfDocument: 'PDF Belgesi',
    openNewWindow: 'Yeni pencerede aç',
    close: 'Kapat',
    fileSize: 'Dosya Boyutu',
    pageCount: 'Sayfa Sayısı',
    detected: 'Tespit Edildi',
    modified: 'Değiştirilme',
    formatSignature: 'Format İmzası',
    embedFallback: 'Gömülü PDF önizlemesi tarayıcınızda açılamadı ancak dosya başarıyla doğrulandı.',
    openDownload: 'Dosyayı Aç / İndir',
    noPreview: 'Bu dosya için önizleme bulunmuyor.',
    clientSideNote: 'İstemci tarafında işlenir (Sunucuya gönderilmez)',
  },
  de: {
    pages: (count) => (count === 1 ? '1 Seite' : `${count} Seiten`),
    pdfDocument: 'PDF-Dokument',
    openNewWindow: 'In neuem Fenster öffnen',
    close: 'Schließen',
    fileSize: 'Dateigröße',
    pageCount: 'Seitenanzahl',
    detected: 'Erkannt',
    modified: 'Geändert',
    formatSignature: 'Formatsignatur',
    embedFallback: 'Die eingebettete PDF-Vorschau konnte in Ihrem Browser nicht geöffnet werden, aber die Datei wurde erfolgreich geprüft.',
    openDownload: 'Datei öffnen / herunterladen',
    noPreview: 'Für diese Datei ist keine Vorschau verfügbar.',
    clientSideNote: 'Wird lokal im Browser verarbeitet (Kein Upload auf Server)',
  },
};

export const PDFPreviewModal: React.FC<PDFPreviewModalProps> = ({ item, onClose }) => {
  const { locale } = useLanguage();
  const copy = COPY[locale];

  if (!item) return null;

  return (
    <div
      id="pdf-preview-modal-backdrop"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-fadeIn"
      onClick={onClose}
    >
      <div
        id="pdf-preview-modal-dialog"
        className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800 bg-neutral-950/60">
          <div className="flex items-center space-x-3 overflow-hidden">
            <div className="w-8 h-8 rounded-lg bg-indigo-950 border border-indigo-800/60 flex items-center justify-center text-indigo-400 flex-shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-neutral-100 truncate" title={item.name}>
                {item.name}
              </h3>
              <p className="text-xs text-neutral-400">
                {item.formattedSize} • {item.pageCount ? copy.pages(item.pageCount) : copy.pdfDocument}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 flex-shrink-0">
            {item.previewUrl && (
              <a
                id="btn-open-new-tab"
                href={item.previewUrl}
                target="_blank"
                rel="noreferrer"
                className="p-2 rounded-lg text-neutral-400 hover:text-neutral-100 hover:bg-neutral-800 transition-colors"
                title={copy.openNewWindow}
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
            <button
              id="btn-close-modal"
              onClick={onClose}
              className="p-2 rounded-lg text-neutral-400 hover:text-neutral-100 hover:bg-neutral-800 transition-colors"
              title={copy.close}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body / Preview */}
        <div className="flex-1 overflow-y-auto p-6 bg-neutral-950/40 flex flex-col gap-6">
          {/* Metadata Inspector Card */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="flex items-center gap-1.5 text-neutral-400 text-xs mb-1">
                <HardDrive className="w-3.5 h-3.5 text-indigo-400" />
                <span>{copy.fileSize}</span>
              </div>
              <p className="text-sm font-semibold text-neutral-200">{item.formattedSize}</p>
            </div>

            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="flex items-center gap-1.5 text-neutral-400 text-xs mb-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>{copy.pageCount}</span>
              </div>
              <p className="text-sm font-semibold text-emerald-400">
                {item.pageCount ? copy.pages(item.pageCount) : copy.detected}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="flex items-center gap-1.5 text-neutral-400 text-xs mb-1">
                <Calendar className="w-3.5 h-3.5 text-neutral-400" />
                <span>{copy.modified}</span>
              </div>
              <p className="text-xs font-semibold text-neutral-200 truncate">
                {new Date(item.lastModified).toLocaleDateString(DATE_LOCALES[locale])}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="flex items-center gap-1.5 text-neutral-400 text-xs mb-1">
                <FileText className="w-3.5 h-3.5 text-indigo-400" />
                <span>{copy.formatSignature}</span>
              </div>
              <p className="text-xs font-mono font-semibold text-neutral-200">
                {item.extractedMetadata?.headerVersion || '%PDF-'}
              </p>
            </div>
          </div>

          {/* Embedded PDF Viewer */}
          <div className="w-full h-[460px] bg-neutral-900 rounded-xl border border-neutral-800 overflow-hidden flex flex-col items-center justify-center relative">
            {item.previewUrl ? (
              <object
                data={`${item.previewUrl}#toolbar=1&navpanes=0`}
                type="application/pdf"
                className="w-full h-full"
              >
                <div className="p-8 text-center space-y-4">
                  <FileText className="w-12 h-12 text-neutral-500 mx-auto" />
                  <p className="text-sm text-neutral-400 max-w-sm mx-auto">
                    {copy.embedFallback}
                  </p>
                  <a
                    href={item.previewUrl}
                    download={item.name}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-medium transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    {copy.openDownload}
                  </a>
                </div>
              </object>
            ) : (
              <p className="text-neutral-500 text-sm">{copy.noPreview}</p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-neutral-800 bg-neutral-950/60 flex items-center justify-between text-xs text-neutral-500">
          <span>{copy.clientSideNote}</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-medium transition-colors"
          >
            {copy.close}
          </button>
        </div>
      </div>
    </div>
  );
};
