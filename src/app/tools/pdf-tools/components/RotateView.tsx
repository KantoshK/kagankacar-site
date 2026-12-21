import React, { useState, useEffect } from 'react';
import {
  RotateCw,
  RotateCcw,
  RefreshCw,
  Download,
  FileCheck2,
  Layers,
  ExternalLink,
  Eye,
  Undo2,
  Maximize2,
  X,
  Sparkles,
  Loader2,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { PDFFileItem, RotatedPDFResult, PageRotationInfo } from '../types';
import { getPDFPagesRotation, rotatePDFPages, formatFileSize } from '../utils/fileHelpers';
import { loadAllThumbnailsProgressively } from '../utils/pdfPreviewHelper';
import { PDFDropzone } from './PDFDropzone';
import { HardDrive } from 'lucide-react';
import { addHistoryItem } from '../utils/historyDb';

interface RotateViewProps {
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
  onOpenGoogleDrive?: (onSelect: (files: File[]) => void) => void;
  onSaveToDrive?: (blob: Blob, fileName: string) => void;
  initialFile?: File | null;
}

export const RotateView: React.FC<RotateViewProps> = ({
  onNotify,
  onOpenGoogleDrive,
  onSaveToDrive,
  initialFile,
}) => {
  const [fileItem, setFileItem] = useState<PDFFileItem | null>(null);
  const [pages, setPages] = useState<PageRotationInfo[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressStep, setProgressStep] = useState('');
  const [result, setResult] = useState<RotatedPDFResult | null>(null);
  const [outputFileName, setOutputFileName] = useState('');
  const [isLoadingThumbnails, setIsLoadingThumbnails] = useState(false);

  // Zoom / Detailed preview modal for a specific page
  const [previewingPageNumber, setPreviewingPageNumber] = useState<number | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);

  const handleFilesSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      onNotify('error', 'Lütfen geçerli bir PDF dosyası seçin.');
      return;
    }

    try {
      setIsProcessing(true);
      setProgress(15);
      setProgressStep('PDF sayfaları ve yönlendirmeleri analiz ediliyor...');

      const pageRotations = await getPDFPagesRotation(file);

      const item: PDFFileItem = {
        id: `rot_${Date.now()}`,
        file,
        name: file.name,
        size: file.size,
        formattedSize: formatFileSize(file.size),
        lastModified: file.lastModified,
        previewUrl: URL.createObjectURL(file),
        status: 'ready',
        progress: 0,
        errors: [],
        isValid: true,
        pageCount: pageRotations.length,
      };

      setFileItem(item);
      setPages(pageRotations);
      setOutputFileName(`dondurulmus_${file.name}`);
      setResult(null);
      setIsProcessing(false);

      // Start loading high-res thumbnails progressively
      setIsLoadingThumbnails(true);
      loadAllThumbnailsProgressively(file, (pageNum, dataUrl) => {
        setPages((currentPages) =>
          currentPages.map((p) =>
            p.pageNumber === pageNum ? { ...p, thumbnailUrl: dataUrl } : p
          )
        );
      }).finally(() => {
        setIsLoadingThumbnails(false);
      });

      onNotify('success', `"${file.name}" (${pageRotations.length} sayfa) yüklendi. Sayfa önizlemeleri hazırlanıyor...`);
    } catch (err: any) {
      setIsProcessing(false);
      onNotify('error', `Dosya okunamadı: ${err.message || 'Bilinmeyen hata'}`);
    }
  };

  useEffect(() => {
    if (initialFile) {
      handleFilesSelected([initialFile]);
    }
  }, [initialFile]);

  // Rotate single page 90 deg clockwise or counter-clockwise
  const handleRotateSinglePage = (pageNumber: number, direction: 'cw' | 'ccw' = 'cw') => {
    setPages((prev) =>
      prev.map((p) => {
        if (p.pageNumber === pageNumber) {
          const delta = direction === 'cw' ? 90 : -90;
          const nextAngle = (p.currentAngle + delta + 360) % 360;
          return { ...p, currentAngle: nextAngle };
        }
        return p;
      })
    );
  };

  // Rotate all pages at once
  const handleRotateAll = (deltaDegrees: number) => {
    setPages((prev) =>
      prev.map((p) => ({
        ...p,
        currentAngle: (p.currentAngle + deltaDegrees + 360) % 360,
      }))
    );
    onNotify('info', `Tüm sayfalar ${deltaDegrees > 0 ? '+90°' : '-90°'} döndürüldü.`);
  };

  // Reset all rotations
  const handleResetRotations = () => {
    setPages((prev) =>
      prev.map((p) => ({
        ...p,
        currentAngle: 0,
      }))
    );
    onNotify('info', 'Tüm sayfaların açısı varsayılana (0°) sıfırlandı.');
  };

  // Execute and compile rotated PDF
  const handleApplyRotations = async () => {
    if (!fileItem) return;

    try {
      setIsProcessing(true);
      setProgress(10);
      setProgressStep('Sayfalar yeni açılarla işleniyor...');

      const rotResult = await rotatePDFPages(
        fileItem,
        pages,
        outputFileName,
        (prog, step) => {
          setProgress(prog);
          setProgressStep(step);
        }
      );

      setResult(rotResult);

      // Save to History
      try {
        await addHistoryItem({
          category: 'rotate',
          title: `Sayfa Döndürme (${rotResult.fileName})`,
          fileName: rotResult.fileName,
          fileBlob: rotResult.blob,
          fileSize: rotResult.totalSize,
          formattedSize: rotResult.formattedSize,
          pageCount: rotResult.totalPageCount,
          sourceFiles: [{ name: fileItem.name, size: fileItem.size, blob: fileItem.file }],
        });
      } catch (histErr) {
        console.error('Geçmişe kaydedilemedi:', histErr);
      }

      onNotify('success', 'PDF sayfaları başarıyla döndürüldü ve yeni dosya oluşturuldu!');
    } catch (err: any) {
      onNotify('error', `Döndürme hatası: ${err.message || 'Bilinmeyen hata'}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!result) return;
    let name = outputFileName.trim();
    if (!name) name = result.fileName;
    if (!name.toLowerCase().endsWith('.pdf')) name = `${name}.pdf`;

    const a = document.createElement('a');
    a.href = result.url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleResetAll = () => {
    if (fileItem?.previewUrl) URL.revokeObjectURL(fileItem.previewUrl);
    if (result?.url) URL.revokeObjectURL(result.url);
    setFileItem(null);
    setPages([]);
    setResult(null);
    setProgress(0);
    setPreviewingPageNumber(null);
  };

  // Active page object in modal preview
  const activeModalPage = pages.find((p) => p.pageNumber === previewingPageNumber);

  return (
    <div id="rotate-view-container" className="space-y-6 animate-fadeIn">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-neutral-900/50 border border-neutral-800">
        <div>
          <h2 className="text-base font-semibold text-neutral-100 flex items-center gap-2">
            <RotateCw className="w-5 h-5 text-indigo-400" />
            PDF Sayfalarını Önizleme &amp; Döndürme
          </h2>
          <p className="text-xs text-neutral-400 mt-1">
            Her sayfanın gerçek içeriğini canlı görerek sayfaları tek tek veya topluca 90°, 180°, 270° döndürün.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isLoadingThumbnails ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800 text-[11px] font-mono">
              <Loader2 className="w-3 h-3 animate-spin text-indigo-400" />
              Önizlemeler Yükleniyor...
            </span>
          ) : (
            <span className="px-3 py-1 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 text-[11px] font-mono">
              Canlı Sayfa Önizleme Aktif
            </span>
          )}
        </div>
      </div>

      {/* Upload Zone if no file selected */}
      {!fileItem && !result && (
        <PDFDropzone
          onFilesSelected={handleFilesSelected}
          onOpenGoogleDrive={
            onOpenGoogleDrive ? () => onOpenGoogleDrive(handleFilesSelected) : undefined
          }
          config={{
            maxSizeInMB: 0,
            allowedMimeTypes: ['application/pdf'],
            allowedExtensions: ['.pdf'],
            maxFiles: 1,
            allowMultiple: false,
            verifyPdfHeader: true,
          }}
          disabled={isProcessing}
        />
      )}

      {/* Interactive Page Rotation Grid with Real Thumbnails */}
      {fileItem && !result && (
        <div className="space-y-6">
          {/* File Card & Global Controls */}
          <div className="p-4 rounded-xl bg-neutral-900 border border-neutral-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-indigo-950/70 border border-indigo-800/80 flex items-center justify-center text-indigo-400 flex-shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-neutral-200 truncate">{fileItem.name}</p>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Toplam <span className="text-indigo-300 font-semibold">{pages.length} Sayfa</span> • {fileItem.formattedSize}
                </p>
              </div>
            </div>

            {/* Global Rotation Buttons */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => handleRotateAll(90)}
                className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-200 transition-colors flex items-center gap-1.5"
                title="Tüm sayfaları saat yönünde 90° döndür"
              >
                <RotateCw className="w-3.5 h-3.5 text-indigo-400" />
                <span>Tümünü +90° Çevir</span>
              </button>

              <button
                type="button"
                onClick={() => handleRotateAll(-90)}
                className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-200 transition-colors flex items-center gap-1.5"
                title="Tüm sayfaları saat yönünün tersine 90° döndür"
              >
                <RotateCcw className="w-3.5 h-3.5 text-indigo-400" />
                <span>Tümünü -90° Çevir</span>
              </button>

              <button
                type="button"
                onClick={handleResetRotations}
                className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-400 hover:text-neutral-200 transition-colors"
                title="Varsayılan açılara (0°) sıfırla"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={handleResetAll}
                className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-400 hover:text-rose-400 transition-colors"
              >
                Farklı Dosya
              </button>
            </div>
          </div>

          {/* Pages Grid with Live Content Preview */}
          <div className="p-5 rounded-2xl bg-neutral-900/40 border border-neutral-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-neutral-400">
              <span className="font-semibold text-neutral-200 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                Canlı Sayfa Önizlemeleri &amp; Yönlendirme
              </span>
              <span>Sayfa üzerine gelip <strong>Büyüteç</strong> ile sayfayı tam ekran inceleyebilirsiniz.</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {pages.map((p) => (
                <div
                  key={p.pageNumber}
                  className="p-3 rounded-2xl bg-neutral-900 border border-neutral-800 hover:border-indigo-500/60 transition-all flex flex-col items-center group relative shadow-md"
                >
                  {/* Page Preview Thumbnail Stage */}
                  <div className="w-full h-44 bg-neutral-950/90 rounded-xl border border-neutral-800/80 flex flex-col items-center justify-center p-2 relative overflow-hidden">
                    {p.thumbnailUrl ? (
                      <img
                        src={p.thumbnailUrl}
                        alt={`Sayfa ${p.pageNumber}`}
                        className="max-h-full max-w-full object-contain rounded shadow-lg transition-transform duration-300 pointer-events-none"
                        style={{
                          transform: `rotate(${p.currentAngle}deg)`,
                        }}
                      />
                    ) : (
                      <div
                        className="w-20 h-28 bg-neutral-800/90 border border-neutral-700 rounded-md shadow-md flex flex-col items-center justify-center text-neutral-400 transition-transform duration-300"
                        style={{ transform: `rotate(${p.currentAngle}deg)` }}
                      >
                        <Loader2 className="w-5 h-5 text-indigo-400 animate-spin mb-1.5" />
                        <span className="text-[10px] font-mono text-neutral-400">
                          Yükleniyor
                        </span>
                      </div>
                    )}

                    {/* Quick Full-Size Zoom Button Overlay */}
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewingPageNumber(p.pageNumber);
                        setZoomLevel(1);
                      }}
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-neutral-900/90 border border-neutral-700 text-neutral-300 hover:text-white hover:bg-indigo-600 transition-all opacity-0 group-hover:opacity-100 shadow-md"
                      title="Sayfayı Büyüt ve İncele"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>

                    {/* Live Angle Tag */}
                    <span
                      className={`absolute bottom-2 left-2 text-[10px] font-mono px-2 py-0.5 rounded-md border font-semibold ${
                        p.currentAngle !== 0
                          ? 'bg-indigo-950/90 text-indigo-300 border-indigo-700/80'
                          : 'bg-neutral-900/90 text-neutral-400 border-neutral-800'
                      }`}
                    >
                      {p.currentAngle}°
                    </span>
                  </div>

                  {/* Actions & Rotation Buttons */}
                  <div className="w-full mt-3 flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-neutral-300">
                      Sayfa {p.pageNumber}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleRotateSinglePage(p.pageNumber, 'ccw')}
                        className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-colors"
                        title="Saat yönü tersine 90° döndür"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRotateSinglePage(p.pageNumber, 'cw')}
                        className="p-1.5 rounded-lg bg-indigo-950 border border-indigo-800/80 hover:bg-indigo-900 text-indigo-300 transition-colors"
                        title="Saat yönünde 90° döndür"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Trigger */}
          <div className="flex items-center justify-end gap-3">
            <button
              id="btn-apply-rotation"
              type="button"
              onClick={handleApplyRotations}
              disabled={isProcessing}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors flex items-center gap-2 shadow-lg disabled:opacity-50"
            >
              <RotateCw className="w-4 h-4" />
              <span>Döndürmeleri Uygula ve PDF Oluştur</span>
            </button>
          </div>
        </div>
      )}

      {/* Progress Card */}
      {isProcessing && (
        <div className="p-6 rounded-2xl bg-indigo-950/30 border border-indigo-800/60 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-neutral-200">{progressStep}</span>
            <span className="font-mono text-indigo-400 font-bold">%{progress}</span>
          </div>
          <div className="w-full bg-neutral-800 rounded-full h-2 overflow-hidden">
            <div
              className="bg-indigo-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Result Card */}
      {result && (
        <div id="rotate-result-card" className="p-6 sm:p-8 rounded-2xl bg-emerald-950/20 border border-emerald-800/60 space-y-6 shadow-xl animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-3.5">
              <div className="w-12 h-12 rounded-xl bg-emerald-900/60 border border-emerald-700/80 flex items-center justify-center text-emerald-400">
                <FileCheck2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-neutral-100 flex items-center gap-2">
                  PDF Sayfaları Başarıyla Döndürüldü!
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 text-xs font-semibold">
                    Hazır
                  </span>
                </h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  {result.totalPageCount} sayfalık PDF belgeniz yeni oryantasyonu ile kaydedildi.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {onSaveToDrive && (
                <button
                  type="button"
                  onClick={() => onSaveToDrive(result.blob, outputFileName.trim() || result.fileName)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-950/70 border border-indigo-700 hover:bg-indigo-900/80 text-indigo-200 transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <HardDrive className="w-4 h-4 text-indigo-400" />
                  <span>Drive'a Kaydet</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleDownload}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>İndir ({result.formattedSize})</span>
              </button>
            </div>
          </div>

          {/* Filename Customizer */}
          <div className="p-4 rounded-xl bg-neutral-900/60 border border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <label htmlFor="rotated-filename-input" className="text-xs font-semibold text-neutral-300">
                Çıktı Dosyası Adı
              </label>
              <p className="text-[11px] text-neutral-500">İndirmeden önce dosya ismini güncelleyebilirsiniz.</p>
            </div>
            <div className="flex items-center gap-2">
              <input
                id="rotated-filename-input"
                type="text"
                value={outputFileName}
                onChange={(e) => setOutputFileName(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-neutral-800 border border-neutral-700 text-xs text-neutral-200 outline-none focus:border-indigo-500 w-64"
              />
              <button
                type="button"
                onClick={handleDownload}
                className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-medium text-neutral-200 transition-colors flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                Kaydet
              </button>
            </div>
          </div>

          {/* Embedded Viewer */}
          <div className="w-full h-80 bg-neutral-900 rounded-xl border border-neutral-800 overflow-hidden relative">
            <object
              data={`${result.url}#toolbar=1&navpanes=0`}
              type="application/pdf"
              className="w-full h-full"
            >
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
                <FileCheck2 className="w-10 h-10 text-emerald-500 mb-2" />
                <p className="text-xs text-neutral-300">Döndürülmüş PDF belgeniz hazır.</p>
                <a
                  href={result.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Yeni Sekmede Aç
                </a>
              </div>
            </object>
          </div>

          {/* Reset Action */}
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={handleResetAll}
              className="text-xs text-neutral-400 hover:text-neutral-200 transition-colors flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Yeni Bir Dosya Döndür</span>
            </button>
          </div>
        </div>
      )}

      {/* Large Detailed Page Preview Modal */}
      {previewingPageNumber !== null && activeModalPage && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Modal Header */}
            <div className="p-4 border-b border-neutral-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-neutral-100 text-sm">
                  Sayfa {activeModalPage.pageNumber} Detaylı Önizleme
                </span>
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800">
                  Açı: {activeModalPage.currentAngle}°
                </span>
              </div>

              {/* Controls inside Modal */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setZoomLevel((z) => Math.max(0.75, z - 0.25))}
                  className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-colors"
                  title="Uzaklaştır"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-[11px] font-mono text-neutral-400 px-1">
                  %{Math.round(zoomLevel * 100)}
                </span>
                <button
                  type="button"
                  onClick={() => setZoomLevel((z) => Math.min(2.5, z + 0.25))}
                  className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-colors"
                  title="Yakınlaştır"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>

                <div className="h-4 w-px bg-neutral-700 mx-1" />

                <button
                  type="button"
                  onClick={() => handleRotateSinglePage(activeModalPage.pageNumber, 'ccw')}
                  className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-medium transition-colors flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-indigo-400" />
                  <span>-90°</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRotateSinglePage(activeModalPage.pageNumber, 'cw')}
                  className="px-2.5 py-1.5 rounded-lg bg-indigo-950 border border-indigo-800 hover:bg-indigo-900 text-indigo-200 text-xs font-medium transition-colors flex items-center gap-1"
                >
                  <RotateCw className="w-3.5 h-3.5 text-indigo-400" />
                  <span>+90°</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewingPageNumber(null)}
                  className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white transition-colors ml-2"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Body - Large Crisp Image */}
            <div className="flex-1 p-6 overflow-auto flex items-center justify-center bg-neutral-950 min-h-[400px]">
              {activeModalPage.thumbnailUrl ? (
                <img
                  src={activeModalPage.thumbnailUrl}
                  alt={`Sayfa ${activeModalPage.pageNumber}`}
                  className="max-h-[65vh] object-contain rounded-lg shadow-2xl transition-transform duration-300"
                  style={{
                    transform: `scale(${zoomLevel}) rotate(${activeModalPage.currentAngle}deg)`,
                  }}
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-neutral-400 text-xs">
                  <Loader2 className="w-8 h-8 text-indigo-400 animate-spin mb-2" />
                  <span>Sayfa görüntüsü yükleniyor...</span>
                </div>
              )}
            </div>

            {/* Modal Footer Navigation */}
            <div className="p-3 border-t border-neutral-800 bg-neutral-900/90 flex items-center justify-between text-xs text-neutral-400">
              <button
                type="button"
                disabled={activeModalPage.pageNumber <= 1}
                onClick={() => setPreviewingPageNumber((num) => (num && num > 1 ? num - 1 : num))}
                className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              >
                ← Önceki Sayfa
              </button>

              <span>
                Sayfa {activeModalPage.pageNumber} / {pages.length}
              </span>

              <button
                type="button"
                disabled={activeModalPage.pageNumber >= pages.length}
                onClick={() => setPreviewingPageNumber((num) => (num && num < pages.length ? num + 1 : num))}
                className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              >
                Sonraki Sayfa →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
