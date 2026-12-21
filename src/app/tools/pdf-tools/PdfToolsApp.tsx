"use client";

import React, { useState, useCallback } from 'react';
import {
  FileCheck2,
  AlertCircle,
  RotateCcw,
  Sparkles,
  Layers,
  HardDrive,
  Info,
  CheckCircle2,
  Combine,
  ArrowDownUp,
  ArrowUpDown,
  RotateCw,
  Minimize2,
  Scissors,
  ImageIcon,
  History,
} from 'lucide-react';
import {
  PDFFileItem,
  ValidationConfig,
  MergedPDFResult,
  AppTab,
  HistorySourceFile,
} from './types';
import {
  validateAndInspectPDF,
  createPDFFileItem,
  formatFileSize,
  mergePDFs,
} from './utils/fileHelpers';
import { addHistoryItem } from './utils/historyDb';
import { PDFDropzone } from './components/PDFDropzone';
import { PDFFileCard } from './components/PDFFileCard';
import { PDFPreviewModal } from './components/PDFPreviewModal';
import { MergeResultCard } from './components/MergeResultCard';
import { ValidationConfigPanel } from './components/ValidationConfigPanel';
import { SplitView } from './components/SplitView';
import { CompressView } from './components/CompressView';
import { RotateView } from './components/RotateView';
import { ImageToPdfView } from './components/ImageToPdfView';
import { HistoryView } from './components/HistoryView';
import './pdf-tools.css';

const DEFAULT_CONFIG: ValidationConfig = {
  maxSizeInMB: 0, // 0 = Sınırsız (Limitsiz dosya boyutu)
  allowedMimeTypes: ['application/pdf'],
  allowedExtensions: ['.pdf'],
  maxFiles: 0, // 0 = Sınırsız dosya adedi
  allowMultiple: true,
  verifyPdfHeader: true,
};

export default function PdfToolsApp() {
  const [activeTab, setActiveTab] = useState<AppTab>('merge');
  const [config, setConfig] = useState<ValidationConfig>(DEFAULT_CONFIG);
  const [files, setFiles] = useState<PDFFileItem[]>([]);
  const [previewItem, setPreviewItem] = useState<PDFFileItem | null>(null);
  const [isMerging, setIsMerging] = useState<boolean>(false);
  const [mergeProgress, setMergeProgress] = useState<number>(0);
  const [mergeStepText, setMergeStepText] = useState<string>('');
  const [mergedResult, setMergedResult] = useState<MergedPDFResult | null>(null);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  // States for opening history items in tools
  const [initialSplitFile, setInitialSplitFile] = useState<File | null>(null);
  const [initialCompressFiles, setInitialCompressFiles] = useState<File[]>([]);
  const [initialRotateFile, setInitialRotateFile] = useState<File | null>(null);
  const [initialImageFiles, setInitialImageFiles] = useState<File[]>([]);

  const showNotification = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification((current) => (current?.message === message ? null : current));
    }, 4000);
  }, []);

  // Handle incoming files for merge tab
  const handleFilesSelected = useCallback(
    async (incomingFiles: File[]) => {
      if (incomingFiles.length === 0) return;

      const filesToProcess = config.allowMultiple
        ? incomingFiles
        : [incomingFiles[0]];

      const currentNames = files.map((f) => f.name);
      const newItems: PDFFileItem[] = [];

      let validCount = 0;
      let invalidCount = 0;

      for (const file of filesToProcess) {
        const validation = await validateAndInspectPDF(file, config, currentNames);
        const item = createPDFFileItem(file, validation);
        newItems.push(item);
        if (item.isValid) {
          validCount++;
          currentNames.push(file.name);
        } else {
          invalidCount++;
        }
      }

      setFiles((prev) => (config.allowMultiple ? [...prev, ...newItems] : newItems));

      if (invalidCount > 0 && validCount > 0) {
        showNotification(
          'info',
          `${validCount} geçerli PDF eklendi; ${invalidCount} dosya doğrulanamadı.`
        );
      } else if (invalidCount > 0) {
        showNotification('error', `${invalidCount} dosya doğrulama testlerini geçemedi.`);
      } else {
        showNotification(
          'success',
          `${validCount} adet PDF başarıyla sıraya eklendi.`
        );
      }
    },
    [config, files, showNotification]
  );

  // Remove single file
  const handleRemoveFile = (id: string) => {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((f) => f.id !== id);
    });
  };

  // Clear all files
  const handleClearAll = () => {
    files.forEach((f) => {
      if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
    });
    setFiles([]);
    setMergedResult(null);
    showNotification('info', 'PDF listesi temizlendi.');
  };

  // Move item up in the list
  const handleMoveUp = (index: number) => {
    if (index <= 0) return;
    setFiles((prev) => {
      const updated = [...prev];
      const temp = updated[index];
      updated[index] = updated[index - 1];
      updated[index - 1] = temp;
      return updated;
    });
  };

  // Move item down in the list
  const handleMoveDown = (index: number) => {
    if (index >= files.length - 1) return;
    setFiles((prev) => {
      const updated = [...prev];
      const temp = updated[index];
      updated[index] = updated[index + 1];
      updated[index + 1] = temp;
      return updated;
    });
  };

  // Invert order
  const handleReverseOrder = () => {
    setFiles((prev) => [...prev].reverse());
    showNotification('info', 'Sıralama tersine çevrildi.');
  };

  // Sort alphabetically by filename
  const handleSortByName = () => {
    setFiles((prev) =>
      [...prev].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
    );
    showNotification('info', 'Dosyalar alfabetik olarak sıralandı.');
  };

  // Perform Merge using pdf-lib
  const handleMergePDFs = async () => {
    const validFiles = files.filter((f) => f.isValid);
    if (validFiles.length < 2) {
      showNotification('error', 'Birleştirme yapabilmek için en az 2 geçerli PDF dosyası yüklemelisiniz.');
      return;
    }

    try {
      setIsMerging(true);
      setMergeProgress(10);
      setMergeStepText('PDF dosyaları okunuyor...');

      const result = await mergePDFs(
        validFiles,
        'birlestirilmis-dokuman.pdf',
        (prog, stepText) => {
          setMergeProgress(prog);
          setMergeStepText(stepText);
        }
      );

      setMergedResult(result);
      setFiles((prev) =>
        prev.map((f) => (f.isValid ? { ...f, status: 'completed' } : f))
      );

      // Save to History
      try {
        await addHistoryItem({
          category: 'merge',
          title: `PDF Birleştirme (${result.fileName})`,
          fileName: result.fileName,
          fileBlob: result.blob,
          fileSize: result.totalSize,
          formattedSize: result.formattedSize,
          pageCount: result.totalPageCount,
          metadata: {
            notes: `${validFiles.length} PDF birleştirildi`,
          },
          sourceFiles: validFiles.map((f) => ({
            name: f.name,
            size: f.size,
            type: f.file.type,
            blob: f.file,
          })),
        });
      } catch (histErr) {
        console.error('Geçmişe kaydedilemedi:', histErr);
      }

      showNotification('success', 'Tüm PDF sayfaları başarıyla sıralı olarak birleştirildi!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Bilinmeyen hata';
      showNotification('error', `Birleştirme hatası: ${msg}`);
    } finally {
      setIsMerging(false);
    }
  };

  // Open history item into appropriate tool
  const handleOpenInTool = async (
    targetTab: AppTab,
    fileBlob: Blob,
    fileName: string,
    sourceFiles?: HistorySourceFile[]
  ) => {
    if (targetTab === 'merge') {
      files.forEach((f) => {
        if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
      });
      if (mergedResult?.url) {
        URL.revokeObjectURL(mergedResult.url);
      }
      setMergedResult(null);

      if (sourceFiles && sourceFiles.length > 0) {
        const reconstructed: File[] = [];
        for (const sf of sourceFiles) {
          if (sf.blob) {
            reconstructed.push(new File([sf.blob], sf.name, { type: sf.type || 'application/pdf' }));
          }
        }
        if (reconstructed.length > 0) {
          const newItems: PDFFileItem[] = [];
          const currentNames: string[] = [];
          for (const file of reconstructed) {
            const validation = await validateAndInspectPDF(file, config, currentNames);
            const item = createPDFFileItem(file, validation);
            newItems.push(item);
            if (item.isValid) {
              currentNames.push(file.name);
            }
          }
          setFiles(newItems);
          setActiveTab('merge');
          showNotification('info', `"${fileName}" işlemindeki ${reconstructed.length} kaynak dosya Birleştirme sırasına yüklendi.`);
          return;
        }
      }
      const single = new File([fileBlob], fileName, { type: 'application/pdf' });
      const validation = await validateAndInspectPDF(single, config, []);
      const item = createPDFFileItem(single, validation);
      setFiles([item]);
      setActiveTab('merge');
      showNotification('info', `"${fileName}" Birleştirme sırasına yüklendi.`);
    } else if (targetTab === 'split') {
      const file = new File([fileBlob], fileName, { type: 'application/pdf' });
      setInitialSplitFile(file);
      setActiveTab('split');
      showNotification('info', `"${fileName}" Bölme aracında açıldı.`);
    } else if (targetTab === 'compress') {
      const file = new File([fileBlob], fileName, { type: 'application/pdf' });
      setInitialCompressFiles([file]);
      setActiveTab('compress');
      showNotification('info', `"${fileName}" Sıkıştırma aracında açıldı.`);
    } else if (targetTab === 'rotate') {
      const file = new File([fileBlob], fileName, { type: 'application/pdf' });
      setInitialRotateFile(file);
      setActiveTab('rotate');
      showNotification('info', `"${fileName}" Sayfa Döndürme aracında açıldı.`);
    } else if (targetTab === 'image_to_pdf') {
      if (sourceFiles && sourceFiles.length > 0) {
        const imgFiles: File[] = [];
        for (const sf of sourceFiles) {
          if (sf.blob) {
            imgFiles.push(new File([sf.blob], sf.name, { type: sf.blob.type || 'image/jpeg' }));
          }
        }
        if (imgFiles.length > 0) {
          setInitialImageFiles(imgFiles);
          setActiveTab('image_to_pdf');
          showNotification('info', `"${fileName}" kaynak görselleri Fotoğraftan PDF aracına yüklendi.`);
          return;
        }
      }
      setActiveTab('image_to_pdf');
    }
  };

  // Reset merge to start fresh
  const handleResetMerge = () => {
    if (mergedResult?.url) {
      URL.revokeObjectURL(mergedResult.url);
    }
    setMergedResult(null);
    setFiles((prev) =>
      prev.map((f) => (f.isValid ? { ...f, status: 'ready' } : f))
    );
  };

  // Aggregate stats for merge
  const totalFiles = files.length;
  const validFiles = files.filter((f) => f.isValid);
  const invalidFiles = files.filter((f) => !f.isValid);
  const totalSizeBytes = files.reduce((acc, f) => acc + f.size, 0);
  const totalEstimatedPages = validFiles.reduce((acc, f) => acc + (f.pageCount || 1), 0);

  return (
    <div className="pdf-tools-scope rounded-2xl border border-neutral-800 bg-neutral-950 text-neutral-100 flex flex-col font-sans selection:bg-indigo-900 selection:text-indigo-200 overflow-hidden shadow-sm">
      <div id="app-root" className="flex flex-col">
        {/* Tool Workspace Header */}
        <div
          id="main-header"
          className="border-b border-neutral-800 bg-neutral-900/80"
        >
          <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-950 border border-indigo-800/80 flex items-center justify-center text-indigo-400 shadow-sm shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold tracking-tight text-neutral-100 flex flex-wrap items-center gap-2">
                  PDF Araçları &amp; Düzenleyici
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800 font-mono">
                    Sınırsız / Yerel
                  </span>
                </h2>
                <p className="text-[11px] text-neutral-400">
                  Birleştirme, Bölme, Sıkıştırma, Sayfa Döndürme ve Fotoğraftan PDF
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/70 border border-emerald-800 text-[11px] font-mono text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                %100 Tarayıcıda İşlenir
              </span>
            </div>
          </div>

          {/* Navigation Category Tabs */}
          <div className="border-t border-neutral-800/80 bg-neutral-950/60 px-4">
            <div className="flex items-center space-x-1.5 overflow-x-auto">
              <button
                id="tab-merge"
                type="button"
                onClick={() => setActiveTab('merge')}
                className={`py-3 px-3.5 text-xs font-semibold flex items-center gap-2 border-b-2 whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'merge'
                    ? 'border-indigo-500 text-indigo-300 bg-indigo-950/20'
                    : 'border-transparent text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900/50'
                }`}
              >
                <Combine className="w-4 h-4" />
                <span>PDF Birleştirme</span>
              </button>

              <button
                id="tab-split"
                type="button"
                onClick={() => setActiveTab('split')}
                className={`py-3 px-3.5 text-xs font-semibold flex items-center gap-2 border-b-2 whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'split'
                    ? 'border-indigo-500 text-indigo-300 bg-indigo-950/20'
                    : 'border-transparent text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900/50'
                }`}
              >
                <Scissors className="w-4 h-4" />
                <span>PDF Bölme (Split)</span>
              </button>

              <button
                id="tab-compress"
                type="button"
                onClick={() => setActiveTab('compress')}
                className={`py-3 px-3.5 text-xs font-semibold flex items-center gap-2 border-b-2 whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'compress'
                    ? 'border-indigo-500 text-indigo-300 bg-indigo-950/20'
                    : 'border-transparent text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900/50'
                }`}
              >
                <Minimize2 className="w-4 h-4" />
                <span>PDF Sıkıştırma</span>
              </button>

              <button
                id="tab-rotate"
                type="button"
                onClick={() => setActiveTab('rotate')}
                className={`py-3 px-3.5 text-xs font-semibold flex items-center gap-2 border-b-2 whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'rotate'
                    ? 'border-indigo-500 text-indigo-300 bg-indigo-950/20'
                    : 'border-transparent text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900/50'
                }`}
              >
                <RotateCw className="w-4 h-4" />
                <span>Sayfa Döndürme</span>
              </button>

              <button
                id="tab-image-to-pdf"
                type="button"
                onClick={() => setActiveTab('image_to_pdf')}
                className={`py-3 px-3.5 text-xs font-semibold flex items-center gap-2 border-b-2 whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'image_to_pdf'
                    ? 'border-indigo-500 text-indigo-300 bg-indigo-950/20'
                    : 'border-transparent text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900/50'
                }`}
              >
                <ImageIcon className="w-4 h-4" />
                <span>Fotoğraftan PDF</span>
              </button>

              <button
                id="tab-history"
                type="button"
                onClick={() => setActiveTab('history')}
                className={`py-3 px-3.5 text-xs font-semibold flex items-center gap-2 border-b-2 whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'history'
                    ? 'border-amber-500 text-amber-300 bg-amber-950/20'
                    : 'border-transparent text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900/50'
                }`}
              >
                <History className="w-4 h-4 text-amber-400" />
                <span>Geçmiş</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div id="main-content" className="flex-1 w-full px-5 py-6 space-y-6">
          {/* Floating Notification Toast */}
          {notification && (
            <div
              id="notification-toast"
              className={`
                p-3.5 rounded-xl border text-xs flex items-center justify-between transition-all shadow-lg
                ${
                  notification.type === 'success'
                    ? 'bg-emerald-950/90 border-emerald-800 text-emerald-200'
                    : notification.type === 'error'
                    ? 'bg-rose-950/90 border-rose-800 text-rose-200'
                    : 'bg-indigo-950/90 border-indigo-800 text-indigo-200'
                }
              `}
            >
              <div className="flex items-center gap-2">
                {notification.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                ) : notification.type === 'error' ? (
                  <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                ) : (
                  <Info className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                )}
                <span>{notification.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setNotification(null)}
                className="text-neutral-400 hover:text-neutral-200 ml-3 text-xs"
              >
                Kapat
              </button>
            </div>
          )}

          {/* TAB 1: PDF MERGE */}
          {activeTab === 'merge' && (
            <div className="space-y-6 animate-fadeIn">
              {/* Show Merged Result Prominently if Available */}
              {mergedResult && (
                <MergeResultCard
                  result={mergedResult}
                  onReset={handleResetMerge}
                  onPreview={() =>
                    setPreviewItem({
                      id: 'merged_preview',
                      file: new File([mergedResult.blob], mergedResult.fileName, {
                        type: 'application/pdf',
                      }),
                      name: mergedResult.fileName,
                      size: mergedResult.totalSize,
                      formattedSize: mergedResult.formattedSize,
                      lastModified: mergedResult.createdAt,
                      previewUrl: mergedResult.url,
                      status: 'completed',
                      progress: 100,
                      errors: [],
                      isValid: true,
                      pageCount: mergedResult.totalPageCount,
                    })
                  }
                />
              )}

              {/* Validation Configuration Accordion/Panel */}
              <ValidationConfigPanel
                config={config}
                onChange={setConfig}
                disabled={isMerging}
              />

              {/* Drag-and-Drop Area */}
              <section id="dropzone-section" aria-label="PDF Dosyası Yükleme">
                <PDFDropzone
                  onFilesSelected={handleFilesSelected}
                  config={config}
                  disabled={isMerging}
                />
              </section>

              {/* Merge Progress Overlay / Card during merging */}
              {isMerging && (
                <div
                  id="merge-progress-card"
                  className="p-6 rounded-2xl bg-indigo-950/40 border border-indigo-800/80 space-y-4 animate-pulse"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <RotateCw className="w-5 h-5 text-indigo-400 animate-spin" />
                      <div>
                        <h3 className="text-sm font-semibold text-neutral-100">
                          PDF Sayfaları Birleştiriliyor...
                        </h3>
                        <p className="text-xs text-indigo-300 font-mono mt-0.5">{mergeStepText}</p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-indigo-400 font-mono">
                      %{mergeProgress}
                    </span>
                  </div>

                  <div className="w-full bg-neutral-800 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-indigo-500 h-2 rounded-full transition-all duration-300 ease-out"
                      style={{ width: `${mergeProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Selected Files Section & Sequencing Controls */}
              {totalFiles > 0 && (
                <section id="selected-files-section" className="space-y-4 pt-2">
                  {/* Header & Sequencing Actions */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-neutral-800">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-neutral-100">
                          Birleştirilecek PDF Listesi ({totalFiles})
                        </h3>

                        {validFiles.length > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-950 text-emerald-400 border border-emerald-800">
                            {validFiles.length} geçerli
                          </span>
                        )}

                        {invalidFiles.length > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-rose-950 text-rose-400 border border-rose-800">
                            {invalidFiles.length} geçersiz
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-neutral-400">
                        Dosyalar yukarıdan aşağıya doğru sıralı olarak birleştirilecektir. Sıralamayı değiştirmek için oklara tıklayabilirsiniz.
                      </p>
                    </div>

                    {/* Sorting & Merge CTA Button */}
                    <div className="flex items-center gap-2 flex-wrap">
                      {validFiles.length >= 2 && (
                        <button
                          id="btn-merge-all"
                          type="button"
                          onClick={handleMergePDFs}
                          disabled={isMerging || validFiles.length < 2}
                          className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition-colors flex items-center gap-2 shadow-lg disabled:opacity-50"
                        >
                          <Combine className="w-4 h-4" />
                          <span>PDF&apos;leri Sıralı Birleştir ({validFiles.length})</span>
                        </button>
                      )}

                      <button
                        id="btn-sort-name"
                        type="button"
                        onClick={handleSortByName}
                        disabled={isMerging}
                        title="Ada göre alfabetik sırala"
                        className="px-2.5 py-2 rounded-xl text-xs font-medium bg-neutral-900 border border-neutral-800 hover:border-neutral-700 text-neutral-300 transition-colors flex items-center gap-1.5"
                      >
                        <ArrowDownUp className="w-3.5 h-3.5 text-neutral-400" />
                        <span>A-Z</span>
                      </button>

                      <button
                        id="btn-reverse-order"
                        type="button"
                        onClick={handleReverseOrder}
                        disabled={isMerging}
                        title="Sırayı tersine çevir"
                        className="px-2.5 py-2 rounded-xl text-xs font-medium bg-neutral-900 border border-neutral-800 hover:border-neutral-700 text-neutral-300 transition-colors flex items-center gap-1.5"
                      >
                        <ArrowUpDown className="w-3.5 h-3.5 text-neutral-400" />
                        <span>Ters Çevir</span>
                      </button>

                      <button
                        id="btn-clear-all"
                        type="button"
                        onClick={handleClearAll}
                        disabled={isMerging}
                        className="px-2.5 py-2 rounded-xl text-xs font-medium bg-neutral-900 border border-neutral-800 hover:border-neutral-700 text-neutral-300 hover:text-rose-400 transition-colors flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Temizle</span>
                      </button>
                    </div>
                  </div>

                  {/* Metrics Overview Bar */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3.5 rounded-xl bg-neutral-900/60 border border-neutral-800">
                      <span className="text-[11px] text-neutral-400 block">Toplam Dosya Hacmi</span>
                      <span className="text-xs font-semibold text-neutral-200 flex items-center gap-1 mt-1">
                        <HardDrive className="w-3.5 h-3.5 text-indigo-400" />
                        {formatFileSize(totalSizeBytes)}
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-neutral-900/60 border border-neutral-800">
                      <span className="text-[11px] text-neutral-400 block">Toplam Sayfa Sayısı</span>
                      <span className="text-xs font-semibold text-neutral-200 flex items-center gap-1 mt-1">
                        <Layers className="w-3.5 h-3.5 text-indigo-400" />
                        {totalEstimatedPages} Sayfa (Tahmini)
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-neutral-900/60 border border-neutral-800">
                      <span className="text-[11px] text-neutral-400 block">Doğrulama Durumu</span>
                      <span className="text-xs font-semibold text-neutral-200 flex items-center gap-1 mt-1">
                        <FileCheck2 className="w-3.5 h-3.5 text-emerald-400" />
                        {validFiles.length}/{totalFiles} Geçerli
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-neutral-900/60 border border-neutral-800">
                      <span className="text-[11px] text-neutral-400 block">Çıktı Formatı</span>
                      <span className="text-xs font-semibold text-neutral-200 flex items-center gap-1 mt-1">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                        Tekil .PDF Belgesi
                      </span>
                    </div>
                  </div>

                  {/* Reorderable File Cards List */}
                  <div id="pdf-cards-list" className="space-y-3">
                    {files.map((fileItem, index) => (
                      <PDFFileCard
                        key={fileItem.id}
                        item={fileItem}
                        index={index}
                        totalCount={files.length}
                        onRemove={handleRemoveFile}
                        onPreview={(item) => setPreviewItem(item)}
                        onMoveUp={handleMoveUp}
                        onMoveDown={handleMoveDown}
                      />
                    ))}
                  </div>

                  {/* Merge CTA at bottom of long list */}
                  {validFiles.length >= 2 && (
                    <div className="pt-2 flex items-center justify-center">
                      <button
                        id="btn-merge-all-bottom"
                        type="button"
                        onClick={handleMergePDFs}
                        disabled={isMerging}
                        className="w-full sm:w-auto px-8 py-3 rounded-xl text-sm font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-xl flex items-center justify-center gap-2"
                      >
                        <Combine className="w-5 h-5" />
                        <span>Sıralı Olarak {validFiles.length} PDF&apos;i Birleştir</span>
                      </button>
                    </div>
                  )}
                </section>
              )}

              {/* Empty State Instruction Note */}
              {totalFiles === 0 && !mergedResult && (
                <div
                  id="empty-state-card"
                  className="p-5 rounded-2xl bg-neutral-900/40 border border-neutral-800/80 text-neutral-400 text-xs flex items-start gap-3"
                >
                  <Info className="w-4 h-4 text-indigo-400 flex-shrink-0 mt-0.5" />
                  <div className="space-y-1.5">
                    <p className="font-medium text-neutral-200 text-sm">
                      PDF Birleştirme Nasıl Çalışır?
                    </p>
                    <ul className="list-disc list-inside text-neutral-400 space-y-1 text-xs">
                      <li>Birleştirmek istediğiniz PDF belgelerini sürükleyip bırakın veya cihazınızdan seçin.</li>
                      <li>Listede görünen <code className="text-neutral-200">#1, #2, #3</code> sıra numaraları sayfaların birleşme sırasını belirler.</li>
                      <li>Yukarı / Aşağı oklarıyla dosyaların yerini değiştirebilir veya <strong>A-Z / Ters Çevir</strong> butonlarını kullanabilirsiniz.</li>
                      <li><strong>&quot;PDF&apos;leri Sıralı Birleştir&quot;</strong> butonuna tıkladığınızda tüm sayfalar tek bir PDF olarak tarayıcınızda derlenir ve hemen indirebilirsiniz.</li>
                    </ul>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: PDF SPLIT */}
          {activeTab === 'split' && (
            <SplitView
              onNotify={showNotification}
              initialFile={initialSplitFile}
            />
          )}

          {/* TAB 3: PDF COMPRESS */}
          {activeTab === 'compress' && (
            <CompressView
              onNotify={showNotification}
              initialFiles={initialCompressFiles}
            />
          )}

          {/* TAB 4: PDF ROTATE */}
          {activeTab === 'rotate' && (
            <RotateView
              onNotify={showNotification}
              initialFile={initialRotateFile}
            />
          )}

          {/* TAB 5: IMAGE TO PDF */}
          {activeTab === 'image_to_pdf' && (
            <ImageToPdfView
              onNotify={showNotification}
              onPreviewPDF={(item) => setPreviewItem(item)}
              initialFiles={initialImageFiles}
            />
          )}

          {/* TAB 6: HISTORY */}
          {activeTab === 'history' && (
            <HistoryView
              onNotify={showNotification}
              onPreviewPDF={(item) => setPreviewItem(item)}
              onOpenInTool={handleOpenInTool}
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          )}
        </div>

        {/* Workspace Footer */}
        <div
          id="app-footer"
          className="border-t border-neutral-800/80 py-3 px-5 text-center text-xs text-neutral-500"
        >
          Yerel PDF Araçları (Birleştirme, Bölme, Sıkıştırma, Döndürme &amp; Fotoğraftan PDF) • Sınırsız &amp; Tarayıcıda Güvenli
        </div>
      </div>

      {/* PDF Inspection / Preview Modal */}
      <PDFPreviewModal item={previewItem} onClose={() => setPreviewItem(null)} />
    </div>
  );
}
