import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  ImageIcon,
  UploadCloud,
  FileText,
  Trash2,
  ArrowUp,
  ArrowDown,
  ArrowDownAZ,
  ArrowUpDown,
  Download,
  Eye,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  Loader2,
  HardDrive,
  Settings2,
  Layout,
  Maximize2
} from 'lucide-react';
import { ImageToPdfItem, ImageToPdfSettings, ImageToPdfResult, PDFFileItem } from '../types';
import { convertImagesToPDF } from '../utils/imageToPdfHelper';
import { formatFileSize } from '../utils/fileHelpers';
import { addHistoryItem } from '../utils/historyDb';

interface ImageToPdfViewProps {
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
  onPreviewPDF?: (item: PDFFileItem) => void;
  onOpenGoogleDrive?: (onSelect: (files: File[]) => void) => void;
  onSaveToDrive?: (blob: Blob, fileName: string) => void;
  initialFiles?: File[];
}

export const ImageToPdfView: React.FC<ImageToPdfViewProps> = ({
  onNotify,
  onPreviewPDF,
  onOpenGoogleDrive,
  onSaveToDrive,
  initialFiles,
}) => {
  const [items, setItems] = useState<ImageToPdfItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [result, setResult] = useState<ImageToPdfResult | null>(null);
  const [outputFileName, setOutputFileName] = useState('fotograflar_birlestirildi');

  const [settings, setSettings] = useState<ImageToPdfSettings>({
    pageSize: 'a4',
    orientation: 'auto',
    margin: 'none',
    imageQuality: 0.92,
    mergeIntoSinglePdf: true,
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const processIncomingFiles = useCallback((files: FileList | File[]) => {
    const fileArray = Array.from(files);
    // Filter files: accept all image types or files with image extensions
    const imageFiles = fileArray.filter((file) => {
      const isImgType = file.type.startsWith('image/');
      const hasImgExt = /\.(jpg|jpeg|png|webp|gif|bmp|svg|avif|ico|tiff)$/i.test(file.name);
      return isImgType || hasImgExt;
    });

    if (imageFiles.length === 0) {
      onNotify('error', 'Lütfen geçerli görsel dosyaları seçin (JPG, PNG, WEBP, vb.).');
      return;
    }

    const newItems: ImageToPdfItem[] = imageFiles.map((file) => ({
      id: `img_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      file,
      name: file.name,
      size: file.size,
      formattedSize: formatFileSize(file.size),
      previewUrl: URL.createObjectURL(file),
    }));

    setItems((prev) => [...prev, ...newItems]);
    setResult(null);
    onNotify('success', `${newItems.length} görsel listeye eklendi.`);
  }, [onNotify]);

  useEffect(() => {
    if (initialFiles && initialFiles.length > 0) {
      const validFiles: File[] = initialFiles.filter((f) =>
        f.type.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif|bmp|svg|avif|tiff)$/i.test(f.name)
      );
      if (validFiles.length > 0) {
        const newItems: ImageToPdfItem[] = validFiles.map((file, idx) => ({
          id: `img_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 7)}`,
          file,
          name: file.name,
          size: file.size,
          formattedSize: formatFileSize(file.size),
          previewUrl: URL.createObjectURL(file),
        }));
        setItems(newItems);
        setResult(null);
      }
    }
  }, [initialFiles]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processIncomingFiles(e.dataTransfer.files);
    }
  };

  const handleManualSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processIncomingFiles(e.target.files);
      e.target.value = '';
    }
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    setItems((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[index - 1];
      next[index - 1] = temp;
      return next;
    });
  };

  const handleMoveDown = (index: number) => {
    if (index === items.length - 1) return;
    setItems((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[index + 1];
      next[index + 1] = temp;
      return next;
    });
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleSortByName = () => {
    setItems((prev) => [...prev].sort((a, b) => a.name.localeCompare(b.name, 'tr-TR', { numeric: true })));
    onNotify('info', 'Görseller dosya adına göre sıralandı.');
  };

  const handleReverse = () => {
    setItems((prev) => [...prev].reverse());
    onNotify('info', 'Görsel sırası tersine çevrildi.');
  };

  const handleClearAll = () => {
    items.forEach((item) => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });
    setItems([]);
    setResult(null);
    onNotify('info', 'Görsel listesi temizlendi.');
  };

  const handleConvert = async () => {
    if (items.length === 0) {
      onNotify('error', 'Lütfen en az bir görsel yükleyin.');
      return;
    }

    setIsConverting(true);
    try {
      const res = await convertImagesToPDF(
        items,
        settings,
        outputFileName.trim() || 'fotograflar.pdf'
      );
      setResult(res);

      // Save to History
      try {
        await addHistoryItem({
          category: 'image_to_pdf',
          title: `Fotoğraftan PDF (${res.fileName})`,
          fileName: res.fileName,
          fileBlob: res.blob,
          fileSize: res.totalSize,
          formattedSize: res.formattedSize,
          pageCount: res.totalPageCount,
          metadata: {
            imageCount: res.imageCount,
          },
          sourceFiles: items.map((img) => ({
            name: img.name,
            size: img.size,
            blob: img.file,
          })),
        });
      } catch (histErr) {
        console.error('Geçmişe kaydedilemedi:', histErr);
      }

      onNotify('success', `${items.length} adet fotoğraf başarıyla PDF'e dönüştürüldü!`);
    } catch (err: any) {
      console.error(err);
      onNotify('error', `Dönüştürme hatası: ${err.message || 'Bilinmeyen bir hata oluştu.'}`);
    } finally {
      setIsConverting(false);
    }
  };

  const handleDownloadResult = () => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = result.url;
    a.download = result.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handlePreviewResult = () => {
    if (!result || !onPreviewPDF) return;
    const dummyFile = new File([result.blob], result.fileName, { type: 'application/pdf' });
    onPreviewPDF({
      id: 'img_pdf_preview',
      file: dummyFile,
      name: result.fileName,
      size: result.totalSize,
      formattedSize: result.formattedSize,
      lastModified: Date.now(),
      status: 'completed',
      progress: 100,
      errors: [],
      isValid: true,
      pageCount: result.totalPageCount,
      previewUrl: result.url,
    });
  };

  return (
    <div className="space-y-6 animate-fade-in" id="image-to-pdf-module">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-neutral-800/60">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-neutral-100 flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-indigo-400" />
            <span>Fotoğrafı PDF'e Çevirme</span>
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            JPG, PNG, WEBP, GIF ve diğer tüm görsel formatlarını tek ve yüksek kaliteli bir PDF belgesine dönüştürün.
          </p>
        </div>

        {items.length > 0 && !result && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClearAll}
              className="px-3 py-1.5 rounded-xl text-xs font-medium bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 hover:text-rose-400 text-neutral-400 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Temizle</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-950/70 border border-indigo-700/80 hover:bg-indigo-900 text-indigo-300 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Fotoğraf Ekle</span>
            </button>
          </div>
        )}
      </div>

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,.jpg,.jpeg,.png,.webp,.gif,.bmp,.svg,.avif"
        onChange={handleManualSelect}
        className="hidden"
      />

      {/* RESULT CARD */}
      {result && (
        <div
          id="image-to-pdf-result-card"
          className="p-5 sm:p-6 rounded-2xl bg-neutral-900 border border-emerald-800/60 shadow-xl space-y-4 animate-scale-up"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-700 text-emerald-400 shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400 font-mono">
                  PDF Oluşturuldu
                </span>
                <h3 className="text-base font-semibold text-neutral-100 mt-0.5 truncate max-w-sm sm:max-w-md">
                  {result.fileName}
                </h3>
                <div className="flex items-center gap-2.5 text-xs text-neutral-400 mt-1">
                  <span>{result.imageCount} Görsel / {result.totalPageCount} Sayfa</span>
                  <span>•</span>
                  <span className="font-mono text-neutral-300">{result.formattedSize}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onPreviewPDF && (
                <button
                  type="button"
                  onClick={handlePreviewResult}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-neutral-800 border border-neutral-700 hover:bg-neutral-700 text-neutral-200 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-4 h-4 text-indigo-400" />
                  <span>Önizle</span>
                </button>
              )}

              {onSaveToDrive && (
                <button
                  type="button"
                  onClick={() => onSaveToDrive(result.blob, result.fileName)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-950/70 border border-indigo-700 hover:bg-indigo-900/80 text-indigo-200 transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <HardDrive className="w-4 h-4 text-indigo-400" />
                  <span>Drive'a Kaydet</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleDownloadResult}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>İndir ({result.formattedSize})</span>
              </button>

              <button
                type="button"
                onClick={() => setResult(null)}
                className="p-2 rounded-xl text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 transition-colors"
                title="Yeni Düzenleme Yap"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DROPZONE (When no files are loaded or adding more) */}
      {items.length === 0 && !result && (
        <div
          id="image-dropzone-area"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`relative border-2 border-dashed rounded-3xl p-8 sm:p-12 text-center cursor-pointer transition-all duration-200 group flex flex-col items-center justify-center min-h-[300px] ${
            isDragging
              ? 'border-indigo-500 bg-indigo-950/20 scale-[0.99]'
              : 'border-neutral-800 bg-neutral-900/40 hover:border-indigo-500/60 hover:bg-neutral-900/80'
          }`}
        >
          <div
            id="image-dropzone-icon-wrapper"
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-neutral-800/80 border border-neutral-700 flex items-center justify-center text-indigo-400 mb-5 group-hover:scale-105 group-hover:border-indigo-500/50 transition-all shadow-inner"
          >
            <ImageIcon className="w-8 h-8 sm:w-10 sm:h-10 transition-transform duration-200" />
          </div>

          <h3 className="text-base sm:text-lg font-semibold text-neutral-100 mb-1.5">
            Fotoğrafları buraya sürükleyip bırakın
          </h3>
          <p className="text-xs sm:text-sm text-neutral-400 max-w-md mb-6">
            veya cihazınızdan resim seçmek için tıklayın
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-neutral-800/80 border border-neutral-700 text-neutral-300 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              JPG, PNG, WEBP, GIF, BMP
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-neutral-800/80 border border-neutral-700 text-neutral-300 font-medium">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              Çoklu Görsel Desteği
            </span>

            {onOpenGoogleDrive && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenGoogleDrive(processIncomingFiles);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-indigo-950/70 hover:bg-indigo-900 border border-indigo-700/80 text-indigo-200 font-medium transition-all shadow-sm cursor-pointer"
              >
                <HardDrive className="w-3.5 h-3.5 text-indigo-400" />
                <span>Google Drive'dan Seç</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* LOADED IMAGES LIST & SETTINGS */}
      {items.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Area: Image Grid / Order List */}
          <div className="lg:col-span-2 space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-neutral-900/60 border border-neutral-800 rounded-2xl">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-neutral-200">
                  {items.length} Fotoğraf Yüklendi
                </span>
                <span className="text-[11px] text-neutral-500">
                  (PDF sayfa sırasını oklarla düzenleyebilirsiniz)
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleSortByName}
                  title="İsme Göre Sırala (A-Z)"
                  className="px-2.5 py-1.5 rounded-xl text-xs bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-300 transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <ArrowDownAZ className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">A-Z</span>
                </button>
                <button
                  type="button"
                  onClick={handleReverse}
                  title="Sırayı Ters Çevir"
                  className="px-2.5 py-1.5 rounded-xl text-xs bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-300 transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Ters Çevir</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Daha Fazla Fotoğraf Ekle"
                  className="px-2.5 py-1.5 rounded-xl text-xs bg-indigo-950/60 hover:bg-indigo-900 border border-indigo-700/80 text-indigo-300 transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Ekle</span>
                </button>
              </div>
            </div>

            {/* Images Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {items.map((item, index) => (
                <div
                  key={item.id}
                  className="group relative bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-md hover:border-indigo-700/60 transition-all flex flex-col"
                >
                  {/* Badge & Order */}
                  <div className="absolute top-2 left-2 z-10">
                    <span className="px-2 py-0.5 rounded-lg bg-neutral-950/80 backdrop-blur-md border border-neutral-700 text-neutral-200 text-[10px] font-mono font-bold">
                      #{index + 1}
                    </span>
                  </div>

                  {/* Top Action Bar (Move & Delete) */}
                  <div className="absolute top-2 right-2 z-10 flex items-center gap-1 opacity-90 group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleMoveUp(index)}
                      className="p-1 rounded-lg bg-neutral-950/80 hover:bg-neutral-800 border border-neutral-700 text-neutral-300 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      title="Yukarı / Öne Al"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={index === items.length - 1}
                      onClick={() => handleMoveDown(index)}
                      className="p-1 rounded-lg bg-neutral-950/80 hover:bg-neutral-800 border border-neutral-700 text-neutral-300 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      title="Aşağı / Arkaya Al"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      className="p-1 rounded-lg bg-rose-950/80 hover:bg-rose-900 border border-rose-800 text-rose-300 transition-colors"
                      title="Görseli Kaldır"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Thumbnail Image Container */}
                  <div className="aspect-[4/3] w-full bg-neutral-950 flex items-center justify-center overflow-hidden p-2">
                    <img
                      src={item.previewUrl}
                      alt={item.name}
                      className="max-h-full max-w-full object-contain rounded-lg transition-transform duration-200 group-hover:scale-105"
                    />
                  </div>

                  {/* Info Footer */}
                  <div className="p-2.5 border-t border-neutral-800/80 bg-neutral-900/60">
                    <p className="text-[11px] font-medium text-neutral-200 truncate" title={item.name}>
                      {item.name}
                    </p>
                    <p className="text-[10px] text-neutral-500 font-mono mt-0.5">
                      {item.formattedSize}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sidebar: Page Settings & Conversion Form */}
          <div className="space-y-5">
            <div className="p-5 rounded-2xl bg-neutral-900 border border-neutral-800 shadow-xl space-y-5">
              <div className="flex items-center gap-2 pb-3 border-b border-neutral-800">
                <Settings2 className="w-4 h-4 text-indigo-400" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-200 font-mono">
                  Sayfa &amp; PDF Ayarları
                </h3>
              </div>

              {/* Page Size */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-neutral-300 flex items-center justify-between">
                  <span>Sayfa Boyutu</span>
                  <span className="text-[10px] text-neutral-500 font-mono">
                    {settings.pageSize === 'a4'
                      ? 'A4 (210 x 297 mm)'
                      : settings.pageSize === 'letter'
                      ? 'US Letter'
                      : 'Fotoğraf Boyutu (Fit)'}
                  </span>
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, pageSize: 'a4' }))}
                    className={`py-2 px-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      settings.pageSize === 'a4'
                        ? 'bg-indigo-950/70 border-indigo-600 text-indigo-200'
                        : 'bg-neutral-800/60 border-neutral-700/80 hover:bg-neutral-800 text-neutral-300'
                    }`}
                  >
                    A4
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, pageSize: 'fit' }))}
                    className={`py-2 px-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      settings.pageSize === 'fit'
                        ? 'bg-indigo-950/70 border-indigo-600 text-indigo-200'
                        : 'bg-neutral-800/60 border-neutral-700/80 hover:bg-neutral-800 text-neutral-300'
                    }`}
                  >
                    Orijinal (Fit)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, pageSize: 'letter' }))}
                    className={`py-2 px-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      settings.pageSize === 'letter'
                        ? 'bg-indigo-950/70 border-indigo-600 text-indigo-200'
                        : 'bg-neutral-800/60 border-neutral-700/80 hover:bg-neutral-800 text-neutral-300'
                    }`}
                  >
                    Letter
                  </button>
                </div>
              </div>

              {/* Orientation (only if not fit) */}
              {settings.pageSize !== 'fit' && (
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-neutral-300">
                    Sayfa Yönlendirmesi
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, orientation: 'auto' }))}
                      className={`py-2 px-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                        settings.orientation === 'auto'
                          ? 'bg-indigo-950/70 border-indigo-600 text-indigo-200'
                          : 'bg-neutral-800/60 border-neutral-700/80 hover:bg-neutral-800 text-neutral-300'
                      }`}
                    >
                      Otomatik
                    </button>
                    <button
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, orientation: 'portrait' }))}
                      className={`py-2 px-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                        settings.orientation === 'portrait'
                          ? 'bg-indigo-950/70 border-indigo-600 text-indigo-200'
                          : 'bg-neutral-800/60 border-neutral-700/80 hover:bg-neutral-800 text-neutral-300'
                      }`}
                    >
                      Dikey
                    </button>
                    <button
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, orientation: 'landscape' }))}
                      className={`py-2 px-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                        settings.orientation === 'landscape'
                          ? 'bg-indigo-950/70 border-indigo-600 text-indigo-200'
                          : 'bg-neutral-800/60 border-neutral-700/80 hover:bg-neutral-800 text-neutral-300'
                      }`}
                    >
                      Yatay
                    </button>
                  </div>
                </div>
              )}

              {/* Margin */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-neutral-300">
                  Kenar Boşluğu (Margin)
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, margin: 'none' }))}
                    className={`py-2 px-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      settings.margin === 'none'
                        ? 'bg-indigo-950/70 border-indigo-600 text-indigo-200'
                        : 'bg-neutral-800/60 border-neutral-700/80 hover:bg-neutral-800 text-neutral-300'
                    }`}
                  >
                    Yok (0)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, margin: 'small' }))}
                    className={`py-2 px-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      settings.margin === 'small'
                        ? 'bg-indigo-950/70 border-indigo-600 text-indigo-200'
                        : 'bg-neutral-800/60 border-neutral-700/80 hover:bg-neutral-800 text-neutral-300'
                    }`}
                  >
                    Küçük
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, margin: 'normal' }))}
                    className={`py-2 px-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      settings.margin === 'normal'
                        ? 'bg-indigo-950/70 border-indigo-600 text-indigo-200'
                        : 'bg-neutral-800/60 border-neutral-700/80 hover:bg-neutral-800 text-neutral-300'
                    }`}
                  >
                    Normal
                  </button>
                </div>
              </div>

              {/* Quality */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-neutral-300 flex items-center justify-between">
                  <span>Görsel Kalitesi</span>
                  <span className="text-[10px] text-neutral-500 font-mono">
                    %{Math.round((settings.imageQuality || 0.92) * 100)}
                  </span>
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, imageQuality: 0.95 }))}
                    className={`py-2 px-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      settings.imageQuality >= 0.9
                        ? 'bg-indigo-950/70 border-indigo-600 text-indigo-200'
                        : 'bg-neutral-800/60 border-neutral-700/80 hover:bg-neutral-800 text-neutral-300'
                    }`}
                  >
                    Maksimum
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, imageQuality: 0.8 }))}
                    className={`py-2 px-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      settings.imageQuality === 0.8
                        ? 'bg-indigo-950/70 border-indigo-600 text-indigo-200'
                        : 'bg-neutral-800/60 border-neutral-700/80 hover:bg-neutral-800 text-neutral-300'
                    }`}
                  >
                    Dengeli
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, imageQuality: 0.6 }))}
                    className={`py-2 px-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      settings.imageQuality === 0.6
                        ? 'bg-indigo-950/70 border-indigo-600 text-indigo-200'
                        : 'bg-neutral-800/60 border-neutral-700/80 hover:bg-neutral-800 text-neutral-300'
                    }`}
                  >
                    Kompakt
                  </button>
                </div>
              </div>

              {/* Output File Name */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-neutral-300">
                  Çıktı PDF Dosya Adı
                </label>
                <div className="flex items-center">
                  <input
                    type="text"
                    value={outputFileName}
                    onChange={(e) => setOutputFileName(e.target.value)}
                    placeholder="fotograflar"
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-l-xl px-3 py-2 text-xs text-neutral-200 focus:border-indigo-500 outline-none transition-colors"
                  />
                  <span className="px-3 py-2 bg-neutral-800 border border-l-0 border-neutral-800 rounded-r-xl text-xs text-neutral-400 font-mono">
                    .pdf
                  </span>
                </div>
              </div>

              {/* Convert CTA Button */}
              <button
                type="button"
                id="btn-convert-images-to-pdf"
                disabled={isConverting || items.length === 0}
                onClick={handleConvert}
                className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-lg shadow-indigo-950/50 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isConverting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>PDF Oluşturuluyor...</span>
                  </>
                ) : (
                  <>
                    <FileText className="w-4 h-4" />
                    <span>{items.length} Fotoğrafı PDF'e Çevir</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
