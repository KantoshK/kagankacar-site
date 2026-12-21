import React, { useState, useEffect } from 'react';
import {
  Scissors,
  Download,
  FileCheck2,
  Layers,
  Sparkles,
  Plus,
  Trash2,
  Eye,
  CheckCircle2,
  Loader2,
  Archive,
  ExternalLink,
  RefreshCw,
  ListFilter,
  CheckSquare,
  Square,
  FileText,
  ArrowRight,
  Split,
  ZoomIn,
  ZoomOut,
  X
} from 'lucide-react';
import { PDFFileItem, SplitPDFResult, SplitRangeDefinition } from '../types';
import {
  formatFileSize,
  splitPDF,
  parsePageRangeString,
  createZipOfSplitFiles
} from '../utils/fileHelpers';
import { loadAllThumbnailsProgressively } from '../utils/pdfPreviewHelper';
import { PDFDropzone } from './PDFDropzone';
import { PDFDocument } from 'pdf-lib';
import { HardDrive } from 'lucide-react';
import { addHistoryItem } from '../utils/historyDb';

interface SplitViewProps {
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
  onOpenGoogleDrive?: (onSelect: (files: File[]) => void) => void;
  onSaveToDrive?: (blob: Blob, fileName: string) => void;
  initialFile?: File | null;
}

type SplitMode = 'range' | 'select' | 'every_page';

interface PageItem {
  pageNumber: number;
  thumbnailUrl?: string;
  selected: boolean;
}

export const SplitView: React.FC<SplitViewProps> = ({
  onNotify,
  onOpenGoogleDrive,
  onSaveToDrive,
  initialFile,
}) => {
  const [fileItem, setFileItem] = useState<PDFFileItem | null>(null);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [pages, setPages] = useState<PageItem[]>([]);
  const [isLoadingThumbnails, setIsLoadingThumbnails] = useState(false);

  const [mode, setMode] = useState<SplitMode>('range');

  // Mode 1: Range input state
  const [rangeString, setRangeString] = useState<string>('');
  const [rangeDefinitions, setRangeDefinitions] = useState<SplitRangeDefinition[]>([
    { id: 'rng_1', name: 'Bolum_1', fromPage: 1, toPage: 1 },
  ]);
  const [rangeInputType, setRangeInputType] = useState<'visual_blocks' | 'quick_text'>('visual_blocks');

  // Mode 2: Selected pages single vs individual
  const [selectedExtractMode, setSelectedExtractMode] = useState<'single_combined' | 'individual_files'>('single_combined');
  const [selectedOutputName, setSelectedOutputName] = useState<string>('');

  // Processing & Result State
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressStep, setProgressStep] = useState('');
  const [result, setResult] = useState<SplitPDFResult | null>(null);
  const [isZipping, setIsZipping] = useState(false);

  // Zoom preview modal
  const [previewingPageNumber, setPreviewingPageNumber] = useState<number | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);

  // Handle file load
  const handleFilesSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      onNotify('error', 'Lütfen geçerli bir PDF belgesi seçin.');
      return;
    }

    try {
      setIsProcessing(true);
      setProgress(15);
      setProgressStep('PDF sayfası sayısı tespit ediliyor...');

      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
      const pageCount = pdfDoc.getPageCount();

      if (pageCount === 0) {
        throw new Error('PDF belgesinde sayfa bulunamadı.');
      }

      setTotalPages(pageCount);

      const initialPages: PageItem[] = Array.from({ length: pageCount }, (_, i) => ({
        pageNumber: i + 1,
        selected: true,
      }));
      setPages(initialPages);

      const baseName = file.name.replace(/\.[^/.]+$/, '');
      const item: PDFFileItem = {
        id: `split_${Date.now()}`,
        file,
        name: file.name,
        size: file.size,
        formattedSize: formatFileSize(file.size),
        lastModified: file.lastModified,
        status: 'ready',
        progress: 0,
        errors: [],
        isValid: true,
        pageCount,
      };

      setFileItem(item);
      setSelectedOutputName(`secili_sayfalar_${baseName}`);
      setRangeDefinitions([
        {
          id: `rng_${Date.now()}_1`,
          name: `${baseName}_kisim_1`,
          fromPage: 1,
          toPage: Math.min(pageCount, Math.ceil(pageCount / 2)),
        },
        ...(pageCount > 1
          ? [
              {
                id: `rng_${Date.now()}_2`,
                name: `${baseName}_kisim_2`,
                fromPage: Math.min(pageCount, Math.ceil(pageCount / 2) + 1),
                toPage: pageCount,
              },
            ]
          : []),
      ]);
      setRangeString(`1-${pageCount}`);
      setResult(null);
      setIsProcessing(false);

      // Load thumbnails in background
      setIsLoadingThumbnails(true);
      loadAllThumbnailsProgressively(file, (pageNum, dataUrl) => {
        setPages((prev) =>
          prev.map((p) => (p.pageNumber === pageNum ? { ...p, thumbnailUrl: dataUrl } : p))
        );
      }).finally(() => {
        setIsLoadingThumbnails(false);
      });

      onNotify('success', `"${file.name}" (${pageCount} sayfa) yüklendi. Bölme modunu seçebilirsiniz.`);
    } catch (err: any) {
      setIsProcessing(false);
      onNotify('error', `Dosya okuma hatası: ${err.message || 'Bilinmeyen hata'}`);
    }
  };

  useEffect(() => {
    if (initialFile) {
      handleFilesSelected([initialFile]);
    }
  }, [initialFile]);

  // Add a new range block
  const handleAddRangeBlock = () => {
    if (!fileItem) return;
    const baseName = fileItem.name.replace(/\.[^/.]+$/, '');
    const nextIdx = rangeDefinitions.length + 1;
    const lastDef = rangeDefinitions[rangeDefinitions.length - 1];
    const newFrom = lastDef ? Math.min(totalPages, lastDef.toPage + 1) : 1;
    const newTo = Math.min(totalPages, newFrom + 1);

    setRangeDefinitions((prev) => [
      ...prev,
      {
        id: `rng_${Date.now()}_${nextIdx}`,
        name: `${baseName}_kisim_${nextIdx}`,
        fromPage: newFrom,
        toPage: newTo,
      },
    ]);
  };

  // Remove range block
  const handleRemoveRangeBlock = (id: string) => {
    if (rangeDefinitions.length <= 1) {
      onNotify('info', 'En az bir aralık kalmalıdır.');
      return;
    }
    setRangeDefinitions((prev) => prev.filter((r) => r.id !== id));
  };

  // Page selection toggles
  const handleTogglePage = (pageNumber: number) => {
    setPages((prev) =>
      prev.map((p) => (p.pageNumber === pageNumber ? { ...p, selected: !p.selected } : p))
    );
  };

  const handleSelectAll = (select: boolean) => {
    setPages((prev) => prev.map((p) => ({ ...p, selected: select })));
  };

  const handleSelectOddEven = (type: 'odd' | 'even') => {
    setPages((prev) =>
      prev.map((p) => ({
        ...p,
        selected: type === 'odd' ? p.pageNumber % 2 !== 0 : p.pageNumber % 2 === 0,
      }))
    );
  };

  // Execute Split
  const handleExecuteSplit = async () => {
    if (!fileItem) return;

    try {
      setIsProcessing(true);
      setProgress(10);
      setProgressStep('Bölme kuralları doğrulanıyor...');

      let splitGroups: { name: string; pages: number[] }[] = [];
      const baseName = fileItem.name.replace(/\.[^/.]+$/, '');

      if (mode === 'range') {
        if (rangeInputType === 'quick_text') {
          const parsed = parsePageRangeString(rangeString, totalPages);
          if (parsed.error) {
            setIsProcessing(false);
            onNotify('error', parsed.error);
            return;
          }
          splitGroups = [
            {
              name: `ayrilmis_${baseName}`,
              pages: parsed.pages,
            },
          ];
        } else {
          // Visual blocks
          for (let i = 0; i < rangeDefinitions.length; i++) {
            const def = rangeDefinitions[i];
            if (def.fromPage > def.toPage) {
              setIsProcessing(false);
              onNotify(
                'error',
                `Aralık ${i + 1} için Başlangıç Sayfası (${def.fromPage}), Bitiş Sayfasından (${def.toPage}) büyük olamaz.`
              );
              return;
            }

            const groupPages: number[] = [];
            for (let p = def.fromPage; p <= def.toPage; p++) {
              if (p <= totalPages) groupPages.push(p);
            }

            if (groupPages.length === 0) {
              setIsProcessing(false);
              onNotify('error', `Aralık ${i + 1} için geçerli sayfa seçilmedi.`);
              return;
            }

            splitGroups.push({
              name: def.name.trim() || `${baseName}_parca_${i + 1}`,
              pages: groupPages,
            });
          }
        }
      } else if (mode === 'select') {
        const selectedPages = pages.filter((p) => p.selected).map((p) => p.pageNumber);
        if (selectedPages.length === 0) {
          setIsProcessing(false);
          onNotify('error', 'Lütfen dışa aktarılacak en az bir sayfa seçin.');
          return;
        }

        if (selectedExtractMode === 'single_combined') {
          splitGroups = [
            {
              name: selectedOutputName.trim() || `secili_${baseName}`,
              pages: selectedPages,
            },
          ];
        } else {
          // Individual files for each selected page
          splitGroups = selectedPages.map((pageNum) => ({
            name: `${baseName}_sayfa_${pageNum}`,
            pages: [pageNum],
          }));
        }
      } else if (mode === 'every_page') {
        // Every single page into its own PDF
        splitGroups = Array.from({ length: totalPages }, (_, idx) => ({
          name: `${baseName}_sayfa_${idx + 1}`,
          pages: [idx + 1],
        }));
      }

      if (splitGroups.length === 0) {
        setIsProcessing(false);
        onNotify('error', 'Bölünecek sayfa grubu oluşturulamadı.');
        return;
      }

      const splitResult = await splitPDF(fileItem.file, splitGroups, (prog, step) => {
        setProgress(prog);
        setProgressStep(step);
      });

      setResult(splitResult);

      // Save each split part to History
      try {
        for (const f of splitResult.files) {
          await addHistoryItem({
            category: 'split',
            title: `PDF Bölme (${f.fileName})`,
            fileName: f.fileName,
            fileBlob: f.blob,
            fileSize: f.totalSize,
            formattedSize: f.formattedSize,
            pageCount: f.pageCount,
            sourceFiles: [{ name: fileItem.name, size: fileItem.size, blob: fileItem.file }],
          });
        }
      } catch (histErr) {
        console.error('Geçmişe kaydedilemedi:', histErr);
      }

      onNotify('success', `PDF başarıyla bölündü! Toplam ${splitResult.files.length} dosya oluşturuldu.`);
    } catch (err: any) {
      onNotify('error', `PDF bölme başarısız: ${err.message || 'Bilinmeyen hata'}`);
    } finally {
      setIsProcessing(false);
    }
  };

  // Download a single split part
  const handleDownloadSingle = (fileResult: any) => {
    const a = document.createElement('a');
    a.href = fileResult.url;
    a.download = fileResult.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Download all as ZIP
  const handleDownloadZip = async () => {
    if (!result) return;
    try {
      setIsZipping(true);
      const zipBlob = await createZipOfSplitFiles(result);
      const zipUrl = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = zipUrl;
      const baseName = fileItem?.name.replace(/\.[^/.]+$/, '') || 'bolunmus_pdf';
      a.download = `${baseName}_tum_parcalar.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(zipUrl);
      onNotify('success', 'Tüm ayrılmış PDF dosyaları ZIP paketi olarak indirildi.');
    } catch (err: any) {
      onNotify('error', `ZIP oluşturulamadı: ${err.message}`);
    } finally {
      setIsZipping(false);
    }
  };

  // Reset entire view
  const handleReset = () => {
    if (result) {
      result.files.forEach((f) => URL.revokeObjectURL(f.url));
    }
    setFileItem(null);
    setTotalPages(0);
    setPages([]);
    setResult(null);
    setProgress(0);
  };

  const selectedCount = pages.filter((p) => p.selected).length;
  const activeModalPage = pages.find((p) => p.pageNumber === previewingPageNumber);

  return (
    <div id="split-view-container" className="space-y-6 animate-fadeIn">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-neutral-900/50 border border-neutral-800">
        <div>
          <h2 className="text-base font-semibold text-neutral-100 flex items-center gap-2">
            <Scissors className="w-5 h-5 text-indigo-400" />
            PDF Bölme ve Sayfa Ayıklama (Split)
          </h2>
          <p className="text-xs text-neutral-400 mt-1">
            Yüklediğiniz PDF'in sayfalarını aralık belirleyerek, tek tek seçerek veya her sayfayı bağımsız bir dosya yaparak ayıklayın.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isLoadingThumbnails && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800 text-[11px] font-mono">
              <Loader2 className="w-3 h-3 animate-spin text-indigo-400" />
              Sayfa Önizlemeleri Hazırlanıyor
            </span>
          )}
          <span className="px-3 py-1 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 text-[11px] font-mono">
            Çoklu Bölme &amp; ZIP Destekli
          </span>
        </div>
      </div>

      {/* Upload Dropzone */}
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

      {/* Main Workspace when file is loaded */}
      {fileItem && !result && (
        <div className="space-y-6">
          {/* Loaded File Info Card */}
          <div className="p-4 rounded-xl bg-neutral-900 border border-neutral-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-indigo-950/70 border border-indigo-800/80 flex items-center justify-center text-indigo-400 flex-shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-neutral-200 truncate">{fileItem.name}</p>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Toplam <strong className="text-indigo-300">{totalPages} Sayfa</strong> • {fileItem.formattedSize}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-300 hover:text-rose-400 transition-colors flex items-center gap-1.5 self-start md:self-center"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Farklı Dosya Seç</span>
            </button>
          </div>

          {/* Mode Selector Tabs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-1.5 bg-neutral-900/70 border border-neutral-800 rounded-2xl">
            <button
              type="button"
              onClick={() => setMode('range')}
              className={`p-3.5 rounded-xl text-left transition-all flex items-start gap-3 ${
                mode === 'range'
                  ? 'bg-indigo-950/80 border border-indigo-600/90 text-white shadow-md'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/50 border border-transparent'
              }`}
            >
              <Split className={`w-5 h-5 mt-0.5 ${mode === 'range' ? 'text-indigo-400' : 'text-neutral-500'}`} />
              <div>
                <div className="text-xs font-bold text-neutral-200">Aralıklar ile Böl</div>
                <div className="text-[11px] text-neutral-400 mt-0.5">
                  Sayfa aralıkları belirleyerek (örn: 1-5, 6-10) parçalara ayırın.
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMode('select')}
              className={`p-3.5 rounded-xl text-left transition-all flex items-start gap-3 ${
                mode === 'select'
                  ? 'bg-indigo-950/80 border border-indigo-600/90 text-white shadow-md'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/50 border border-transparent'
              }`}
            >
              <CheckSquare className={`w-5 h-5 mt-0.5 ${mode === 'select' ? 'text-indigo-400' : 'text-neutral-500'}`} />
              <div>
                <div className="text-xs font-bold text-neutral-200">Sayfaları Tek Tek Seç</div>
                <div className="text-[11px] text-neutral-400 mt-0.5">
                  Görsel küçük resimlere tıklayarak istediğiniz sayfaları ayıklayın.
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMode('every_page')}
              className={`p-3.5 rounded-xl text-left transition-all flex items-start gap-3 ${
                mode === 'every_page'
                  ? 'bg-indigo-950/80 border border-indigo-600/90 text-white shadow-md'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/50 border border-transparent'
              }`}
            >
              <Layers className={`w-5 h-5 mt-0.5 ${mode === 'every_page' ? 'text-indigo-400' : 'text-neutral-500'}`} />
              <div>
                <div className="text-xs font-bold text-neutral-200">Tüm Sayfaları Ayrı PDF Yap</div>
                <div className="text-[11px] text-neutral-400 mt-0.5">
                  Her sayfayı ({totalPages} dosya) 1'er sayfalık bağımsız PDF'e dönüştürün.
                </div>
              </div>
            </button>
          </div>

          {/* Mode 1: Range Definitions Panel */}
          {mode === 'range' && (
            <div className="p-5 rounded-2xl bg-neutral-900/50 border border-neutral-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-800">
                <div className="flex items-center gap-2">
                  <Split className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-semibold text-neutral-200 uppercase tracking-wider">
                    Sayfa Aralıkları Yapılandırması
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRangeInputType('visual_blocks')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      rangeInputType === 'visual_blocks'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-neutral-800 text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    Görsel Bloklar
                  </button>
                  <button
                    type="button"
                    onClick={() => setRangeInputType('quick_text')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      rangeInputType === 'quick_text'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-neutral-800 text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    Hızlı Metin (1-5, 8, 11-14)
                  </button>
                </div>
              </div>

              {rangeInputType === 'visual_blocks' ? (
                <div className="space-y-3">
                  {rangeDefinitions.map((rangeDef, index) => (
                    <div
                      key={rangeDef.id}
                      className="p-4 rounded-xl bg-neutral-900 border border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-indigo-950 border border-indigo-800 text-indigo-300 text-xs font-mono font-bold flex items-center justify-center">
                          {index + 1}
                        </span>
                        <input
                          type="text"
                          value={rangeDef.name}
                          onChange={(e) =>
                            setRangeDefinitions((prev) =>
                              prev.map((r) => (r.id === rangeDef.id ? { ...r, name: e.target.value } : r))
                            )
                          }
                          placeholder="Dosya Adı..."
                          className="px-3 py-1.5 rounded-lg bg-neutral-800 border border-neutral-700 text-xs text-neutral-200 outline-none focus:border-indigo-500 w-44"
                        />
                      </div>

                      <div className="flex items-center gap-3 flex-wrap">
                        <div className="flex items-center gap-1.5 text-xs text-neutral-300">
                          <span>Sayfa</span>
                          <input
                            type="number"
                            min={1}
                            max={totalPages}
                            value={rangeDef.fromPage}
                            onChange={(e) =>
                              setRangeDefinitions((prev) =>
                                prev.map((r) =>
                                  r.id === rangeDef.id
                                    ? { ...r, fromPage: Math.max(1, Math.min(totalPages, parseInt(e.target.value) || 1)) }
                                    : r
                                )
                              )
                            }
                            className="w-16 px-2 py-1.5 rounded-lg bg-neutral-800 border border-neutral-700 text-center text-xs font-mono text-neutral-200 outline-none focus:border-indigo-500"
                          />
                          <ArrowRight className="w-3.5 h-3.5 text-neutral-500 mx-1" />
                          <span>Sayfa</span>
                          <input
                            type="number"
                            min={1}
                            max={totalPages}
                            value={rangeDef.toPage}
                            onChange={(e) =>
                              setRangeDefinitions((prev) =>
                                prev.map((r) =>
                                  r.id === rangeDef.id
                                    ? { ...r, toPage: Math.max(1, Math.min(totalPages, parseInt(e.target.value) || 1)) }
                                    : r
                                )
                              )
                            }
                            className="w-16 px-2 py-1.5 rounded-lg bg-neutral-800 border border-neutral-700 text-center text-xs font-mono text-neutral-200 outline-none focus:border-indigo-500"
                          />
                          <span className="text-neutral-500 text-[11px]">
                            (Toplam {Math.max(0, rangeDef.toPage - rangeDef.fromPage + 1)} Sayfa)
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveRangeBlock(rangeDef.id)}
                          disabled={rangeDefinitions.length <= 1}
                          className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-rose-400 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                          title="Aralığı Kaldır"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={handleAddRangeBlock}
                    className="w-full py-2.5 rounded-xl border border-dashed border-neutral-700 hover:border-indigo-500 bg-neutral-900/40 hover:bg-indigo-950/20 text-xs font-semibold text-neutral-300 hover:text-indigo-300 transition-all flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Yeni Aralık Ekle</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <label htmlFor="split-range-text" className="text-xs text-neutral-300 block">
                    Çıkarılacak Sayfa Numaralarını veya Aralıklarını Girin:
                  </label>
                  <input
                    id="split-range-text"
                    type="text"
                    value={rangeString}
                    onChange={(e) => setRangeString(e.target.value)}
                    placeholder="Örnek: 1-3, 5, 8-12"
                    className="w-full px-3.5 py-2 rounded-xl bg-neutral-900 border border-neutral-700 text-xs text-neutral-200 outline-none focus:border-indigo-500 font-mono"
                  />
                  <p className="text-[11px] text-neutral-500">
                    Örnek: "<strong>1-4, 7, 9-12</strong>" girildiğinde 1, 2, 3, 4, 7, 9, 10, 11, 12 numaralı sayfalar ayıklanıp tek bir yeni PDF yapılacaktır.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Mode 2 & Mode 3: Interactive Visual Thumbnail Grid */}
          {(mode === 'select' || mode === 'every_page') && (
            <div className="p-5 rounded-2xl bg-neutral-900/50 border border-neutral-800 space-y-4">
              {mode === 'select' && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-800">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold text-neutral-200">
                      Seçilen Sayfalar: <strong className="text-indigo-400 font-mono">{selectedCount} / {totalPages}</strong>
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleSelectAll(true)}
                        className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-[11px] text-neutral-300 transition-colors"
                      >
                        Tümünü Seç
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectAll(false)}
                        className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-[11px] text-neutral-300 transition-colors"
                      >
                        Temizle
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectOddEven('odd')}
                        className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-[11px] text-neutral-300 transition-colors"
                      >
                        Tek Sayfalar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectOddEven('even')}
                        className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-[11px] text-neutral-300 transition-colors"
                      >
                        Çift Sayfalar
                      </button>
                    </div>
                  </div>

                  {/* Extract Option */}
                  <div className="flex items-center gap-2">
                    <select
                      value={selectedExtractMode}
                      onChange={(e: any) => setSelectedExtractMode(e.target.value)}
                      className="px-3 py-1.5 rounded-lg bg-neutral-800 border border-neutral-700 text-xs text-neutral-200 outline-none focus:border-indigo-500"
                    >
                      <option value="single_combined">Seçilenleri Tek PDF Olarak Birleştir</option>
                      <option value="individual_files">Her Seçili Sayfayı Ayrı PDF Yap</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Thumbnails Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {pages.map((p) => {
                  const isSelected = mode === 'every_page' || p.selected;
                  return (
                    <div
                      key={p.pageNumber}
                      onClick={() => mode === 'select' && handleTogglePage(p.pageNumber)}
                      className={`p-2.5 rounded-xl border transition-all flex flex-col items-center group relative cursor-pointer ${
                        isSelected
                          ? 'bg-neutral-900 border-indigo-600/80 shadow-md ring-1 ring-indigo-500/30'
                          : 'bg-neutral-900/40 border-neutral-800 opacity-60 hover:opacity-100 hover:border-neutral-700'
                      }`}
                    >
                      {/* Thumbnail Container */}
                      <div className="w-full h-36 bg-neutral-950 rounded-lg border border-neutral-800 flex items-center justify-center p-1.5 relative overflow-hidden">
                        {p.thumbnailUrl ? (
                          <img
                            src={p.thumbnailUrl}
                            alt={`Sayfa ${p.pageNumber}`}
                            className="max-h-full max-w-full object-contain rounded pointer-events-none"
                          />
                        ) : (
                          <div className="flex flex-col items-center justify-center text-neutral-400 text-[10px]">
                            <Loader2 className="w-4 h-4 text-indigo-400 animate-spin mb-1" />
                            <span>Yükleniyor</span>
                          </div>
                        )}

                        {/* Zoom Button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewingPageNumber(p.pageNumber);
                            setZoomLevel(1);
                          }}
                          className="absolute top-1.5 right-1.5 p-1 rounded bg-neutral-900/90 border border-neutral-700 text-neutral-300 hover:text-white hover:bg-indigo-600 transition-all opacity-0 group-hover:opacity-100 shadow"
                          title="Büyüt ve İncele"
                        >
                          <Eye className="w-3 h-3" />
                        </button>

                        {/* Selected Check Indicator */}
                        {mode === 'select' && (
                          <div
                            className={`absolute top-1.5 left-1.5 w-5 h-5 rounded-md flex items-center justify-center transition-colors border ${
                              p.selected
                                ? 'bg-indigo-600 border-indigo-500 text-white'
                                : 'bg-neutral-900/80 border-neutral-700 text-transparent'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </div>
                        )}
                      </div>

                      {/* Footer Badge */}
                      <div className="w-full mt-2 flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-neutral-300">Sayfa {p.pageNumber}</span>
                        {mode === 'every_page' && (
                          <span className="text-[10px] text-indigo-400 font-mono">1 Dosya</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Action Trigger Button */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              id="btn-execute-split"
              type="button"
              onClick={handleExecuteSplit}
              disabled={isProcessing || (mode === 'select' && selectedCount === 0)}
              className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors flex items-center gap-2 shadow-lg disabled:opacity-50"
            >
              <Scissors className="w-4 h-4" />
              <span>
                {mode === 'every_page'
                  ? `Her Sayfayı Ayrı PDF Yap (${totalPages} Dosya)`
                  : mode === 'select'
                  ? `Seçili Sayfaları Dışa Aktar (${selectedCount} Sayfa)`
                  : 'Aralıklara Göre PDF Böl'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Progress Bar */}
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

      {/* Results Overview & Download Section */}
      {result && (
        <div id="split-results-panel" className="p-6 sm:p-8 rounded-2xl bg-emerald-950/20 border border-emerald-800/60 space-y-6 shadow-xl animate-fadeIn">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-3.5">
              <div className="w-12 h-12 rounded-xl bg-emerald-900/60 border border-emerald-700/80 flex items-center justify-center text-emerald-400 flex-shrink-0">
                <FileCheck2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-neutral-100 flex items-center gap-2">
                  PDF Bölme Başarıyla Tamamlandı!
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 text-xs font-semibold">
                    {result.files.length} Dosya Hazır
                  </span>
                </h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  "{result.originalFileName}" dosyasından ayrılan parçaları aşağıdan tek tek veya tek tıkla topluca ZIP olarak indirebilirsiniz.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {result.files.length > 1 && (
                <button
                  id="btn-download-split-zip"
                  type="button"
                  onClick={handleDownloadZip}
                  disabled={isZipping}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors flex items-center gap-2 shadow-md disabled:opacity-50"
                >
                  {isZipping ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Archive className="w-3.5 h-3.5" />}
                  <span>Tümünü ZIP Olarak İndir</span>
                </button>
              )}
            </div>
          </div>

          {/* Cards Grid for Each Split Part */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {result.files.map((part, idx) => (
              <div
                key={part.id}
                className="p-4 rounded-xl bg-neutral-900 border border-neutral-800 hover:border-emerald-800/80 transition-all flex items-center justify-between gap-3 shadow"
              >
                <div className="flex items-center space-x-3 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-lg bg-neutral-800 border border-neutral-700 flex items-center justify-center text-emerald-400 font-mono text-xs font-bold flex-shrink-0">
                    #{idx + 1}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-neutral-200 truncate">{part.fileName}</p>
                    <div className="text-[11px] text-neutral-400 font-mono mt-0.5 flex items-center gap-2">
                      <span>{part.pageCount} Sayfa ({part.pageNumbers.join(', ')})</span>
                      <span>•</span>
                      <span className="text-emerald-400 font-bold">{part.formattedSize}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {onSaveToDrive && (
                    <button
                      type="button"
                      onClick={() => onSaveToDrive(part.blob, part.fileName)}
                      className="px-2.5 py-1.5 rounded-lg bg-indigo-950/70 border border-indigo-700/80 hover:bg-indigo-900 text-indigo-300 text-xs font-medium transition-colors flex items-center gap-1 cursor-pointer"
                      title="Google Drive'a Kaydet"
                    >
                      <HardDrive className="w-3.5 h-3.5 text-indigo-400" />
                      <span className="hidden sm:inline">Drive</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDownloadSingle(part)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors flex items-center gap-1 shadow cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>İndir</span>
                  </button>

                  <a
                    href={part.url}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-colors"
                    title="Önizle"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>

          {/* Action Footer */}
          <div className="flex items-center justify-end pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="text-xs text-neutral-400 hover:text-neutral-200 transition-colors flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Yeni Bir PDF Böl</span>
            </button>
          </div>
        </div>
      )}

      {/* Large Detailed Page Zoom Preview Modal */}
      {previewingPageNumber !== null && activeModalPage && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-neutral-800 flex items-center justify-between">
              <span className="font-semibold text-neutral-100 text-sm">
                Sayfa {activeModalPage.pageNumber} Detaylı Önizleme
              </span>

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

                <button
                  type="button"
                  onClick={() => setPreviewingPageNumber(null)}
                  className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white transition-colors ml-2"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 p-6 overflow-auto flex items-center justify-center bg-neutral-950 min-h-[400px]">
              {activeModalPage.thumbnailUrl ? (
                <img
                  src={activeModalPage.thumbnailUrl}
                  alt={`Sayfa ${activeModalPage.pageNumber}`}
                  className="max-h-[65vh] object-contain rounded-lg shadow-2xl transition-transform duration-300"
                  style={{ transform: `scale(${zoomLevel})` }}
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-neutral-400 text-xs">
                  <Loader2 className="w-8 h-8 text-indigo-400 animate-spin mb-2" />
                  <span>Sayfa görüntüsü yükleniyor...</span>
                </div>
              )}
            </div>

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
                Sayfa {activeModalPage.pageNumber} / {totalPages}
              </span>

              <button
                type="button"
                disabled={activeModalPage.pageNumber >= totalPages}
                onClick={() => setPreviewingPageNumber((num) => (num && num < totalPages ? num + 1 : num))}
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
