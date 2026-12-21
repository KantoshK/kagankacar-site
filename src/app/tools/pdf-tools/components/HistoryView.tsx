import React, { useState, useEffect, useMemo } from 'react';
import {
  History,
  Layers,
  Scissors,
  Minimize2,
  RotateCw,
  ImageIcon,
  Search,
  Trash2,
  Download,
  Eye,
  HardDrive,
  ChevronDown,
  ChevronUp,
  FileText,
  Clock,
  RefreshCw,
  AlertTriangle,
  X,
  ArrowRight,
  Filter
} from 'lucide-react';
import { HistoryItem, HistoryCategory, HistorySourceFile, AppTab, PDFFileItem } from '../types';
import {
  getAllHistoryItems,
  deleteHistoryItem,
  clearCategoryHistory,
  clearAllHistory
} from '../utils/historyDb';

interface HistoryViewProps {
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
  onPreviewPDF: (item: PDFFileItem) => void;
  onSaveToDrive?: (blob: Blob, fileName: string) => void;
  onOpenInTool: (
    targetTab: AppTab,
    fileBlob: Blob,
    fileName: string,
    sourceFiles?: HistorySourceFile[]
  ) => void;
  onNavigateTab: (tab: AppTab) => void;
}

interface ConfirmModalState {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
}

const CATEGORY_META: Record<
  HistoryCategory,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badgeColor: string;
    accentBg: string;
    borderColor: string;
    targetTab: AppTab;
    description: string;
  }
> = {
  merge: {
    label: 'PDF Birleştirme',
    icon: Layers,
    badgeColor: 'text-indigo-300 bg-indigo-950/70 border-indigo-700/80',
    accentBg: 'hover:border-indigo-500/50',
    borderColor: 'border-indigo-800/40',
    targetTab: 'merge',
    description: 'Birleştirilen çoklu PDF belgeleri',
  },
  split: {
    label: 'PDF Bölme',
    icon: Scissors,
    badgeColor: 'text-amber-300 bg-amber-950/70 border-amber-700/80',
    accentBg: 'hover:border-amber-500/50',
    borderColor: 'border-amber-800/40',
    targetTab: 'split',
    description: 'Bölünmüş veya ayıklanmış PDF sayfaları',
  },
  compress: {
    label: 'PDF Sıkıştırma',
    icon: Minimize2,
    badgeColor: 'text-emerald-300 bg-emerald-950/70 border-emerald-700/80',
    accentBg: 'hover:border-emerald-500/50',
    borderColor: 'border-emerald-800/40',
    targetTab: 'compress',
    description: 'Boyutu küçültülmüş ve optimize edilmiş PDF belgeleri',
  },
  rotate: {
    label: 'Sayfa Döndürme',
    icon: RotateCw,
    badgeColor: 'text-sky-300 bg-sky-950/70 border-sky-700/80',
    accentBg: 'hover:border-sky-500/50',
    borderColor: 'border-sky-800/40',
    targetTab: 'rotate',
    description: 'Açıları ve yönlendirmeleri düzeltilmiş PDF belgeleri',
  },
  image_to_pdf: {
    label: 'Fotoğraftan PDF',
    icon: ImageIcon,
    badgeColor: 'text-purple-300 bg-purple-950/70 border-purple-700/80',
    accentBg: 'hover:border-purple-500/50',
    borderColor: 'border-purple-800/40',
    targetTab: 'image_to_pdf',
    description: 'Fotoğraf ve resimlerden derlenen PDF belgeleri',
  },
};

export const HistoryView: React.FC<HistoryViewProps> = ({
  onNotify,
  onPreviewPDF,
  onSaveToDrive,
  onOpenInTool,
  onNavigateTab,
}) => {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<'all' | HistoryCategory>('all');

  // Confirmation Modal state
  const [confirmModal, setConfirmModal] = useState<ConfirmModalState>({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: 'Sil',
    onConfirm: () => {},
  });

  // Accordion state: which categories are open
  const [openCategories, setOpenCategories] = useState<Record<HistoryCategory, boolean>>({
    merge: true,
    split: true,
    compress: true,
    rotate: true,
    image_to_pdf: true,
  });

  const loadHistory = async () => {
    try {
      setIsLoading(true);
      const all = await getAllHistoryItems();
      setItems(all);
    } catch (err: any) {
      console.error(err);
      onNotify('error', 'Geçmiş kayıtları yüklenirken hata oluştu.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const toggleCategory = (cat: HistoryCategory) => {
    setOpenCategories((prev) => ({
      ...prev,
      [cat]: !prev[cat],
    }));
  };

  const expandAll = () => {
    setOpenCategories({
      merge: true,
      split: true,
      compress: true,
      rotate: true,
      image_to_pdf: true,
    });
  };

  const collapseAll = () => {
    setOpenCategories({
      merge: false,
      split: false,
      compress: false,
      rotate: false,
      image_to_pdf: false,
    });
  };

  // Direct single item deletion
  const handleDeleteItem = async (id: string, fileName: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    try {
      setItems((prev) => prev.filter((i) => i.id !== id));
      await deleteHistoryItem(id);
      onNotify('info', `"${fileName}" geçmişten silindi.`);
    } catch (err: any) {
      console.error('Silme hatası:', err);
      loadHistory();
      onNotify('error', 'Kayıt silinirken hata oluştu.');
    }
  };

  // Category clear with in-app confirmation
  const handleClearCategory = (cat: HistoryCategory, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    const meta = CATEGORY_META[cat];
    setConfirmModal({
      isOpen: true,
      title: `"${meta.label}" Geçmişini Temizle`,
      message: `"${meta.label}" kategorisindeki tüm kayıtlar kalıcı olarak silinecektir. Devam etmek istiyor musunuz?`,
      confirmLabel: 'Evet, Kategoriyi Temizle',
      onConfirm: async () => {
        try {
          setItems((prev) => prev.filter((i) => i.category !== cat));
          await clearCategoryHistory(cat);
          onNotify('info', `"${meta.label}" geçmişi temizlendi.`);
        } catch (err: any) {
          console.error(err);
          loadHistory();
          onNotify('error', 'Kategori silinirken hata oluştu.');
        } finally {
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        }
      },
    });
  };

  // Clear all history with in-app confirmation
  const handleClearAll = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Tüm İşlem Geçmişini Temizle',
      message: 'Tüm işlem geçmişiniz ve kaydedilmiş PDF çıktıları kalıcı olarak silinecektir. Bu işlem geri alınamaz. Devam etmek istiyor musunuz?',
      confirmLabel: 'Evet, Tüm Geçmişi Sil',
      onConfirm: async () => {
        try {
          setItems([]);
          await clearAllHistory();
          onNotify('info', 'Tüm işlem geçmişi başarıyla temizlendi.');
        } catch (err: any) {
          console.error(err);
          loadHistory();
          onNotify('error', 'Geçmiş temizlenirken hata oluştu.');
        } finally {
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        }
      },
    });
  };

  const handleDownload = (item: HistoryItem, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    const url = URL.createObjectURL(item.fileBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = item.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify('success', `"${item.fileName}" indiriliyor...`);
  };

  const handlePreview = (item: HistoryItem, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    const previewUrl = URL.createObjectURL(item.fileBlob);
    const dummyFile = new File([item.fileBlob], item.fileName, {
      type: item.fileBlob.type || 'application/pdf',
    });
    onPreviewPDF({
      id: item.id,
      file: dummyFile,
      name: item.fileName,
      size: item.fileSize,
      formattedSize: item.formattedSize,
      lastModified: item.createdAt,
      status: 'completed',
      progress: 100,
      errors: [],
      isValid: true,
      pageCount: item.pageCount,
      previewUrl,
    });
  };

  // Filter items based on activeCategoryFilter and searchQuery
  const filteredItems = useMemo(() => {
    let result = items;
    if (activeCategoryFilter !== 'all') {
      result = result.filter((i) => i.category === activeCategoryFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (i) =>
          i.fileName.toLowerCase().includes(q) ||
          i.title.toLowerCase().includes(q) ||
          (i.metadata?.notes && i.metadata.notes.toLowerCase().includes(q))
      );
    }
    return result;
  }, [items, activeCategoryFilter, searchQuery]);

  // Group filtered items by category
  const groupedItems = useMemo(() => {
    const groups: Record<HistoryCategory, HistoryItem[]> = {
      merge: [],
      split: [],
      compress: [],
      rotate: [],
      image_to_pdf: [],
    };
    filteredItems.forEach((item) => {
      if (groups[item.category]) {
        groups[item.category].push(item);
      }
    });
    return groups;
  }, [filteredItems]);

  const formatDate = (timestamp: number) => {
    const d = new Date(timestamp);
    return d.toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const categoriesList: HistoryCategory[] = ['merge', 'split', 'compress', 'rotate', 'image_to_pdf'];

  return (
    <div className="space-y-6 animate-fade-in" id="history-module">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-neutral-800/60">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-neutral-100 flex items-center gap-2">
            <History className="w-5 h-5 text-indigo-400" />
            <span>İşlem Geçmişi</span>
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Daha önce oluşturduğunuz, böldüğünüz veya sıkıştırdığınız tüm PDF belgelerini görüntüleyin, yeniden düzenleyin veya indirin.
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={expandAll}
              className="px-2.5 py-1.5 rounded-xl text-xs font-medium bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 text-neutral-300 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Tümünü Aç</span>
            </button>
            <button
              type="button"
              onClick={collapseAll}
              className="px-2.5 py-1.5 rounded-xl text-xs font-medium bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 text-neutral-300 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Kapat</span>
            </button>
            <button
              type="button"
              onClick={handleClearAll}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-950/60 border border-rose-800 hover:bg-rose-900 text-rose-300 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Tümünü Temizle</span>
            </button>
          </div>
        )}
      </div>

      {/* SEARCH AND CATEGORY FILTER TABS (Only when items exist) */}
      {!isLoading && items.length > 0 && (
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Geçmişte dosya adı veya işlem ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-neutral-900 border border-neutral-800 rounded-xl text-xs text-neutral-200 placeholder-neutral-500 focus:border-indigo-500 outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300 text-xs cursor-pointer"
              >
                Temizle
              </button>
            )}
          </div>

          {/* Filter Badges */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full text-xs">
            <button
              type="button"
              onClick={() => setActiveCategoryFilter('all')}
              className={`px-3 py-1.5 rounded-xl font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                activeCategoryFilter === 'all'
                  ? 'bg-indigo-600 border-indigo-500 text-white'
                  : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
              }`}
            >
              Hepsi ({items.length})
            </button>

            {categoriesList.map((cat) => {
              const count = items.filter((i) => i.category === cat).length;
              if (count === 0) return null; // Only show categories that have items
              const meta = CATEGORY_META[cat];
              const Icon = meta.icon;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-xl font-medium border transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    activeCategoryFilter === cat
                      ? 'bg-indigo-600 border-indigo-500 text-white'
                      : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{meta.label}</span>
                  <span className="text-[10px] opacity-75 font-mono">({count})</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* LOADING STATE */}
      {isLoading && (
        <div className="py-16 text-center text-neutral-400 text-xs">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto text-indigo-400 mb-2" />
          <p>İşlem geçmişi yükleniyor...</p>
        </div>
      )}

      {/* EMPTY STATE */}
      {!isLoading && items.length === 0 && (
        <div className="p-12 text-center border-2 border-dashed border-neutral-800 rounded-3xl bg-neutral-900/40 space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-neutral-800/80 border border-neutral-700 flex items-center justify-center text-indigo-400 mx-auto">
            <History className="w-8 h-8" />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h3 className="text-base font-semibold text-neutral-200">
              Henüz İşlem Geçmişiniz Yok
            </h3>
            <p className="text-xs text-neutral-400">
              PDF birleştirdiğinizde, sayfaları ayırdığınızda, sıkıştırdığınızda veya fotoğrafları PDF'e dönüştürdüğünüzde tüm işlemleriniz otomatik olarak burada listelenecektir.
            </p>
          </div>
        </div>
      )}

      {/* NO SEARCH RESULTS */}
      {!isLoading && items.length > 0 && filteredItems.length === 0 && (
        <div className="p-8 text-center bg-neutral-900 border border-neutral-800 rounded-2xl text-neutral-400 text-xs space-y-2">
          <Filter className="w-6 h-6 text-neutral-500 mx-auto mb-1" />
          <p>Aradığınız kriterlere uygun geçmiş kaydı bulunamadı.</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveCategoryFilter('all');
            }}
            className="text-indigo-400 hover:underline font-medium cursor-pointer"
          >
            Filtreleri Temizle
          </button>
        </div>
      )}

      {/* CATEGORIZED ACCORDION SECTIONS */}
      {!isLoading && filteredItems.length > 0 && (
        <div className="space-y-5">
          {categoriesList.map((cat) => {
            const catItems = groupedItems[cat];
            if (activeCategoryFilter !== 'all' && activeCategoryFilter !== cat) {
              return null;
            }
            if (catItems.length === 0 && activeCategoryFilter !== 'all') {
              return (
                <div
                  key={cat}
                  className="p-8 text-center bg-neutral-900 border border-neutral-800 rounded-2xl text-neutral-400 text-xs space-y-2"
                >
                  <p>Bu kategoride henüz bir işlem kaydı yok.</p>
                  <button
                    type="button"
                    onClick={() => onNavigateTab(CATEGORY_META[cat].targetTab)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-500 transition-colors cursor-pointer"
                  >
                    <span>{CATEGORY_META[cat].label} Aracına Git</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              );
            }
            if (catItems.length === 0) {
              return null; // Don't show empty categories in "all" view
            }

            const meta = CATEGORY_META[cat];
            const Icon = meta.icon;
            const isOpen = openCategories[cat];

            return (
              <div
                key={cat}
                className={`bg-neutral-900 border ${meta.borderColor} rounded-2xl overflow-hidden shadow-lg transition-all`}
              >
                {/* CATEGORY ACCORDION HEADER */}
                <div
                  onClick={() => toggleCategory(cat)}
                  className="p-4 sm:p-5 flex items-center justify-between cursor-pointer bg-neutral-900/90 hover:bg-neutral-850 transition-colors select-none"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl border ${meta.badgeColor} shrink-0`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm sm:text-base font-bold text-neutral-100">
                          {meta.label}
                        </h3>
                        <span className="px-2 py-0.5 rounded-full bg-neutral-800 border border-neutral-700 text-[10px] font-mono text-neutral-300 font-semibold">
                          {catItems.length} Dosya
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-400 mt-0.5">
                        {meta.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => handleClearCategory(cat, e)}
                      title={`${meta.label} geçmişini temizle`}
                      className="p-2 rounded-lg text-neutral-400 hover:text-rose-400 hover:bg-rose-950/40 border border-transparent hover:border-rose-900/50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <div className="p-1 rounded-lg text-neutral-400 hover:text-neutral-200">
                      {isOpen ? (
                        <ChevronUp className="w-5 h-5" />
                      ) : (
                        <ChevronDown className="w-5 h-5" />
                      )}
                    </div>
                  </div>
                </div>

                {/* ACCORDION ITEMS LIST */}
                {isOpen && (
                  <div className="border-t border-neutral-800/80 p-3 sm:p-4 space-y-3 bg-neutral-950/40">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {catItems.map((item) => (
                        <div
                          key={item.id}
                          className="group relative bg-neutral-900 border border-neutral-800 hover:border-indigo-600/60 rounded-xl p-4 transition-all shadow-md flex flex-col justify-between"
                        >
                          <div>
                            {/* Top row: Title, time and delete button */}
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="p-2 rounded-lg bg-neutral-800 border border-neutral-700 text-indigo-400 shrink-0">
                                  <FileText className="w-4 h-4" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <h4
                                    className="text-xs font-semibold text-neutral-100 truncate max-w-[200px] sm:max-w-[240px]"
                                    title={item.fileName}
                                  >
                                    {item.fileName}
                                  </h4>
                                  <p className="text-[10px] text-neutral-400 flex items-center gap-1.5 mt-0.5">
                                    <Clock className="w-3 h-3 text-neutral-500" />
                                    <span>{formatDate(item.createdAt)}</span>
                                  </p>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => handleDeleteItem(item.id, item.fileName, e)}
                                className="text-neutral-400 hover:text-rose-400 hover:bg-rose-950/40 border border-transparent hover:border-rose-900/50 p-1.5 rounded-lg transition-all cursor-pointer shrink-0"
                                title="Bu kaydı geçmişten sil"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            {/* Badges / Metrics */}
                            <div className="flex flex-wrap items-center gap-1.5 my-2.5 text-[11px]">
                              <span className="px-2 py-0.5 rounded-md bg-neutral-800/80 border border-neutral-700 text-neutral-300 font-mono">
                                {item.formattedSize}
                              </span>

                              {item.pageCount !== undefined && (
                                <span className="px-2 py-0.5 rounded-md bg-neutral-800/80 border border-neutral-700 text-neutral-300">
                                  {item.pageCount} Sayfa
                                </span>
                              )}

                              {item.metadata?.compressionRatio && (
                                <span className="px-2 py-0.5 rounded-md bg-emerald-950/80 border border-emerald-700 text-emerald-300 font-semibold font-mono">
                                  {item.metadata.compressionRatio} Tasarruf
                                </span>
                              )}

                              {item.metadata?.imageCount !== undefined && (
                                <span className="px-2 py-0.5 rounded-md bg-purple-950/80 border border-purple-700 text-purple-300 font-semibold">
                                  {item.metadata.imageCount} Fotoğraf
                                </span>
                              )}

                              {item.sourceFiles && item.sourceFiles.length > 0 && (
                                <span className="px-2 py-0.5 rounded-md bg-indigo-950/80 border border-indigo-700 text-indigo-300">
                                  {item.sourceFiles.length} Kaynak Dosya
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Action Toolbar */}
                          <div className="pt-3 mt-2 border-t border-neutral-800/60 flex items-center justify-between gap-2">
                            {/* Re-edit in Tool */}
                            <button
                              type="button"
                              onClick={() =>
                                onOpenInTool(
                                  meta.targetTab,
                                  item.fileBlob,
                                  item.fileName,
                                  item.sourceFiles
                                )
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
                              title="Bu dosyayı ilgili düzenleme aracında açıp yeniden değiştirin"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>Yeniden Düzenle</span>
                            </button>

                            <div className="flex items-center gap-1.5">
                              {/* Preview */}
                              <button
                                type="button"
                                onClick={(e) => handlePreview(item, e)}
                                className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-300 transition-colors cursor-pointer"
                                title="Önizle"
                              >
                                <Eye className="w-3.5 h-3.5 text-indigo-400" />
                              </button>

                              {/* Google Drive */}
                              {onSaveToDrive && (
                                <button
                                  type="button"
                                  onClick={() => onSaveToDrive(item.fileBlob, item.fileName)}
                                  className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-300 transition-colors cursor-pointer"
                                  title="Google Drive'a Kaydet"
                                >
                                  <HardDrive className="w-3.5 h-3.5 text-indigo-400" />
                                </button>
                              )}

                              {/* Download */}
                              <button
                                type="button"
                                onClick={(e) => handleDownload(item, e)}
                                className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors cursor-pointer shadow-sm"
                                title="İndir"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* CUSTOM IN-APP CONFIRMATION MODAL */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-fade-in">
          <div className="relative w-full max-w-md bg-neutral-900 border border-neutral-750 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-400 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="space-y-1 flex-1">
                <h3 className="text-sm sm:text-base font-bold text-neutral-100">
                  {confirmModal.title}
                </h3>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  {confirmModal.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
                className="p-1 rounded-lg text-neutral-500 hover:text-neutral-300 hover:bg-neutral-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-colors cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={confirmModal.onConfirm}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer shadow-md flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{confirmModal.confirmLabel || 'Sil'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
