import React, { useState, useEffect } from 'react';
import {
  Minimize2,
  Download,
  FileCheck2,
  HardDrive,
  Sparkles,
  TrendingDown,
  RefreshCw,
  ExternalLink,
  Trash2,
  Play,
  CheckCircle2,
  AlertCircle,
  Plus,
  ArrowRight
} from 'lucide-react';
import { CompressedPDFResult, CompressionOptions } from '../types';
import { compressPDF, formatFileSize } from '../utils/fileHelpers';
import { PDFDropzone } from './PDFDropzone';
import { addHistoryItem } from '../utils/historyDb';

interface CompressItem {
  id: string;
  file: File;
  name: string;
  size: number;
  formattedSize: string;
  status: 'idle' | 'processing' | 'completed' | 'error';
  progress: number;
  progressStep: string;
  result?: CompressedPDFResult;
  error?: string;
  outputName: string;
}

interface CompressViewProps {
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
  onOpenGoogleDrive?: (onSelect: (files: File[]) => void) => void;
  onSaveToDrive?: (blob: Blob, fileName: string) => void;
  initialFiles?: File[];
}

export const CompressView: React.FC<CompressViewProps> = ({
  onNotify,
  onOpenGoogleDrive,
  onSaveToDrive,
  initialFiles,
}) => {
  const [items, setItems] = useState<CompressItem[]>([]);
  const [options, setOptions] = useState<CompressionOptions>({
    level: 'medium',
    removeMetadata: true,
    cleanAnnotations: false,
  });
  const [isBatchProcessing, setIsBatchProcessing] = useState(false);

  useEffect(() => {
    if (initialFiles && initialFiles.length > 0) {
      const validFiles = initialFiles.filter(
        (f) => f.name.toLowerCase().endsWith('.pdf') || f.type === 'application/pdf'
      );
      if (validFiles.length > 0) {
        const newItems: CompressItem[] = validFiles.map((file, idx) => ({
          id: `comp_${Date.now()}_${idx}_${Math.random().toString(36).substr(2, 5)}`,
          file,
          name: file.name,
          size: file.size,
          formattedSize: formatFileSize(file.size),
          status: 'idle',
          progress: 0,
          progressStep: 'Sıkıştırmaya hazır',
          outputName: `sikistirilmis_${file.name}`,
        }));
        setItems(newItems);
      }
    }
  }, [initialFiles]);

  // Handle incoming multiple files
  const handleFilesSelected = (files: File[]) => {
    if (files.length === 0) return;

    const validFiles = files.filter(
      (f) => f.name.toLowerCase().endsWith('.pdf') || f.type === 'application/pdf'
    );

    if (validFiles.length === 0) {
      onNotify('error', 'Lütfen geçerli PDF dosyaları seçin.');
      return;
    }

    const newItems: CompressItem[] = validFiles.map((file, idx) => ({
      id: `comp_${Date.now()}_${idx}_${Math.random().toString(36).substr(2, 5)}`,
      file,
      name: file.name,
      size: file.size,
      formattedSize: formatFileSize(file.size),
      status: 'idle',
      progress: 0,
      progressStep: 'Sıkıştırmaya hazır',
      outputName: `sikistirilmis_${file.name}`,
    }));

    setItems((prev) => [...prev, ...newItems]);
    onNotify('success', `${validFiles.length} adet PDF sıkıştırma listesine eklendi.`);
  };

  // Compress a single item
  const compressSingleItem = async (itemId: string, customItemsList?: CompressItem[]) => {
    const currentList = customItemsList || items;
    const target = currentList.find((i) => i.id === itemId);
    if (!target) return;

    setItems((prev) =>
      prev.map((i) =>
        i.id === itemId
          ? { ...i, status: 'processing', progress: 10, progressStep: 'Başlatılıyor...' }
          : i
      )
    );

    try {
      const result = await compressPDF(
        {
          id: target.id,
          file: target.file,
          name: target.name,
          size: target.size,
          formattedSize: target.formattedSize,
          lastModified: target.file.lastModified,
          status: 'processing',
          progress: 0,
          errors: [],
          isValid: true,
        },
        options,
        target.outputName,
        (prog, step) => {
          setItems((prev) =>
            prev.map((i) =>
              i.id === itemId ? { ...i, progress: prog, progressStep: step } : i
            )
          );
        }
      );

      setItems((prev) =>
        prev.map((i) =>
          i.id === itemId
            ? {
                ...i,
                status: 'completed',
                progress: 100,
                progressStep: 'Sıkıştırma tamamlandı',
                result,
              }
            : i
        )
      );

      // Save to History
      try {
        await addHistoryItem({
          category: 'compress',
          title: `PDF Sıkıştırma (${result.fileName})`,
          fileName: result.fileName,
          fileBlob: result.blob,
          fileSize: result.compressedSize,
          formattedSize: result.compressedFormattedSize,
          metadata: {
            originalSize: result.originalSize,
            formattedOriginalSize: result.originalFormattedSize,
            compressionRatio: `%${result.savingsPercentage}`,
          },
          sourceFiles: [{ name: target.name, size: target.size, blob: target.file }],
        });
      } catch (histErr) {
        console.error('Geçmişe kaydedilemedi:', histErr);
      }

      onNotify('success', `"${target.name}" başarıyla sıkıştırıldı! (%${result.savingsPercentage} kazanç)`);
    } catch (err: any) {
      setItems((prev) =>
        prev.map((i) =>
          i.id === itemId
            ? {
                ...i,
                status: 'error',
                progress: 0,
                progressStep: 'Hata oluştu',
                error: err.message || 'Sıkıştırma başarısız oldu.',
              }
            : i
        )
      );
      onNotify('error', `"${target.name}" sıkıştırılamadı: ${err.message}`);
    }
  };

  // Compress all pending items sequentially
  const handleCompressAll = async () => {
    const pendingItems = items.filter((i) => i.status !== 'completed' && i.status !== 'processing');
    if (pendingItems.length === 0) {
      onNotify('info', 'Sıkıştırılacak yeni dosya bulunmuyor.');
      return;
    }

    setIsBatchProcessing(true);
    for (const item of pendingItems) {
      await compressSingleItem(item.id);
    }
    setIsBatchProcessing(false);
    onNotify('success', 'Tüm seçili PDF dosyalarının sıkıştırma işlemi tamamlandı!');
  };

  // Remove single item
  const handleRemoveItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.result?.url) {
        URL.revokeObjectURL(target.result.url);
      }
      return prev.filter((i) => i.id !== id);
    });
  };

  // Clear all items
  const handleClearAll = () => {
    items.forEach((i) => {
      if (i.result?.url) URL.revokeObjectURL(i.result.url);
    });
    setItems([]);
    onNotify('info', 'Sıkıştırma listesi temizlendi.');
  };

  // Download single item
  const handleDownloadItem = (item: CompressItem) => {
    if (!item.result) return;
    let fileName = item.outputName.trim() || item.result.fileName;
    if (!fileName.toLowerCase().endsWith('.pdf')) {
      fileName = `${fileName}.pdf`;
    }

    const a = document.createElement('a');
    a.href = item.result.url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Download all completed items
  const handleDownloadAll = () => {
    const completed = items.filter((i) => i.status === 'completed' && i.result);
    if (completed.length === 0) {
      onNotify('error', 'İndirilecek sıkıştırılmış dosya bulunmuyor.');
      return;
    }

    completed.forEach((item, index) => {
      setTimeout(() => {
        handleDownloadItem(item);
      }, index * 300);
    });

    onNotify('success', `${completed.length} adet sıkıştırılmış PDF indiriliyor...`);
  };

  // Metrics calculation
  const totalCount = items.length;
  const completedItems = items.filter((i) => i.status === 'completed' && i.result);
  const pendingCount = items.filter((i) => i.status === 'idle' || i.status === 'error').length;
  const isAnyProcessing = isBatchProcessing || items.some((i) => i.status === 'processing');

  const totalOriginalBytes = items.reduce((sum, i) => sum + i.size, 0);
  const totalCompressedBytes = completedItems.reduce((sum, i) => sum + (i.result?.compressedSize || i.size), 0);
  const completedOriginalBytes = completedItems.reduce((sum, i) => sum + i.size, 0);

  const totalSavingsBytes = Math.max(0, completedOriginalBytes - totalCompressedBytes);
  const totalSavingsPercentage =
    completedOriginalBytes > 0
      ? Math.max(0, parseFloat(((totalSavingsBytes / completedOriginalBytes) * 100).toFixed(1)))
      : 0;

  return (
    <div id="compress-view-container" className="space-y-6 animate-fadeIn">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-neutral-900/50 border border-neutral-800">
        <div>
          <h2 className="text-base font-semibold text-neutral-100 flex items-center gap-2">
            <Minimize2 className="w-5 h-5 text-indigo-400" />
            Toplu ve Ayrı Ayrı PDF Sıkıştırma
          </h2>
          <p className="text-xs text-neutral-400 mt-1">
            Birden fazla PDF belgesi seçin; her birini bağımsız olarak veya tek tıkla topluca sıkıştırıp boyutunu küçültün.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 text-[11px] font-mono">
            Çoklu Dosya Destekli
          </span>
        </div>
      </div>

      {/* Dropzone for multi-file upload */}
      <PDFDropzone
        onFilesSelected={handleFilesSelected}
        onOpenGoogleDrive={
          onOpenGoogleDrive ? () => onOpenGoogleDrive(handleFilesSelected) : undefined
        }
        config={{
          maxSizeInMB: 0,
          allowedMimeTypes: ['application/pdf'],
          allowedExtensions: ['.pdf'],
          maxFiles: 0,
          allowMultiple: true,
          verifyPdfHeader: true,
        }}
        disabled={isAnyProcessing}
      />

      {/* Global Compression Settings */}
      {totalCount > 0 && (
        <div className="p-5 rounded-2xl bg-neutral-900/60 border border-neutral-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-neutral-300 uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              Sıkıştırma Seviyesi &amp; Ayarları
            </h3>
            <span className="text-[11px] text-neutral-400">Tüm dosyalara uygulanır</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setOptions((prev) => ({ ...prev, level: 'low' }))}
              className={`p-3.5 rounded-xl border text-left transition-all ${
                options.level === 'low'
                  ? 'bg-indigo-950/80 border-indigo-600 ring-2 ring-indigo-500/20'
                  : 'bg-neutral-900 border-neutral-800 hover:border-neutral-700'
              }`}
            >
              <div className="text-xs font-bold text-neutral-200">Hafif Sıkıştırma</div>
              <div className="text-[11px] text-neutral-400 mt-1">Maksimum görsel kalitesi, temel akış optimizasyonu.</div>
            </button>

            <button
              type="button"
              onClick={() => setOptions((prev) => ({ ...prev, level: 'medium' }))}
              className={`p-3.5 rounded-xl border text-left transition-all ${
                options.level === 'medium'
                  ? 'bg-indigo-950/80 border-indigo-600 ring-2 ring-indigo-500/20'
                  : 'bg-neutral-900 border-neutral-800 hover:border-neutral-700'
              }`}
            >
              <div className="text-xs font-bold text-neutral-200">Dengeli (Önerilen)</div>
              <div className="text-[11px] text-neutral-400 mt-1">İyi boyut tasarrufu ve tam netlik dengesi.</div>
            </button>

            <button
              type="button"
              onClick={() => setOptions((prev) => ({ ...prev, level: 'high' }))}
              className={`p-3.5 rounded-xl border text-left transition-all ${
                options.level === 'high'
                  ? 'bg-indigo-950/80 border-indigo-600 ring-2 ring-indigo-500/20'
                  : 'bg-neutral-900 border-neutral-800 hover:border-neutral-700'
              }`}
            >
              <div className="text-xs font-bold text-neutral-200">Güçlü Sıkıştırma</div>
              <div className="text-[11px] text-neutral-400 mt-1">Gelişmiş akış ve meta veri temizliği ile yüksek tasarruf.</div>
            </button>
          </div>

          <div className="pt-1 flex flex-col sm:flex-row gap-4 text-xs">
            <label className="flex items-center gap-2 cursor-pointer text-neutral-300">
              <input
                type="checkbox"
                checked={options.removeMetadata}
                onChange={(e) => setOptions((prev) => ({ ...prev, removeMetadata: e.target.checked }))}
                className="rounded border-neutral-700 bg-neutral-800 text-indigo-600 focus:ring-0"
              />
              <span>Meta verileri ve gizli izleri temizle (Boyutu küçültür ve gizliliği korur)</span>
            </label>
          </div>
        </div>
      )}

      {/* Files List & Batch Toolbar */}
      {totalCount > 0 && (
        <div className="space-y-4">
          {/* Header & Global Buttons */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-neutral-800">
            <div>
              <h3 className="text-sm font-semibold text-neutral-100 flex items-center gap-2">
                Sıkıştırılacak PDF Dosyaları ({totalCount})
                {completedItems.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 text-xs font-mono">
                    {completedItems.length}/{totalCount} Tamamlandı
                  </span>
                )}
              </h3>
              <p className="text-xs text-neutral-400 mt-0.5">
                Her dosyayı ayrı ayrı veya "Tümünü Sıkıştır" butonuyla topluca işleyebilirsiniz.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {pendingCount > 0 && (
                <button
                  id="btn-compress-all"
                  type="button"
                  onClick={handleCompressAll}
                  disabled={isAnyProcessing}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors flex items-center gap-2 shadow-lg disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Tümünü Sıkıştır ({pendingCount})</span>
                </button>
              )}

              {completedItems.length > 0 && (
                <button
                  id="btn-download-all-compressed"
                  type="button"
                  onClick={handleDownloadAll}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors flex items-center gap-1.5 shadow-md"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tümünü İndir ({completedItems.length})</span>
                </button>
              )}

              <button
                id="btn-clear-compress-list"
                type="button"
                onClick={handleClearAll}
                disabled={isAnyProcessing}
                className="px-3 py-2 rounded-xl bg-neutral-900 border border-neutral-800 hover:border-neutral-700 text-neutral-400 hover:text-rose-400 text-xs transition-colors flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Temizle</span>
              </button>
            </div>
          </div>

          {/* Aggregated Savings Bar (if at least 1 completed) */}
          {completedItems.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-emerald-950/20 border border-emerald-800/50 animate-fadeIn">
              <div className="space-y-0.5">
                <span className="text-[11px] text-neutral-400">İşlenen Dosyaların Orijinal Boyutu</span>
                <p className="text-sm font-bold text-neutral-200">{formatFileSize(completedOriginalBytes)}</p>
              </div>
              <div className="space-y-0.5">
                <span className="text-[11px] text-neutral-400">Yeni (Sıkıştırılmış) Toplam Boyut</span>
                <p className="text-sm font-bold text-emerald-400">{formatFileSize(totalCompressedBytes)}</p>
              </div>
              <div className="space-y-0.5">
                <span className="text-[11px] text-neutral-400">Toplam Tasarruf</span>
                <p className="text-sm font-bold text-indigo-300 flex items-center gap-1">
                  <TrendingDown className="w-4 h-4 text-emerald-400" />
                  %{totalSavingsPercentage} ({formatFileSize(totalSavingsBytes)} Kazanıldı)
                </p>
              </div>
            </div>
          )}

          {/* Individual PDF File Cards */}
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className={`p-4 rounded-2xl border transition-all ${
                  item.status === 'completed'
                    ? 'bg-neutral-900/90 border-emerald-800/60 shadow-sm'
                    : item.status === 'processing'
                    ? 'bg-indigo-950/30 border-indigo-700/80 shadow-md ring-1 ring-indigo-500/20'
                    : item.status === 'error'
                    ? 'bg-rose-950/20 border-rose-800/60'
                    : 'bg-neutral-900 border-neutral-800 hover:border-neutral-700'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  {/* File Info */}
                  <div className="flex items-center space-x-3 min-w-0 flex-1">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 border ${
                        item.status === 'completed'
                          ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
                          : item.status === 'processing'
                          ? 'bg-indigo-950 text-indigo-400 border-indigo-800 animate-pulse'
                          : 'bg-neutral-800 text-neutral-400 border-neutral-700'
                      }`}
                    >
                      {item.status === 'completed' ? (
                        <FileCheck2 className="w-5 h-5" />
                      ) : (
                        <HardDrive className="w-5 h-5" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-semibold text-neutral-200 truncate">{item.name}</p>
                        {item.status === 'completed' && item.result && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 text-[10px] font-bold">
                            %{item.result.savingsPercentage} Tasarruf
                          </span>
                        )}
                        {item.status === 'error' && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-950 text-rose-400 border border-rose-800 text-[10px]">
                            Hata
                          </span>
                        )}
                      </div>

                      {/* Size Stats */}
                      <div className="text-[11px] text-neutral-400 font-mono mt-0.5 flex items-center gap-2 flex-wrap">
                        <span>Orijinal: <strong className="text-neutral-300">{item.formattedSize}</strong></span>
                        {item.result && (
                          <>
                            <ArrowRight className="w-3 h-3 text-neutral-500" />
                            <span>Yeni: <strong className="text-emerald-400">{item.result.compressedFormattedSize}</strong></span>
                            <span className="text-neutral-500">({item.result.totalPageCount} sayfa)</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions for this individual item */}
                  <div className="flex items-center gap-2 flex-wrap self-end md:self-center">
                    {item.status === 'idle' && (
                      <button
                        type="button"
                        onClick={() => compressSingleItem(item.id)}
                        disabled={isAnyProcessing}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 shadow"
                      >
                        <Minimize2 className="w-3.5 h-3.5" />
                        <span>Sıkıştır</span>
                      </button>
                    )}

                    {item.status === 'completed' && item.result && (
                      <>
                        {onSaveToDrive && (
                          <button
                            type="button"
                            onClick={() => onSaveToDrive(item.result!.blob, item.result!.fileName)}
                            className="px-2.5 py-1.5 rounded-lg bg-indigo-950/70 border border-indigo-700/80 hover:bg-indigo-900 text-indigo-300 text-xs font-medium transition-colors flex items-center gap-1 cursor-pointer"
                            title="Google Drive'a Kaydet"
                          >
                            <HardDrive className="w-3.5 h-3.5 text-indigo-400" />
                            <span className="hidden sm:inline">Drive</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDownloadItem(item)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 shadow cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>İndir ({item.result.compressedFormattedSize})</span>
                        </button>

                        <a
                          href={item.result.url}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-colors"
                          title="Yeni sekmede önizle"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </>
                    )}

                    {item.status === 'error' && (
                      <button
                        type="button"
                        onClick={() => compressSingleItem(item.id)}
                        disabled={isAnyProcessing}
                        className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold transition-colors flex items-center gap-1.5"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Tekrar Dene</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      disabled={item.status === 'processing'}
                      className="p-1.5 rounded-lg bg-neutral-800/80 hover:bg-neutral-700 text-neutral-400 hover:text-rose-400 transition-colors"
                      title="Listeden Kaldır"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Progress bar if processing */}
                {item.status === 'processing' && (
                  <div className="mt-3 pt-2 border-t border-indigo-900/60 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-indigo-300">{item.progressStep}</span>
                      <span className="font-mono text-indigo-400 font-bold">%{item.progress}</span>
                    </div>
                    <div className="w-full bg-neutral-800 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-indigo-500 h-1.5 rounded-full transition-all duration-300"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Error message */}
                {item.status === 'error' && item.error && (
                  <div className="mt-2 text-xs text-rose-400 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{item.error}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
