import React, { useState, useRef, useCallback } from 'react';
import { UploadCloud, FileText, AlertCircle, Sparkles, CheckCircle2, HardDrive } from 'lucide-react';
import { ValidationConfig } from '../types';

interface PDFDropzoneProps {
  onFilesSelected: (files: File[]) => void;
  config: ValidationConfig;
  disabled?: boolean;
  onOpenGoogleDrive?: () => void;
}

export const PDFDropzone: React.FC<PDFDropzoneProps> = ({
  onFilesSelected,
  config,
  disabled = false,
  onOpenGoogleDrive,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [dragReject, setDragReject] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragEnter = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;

    setIsDragging(true);

    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      const items = Array.from(e.dataTransfer.items) as DataTransferItem[];
      const nonPdf = items.some(item => {
        return item.kind === 'file' && item.type !== '' && item.type !== 'application/pdf';
      });
      setDragReject(nonPdf);
    }
  }, [disabled]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;
    e.dataTransfer.dropEffect = 'copy';
  }, [disabled]);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragging(false);
    setDragReject(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    setDragReject(false);

    if (disabled) return;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const filesArray = Array.from(e.dataTransfer.files);
      onFilesSelected(filesArray);
      e.dataTransfer.clearData();
    }
  }, [disabled, onFilesSelected]);

  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const filesArray = Array.from(e.target.files);
      onFilesSelected(filesArray);
      e.target.value = '';
    }
  }, [onFilesSelected]);

  const handleZoneClick = () => {
    if (!disabled && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleZoneClick();
    }
  };

  return (
    <div
      id="pdf-dropzone-container"
      className="relative w-full group"
    >
      <input
        ref={fileInputRef}
        id="pdf-file-input"
        type="file"
        accept=".pdf,application/pdf"
        multiple={config.allowMultiple}
        onChange={handleFileInputChange}
        className="hidden"
        disabled={disabled}
        aria-label="PDF Dosyası Yükle"
      />

      <div
        id="pdf-dropzone-area"
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={handleZoneClick}
        onKeyDown={handleKeyDown}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          relative w-full rounded-2xl border-2 border-dashed transition-all duration-200 cursor-pointer outline-none select-none
          p-8 md:p-12 flex flex-col items-center justify-center text-center
          ${disabled ? 'opacity-60 cursor-not-allowed bg-neutral-900/30 border-neutral-800' : ''}
          ${
            !disabled && isDragging && !dragReject
              ? 'border-indigo-500 bg-indigo-950/20 ring-4 ring-indigo-500/10 scale-[1.008]'
              : ''
          }
          ${
            !disabled && isDragging && dragReject
              ? 'border-rose-500 bg-rose-950/20 ring-4 ring-rose-500/10'
              : ''
          }
          ${
            !disabled && !isDragging
              ? 'border-neutral-700/80 bg-neutral-900/40 hover:border-indigo-500/70 hover:bg-neutral-900/70'
              : ''
          }
        `}
      >
        {/* Visual Icon Badge */}
        <div
          id="dropzone-icon-wrapper"
          className={`
            w-16 h-16 rounded-2xl flex items-center justify-center mb-4 transition-transform duration-200 shadow-lg
            ${
              isDragging && !dragReject
                ? 'bg-indigo-600 text-white scale-110 rotate-3'
                : isDragging && dragReject
                ? 'bg-rose-600 text-white scale-110'
                : 'bg-neutral-800 text-neutral-300 group-hover:bg-neutral-700 group-hover:text-white group-hover:scale-105'
            }
          `}
        >
          {isDragging && dragReject ? (
            <AlertCircle className="w-8 h-8 animate-bounce" />
          ) : isDragging ? (
            <UploadCloud className="w-8 h-8 animate-pulse" />
          ) : (
            <FileText className="w-8 h-8" />
          )}
        </div>

        {/* Primary Prompt */}
        <div className="space-y-1.5 max-w-md">
          <h3 className="text-lg md:text-xl font-semibold tracking-tight text-neutral-100">
            {isDragging ? (
              dragReject ? (
                <span className="text-rose-400">PDF dışındaki dosyalar desteklenmez</span>
              ) : (
                <span className="text-indigo-400">PDF dosyalarınızı buraya bırakın</span>
              )
            ) : (
              <span>
                PDF dosyalarınızı buraya sürükleyin veya <span className="text-indigo-400 group-hover:underline">dosya seçin</span>
              </span>
            )}
          </h3>

          <p className="text-xs md:text-sm text-neutral-400 leading-relaxed">
            Birleştirmek istediğiniz PDF belgelerini yükleyin. {config.maxSizeInMB > 0 ? `Dosya başına maksimum ${config.maxSizeInMB} MB.` : 'Sınırsız dosya boyutu & sınırsız PDF adedi.'}
          </p>
        </div>

        {/* Validation Specs / Badges & Google Drive CTA */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-neutral-800/80 border border-neutral-700 text-neutral-300 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            Yalnızca .pdf formatı
          </span>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-neutral-800/80 border border-neutral-700 text-neutral-300 font-medium">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            {config.maxSizeInMB > 0 ? `Maks: ${config.maxSizeInMB} MB / dosya` : 'Limitsiz Boyut & Sınırsız PDF'}
          </span>

          {config.verifyPdfHeader && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-neutral-800/80 border border-neutral-700 text-neutral-400 font-mono text-[11px]">
              %PDF- doğrulama aktif
            </span>
          )}

          {onOpenGoogleDrive && (
            <button
              id="btn-dropzone-gdrive"
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenGoogleDrive();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-indigo-950/70 hover:bg-indigo-900 border border-indigo-700/80 text-indigo-200 font-medium transition-all shadow-sm cursor-pointer"
            >
              <HardDrive className="w-3.5 h-3.5 text-indigo-400" />
              <span>Google Drive'dan Seç</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
