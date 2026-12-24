import React, { useState, useMemo, useEffect } from 'react';
import { useLanguage } from '@/components/LanguageProvider';
import {
  PantryItem,
  StorageLocation,
  ProductCategory,
  ExpiryUrgency,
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
  SortOption,
} from '../utils/storage';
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
  SlidersHorizontal,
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
    urgentShort: 'Use Soon',
    urgentFull: 'Use Soon',
    freshnessRate: 'Freshness',
    filter: 'Filter',
    clearFiltersTitle: 'Reset Filters',
    clearFilters: 'Clear',
    sortExpiryAsc: 'Expiry: Soonest',
    sortExpiryDesc: 'Expiry: Latest',
    sortNameAsc: 'Name: A–Z',
    sortNameDesc: 'Name: Z–A',
    sortCreatedDesc: 'Recently Added',
    gridView: 'Grid View',
    listView: 'List View',
    locationSection: 'Storage Location',
    statusSection: 'Freshness & Status',
    allStatuses: 'All Statuses',
    statusExpired: 'Expired',
    statusUrgent: 'Urgent (0–2 Days)',
    statusWarning: 'Soon (3–7 Days)',
    statusFresh: 'Fresh',
    categorySection: 'Category',
    allCategories: 'All Categories',
    emptySearchTitle: 'No Matching Items Found',
    emptyFilterTitle: 'No Items in This Filter',
    emptySearchBody: (q: string) => `No items found matching "${q}".`,
    emptyFilterBody:
      'Add groceries from your shopping trip to start tracking freshness and expiry dates.',
    emptyAddBtn: 'Add Item',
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
    bottomCtaBody:
      'Add newly bought groceries to easily track expiry dates and freshness.',
    bottomCtaBtn: 'Add Item',
  },
  tr: {
    allLocationsLabel: 'Tüm Dolap & Kiler',
    allLocationsShort: 'Tüm Dolap',
    searchPrefix: 'Arama:',
    searchFound: (n: number) => `${n} ürün bulundu`,
    resetSearch: 'Aramayı Sıfırla',
    totalItems: 'Toplam Ürün',
    urgentShort: 'Acil',
    urgentFull: 'Acil Tüketilmeli',
    freshnessRate: 'Tazelik Oranı',
    filter: 'Filtrele',
    clearFiltersTitle: 'Filtreleri Sıfırla',
    clearFilters: 'Temizle',
    sortExpiryAsc: 'SKT: En Acil',
    sortExpiryDesc: 'SKT: En Uzak',
    sortNameAsc: 'İsim: A–Z',
    sortNameDesc: 'İsim: Z–A',
    sortCreatedDesc: 'Son Eklenen',
    gridView: 'Grid Görünümü',
    listView: 'Liste Görünümü',
    locationSection: 'Dolap / Konum',
    statusSection: 'Tazelik & Durum',
    allStatuses: 'Tüm Durumlar',
    statusExpired: 'Tarihi Geçti',
    statusUrgent: 'Acil (0–2 Gün)',
    statusWarning: 'Yaklaşan (3–7 Gün)',
    statusFresh: 'Taze',
    categorySection: 'Kategori',
    allCategories: 'Tüm Kategoriler',
    emptySearchTitle: 'Aramaya Uygun Ürün Bulunamadı',
    emptyFilterTitle: 'Bu Filtrede Ürün Yok',
    emptySearchBody: (q: string) => `"${q}" kriterine uyan ürün bulunamadı.`,
    emptyFilterBody:
      'Market alışverişinizden aldığınız ürünleri ekleyerek takibi başlatın.',
    emptyAddBtn: 'Ürün Ekle',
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
    bottomCtaBody:
      'Yeni aldığınız gıdaları ekleyerek son kullanma tarihlerini ve tazeliğini kolayca takip edin.',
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
    sortExpiryAsc: 'MHD: Am dringendsten',
    sortExpiryDesc: 'MHD: Am längsten',
    sortNameAsc: 'Name: A–Z',
    sortNameDesc: 'Name: Z–A',
    sortCreatedDesc: 'Zuletzt hinzugefügt',
    gridView: 'Kachelansicht',
    listView: 'Listenansicht',
    locationSection: 'Lagerort',
    statusSection: 'Frische & Status',
    allStatuses: 'Alle Status',
    statusExpired: 'Abgelaufen',
    statusUrgent: 'Dringend (0–2 Tage)',
    statusWarning: 'Bald (3–7 Tage)',
    statusFresh: 'Frisch',
    categorySection: 'Kategorie',
    allCategories: 'Alle Kategorien',
    emptySearchTitle: 'Keine passenden Artikel gefunden',
    emptyFilterTitle: 'Keine Artikel in diesem Filter',
    emptySearchBody: (q: string) => `Keine Artikel gefunden für "${q}".`,
    emptyFilterBody:
      'Füge deine Einkäufe hinzu, um Frische und Haltbarkeit einfach im Blick zu behalten.',
    emptyAddBtn: 'Artikel hinzufügen',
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
    bottomCtaBody:
      'Füge neu gekaufte Lebensmittel hinzu, um Haltbarkeit und Frische leicht im Blick zu behalten.',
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
    const handleSync = () => setCategoriesVersion((v) => v + 1);
    window.addEventListener('taze_categories_updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('taze_categories_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const activeItems = useMemo(() => items.filter((i) => i.status === 'active'), [items]);

  // Counts for filters based on effective expiration (considering opened status)
  const counts = useMemo(() => {
    let expired = 0;
    let urgent = 0;
    let warning = 0;
    let fresh = 0;

    activeItems.forEach((item) => {
      const info = getItemExpiryInfo(item, locale);
      if (info.urgency === 'expired') expired++;
      else if (info.urgency === 'urgent') urgent++;
      else if (info.urgency === 'warning') warning++;
      else fresh++;
    });

    return { total: activeItems.length, expired, urgent, warning, fresh };
  }, [activeItems, locale]);

  const urgentCount = counts.urgent + counts.expired;
  const freshnessPercent =
    counts.total > 0 ? `${Math.round((counts.fresh / counts.total) * 100)}%` : '100%';
  const activeFilterCount =
    (selectedLocation !== 'all' ? 1 : 0) +
    (selectedCategory !== 'all' ? 1 : 0) +
    (selectedUrgency !== 'all' ? 1 : 0);

  // Filter and sort items
  const filteredItems = useMemo(() => {
    const qNorm = normalizeSearch(searchQuery.trim());

    return activeItems
      .filter((item) => {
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
  }, [
    activeItems,
    selectedLocation,
    selectedCategory,
    selectedUrgency,
    searchQuery,
    sortBy,
    locale,
    localeTag,
  ]);

  const handleResetFilters = () => {
    onLocationChange('all');
    handleCategoryChange('all');
    handleUrgencyChange('all');
  };

  const locationTabs: {
    id: StorageLocation | 'all';
    label: string;
    shortLabel: string;
    icon: LucideIcon;
    count: number;
  }[] = [
    {
      id: 'all',
      label: copy.allLocationsLabel,
      shortLabel: copy.allLocationsShort,
      icon: Box,
      count: counts.total,
    },
    {
      id: 'fridge',
      label: getLocationLabel('fridge', locale),
      shortLabel: getLocationLabel('fridge', locale),
      icon: Refrigerator,
      count: activeItems.filter((i) => i.storageLocation === 'fridge').length,
    },
    {
      id: 'freezer',
      label: getLocationLabel('freezer', locale),
      shortLabel: getLocationLabel('freezer', locale),
      icon: Snowflake,
      count: activeItems.filter((i) => i.storageLocation === 'freezer').length,
    },
    {
      id: 'pantry',
      label: getLocationLabel('pantry', locale),
      shortLabel: getLocationLabel('pantry', locale),
      icon: Archive,
      count: activeItems.filter((i) => i.storageLocation === 'pantry').length,
    },
    {
      id: 'other',
      label: getLocationLabel('other', locale),
      shortLabel: getLocationLabel('other', locale),
      icon: Box,
      count: activeItems.filter((i) => i.storageLocation === 'other').length,
    },
  ];

  return (
    <div className="space-y-6 pb-4 sm:pb-6">
      {/* Active Search Notification Banner */}
      {searchQuery.trim() && (
        <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-line bg-bg text-xs text-fg">
          <div className="flex items-center gap-2 min-w-0">
            <Search className="w-3.5 h-3.5 text-muted shrink-0" />
            <span className="truncate">
              <span className="text-muted">{copy.searchPrefix}</span>{' '}
              <strong className="font-medium">&ldquo;{searchQuery}&rdquo;</strong> —{' '}
              <span className="text-muted tabular-nums">
                {copy.searchFound(filteredItems.length)}
              </span>
            </span>
          </div>
          {onSearchChange && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="flex items-center gap-1 text-xs font-medium text-muted hover:text-fg border border-line hover:border-muted px-2.5 py-1 rounded-md transition-colors shrink-0 ml-3 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>{copy.resetSearch}</span>
            </button>
          )}
        </div>
      )}

      {/* Top Summary Stat Cards */}
      <dl className="summary-bar grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="rounded-lg border border-line bg-bg p-3.5 sm:p-4">
          <dt className="text-xs text-muted truncate">{copy.totalItems}</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums text-fg">
            {counts.total}
          </dd>
        </div>

        <div className="rounded-lg border border-line bg-bg p-3.5 sm:p-4">
          <dt className="text-xs text-muted truncate">
            <span className="sm:hidden">{copy.urgentShort}</span>
            <span className="hidden sm:inline">{copy.urgentFull}</span>
          </dt>
          <dd
            className={`mt-1 text-2xl font-semibold tabular-nums ${
              urgentCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-fg'
            }`}
          >
            {urgentCount}
          </dd>
        </div>

        <div className="rounded-lg border border-line bg-bg p-3.5 sm:p-4">
          <dt className="text-xs text-muted truncate">{copy.freshnessRate}</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums text-fg">
            {freshnessPercent}
          </dd>
        </div>
      </dl>

      {/* Collapsible Filter & Sort Bar */}
      <div className="rounded-lg border border-line bg-bg p-2.5 sm:p-3 space-y-3">
        {/* Top Control Bar */}
        <div className="flex items-center justify-between gap-2 w-full min-w-0">
          {/* Left: Filter Toggle Button */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className={`flex h-8 min-w-[96px] items-center justify-between gap-1.5 px-2.5 rounded-md border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isFilterOpen || activeFilterCount > 0
                  ? 'bg-fg text-bg border-fg'
                  : 'bg-bg text-muted border-line hover:border-muted hover:text-fg'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                <span>{copy.filter}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                {activeFilterCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-bg/20 text-bg text-[10px] font-semibold tabular-nums shrink-0">
                    {activeFilterCount}
                  </span>
                )}
                {isFilterOpen ? (
                  <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                )}
              </span>
            </button>

            {/* Clear Filters Button if active */}
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="flex h-8 items-center gap-1 px-2.5 rounded-md border border-line text-xs font-medium text-muted hover:border-muted hover:text-fg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title={copy.clearFiltersTitle}
              >
                <X className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">{copy.clearFilters}</span>
              </button>
            )}
          </div>

          {/* Center: Sort Dropdown */}
          <div className="relative flex-1 min-w-0 flex items-center">
            <select
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value as SortOption)}
              className="h-8 w-full pl-2.5 pr-7 bg-bg text-fg text-xs font-medium rounded-md border border-line hover:border-muted focus:outline-none focus:border-fg appearance-none cursor-pointer truncate transition-colors"
            >
              <option value="expiry-asc">{copy.sortExpiryAsc}</option>
              <option value="expiry-desc">{copy.sortExpiryDesc}</option>
              <option value="name-asc">{copy.sortNameAsc}</option>
              <option value="name-desc">{copy.sortNameDesc}</option>
              <option value="created-desc">{copy.sortCreatedDesc}</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
          </div>

          {/* Right: View Mode Toggle */}
          <div className="flex items-center border border-line rounded-md overflow-hidden bg-bg shrink-0">
            <button
              type="button"
              onClick={() => handleViewModeChange('grid')}
              className={`grid size-8 place-items-center transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-fg text-bg'
                  : 'text-muted hover:text-fg'
              }`}
              title={copy.gridView}
              aria-label={copy.gridView}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleViewModeChange('table')}
              className={`grid size-8 place-items-center transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-fg text-bg'
                  : 'text-muted hover:text-fg'
              }`}
              title={copy.listView}
              aria-label={copy.listView}
            >
              <ListFilter className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Expandable Filter Section */}
        {isFilterOpen && (
          <div className="pt-3 border-t border-line space-y-4">
            {/* 1. Storage Location Pills */}
            <div>
              <label className="block text-xs text-muted mb-2">
                {copy.locationSection}
              </label>
              <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {locationTabs.map((tab) => {
                  const Icon = tab.icon;
                  const isSelected = selectedLocation === tab.id;
                  return (
                    <button
                      type="button"
                      key={tab.id}
                      onClick={() => onLocationChange(tab.id)}
                      className={`flex shrink-0 whitespace-nowrap items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer border ${
                        isSelected
                          ? 'bg-fg text-bg border-fg'
                          : 'bg-bg text-muted border-line hover:border-muted hover:text-fg'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{tab.shortLabel}</span>
                      <span
                        className={`text-[11px] tabular-nums ${
                          isSelected ? 'text-bg/75' : 'text-muted'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Urgency Status Pills */}
            <div>
              <label className="block text-xs text-muted mb-2">
                {copy.statusSection}
              </label>
              <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {[
                  { id: 'all', label: copy.allStatuses, count: counts.total },
                  ...(counts.expired > 0
                    ? [{ id: 'expired', label: copy.statusExpired, count: counts.expired }]
                    : []),
                  { id: 'urgent', label: copy.statusUrgent, count: counts.urgent },
                  { id: 'warning', label: copy.statusWarning, count: counts.warning },
                  { id: 'fresh', label: copy.statusFresh, count: counts.fresh },
                ].map((status) => {
                  const isSelected = selectedUrgency === status.id;
                  return (
                    <button
                      type="button"
                      key={status.id}
                      onClick={() => handleUrgencyChange(status.id as ExpiryUrgency | 'all')}
                      className={`flex shrink-0 whitespace-nowrap items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer border ${
                        isSelected
                          ? 'bg-fg text-bg border-fg'
                          : 'bg-bg text-muted border-line hover:border-muted hover:text-fg'
                      }`}
                    >
                      <span>{status.label}</span>
                      <span
                        className={`text-[11px] tabular-nums ${
                          isSelected ? 'text-bg/75' : 'text-muted'
                        }`}
                      >
                        {status.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Category Pills */}
            <div>
              <label className="block text-xs text-muted mb-2">
                {copy.categorySection}
              </label>
              <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                <button
                  type="button"
                  onClick={() => handleCategoryChange('all')}
                  className={`flex shrink-0 whitespace-nowrap items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer border ${
                    selectedCategory === 'all'
                      ? 'bg-fg text-bg border-fg'
                      : 'bg-bg text-muted border-line hover:border-muted hover:text-fg'
                  }`}
                >
                  <span>{copy.allCategories}</span>
                  <span
                    className={`text-[11px] tabular-nums ${
                      selectedCategory === 'all' ? 'text-bg/75' : 'text-muted'
                    }`}
                  >
                    {counts.total}
                  </span>
                </button>
                {getAllCategories(activeItems.map((i) => i.category)).map((cat) => {
                  const count = activeItems.filter((i) => i.category === cat.name).length;
                  const isSelected = selectedCategory === cat.name;
                  return (
                    <button
                      type="button"
                      key={cat.name}
                      onClick={() => handleCategoryChange(cat.name)}
                      className={`flex shrink-0 whitespace-nowrap items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer border ${
                        isSelected
                          ? 'bg-fg text-bg border-fg'
                          : 'bg-bg text-muted border-line hover:border-muted hover:text-fg'
                      }`}
                    >
                      <span>
                        {cat.icon || '📦'} {getCategoryLabel(cat.name, locale)}
                      </span>
                      <span
                        className={`text-[11px] tabular-nums ${
                          isSelected ? 'text-bg/75' : 'text-muted'
                        }`}
                      >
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
        <div className="rounded-lg border border-line bg-bg p-8 text-center max-w-md mx-auto my-8">
          <div className="w-10 h-10 mx-auto rounded-md border border-line text-muted flex items-center justify-center mb-3">
            <PackageOpen className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-semibold text-fg">
            {searchQuery ? copy.emptySearchTitle : copy.emptyFilterTitle}
          </h3>
          <p className="text-xs text-muted mt-1 mb-5">
            {searchQuery ? copy.emptySearchBody(searchQuery) : copy.emptyFilterBody}
          </p>
          <div className="flex items-center justify-center gap-2 flex-wrap">
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-line text-muted hover:border-muted hover:text-fg text-xs font-medium transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{copy.clearFilters}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-fg text-bg hover:opacity-90 text-xs font-medium transition-opacity cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{copy.emptyAddBtn}</span>
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredItems.map((item) => (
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
        <div className="rounded-lg border border-line bg-bg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-line text-muted text-[11px] font-medium">
                <tr>
                  <th className="px-4 py-2.5 font-medium">{copy.colItem}</th>
                  <th className="px-4 py-2.5 font-medium">{copy.colLocation}</th>
                  <th className="px-4 py-2.5 font-medium">{copy.colQuantity}</th>
                  <th className="px-4 py-2.5 font-medium">{copy.colDate}</th>
                  <th className="px-4 py-2.5 font-medium">{copy.colStatus}</th>
                  <th className="px-4 py-2.5 font-medium text-right">{copy.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredItems.map((item) => {
                  const expiryInfo = getItemExpiryInfo(item, locale);
                  return (
                    <tr key={item.id} className="hover:bg-line/20 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          {item.imageUrl && (
                            <button
                              type="button"
                              onClick={() => onPreviewImage?.(item)}
                              className="group/timg w-8 h-8 rounded-md overflow-hidden bg-line/30 border border-line hover:border-muted shrink-0 cursor-zoom-in relative transition-colors"
                              title={copy.zoomHint}
                            >
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                className="w-full h-full object-cover group-hover/timg:scale-105 transition-transform duration-200"
                                referrerPolicy="no-referrer"
                              />
                            </button>
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-fg text-sm">{item.name}</p>
                            <p className="text-[11px] text-muted">
                              {item.brand ? `${item.brand} / ` : ''}
                              {getCategoryLabel(item.category, locale)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs text-fg">
                          {getLocationLabel(item.storageLocation, locale)}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium tabular-nums text-fg">
                        {item.quantity} {getUnitLabel(item.unit, locale)}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-fg">
                        <div>
                          <span>
                            {copy.expShort} {formatTurkishDate(item.expiryDate, locale)}
                          </span>
                          {item.openedDate && (
                            <p className="text-[11px] text-amber-700 dark:text-amber-400">
                              {copy.openedShort} {formatTurkishDate(item.openedDate, locale)}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-medium uppercase ${expiryInfo.tagClassName}`}
                        >
                          {expiryInfo.tagLabel}
                        </span>
                        <p className="text-[11px] text-muted mt-0.5">{expiryInfo.statusText}</p>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {onToggleOpened && !item.openedDate && (
                            <button
                              type="button"
                              onClick={() => onToggleOpened(item)}
                              className="p-1.5 rounded-md border border-dashed border-line text-muted hover:border-muted hover:text-fg transition-colors cursor-pointer"
                              title={copy.markOpenedTitle}
                              aria-label={copy.markOpenedTitle}
                            >
                              <PackageOpen className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onAddToShoppingList(item)}
                            className="p-1.5 rounded-md border border-line text-muted hover:border-muted hover:text-fg transition-colors cursor-pointer"
                            title={copy.addToListTitle}
                            aria-label={copy.addToListTitle}
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEdit(item)}
                            className="p-1.5 rounded-md border border-line text-muted hover:border-muted hover:text-fg transition-colors cursor-pointer"
                            title={copy.editTitle}
                            aria-label={copy.editTitle}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onConsume(item)}
                            className="px-2.5 py-1 rounded-md text-xs font-medium border border-line text-muted hover:border-muted hover:text-fg transition-colors cursor-pointer"
                            title={copy.consumeTitle}
                          >
                            {copy.doneLabel}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDiscard(item)}
                            className="p-1.5 rounded-md border border-transparent text-muted hover:border-rose-500/40 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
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

      {/* Bottom Action Section below listed items */}
      {filteredItems.length > 0 && (
        <div className="mt-8 rounded-lg border border-line bg-bg p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left">
            <h4 className="text-sm font-semibold text-fg">{copy.bottomCtaTitle}</h4>
            <p className="text-xs text-muted mt-0.5">{copy.bottomCtaBody}</p>
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-center w-full sm:w-auto">
            <button
              type="button"
              onClick={onOpenAddModal}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium bg-fg text-bg hover:opacity-90 rounded-md transition-opacity cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{copy.bottomCtaBtn}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
