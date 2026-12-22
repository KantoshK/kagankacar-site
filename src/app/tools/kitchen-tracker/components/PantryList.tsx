import React, { useState, useMemo, useEffect } from 'react';
import { useLanguage } from '@/components/LanguageProvider';
import { 
  PantryItem, 
  StorageLocation, 
  ProductCategory, 
  ExpiryUrgency 
} from '../types';
import { PantryCard } from './PantryCard';
import { getAllCategories } from '../data/staples';
import { getItemExpiryInfo, formatTurkishDate } from '../utils/dateUtils';
import {
  getCategoryLabel,
  getLocationLabel,
  getUnitLabel,
  getDateLocaleTag,
} from '../utils/kitchenI18n';
import { 
  loadUserPreferences, 
  saveUserPreferences, 
  SortOption 
} from '../utils/storage';
import { sound } from '../utils/sound';
import { 
  LayoutGrid, 
  ListFilter, 
  Plus, 
  PackageOpen, 
  Refrigerator, 
  Snowflake, 
  Archive, 
  Box,
  Trash2,
  Edit3,
  ShoppingCart,
  Search,
  X,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface PantryListProps {
  items: PantryItem[];
  searchQuery: string;
  onSearchChange?: (q: string) => void;
  selectedLocation: StorageLocation | 'all';
  onLocationChange: (loc: StorageLocation | 'all') => void;
  onUpdateQuantity: (id: string, delta: number) => void;
  onConsume: (item: PantryItem) => void;
  onDiscard: (item: PantryItem) => void;
  onEdit: (item: PantryItem) => void;
  onAddToShoppingList: (item: PantryItem) => void;
  onToggleOpened?: (item: PantryItem) => void;
  onPreviewImage?: (item: PantryItem) => void;
  onOpenAddModal: () => void;
  onOpenQuickAddModal: () => void;
}

const normalizeSearch = (str?: string): string => {
  if (!str) return '';
  return str
    .toLocaleLowerCase('tr-TR')
    .replace(/i̇/g, 'i')
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/ä/g, 'a')
    .replace(/ß/g, 'ss')
    .trim();
};

const PANTRY_LIST_TEXT = {
  en: {
    allLocationsLabel: 'All Fridge & Pantry',
    allLocationsShort: 'All Items',
    searchPrefix: 'Search:',
    searchFound: (n: number) => `${n} ${n === 1 ? 'item' : 'items'} found`,
    resetSearch: 'Reset Search',
    totalItems: 'Total Items',
    urgentShort: 'Urgent',
    urgentFull: 'Use Soon',
    freshnessRate: 'Freshness',
    filter: 'Filter',
    clearFiltersTitle: 'Reset Filters',
    clearFilters: 'Clear',
    sortExpiryAsc: '📅 Expiry: Soonest',
    sortExpiryDesc: '📅 Expiry: Latest',
    sortNameAsc: '🔤 Name: A-Z',
    sortNameDesc: '🔤 Name: Z-A',
    sortCreatedDesc: '🆕 Recently Added',
    gridView: 'Grid View',
    listView: 'List View',
    locationSection: 'Storage Location',
    statusSection: 'Freshness & Status',
    allStatuses: 'All Statuses',
    statusExpired: '⚠️ Expired',
    statusUrgent: '🚨 Urgent (0–2 Days)',
    statusWarning: '⏳ Soon (3–7 Days)',
    statusFresh: '✅ Fresh',
    categorySection: 'Category',
    allCategories: 'All Categories',
    emptySearchTitle: 'No Matching Items Found',
    emptyFilterTitle: 'No Items in This Filter',
    emptySearchBody: (q: string) => `No items found matching "${q}".`,
    emptyFilterBody: 'Add groceries from your shopping trip to start tracking freshness and expiry dates.',
    emptyAddBtn: 'ADD ITEM',
    colItem: 'Item',
    colLocation: 'Location',
    colQuantity: 'Quantity',
    colDate: 'Date Info',
    colStatus: 'Status / Alert',
    colActions: 'Actions',
    zoomHint: 'Click to zoom',
    expShort: 'Exp:',
    openedShort: 'Opened:',
    markOpenedTitle: 'Mark package as opened',
    addToListTitle: 'Add to Shopping List',
    editTitle: 'Edit',
    consumeTitle: 'Mark as consumed',
    doneLabel: 'Done',
    deleteTitle: 'Delete',
    bottomCtaTitle: 'Add More Items to Your Pantry?',
    bottomCtaBody: 'Add newly bought groceries to easily track expiry dates and freshness.',
    bottomCtaBtn: 'Add Item',
  },
  tr: {
    allLocationsLabel: 'Tüm Dolap & Kiler',
    allLocationsShort: 'Tüm Dolap',
    searchPrefix: 'Arama:',
    searchFound: (n: number) => `${n} ürün bulundu`,
    resetSearch: 'Aramayı Sıfırla',
    totalItems: 'Toplam Ürün',
    urgentShort: 'Acil Tüketim',
    urgentFull: 'Acil Tüketilmeli',
    freshnessRate: 'Tazelik Oranı',
    filter: 'Filtrele',
    clearFiltersTitle: 'Filtreleri Sıfırla',
    clearFilters: 'Temizle',
    sortExpiryAsc: '📅 SKT: En Acil',
    sortExpiryDesc: '📅 SKT: En Uzak',
    sortNameAsc: '🔤 İsim: A-Z',
    sortNameDesc: '🔤 İsim: Z-A',
    sortCreatedDesc: '🆕 Son Eklenen',
    gridView: 'Grid Görünümü',
    listView: 'Liste Görünümü',
    locationSection: 'Dolap / Konum',
    statusSection: 'Tazelik & Durum',
    allStatuses: 'Tüm Durumlar',
    statusExpired: '⚠️ Tarihi Geçti',
    statusUrgent: '🚨 Acil (0-2 Gün)',
    statusWarning: '⏳ Yaklaşan (3-7 Gün)',
    statusFresh: '✅ Taze',
    categorySection: 'Kategori',
    allCategories: 'Tüm Kategoriler',
    emptySearchTitle: 'Aramaya Uygun Ürün Bulunamadı',
    emptyFilterTitle: 'Bu Filtrede Ürün Yok',
    emptySearchBody: (q: string) => `"${q}" kriterine uyan ürün bulunamadı.`,
    emptyFilterBody: 'Market alışverişinizden aldığınız ürünleri ekleyerek takibi başlatın.',
    emptyAddBtn: 'ÜRÜN EKLE',
    colItem: 'Ürün',
    colLocation: 'Konum',
    colQuantity: 'Miktar',
    colDate: 'Tarih Bilgisi',
    colStatus: 'Durum / Uyarı',
    colActions: 'İşlemler',
    zoomHint: 'Büyütmek için tıkla',
    expShort: 'SKT:',
    openedShort: 'Açıldı:',
    markOpenedTitle: 'Paketi Açtım olarak işaretle',
    addToListTitle: 'Listeye Ekle',
    editTitle: 'Düzenle',
    consumeTitle: 'Tüketildi olarak işaretle',
    doneLabel: 'Bitti',
    deleteTitle: 'Sil',
    bottomCtaTitle: 'Dolabınıza Yeni Ürün Eklensin mi?',
    bottomCtaBody: 'Yeni aldığınız gıdaları ekleyerek son kullanma tarihlerini ve tazeliğini kolayca takip edin.',
    bottomCtaBtn: 'Ürün Ekle',
  },
  de: {
    allLocationsLabel: 'Alle Bereiche',
    allLocationsShort: 'Alle',
    searchPrefix: 'Suche:',
    searchFound: (n: number) => `${n} Artikel gefunden`,
    resetSearch: 'Suche zurücksetzen',
    totalItems: 'Gesamt',
    urgentShort: 'Dringend',
    urgentFull: 'Bald fällig',
    freshnessRate: 'Frischequote',
    filter: 'Filtern',
    clearFiltersTitle: 'Filter zurücksetzen',
    clearFilters: 'Zurücksetzen',
    sortExpiryAsc: '📅 MHD: Am dringendsten',
    sortExpiryDesc: '📅 MHD: Am längsten',
    sortNameAsc: '🔤 Name: A-Z',
    sortNameDesc: '🔤 Name: Z-A',
    sortCreatedDesc: '🆕 Zuletzt hinzugefügt',
    gridView: 'Kachelansicht',
    listView: 'Listenansicht',
    locationSection: 'Lagerort',
    statusSection: 'Frische & Status',
    allStatuses: 'Alle Status',
    statusExpired: '⚠️ Abgelaufen',
    statusUrgent: '🚨 Dringend (0–2 Tage)',
    statusWarning: '⏳ Bald (3–7 Tage)',
    statusFresh: '✅ Frisch',
    categorySection: 'Kategorie',
    allCategories: 'Alle Kategorien',
    emptySearchTitle: 'Keine passenden Artikel gefunden',
    emptyFilterTitle: 'Keine Artikel in diesem Filter',
    emptySearchBody: (q: string) => `Keine Artikel gefunden für "${q}".`,
    emptyFilterBody: 'Füge deine Einkäufe hinzu, um Frische und Haltbarkeit einfach im Blick zu behalten.',
    emptyAddBtn: 'ARTIKEL HINZUFÜGEN',
    colItem: 'Artikel',
    colLocation: 'Lagerort',
    colQuantity: 'Menge',
    colDate: 'Datum',
    colStatus: 'Status / Hinweis',
    colActions: 'Aktionen',
    zoomHint: 'Zum Vergrößern klicken',
    expShort: 'MHD:',
    openedShort: 'Geöffnet:',
    markOpenedTitle: 'Als geöffnet markieren',
    addToListTitle: 'Zur Einkaufsliste hinzufügen',
    editTitle: 'Bearbeiten',
    consumeTitle: 'Als verbraucht markieren',
    doneLabel: 'Fertig',
    deleteTitle: 'Löschen',
    bottomCtaTitle: 'Weitere Artikel zum Vorrat hinzufügen?',
    bottomCtaBody: 'Füge neu gekaufte Lebensmittel hinzu, um Haltbarkeit und Frische leicht im Blick zu behalten.',
    bottomCtaBtn: 'Artikel hinzufügen',
  },
} as const;

export const PantryList: React.FC<PantryListProps> = ({
  items,
  searchQuery,
  onSearchChange,
  selectedLocation,
  onLocationChange,
  onUpdateQuantity,
  onConsume,
  onDiscard,
  onEdit,
  onAddToShoppingList,
  onToggleOpened,
  onPreviewImage,
  onOpenAddModal,
}) => {
  const { locale } = useLanguage();
  const copy = PANTRY_LIST_TEXT[locale];
  const localeTag = getDateLocaleTag(locale);

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedUrgency, setSelectedUrgency] = useState<ExpiryUrgency | 'all'>(() => {
    return loadUserPreferences().selectedUrgency || 'all';
  });
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'all'>(() => {
    return (loadUserPreferences().selectedCategory as ProductCategory | 'all') || 'all';
  });
  const [sortBy, setSortBy] = useState<SortOption>(() => {
    return loadUserPreferences().sortBy || 'expiry-asc';
  });
  const [viewMode, setViewMode] = useState<'grid' | 'table'>(() => {
    return loadUserPreferences().viewMode || 'grid';
  });
  const [, setCategoriesVersion] = useState(0);

  const handleUrgencyChange = (urgency: ExpiryUrgency | 'all') => {
    setSelectedUrgency(urgency);
    saveUserPreferences({ selectedUrgency: urgency });
  };

  const handleCategoryChange = (cat: ProductCategory | 'all') => {
    setSelectedCategory(cat);
    saveUserPreferences({ selectedCategory: cat });
  };

  const handleSortChange = (newSort: SortOption) => {
    setSortBy(newSort);
    saveUserPreferences({ sortBy: newSort });
  };

  const handleViewModeChange = (mode: 'grid' | 'table') => {
    setViewMode(mode);
    saveUserPreferences({ viewMode: mode });
  };

  useEffect(() => {
    const handleSync = () => setCategoriesVersion(v => v + 1);
    window.addEventListener('taze_categories_updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('taze_categories_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const activeItems = useMemo(() => items.filter(i => i.status === 'active'), [items]);

  // Counts for filters based on effective expiration (considering opened status)
  const counts = useMemo(() => {
    let expired = 0;
    let urgent = 0;
    let warning = 0;
    let fresh = 0;

    activeItems.forEach(item => {
      const info = getItemExpiryInfo(item, locale);
      if (info.urgency === 'expired') expired++;
      else if (info.urgency === 'urgent') urgent++;
      else if (info.urgency === 'warning') warning++;
      else fresh++;
    });

    return { total: activeItems.length, expired, urgent, warning, fresh };
  }, [activeItems, locale]);

  // Filter and sort items
  const filteredItems = useMemo(() => {
    const qNorm = normalizeSearch(searchQuery.trim());

    return activeItems
      .filter(item => {
        if (qNorm) {
          const nameNorm = normalizeSearch(item.name);
          const brandNorm = normalizeSearch(item.brand);
          const barcodeNorm = normalizeSearch(item.barcode);
          const notesNorm = normalizeSearch(item.notes);
          const categoryNorm = normalizeSearch(getCategoryLabel(item.category, locale));

          const matchesSearch =
            nameNorm.includes(qNorm) ||
            brandNorm.includes(qNorm) ||
            barcodeNorm.includes(qNorm) ||
            notesNorm.includes(qNorm) ||
            categoryNorm.includes(qNorm);

          if (!matchesSearch) return false;
        }

        // Location filter
        if (selectedLocation !== 'all' && item.storageLocation !== selectedLocation) {
          return false;
        }
        // Category filter
        if (selectedCategory !== 'all' && item.category !== selectedCategory) {
          return false;
        }
        // Urgency filter
        if (selectedUrgency !== 'all') {
          const info = getItemExpiryInfo(item, locale);
          if (info.urgency !== selectedUrgency) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'expiry-asc') {
          const aInfo = getItemExpiryInfo(a, locale);
          const bInfo = getItemExpiryInfo(b, locale);
          return aInfo.effectiveExpiryDate.localeCompare(bInfo.effectiveExpiryDate);
        }
        if (sortBy === 'expiry-desc') {
          const aInfo = getItemExpiryInfo(a, locale);
          const bInfo = getItemExpiryInfo(b, locale);
          return bInfo.effectiveExpiryDate.localeCompare(aInfo.effectiveExpiryDate);
        }
        if (sortBy === 'name-asc') {
          return a.name.localeCompare(b.name, localeTag);
        }
        if (sortBy === 'name-desc') {
          return b.name.localeCompare(a.name, localeTag);
        }
        if (sortBy === 'created-desc') {
          return b.createdAt - a.createdAt;
        }
        return 0;
      });
  }, [activeItems, selectedLocation, selectedCategory, selectedUrgency, searchQuery, sortBy, locale, localeTag]);

  const locationTabs: { id: StorageLocation | 'all'; label: string; shortLabel: string; icon: LucideIcon; count: number }[] = [
    { id: 'all', label: copy.allLocationsLabel, shortLabel: copy.allLocationsShort, icon: Box, count: counts.total },
    { id: 'fridge', label: getLocationLabel('fridge', locale), shortLabel: getLocationLabel('fridge', locale), icon: Refrigerator, count: activeItems.filter(i => i.storageLocation === 'fridge').length },
    { id: 'freezer', label: getLocationLabel('freezer', locale), shortLabel: getLocationLabel('freezer', locale), icon: Snowflake, count: activeItems.filter(i => i.storageLocation === 'freezer').length },
    { id: 'pantry', label: getLocationLabel('pantry', locale), shortLabel: getLocationLabel('pantry', locale), icon: Archive, count: activeItems.filter(i => i.storageLocation === 'pantry').length },
    { id: 'other', label: getLocationLabel('other', locale), shortLabel: getLocationLabel('other', locale), icon: Box, count: activeItems.filter(i => i.storageLocation === 'other').length },
  ];

  return (
    <div className="space-y-6 pb-4 sm:pb-6">
      {/* Active Search Notification Banner */}
      {searchQuery.trim() && (
        <div className="flex items-center justify-between p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-xs text-emerald-900 dark:text-emerald-200 shadow-2xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <Search className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="truncate">
              {copy.searchPrefix} <strong className="underline decoration-emerald-500/50">&ldquo;{searchQuery}&rdquo;</strong> — <strong>{copy.searchFound(filteredItems.length)}</strong>
            </span>
          </div>
          {onSearchChange && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:underline shrink-0 ml-3 bg-emerald-100 dark:bg-emerald-900/60 px-2.5 py-1 rounded-lg cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>{copy.resetSearch}</span>
            </button>
          )}
        </div>
      )}
      {/* Top Summary Bar - Clean Balanced Stat Cards without Mobile Truncation */}
      <section className="summary-bar grid grid-cols-3 gap-2 sm:gap-4 items-stretch">
        <div className="flex flex-col justify-center p-2.5 sm:p-5 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-[var(--border)] transition-all">
          <span className="font-mono-meta text-xl sm:text-3xl font-extrabold tracking-tight text-[var(--ink)] leading-none">
            {counts.total}
          </span>
          <span className="font-mono-meta text-[10px] sm:text-xs uppercase tracking-tight sm:tracking-wider text-[var(--ink-faint)] mt-1.5 font-bold whitespace-nowrap overflow-visible">
            {copy.totalItems}
          </span>
        </div>

        <div className="flex flex-col justify-center p-2.5 sm:p-5 rounded-2xl bg-rose-500/[0.04] dark:bg-rose-500/[0.08] border border-rose-500/20 text-[var(--danger)] transition-all">
          <span className="font-mono-meta text-xl sm:text-3xl font-extrabold tracking-tight leading-none">
            {counts.urgent + counts.expired}
          </span>
          <span className="font-mono-meta text-[10px] sm:text-xs uppercase tracking-tight sm:tracking-wider text-[var(--danger)] mt-1.5 font-bold whitespace-nowrap overflow-visible">
            <span className="sm:hidden">{copy.urgentShort}</span>
            <span className="hidden sm:inline">{copy.urgentFull}</span>
          </span>
        </div>

        <div className="flex flex-col justify-center p-2.5 sm:p-5 rounded-2xl bg-emerald-500/[0.04] dark:bg-emerald-500/[0.08] border border-emerald-500/20 transition-all">
          <span className="font-mono-meta text-xl sm:text-3xl font-extrabold tracking-tight text-emerald-600 dark:text-emerald-400 leading-none">
            {counts.total > 0 ? `${Math.round((counts.fresh / counts.total) * 100)}%` : '100%'}
          </span>
          <span className="font-mono-meta text-[10px] sm:text-xs uppercase tracking-tight sm:tracking-wider text-emerald-700/80 dark:text-emerald-300/80 mt-1.5 font-bold whitespace-nowrap overflow-visible">
            {copy.freshnessRate}
          </span>
        </div>
      </section>

      {/* Collapsible Filter & Sort Bar */}
      <div className="bg-black/[0.02] dark:bg-white/[0.03] p-2 sm:p-2.5 rounded-2xl border border-[var(--border)] shadow-2xs space-y-3 overflow-hidden">
        {/* Top Control Bar: Fully fills background width while staying strictly within bounds */}
        <div className="flex items-center justify-between gap-1.5 sm:gap-2 w-full min-w-0">
          {/* Left: Filter Toggle Button */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsFilterOpen(!isFilterOpen);
                sound.playClick();
              }}
              className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                isFilterOpen || (selectedLocation !== 'all' || selectedCategory !== 'all' || selectedUrgency !== 'all')
                  ? 'bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)] shadow-xs'
                  : 'bg-[var(--bg)] text-[var(--ink)] border-[var(--border)] hover:border-[var(--ink)]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span>{copy.filter}</span>
              {(selectedLocation !== 'all' || selectedCategory !== 'all' || selectedUrgency !== 'all') && (
                <span className="w-4 h-4 rounded-full bg-emerald-500 text-white text-[9px] sm:text-[10px] font-extrabold flex items-center justify-center shrink-0">
                  {(selectedLocation !== 'all' ? 1 : 0) + (selectedCategory !== 'all' ? 1 : 0) + (selectedUrgency !== 'all' ? 1 : 0)}
                </span>
              )}
              {isFilterOpen ? (
                <ChevronUp className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              )}
            </button>

            {/* Clear Filters Button if active */}
            {(selectedLocation !== 'all' || selectedCategory !== 'all' || selectedUrgency !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  onLocationChange('all');
                  handleCategoryChange('all');
                  handleUrgencyChange('all');
                  sound.playClick();
                }}
                className="flex items-center gap-0.5 text-[10px] sm:text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline px-1 py-1 cursor-pointer whitespace-nowrap shrink-0"
                title={copy.clearFiltersTitle}
              >
                <X className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">{copy.clearFilters}</span>
              </button>
            )}
          </div>

          {/* Center: Sort Dropdown - Fills available middle space */}
          <div className="relative flex-1 min-w-0 flex items-center">
            <select
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value as SortOption)}
              className="w-full pl-2 pr-6 sm:pl-2.5 sm:pr-7 py-1.5 sm:py-2 bg-[var(--bg)] text-[var(--ink)] text-[11px] sm:text-xs font-bold rounded-xl border border-[var(--border)] focus:outline-none focus:border-[var(--ink)] appearance-none cursor-pointer truncate"
            >
              <option value="expiry-asc">{copy.sortExpiryAsc}</option>
              <option value="expiry-desc">{copy.sortExpiryDesc}</option>
              <option value="name-asc">{copy.sortNameAsc}</option>
              <option value="name-desc">{copy.sortNameDesc}</option>
              <option value="created-desc">{copy.sortCreatedDesc}</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 text-[var(--ink-faint)] pointer-events-none" />
          </div>

          {/* Right: View Mode Toggle */}
          <div className="flex items-center border border-[var(--border)] rounded-xl overflow-hidden bg-[var(--bg)] shrink-0">
            <button
              type="button"
              onClick={() => handleViewModeChange('grid')}
              className={`p-1.5 sm:p-2 transition-colors cursor-pointer ${viewMode === 'grid' ? 'bg-[var(--ink)] text-[var(--bg)] font-bold' : 'text-[var(--ink-faint)] hover:text-[var(--ink)]'}`}
              title={copy.gridView}
              aria-label={copy.gridView}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleViewModeChange('table')}
              className={`p-1.5 sm:p-2 transition-colors cursor-pointer ${viewMode === 'table' ? 'bg-[var(--ink)] text-[var(--bg)] font-bold' : 'text-[var(--ink-faint)] hover:text-[var(--ink)]'}`}
              title={copy.listView}
              aria-label={copy.listView}
            >
              <ListFilter className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Expandable Downward Filter Section */}
        {isFilterOpen && (
          <div className="pt-3.5 border-t border-[var(--border)] space-y-4 animate-fade-in">
            {/* 1. Storage Location Pills */}
            <div>
              <label className="block text-[10px] font-mono-meta font-bold uppercase tracking-wider text-[var(--ink-faint)] mb-2">
                {copy.locationSection}
              </label>
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                {locationTabs.map((tab) => {
                  const Icon = tab.icon;
                  const isSelected = selectedLocation === tab.id;
                  return (
                    <button
                      type="button"
                      key={tab.id}
                      onClick={() => {
                        onLocationChange(tab.id);
                        sound.playClick();
                      }}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                        isSelected
                          ? 'bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)] shadow-2xs'
                          : 'bg-[var(--bg)] text-[var(--ink)] border-[var(--border)] hover:border-[var(--ink)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.shortLabel}</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-black/5 dark:bg-white/10 text-[var(--ink-faint)]'
                      }`}>
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Urgency Status Badges */}
            <div>
              <label className="block text-[10px] font-mono-meta font-bold uppercase tracking-wider text-[var(--ink-faint)] mb-2">
                {copy.statusSection}
              </label>
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                {[
                  { id: 'all', label: copy.allStatuses, count: counts.total },
                  ...(counts.expired > 0 ? [{ id: 'expired', label: copy.statusExpired, count: counts.expired }] : []),
                  { id: 'urgent', label: copy.statusUrgent, count: counts.urgent },
                  { id: 'warning', label: copy.statusWarning, count: counts.warning },
                  { id: 'fresh', label: copy.statusFresh, count: counts.fresh },
                ].map((status) => {
                  const isSelected = selectedUrgency === status.id;
                  return (
                    <button
                      type="button"
                      key={status.id}
                      onClick={() => {
                        handleUrgencyChange(status.id as ExpiryUrgency | 'all');
                        sound.playClick();
                      }}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                        isSelected
                          ? 'bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)] shadow-2xs'
                          : 'bg-[var(--bg)] text-[var(--ink)] border-[var(--border)] hover:border-[var(--ink)]'
                      }`}
                    >
                      <span>{status.label}</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-black/5 dark:bg-white/10 text-[var(--ink-faint)]'
                      }`}>
                        {status.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Category Pills */}
            <div>
              <label className="block text-[10px] font-mono-meta font-bold uppercase tracking-wider text-[var(--ink-faint)] mb-2">
                {copy.categorySection}
              </label>
              <div className="flex flex-wrap gap-1.5 sm:gap-2 max-h-48 overflow-y-auto pr-1">
                <button
                  type="button"
                  onClick={() => {
                    handleCategoryChange('all');
                    sound.playClick();
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                    selectedCategory === 'all'
                      ? 'bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)] shadow-2xs'
                      : 'bg-[var(--bg)] text-[var(--ink)] border-[var(--border)] hover:border-[var(--ink)]'
                  }`}
                >
                  <span>{copy.allCategories}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${
                    selectedCategory === 'all' ? 'bg-white/20 text-white' : 'bg-black/5 dark:bg-white/10 text-[var(--ink-faint)]'
                  }`}>
                    {counts.total}
                  </span>
                </button>
                {getAllCategories(activeItems.map(i => i.category)).map((cat) => {
                  const count = activeItems.filter(i => i.category === cat.name).length;
                  const isSelected = selectedCategory === cat.name;
                  return (
                    <button
                      type="button"
                      key={cat.name}
                      onClick={() => {
                        handleCategoryChange(cat.name);
                        sound.playClick();
                      }}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                        isSelected
                          ? 'bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)] shadow-2xs'
                          : 'bg-[var(--bg)] text-[var(--ink)] border-[var(--border)] hover:border-[var(--ink)]'
                      }`}
                    >
                      <span>{cat.icon || '📦'} {getCategoryLabel(cat.name, locale)}</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-black/5 dark:bg-white/10 text-[var(--ink-faint)]'
                      }`}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Items Display (Grid or Compact Table) */}
      {filteredItems.length === 0 ? (
        <div className="border border-[var(--border)] rounded-2xl p-8 text-center max-w-md mx-auto my-8">
          <div className="w-10 h-10 mx-auto bg-transparent border border-[var(--border)] rounded-xl text-[var(--ink)] flex items-center justify-center mb-3">
            <PackageOpen className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-semibold text-[var(--ink)]">
            {searchQuery ? copy.emptySearchTitle : copy.emptyFilterTitle}
          </h3>
          <p className="text-xs text-[var(--ink-faint)] mt-1 mb-5">
            {searchQuery
              ? copy.emptySearchBody(searchQuery)
              : copy.emptyFilterBody}
          </p>
          <div className="flex items-center justify-center gap-2 font-mono-meta text-xs">
            <button
              type="button"
              onClick={onOpenAddModal}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[var(--ink)] text-[var(--bg)] hover:opacity-90 transition-opacity font-medium rounded-xl cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{copy.emptyAddBtn}</span>
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredItems.map(item => (
            <PantryCard
              key={item.id}
              item={item}
              onUpdateQuantity={onUpdateQuantity}
              onConsume={onConsume}
              onDiscard={onDiscard}
              onEdit={onEdit}
              onAddToShoppingList={onAddToShoppingList}
              onToggleOpened={onToggleOpened}
              onPreviewImage={onPreviewImage}
            />
          ))}
        </div>
      ) : (
        /* Compact Minimal Table View */
        <div className="border border-[var(--border)] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border)] bg-transparent text-[var(--ink-faint)] font-mono-meta uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-2.5">{copy.colItem}</th>
                  <th className="px-4 py-2.5">{copy.colLocation}</th>
                  <th className="px-4 py-2.5">{copy.colQuantity}</th>
                  <th className="px-4 py-2.5">{copy.colDate}</th>
                  <th className="px-4 py-2.5">{copy.colStatus}</th>
                  <th className="px-4 py-2.5 text-right">{copy.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredItems.map(item => {
                  const expiryInfo = getItemExpiryInfo(item, locale);
                  return (
                    <tr 
                      key={item.id}
                      className="hover:bg-[var(--border)]/10 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          {item.imageUrl && (
                            <button
                              type="button"
                              onClick={() => onPreviewImage?.(item)}
                              className="group/timg w-8 h-8 rounded-lg overflow-hidden bg-black/5 dark:bg-white/5 border border-[var(--border)] hover:border-emerald-500/60 shrink-0 cursor-zoom-in relative transition-transform active:scale-95"
                              title={copy.zoomHint}
                            >
                              <img 
                                src={item.imageUrl} 
                                alt={item.name} 
                                className="w-full h-full object-cover group-hover/timg:scale-110 transition-transform duration-200"
                                referrerPolicy="no-referrer"
                              />
                            </button>
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-[var(--ink)] text-sm">
                              {item.name}
                            </p>
                            <p className="text-[11px] font-mono-meta text-[var(--ink-faint)]">
                              {item.brand ? `${item.brand} / ` : ''}{getCategoryLabel(item.category, locale)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-[11px] font-mono-meta text-[var(--ink)]">
                          {getLocationLabel(item.storageLocation, locale)}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono-meta font-medium text-[var(--ink)]">
                        {item.quantity} {getUnitLabel(item.unit, locale)}
                      </td>
                      <td className="px-4 py-3 font-mono-meta text-[var(--ink)]">
                        <div>
                          <span>{copy.expShort} {formatTurkishDate(item.expiryDate, locale)}</span>
                          {item.openedDate && (
                            <p className="text-[11px] text-amber-700 dark:text-amber-400 font-sans">
                              {copy.openedShort} {formatTurkishDate(item.openedDate, locale)}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block px-2 py-0.5 rounded-[4px] text-[10px] font-mono-meta font-bold uppercase ${expiryInfo.tagClassName}`}>
                          {expiryInfo.tagLabel}
                        </span>
                        <p className="text-[11px] text-[var(--ink-faint)] mt-0.5">
                          {expiryInfo.statusText}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {onToggleOpened && !item.openedDate && (
                            <button
                              type="button"
                              onClick={() => onToggleOpened(item)}
                              className="p-1 border border-dashed border-[var(--border)] hover:border-[var(--ink)] text-[var(--ink)] transition-colors cursor-pointer"
                              title={copy.markOpenedTitle}
                              aria-label={copy.markOpenedTitle}
                            >
                              <PackageOpen className="w-3.5 h-3.5 text-[var(--accent)]" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onAddToShoppingList(item)}
                            className="p-1 border border-[var(--border)] hover:border-[var(--ink)] text-[var(--ink)] transition-colors cursor-pointer"
                            title={copy.addToListTitle}
                            aria-label={copy.addToListTitle}
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEdit(item)}
                            className="p-1 border border-[var(--border)] hover:text-[var(--ink)] text-[var(--ink-faint)] transition-colors cursor-pointer"
                            title={copy.editTitle}
                            aria-label={copy.editTitle}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onConsume(item)}
                            className="px-2 py-1 text-xs border border-[var(--border)] hover:border-[var(--ink)] text-[var(--ink)] font-medium transition-colors cursor-pointer"
                            title={copy.consumeTitle}
                          >
                            {copy.doneLabel}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDiscard(item)}
                            className="p-1 border border-transparent hover:border-[var(--danger)] text-[var(--ink-faint)] hover:text-[var(--danger)] transition-colors hover:bg-rose-500/10 cursor-pointer"
                            title={copy.deleteTitle}
                            aria-label={copy.deleteTitle}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {/* Bottom Action Section below listed items (Only visible when items exist) */}
      {filteredItems.length > 0 && (
        <div className="mt-8 pt-6 border-t border-dashed border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-4 bg-black/[0.01] dark:bg-white/[0.02] p-4 sm:p-6 rounded-2xl">
          <div className="text-center sm:text-left">
            <h4 className="text-sm font-bold text-[var(--ink)]">
              {copy.bottomCtaTitle}
            </h4>
            <p className="text-xs text-[var(--ink-faint)] mt-0.5">
              {copy.bottomCtaBody}
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap justify-center w-full sm:w-auto">
            <button
              type="button"
              onClick={onOpenAddModal}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold bg-[var(--ink)] text-[var(--bg)] hover:opacity-90 rounded-xl transition-all shadow-2xs active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>{copy.bottomCtaBtn}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

