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
import { useLanguage } from '@/components/LanguageProvider';
import { type Locale } from '@/lib/i18n';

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

const CATEGORY_STYLE: Record<
  HistoryCategory,
  {
    icon: React.ComponentType<{ className?: string }>;
    badgeColor: string;
    accentBg: string;
    borderColor: string;
    targetTab: AppTab;
  }
> = {
  merge: {
    icon: Layers,
    badgeColor: 'text-indigo-300 bg-indigo-950/70 border-indigo-700/80',
    accentBg: 'hover:border-indigo-500/50',
    borderColor: 'border-indigo-800/40',
    targetTab: 'merge',
  },
  split: {
    icon: Scissors,
    badgeColor: 'text-amber-300 bg-amber-950/70 border-amber-700/80',
    accentBg: 'hover:border-amber-500/50',
    borderColor: 'border-amber-800/40',
    targetTab: 'split',
  },
  compress: {
    icon: Minimize2,
    badgeColor: 'text-emerald-300 bg-emerald-950/70 border-emerald-700/80',
    accentBg: 'hover:border-emerald-500/50',
    borderColor: 'border-emerald-800/40',
    targetTab: 'compress',
  },
  rotate: {
    icon: RotateCw,
    badgeColor: 'text-sky-300 bg-sky-950/70 border-sky-700/80',
    accentBg: 'hover:border-sky-500/50',
    borderColor: 'border-sky-800/40',
    targetTab: 'rotate',
  },
  image_to_pdf: {
    icon: ImageIcon,
    badgeColor: 'text-purple-300 bg-purple-950/70 border-purple-700/80',
    accentBg: 'hover:border-purple-500/50',
    borderColor: 'border-purple-800/40',
    targetTab: 'image_to_pdf',
  },
};

const HISTORY_COPY: Record<
  Locale,
  {
    dateLocale: string;
    categories: Record<HistoryCategory, { label: string; description: string }>;
    loadError: string;
    deletedItemNotify: (fileName: string) => string;
    deleteItemError: string;
    clearCategoryTitle: (label: string) => string;
    clearCategoryMessage: (label: string) => string;
    clearCategoryConfirm: string;
    clearCategoryNotify: (label: string) => string;
    clearCategoryError: string;
    clearAllTitle: string;
    clearAllMessage: string;
    clearAllConfirm: string;
    clearAllNotify: string;
    clearAllError: string;
    downloadingNotify: (fileName: string) => string;
    headerTitle: string;
    headerDescription: string;
    expandAllButton: string;
    collapseAllButton: string;
    clearAllButton: string;
    searchPlaceholder: string;
    clearSearchButton: string;
    allFilterLabel: (count: number) => string;
    loadingHistory: string;
    emptyTitle: string;
    emptyDescription: string;
    noSearchResults: string;
    clearFiltersButton: string;
    emptyCategoryText: string;
    goToToolButton: (label: string) => string;
    fileCountBadge: (count: number) => string;
    clearCategoryTooltip: (label: string) => string;
    deleteRecordTooltip: string;
    pageCountBadge: (count: number) => string;
    savedBadge: (ratio: string) => string;
    imageCountBadge: (count: number) => string;
    sourceFileCountBadge: (count: number) => string;
    reEditTooltip: string;
    reEditButton: string;
    previewTooltip: string;
    saveToDriveTooltip: string;
    downloadTooltip: string;
    cancelButton: string;
    deleteButton: string;
  }
> = {
  en: {
    dateLocale: 'en-US',
    categories: {
      merge: {
        label: 'Merge PDF',
        description: 'Combined multi-file PDF documents',
      },
      split: {
        label: 'Split PDF',
        description: 'Split or extracted PDF pages',
      },
      compress: {
        label: 'Compress PDF',
        description: 'Size-reduced and optimized PDF documents',
      },
      rotate: {
        label: 'Rotate Pages',
        description: 'PDF documents with adjusted angles and orientations',
      },
      image_to_pdf: {
        label: 'Image to PDF',
        description: 'PDF documents compiled from photos and images',
      },
    },
    loadError: 'An error occurred while loading history records.',
    deletedItemNotify: (fileName) => `"${fileName}" removed from history.`,
    deleteItemError: 'An error occurred while deleting the record.',
    clearCategoryTitle: (label) => `Clear "${label}" History`,
    clearCategoryMessage: (label) =>
      `All records in the "${label}" category will be permanently deleted. Do you want to continue?`,
    clearCategoryConfirm: 'Yes, Clear Category',
    clearCategoryNotify: (label) => `"${label}" history cleared.`,
    clearCategoryError: 'An error occurred while clearing the category.',
    clearAllTitle: 'Clear All Activity History',
    clearAllMessage:
      'All your activity history and saved PDF outputs will be permanently deleted. This action cannot be undone. Do you want to continue?',
    clearAllConfirm: 'Yes, Delete All History',
    clearAllNotify: 'All activity history cleared successfully.',
    clearAllError: 'An error occurred while clearing history.',
    downloadingNotify: (fileName) => `Downloading "${fileName}"...`,
    headerTitle: 'Activity History',
    headerDescription:
      'View, re-edit, or download all PDF documents you previously created, split, or compressed.',
    expandAllButton: 'Expand All',
    collapseAllButton: 'Collapse',
    clearAllButton: 'Clear All',
    searchPlaceholder: 'Search history by file name or action...',
    clearSearchButton: 'Clear',
    allFilterLabel: (count) => `All (${count})`,
    loadingHistory: 'Loading activity history...',
    emptyTitle: 'No Activity History Yet',
    emptyDescription:
      'When you merge PDFs, split pages, compress files, or convert images to PDF, all your actions will automatically appear here.',
    noSearchResults: 'No history records match your search criteria.',
    clearFiltersButton: 'Clear Filters',
    emptyCategoryText: 'No activity records in this category yet.',
    goToToolButton: (label) => `Go to ${label}`,
    fileCountBadge: (count) => `${count} ${count === 1 ? 'File' : 'Files'}`,
    clearCategoryTooltip: (label) => `Clear ${label} history`,
    deleteRecordTooltip: 'Delete this record from history',
    pageCountBadge: (count) => `${count} ${count === 1 ? 'Page' : 'Pages'}`,
    savedBadge: (ratio) => `${ratio} Saved`,
    imageCountBadge: (count) => `${count} ${count === 1 ? 'Image' : 'Images'}`,
    sourceFileCountBadge: (count) => `${count} ${count === 1 ? 'Source File' : 'Source Files'}`,
    reEditTooltip: 'Open this file in the corresponding tool to edit it again',
    reEditButton: 'Re-edit',
    previewTooltip: 'Preview',
    saveToDriveTooltip: 'Save to Google Drive',
    downloadTooltip: 'Download',
    cancelButton: 'Cancel',
    deleteButton: 'Delete',
  },
  tr: {
    dateLocale: 'tr-TR',
    categories: {
      merge: {
        label: 'PDF Birleştirme',
        description: 'Birleştirilen çoklu PDF belgeleri',
      },
      split: {
        label: 'PDF Bölme',
        description: 'Bölünmüş veya ayıklanmış PDF sayfaları',
      },
      compress: {
        label: 'PDF Sıkıştırma',
        description: 'Boyutu küçültülmüş ve optimize edilmiş PDF belgeleri',
      },
      rotate: {
        label: 'Sayfa Döndürme',
        description: 'Açıları ve yönlendirmeleri düzeltilmiş PDF belgeleri',
      },
      image_to_pdf: {
        label: 'Fotoğraftan PDF',
        description: 'Fotoğraf ve resimlerden derlenen PDF belgeleri',
      },
    },
    loadError: 'Geçmiş kayıtları yüklenirken hata oluştu.',
    deletedItemNotify: (fileName) => `"${fileName}" geçmişten silindi.`,
    deleteItemError: 'Kayıt silinirken hata oluştu.',
    clearCategoryTitle: (label) => `"${label}" Geçmişini Temizle`,
    clearCategoryMessage: (label) =>
      `"${label}" kategorisindeki tüm kayıtlar kalıcı olarak silinecektir. Devam etmek istiyor musunuz?`,
    clearCategoryConfirm: 'Evet, Kategoriyi Temizle',
    clearCategoryNotify: (label) => `"${label}" geçmişi temizlendi.`,
    clearCategoryError: 'Kategori silinirken hata oluştu.',
    clearAllTitle: 'Tüm İşlem Geçmişini Temizle',
    clearAllMessage:
      'Tüm işlem geçmişiniz ve kaydedilmiş PDF çıktıları kalıcı olarak silinecektir. Bu işlem geri alınamaz. Devam etmek istiyor musunuz?',
    clearAllConfirm: 'Evet, Tüm Geçmişi Sil',
    clearAllNotify: 'Tüm işlem geçmişi başarıyla temizlendi.',
    clearAllError: 'Geçmiş temizlenirken hata oluştu.',
    downloadingNotify: (fileName) => `"${fileName}" indiriliyor...`,
    headerTitle: 'İşlem Geçmişi',
    headerDescription:
      'Daha önce oluşturduğunuz, böldüğünüz veya sıkıştırdığınız tüm PDF belgelerini görüntüleyin, yeniden düzenleyin veya indirin.',
    expandAllButton: 'Tümünü Aç',
    collapseAllButton: 'Kapat',
    clearAllButton: 'Tümünü Temizle',
    searchPlaceholder: 'Geçmişte dosya adı veya işlem ara...',
    clearSearchButton: 'Temizle',
    allFilterLabel: (count) => `Hepsi (${count})`,
    loadingHistory: 'İşlem geçmişi yükleniyor...',
    emptyTitle: 'Henüz İşlem Geçmişiniz Yok',
    emptyDescription:
      "PDF birleştirdiğinizde, sayfaları ayırdığınızda, sıkıştırdığınızda veya fotoğrafları PDF'e dönüştürdüğünüzde tüm işlemleriniz otomatik olarak burada listelenecektir.",
    noSearchResults: 'Aradığınız kriterlere uygun geçmiş kaydı bulunamadı.',
    clearFiltersButton: 'Filtreleri Temizle',
    emptyCategoryText: 'Bu kategoride henüz bir işlem kaydı yok.',
    goToToolButton: (label) => `${label} Aracına Git`,
    fileCountBadge: (count) => `${count} Dosya`,
    clearCategoryTooltip: (label) => `${label} geçmişini temizle`,
    deleteRecordTooltip: 'Bu kaydı geçmişten sil',
    pageCountBadge: (count) => `${count} Sayfa`,
    savedBadge: (ratio) => `${ratio} Tasarruf`,
    imageCountBadge: (count) => `${count} Fotoğraf`,
    sourceFileCountBadge: (count) => `${count} Kaynak Dosya`,
    reEditTooltip: 'Bu dosyayı ilgili düzenleme aracında açıp yeniden değiştirin',
    reEditButton: 'Yeniden Düzenle',
    previewTooltip: 'Önizle',
    saveToDriveTooltip: "Google Drive'a Kaydet",
    downloadTooltip: 'İndir',
    cancelButton: 'Vazgeç',
    deleteButton: 'Sil',
  },
  de: {
    dateLocale: 'de-DE',
    categories: {
      merge: {
        label: 'PDF zusammenführen',
        description: 'Zusammengeführte mehrteilige PDF-Dokumente',
      },
      split: {
        label: 'PDF teilen',
        description: 'Geteilte oder extrahierte PDF-Seiten',
      },
      compress: {
        label: 'PDF komprimieren',
        description: 'Verkleinerte und optimierte PDF-Dokumente',
      },
      rotate: {
        label: 'Seiten drehen',
        description: 'PDF-Dokumente mit korrigierten Winkeln und Ausrichtungen',
      },
      image_to_pdf: {
        label: 'Bilder zu PDF',
        description: 'Aus Fotos und Bildern erstellte PDF-Dokumente',
      },
    },
    loadError: 'Beim Laden der Verlaufseinträge ist ein Fehler aufgetreten.',
    deletedItemNotify: (fileName) => `"${fileName}" aus dem Verlauf gelöscht.`,
    deleteItemError: 'Beim Löschen des Eintrags ist ein Fehler aufgetreten.',
    clearCategoryTitle: (label) => `Verlauf „${label}“ leeren`,
    clearCategoryMessage: (label) =>
      `Alle Einträge in der Kategorie „${label}“ werden dauerhaft gelöscht. Möchtest du fortfahren?`,
    clearCategoryConfirm: 'Ja, Kategorie leeren',
    clearCategoryNotify: (label) => `Verlauf „${label}“ wurde geleert.`,
    clearCategoryError: 'Beim Leeren der Kategorie ist ein Fehler aufgetreten.',
    clearAllTitle: 'Gesamten Verlauf leeren',
    clearAllMessage:
      'Dein gesamter Verlauf und alle gespeicherten PDF-Ausgaben werden dauerhaft gelöscht. Diese Aktion kann nicht rückgängig gemacht werden. Möchtest du fortfahren?',
    clearAllConfirm: 'Ja, gesamten Verlauf löschen',
    clearAllNotify: 'Der gesamte Verlauf wurde erfolgreich geleert.',
    clearAllError: 'Beim Leeren des Verlaufs ist ein Fehler aufgetreten.',
    downloadingNotify: (fileName) => `"${fileName}" wird heruntergeladen...`,
    headerTitle: 'Verlauf',
    headerDescription:
      'Zeige alle zuvor erstellten, geteilten oder komprimierten PDF-Dokumente an, bearbeite sie erneut oder lade sie herunter.',
    expandAllButton: 'Alle öffnen',
    collapseAllButton: 'Zuklappen',
    clearAllButton: 'Alle leeren',
    searchPlaceholder: 'Verlauf nach Dateiname oder Aktion durchsuchen...',
    clearSearchButton: 'Löschen',
    allFilterLabel: (count) => `Alle (${count})`,
    loadingHistory: 'Verlauf wird geladen...',
    emptyTitle: 'Noch kein Verlauf vorhanden',
    emptyDescription:
      'Sobald du PDFs zusammenführst, Seiten teilst, Dateien komprimierst oder Bilder in PDF umwandelst, werden alle deine Aktionen automatisch hier aufgelistet.',
    noSearchResults: 'Keine Verlaufseinträge entsprechen deinen Suchkriterien.',
    clearFiltersButton: 'Filter zurücksetzen',
    emptyCategoryText: 'In dieser Kategorie gibt es noch keine Einträge.',
    goToToolButton: (label) => `Zu „${label}“ wechseln`,
    fileCountBadge: (count) => `${count} ${count === 1 ? 'Datei' : 'Dateien'}`,
    clearCategoryTooltip: (label) => `Verlauf „${label}“ leeren`,
    deleteRecordTooltip: 'Diesen Eintrag aus dem Verlauf löschen',
    pageCountBadge: (count) => `${count} ${count === 1 ? 'Seite' : 'Seiten'}`,
    savedBadge: (ratio) => `${ratio} gespart`,
    imageCountBadge: (count) => `${count} ${count === 1 ? 'Bild' : 'Bilder'}`,
    sourceFileCountBadge: (count) => `${count} ${count === 1 ? 'Quelldatei' : 'Quelldateien'}`,
    reEditTooltip: 'Diese Datei im entsprechenden Werkzeug erneut öffnen und bearbeiten',
    reEditButton: 'Erneut bearbeiten',
    previewTooltip: 'Vorschau',
    saveToDriveTooltip: 'In Google Drive speichern',
    downloadTooltip: 'Herunterladen',
    cancelButton: 'Abbrechen',
    deleteButton: 'Löschen',
  },
};

export const HistoryView: React.FC<HistoryViewProps> = ({
  onNotify,
  onPreviewPDF,
  onSaveToDrive,
  onOpenInTool,
  onNavigateTab,
}) => {
  const { locale } = useLanguage();
  const copy = HISTORY_COPY[locale];

  const [items, setItems] = useState<HistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<'all' | HistoryCategory>('all');

  // Confirmation Modal state
  const [confirmModal, setConfirmModal] = useState<ConfirmModalState>({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: copy.deleteButton,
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
      onNotify('error', copy.loadError);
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

  // Single item deletion with in-app confirmation
  const handleDeleteItem = (id: string, fileName: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    const confirmCopy =
      locale === 'tr'
        ? {
            title: 'Emin misiniz?',
            message: `"${fileName}" geçmişten silinecek. Devam etmek istiyor musunuz?`,
            confirmLabel: 'Sil',
          }
        : locale === 'de'
          ? {
              title: 'Bist du sicher?',
              message: `"${fileName}" wird aus dem Verlauf gelöscht. Möchtest du fortfahren?`,
              confirmLabel: 'Löschen',
            }
          : {
              title: 'Are you sure?',
              message: `"${fileName}" will be deleted from history. Do you want to continue?`,
              confirmLabel: 'Delete',
            };

    setConfirmModal({
      isOpen: true,
      title: confirmCopy.title,
      message: confirmCopy.message,
      confirmLabel: confirmCopy.confirmLabel,
      onConfirm: async () => {
        try {
          setItems((prev) => prev.filter((i) => i.id !== id));
          await deleteHistoryItem(id);
          onNotify('info', copy.deletedItemNotify(fileName));
        } catch (err: any) {
          console.error('Delete error:', err);
          loadHistory();
          onNotify('error', copy.deleteItemError);
        } finally {
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        }
      },
    });
  };

  // Category clear with in-app confirmation
  const handleClearCategory = (cat: HistoryCategory, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    const catCopy = copy.categories[cat];
    setConfirmModal({
      isOpen: true,
      title: copy.clearCategoryTitle(catCopy.label),
      message: copy.clearCategoryMessage(catCopy.label),
      confirmLabel: copy.clearCategoryConfirm,
      onConfirm: async () => {
        try {
          setItems((prev) => prev.filter((i) => i.category !== cat));
          await clearCategoryHistory(cat);
          onNotify('info', copy.clearCategoryNotify(catCopy.label));
        } catch (err: any) {
          console.error(err);
          loadHistory();
          onNotify('error', copy.clearCategoryError);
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
      title: copy.clearAllTitle,
      message: copy.clearAllMessage,
      confirmLabel: copy.clearAllConfirm,
      onConfirm: async () => {
        try {
          setItems([]);
          await clearAllHistory();
          onNotify('info', copy.clearAllNotify);
        } catch (err: any) {
          console.error(err);
          loadHistory();
          onNotify('error', copy.clearAllError);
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
    onNotify('success', copy.downloadingNotify(item.fileName));
  };

  const handlePreview = (item: HistoryItem, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    const safeBlob = new Blob([item.fileBlob], { type: 'application/pdf' });
    const previewUrl = URL.createObjectURL(safeBlob);
    const dummyFile = new File([safeBlob], item.fileName, {
      type: 'application/pdf',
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
    return d.toLocaleDateString(copy.dateLocale, {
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-neutral-900/50 border border-neutral-800">
        <div>
          <h2 className="text-base font-semibold text-neutral-100 flex items-center gap-2">
            <History className="w-5 h-5 text-indigo-400 shrink-0" />
            <span>{copy.headerTitle}</span>
          </h2>
          <p className="text-xs text-neutral-400 mt-1">
            {copy.headerDescription}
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
              <span>{copy.expandAllButton}</span>
            </button>
            <button
              type="button"
              onClick={collapseAll}
              className="px-2.5 py-1.5 rounded-xl text-xs font-medium bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 text-neutral-300 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <ChevronUp className="w-3.5 h-3.5" />
              <span>{copy.collapseAllButton}</span>
            </button>
            <button
              type="button"
              onClick={handleClearAll}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-950/60 border border-rose-800 hover:bg-rose-900 text-rose-300 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{copy.clearAllButton}</span>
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
              placeholder={copy.searchPlaceholder}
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
                {copy.clearSearchButton}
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
              {copy.allFilterLabel(items.length)}
            </button>

            {categoriesList.map((cat) => {
              const count = items.filter((i) => i.category === cat).length;
              if (count === 0) return null; // Only show categories that have items
              const style = CATEGORY_STYLE[cat];
              const catCopy = copy.categories[cat];
              const Icon = style.icon;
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
                  <span>{catCopy.label}</span>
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
          <p>{copy.loadingHistory}</p>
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
              {copy.emptyTitle}
            </h3>
            <p className="text-xs text-neutral-400">
              {copy.emptyDescription}
            </p>
          </div>
        </div>
      )}

      {/* NO SEARCH RESULTS */}
      {!isLoading && items.length > 0 && filteredItems.length === 0 && (
        <div className="p-8 text-center bg-neutral-900 border border-neutral-800 rounded-2xl text-neutral-400 text-xs space-y-2">
          <Filter className="w-6 h-6 text-neutral-500 mx-auto mb-1" />
          <p>{copy.noSearchResults}</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveCategoryFilter('all');
            }}
            className="text-indigo-400 hover:underline font-medium cursor-pointer"
          >
            {copy.clearFiltersButton}
          </button>
        </div>
      )}

      {/* CATEGORIZED ACCORDION SECTIONS */}
      {!isLoading && filteredItems.length > 0 && (
        <div className="space-y-5">
          {categoriesList.map((cat) => {
            const catItems = groupedItems[cat];
            const style = CATEGORY_STYLE[cat];
            const catCopy = copy.categories[cat];

            if (activeCategoryFilter !== 'all' && activeCategoryFilter !== cat) {
              return null;
            }
            if (catItems.length === 0 && activeCategoryFilter !== 'all') {
              return (
                <div
                  key={cat}
                  className="p-8 text-center bg-neutral-900 border border-neutral-800 rounded-2xl text-neutral-400 text-xs space-y-2"
                >
                  <p>{copy.emptyCategoryText}</p>
                  <button
                    type="button"
                    onClick={() => onNavigateTab(style.targetTab)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-500 transition-colors cursor-pointer"
                  >
                    <span>{copy.goToToolButton(catCopy.label)}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              );
            }
            if (catItems.length === 0) {
              return null; // Don't show empty categories in "all" view
            }

            const Icon = style.icon;
            const isOpen = openCategories[cat];

            return (
              <div
                key={cat}
                className={`bg-neutral-900 border ${style.borderColor} rounded-2xl overflow-hidden shadow-lg transition-all`}
              >
                {/* CATEGORY ACCORDION HEADER */}
                <div
                  onClick={() => toggleCategory(cat)}
                  className="p-4 sm:p-5 flex items-center justify-between cursor-pointer bg-neutral-900/90 hover:bg-neutral-850 transition-colors select-none"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl border ${style.badgeColor} shrink-0`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm sm:text-base font-bold text-neutral-100">
                          {catCopy.label}
                        </h3>
                        <span className="px-2 py-0.5 rounded-full bg-neutral-800 border border-neutral-700 text-[10px] font-mono text-neutral-300 font-semibold">
                          {copy.fileCountBadge(catItems.length)}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-400 mt-0.5">
                        {catCopy.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => handleClearCategory(cat, e)}
                      title={copy.clearCategoryTooltip(catCopy.label)}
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
                                title={copy.deleteRecordTooltip}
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
                                  {copy.pageCountBadge(item.pageCount)}
                                </span>
                              )}

                              {item.metadata?.compressionRatio && (
                                <span className="px-2 py-0.5 rounded-md bg-emerald-950/80 border border-emerald-700 text-emerald-300 font-semibold font-mono">
                                  {copy.savedBadge(item.metadata.compressionRatio)}
                                </span>
                              )}

                              {item.metadata?.imageCount !== undefined && (
                                <span className="px-2 py-0.5 rounded-md bg-purple-950/80 border border-purple-700 text-purple-300 font-semibold">
                                  {copy.imageCountBadge(item.metadata.imageCount)}
                                </span>
                              )}

                              {item.sourceFiles && item.sourceFiles.length > 0 && (
                                <span className="px-2 py-0.5 rounded-md bg-indigo-950/80 border border-indigo-700 text-indigo-300">
                                  {copy.sourceFileCountBadge(item.sourceFiles.length)}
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
                                  style.targetTab,
                                  item.fileBlob,
                                  item.fileName,
                                  item.sourceFiles
                                )
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
                              title={copy.reEditTooltip}
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>{copy.reEditButton}</span>
                            </button>

                            <div className="flex items-center gap-1.5">
                              {/* Preview */}
                              <button
                                type="button"
                                onClick={(e) => handlePreview(item, e)}
                                className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-300 transition-colors cursor-pointer"
                                title={copy.previewTooltip}
                              >
                                <Eye className="w-3.5 h-3.5 text-indigo-400" />
                              </button>

                              {/* Google Drive */}
                              {onSaveToDrive && (
                                <button
                                  type="button"
                                  onClick={() => onSaveToDrive(item.fileBlob, item.fileName)}
                                  className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-300 transition-colors cursor-pointer"
                                  title={copy.saveToDriveTooltip}
                                >
                                  <HardDrive className="w-3.5 h-3.5 text-indigo-400" />
                                </button>
                              )}

                              {/* Download */}
                              <button
                                type="button"
                                onClick={(e) => handleDownload(item, e)}
                                className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors cursor-pointer shadow-sm"
                                title={copy.downloadTooltip}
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
                {copy.cancelButton}
              </button>
              <button
                type="button"
                onClick={confirmModal.onConfirm}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer shadow-md flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{confirmModal.confirmLabel || copy.deleteButton}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
