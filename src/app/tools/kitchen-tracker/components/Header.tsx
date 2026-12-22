import React from 'react';
import { 
  Search, 
  Plus, 
  AlertTriangle, 
  Refrigerator, 
  X,
  Settings
} from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import { PantryItem, StorageLocation, ActiveTab } from '../types';
import { getItemExpiryInfo } from '../utils/dateUtils';

interface HeaderProps {
  pantryItems: PantryItem[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedLocation: StorageLocation | 'all';
  onLocationChange: (loc: StorageLocation | 'all') => void;
  onOpenAddModal: () => void;
  onOpenQuickAddModal: () => void;
  onOpenManagerModal: (initialTab?: 'general' | 'notifications' | 'backup' | 'categories' | 'presets') => void;
  activeTab?: ActiveTab;
}

const HEADER_TEXT = {
  en: {
    brandTitle: 'Kitchen Tracker',
    brandSubtitle: 'Pantry & Expiry Manager',
    expiredBanner: (n: number) => `${n} ${n === 1 ? 'ITEM EXPIRED!' : 'ITEMS EXPIRED!'}`,
    urgentBanner: (n: number) => `${n} ${n === 1 ? 'ITEM EXPIRING IN 1–2 DAYS!' : 'ITEMS EXPIRING IN 1–2 DAYS!'}`,
    review: 'Review >',
    searchPlaceholder: 'Search item, brand or note...',
    clearSearch: 'Clear search',
    quickAddTitle: 'Quick Add Frequent Staples',
    quickAddLabel: '⚡ Quick Add',
    addItemTitle: 'Add New Item',
    addItemLabel: 'Add Item',
    addItemShort: 'Add',
    settingsTitle: 'Settings (Appearance, Sound, Notifications, Backup, Categories & Presets)',
    settingsAria: 'Settings',
  },
  tr: {
    brandTitle: 'Mutfak Takip',
    brandSubtitle: 'Kiler & Tüketim Takipçisi',
    expiredBanner: (n: number) => `${n} ÜRÜNÜN TARİHİ GEÇTİ!`,
    urgentBanner: (n: number) => `${n} ÜRÜN 1-2 GÜN İÇİNDE BOZULACAK!`,
    review: 'İncele >',
    searchPlaceholder: 'Ürün, marka veya not ara...',
    clearSearch: 'Aramayı temizle',
    quickAddTitle: 'Sık Alınanları Hızlı Ekle',
    quickAddLabel: '⚡ Hızlı Ekle',
    addItemTitle: 'Yeni Ürün Ekle',
    addItemLabel: 'Ürün Ekle',
    addItemShort: 'Ekle',
    settingsTitle: 'Ayarlar (Görünüm, Ses, Bildirimler, Yedekleme, Kategoriler & Şablonlar)',
    settingsAria: 'Ayarlar',
  },
  de: {
    brandTitle: 'Küchen-Tracker',
    brandSubtitle: 'Vorrats- & Ablauf-Manager',
    expiredBanner: (n: number) => `${n} ARTIKEL ABGELAUFEN!`,
    urgentBanner: (n: number) => `${n} ARTIKEL LAUFEN IN 1–2 TAGEN AB!`,
    review: 'Prüfen >',
    searchPlaceholder: 'Artikel, Marke oder Notiz suchen...',
    clearSearch: 'Suche löschen',
    quickAddTitle: 'Häufige Grundnahrungsmittel schnell hinzufügen',
    quickAddLabel: '⚡ Schnell hinzufügen',
    addItemTitle: 'Neuen Artikel hinzufügen',
    addItemLabel: 'Hinzufügen',
    addItemShort: 'Neu',
    settingsTitle: 'Einstellungen (Design, Ton, Benachrichtigungen, Backup, Kategorien & Vorlagen)',
    settingsAria: 'Einstellungen',
  },
} as const;

export const Header: React.FC<HeaderProps> = ({
  pantryItems,
  searchQuery,
  onSearchChange,
  onOpenAddModal,
  onOpenQuickAddModal,
  onOpenManagerModal,
  activeTab = 'pantry',
}) => {
  const { locale } = useLanguage();
  const copy = HEADER_TEXT[locale];
  const activeItems = pantryItems.filter(i => i.status === 'active');
  
  // Calculate critical items taking into account opened expiration
  const expiredCount = activeItems.filter(i => getItemExpiryInfo(i, locale).urgency === 'expired').length;
  const urgentCount = activeItems.filter(i => getItemExpiryInfo(i, locale).urgency === 'urgent').length;
  const totalAlerts = expiredCount + urgentCount;

  return (
    <div className="bg-[var(--bg)] border-b border-[var(--border)] transition-colors">
      {/* Top Banner if there are urgent or expired items */}
      {totalAlerts > 0 && (
        <div 
          onClick={() => onOpenManagerModal('notifications')}
          className="cursor-pointer bg-[var(--danger)] text-white text-xs font-mono-meta px-4 py-2 flex items-center justify-between transition-opacity hover:opacity-95"
        >
          <div className="flex items-center gap-2 max-w-[1600px] mx-auto w-full">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>
              {expiredCount > 0 && (
                <strong className="underline decoration-white/70 mr-2">
                  {copy.expiredBanner(expiredCount)}
                </strong>
              )}
              {urgentCount > 0 && (
                <span>
                  {copy.urgentBanner(urgentCount)}
                </span>
              )}
            </span>
            <span className="hidden sm:inline-block ml-auto text-[11px] uppercase tracking-wider underline">
              {copy.review}
            </span>
          </div>
        </div>
      )}

      <div className="max-w-[1600px] mx-auto px-3.5 sm:px-8">
        {/* Main Header Bar */}
        <div className="flex items-center justify-between h-16 sm:h-20 gap-2 sm:gap-4">
          {/* Logo & Brand */}
          <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0 min-w-0">
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center font-bold shrink-0 shadow-sm">
              <Refrigerator className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="flex flex-col min-w-0">
              <h2 className="font-extrabold text-lg sm:text-2xl tracking-tight text-[var(--ink)] leading-none truncate">
                {copy.brandTitle}
              </h2>
              <span className="hidden sm:inline-block text-[11px] font-mono-meta text-[var(--ink-faint)] tracking-wide mt-1">
                {copy.brandSubtitle}
              </span>
            </div>
          </div>

          {/* Desktop Search Input (Only on Pantry Tab) */}
          {activeTab === 'pantry' && (
            <div className="hidden sm:block flex-1 max-w-md mx-3 sm:mx-6">
              <div className="relative flex items-center">
                <Search className="w-4 h-4 absolute left-3.5 text-[var(--ink-faint)] pointer-events-none" />
                <input
                  id="header-search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={copy.searchPlaceholder}
                  className="w-full pl-10 pr-9 py-2.5 bg-black/[0.03] dark:bg-white/[0.04] text-[var(--ink)] text-xs sm:text-sm rounded-xl border border-[var(--border)] focus:border-[var(--ink)] focus:bg-transparent focus:outline-none transition-all placeholder:text-[var(--ink-faint)]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    className="absolute right-3 text-[var(--ink-faint)] hover:text-[var(--ink)] p-1 cursor-pointer"
                    title={copy.clearSearch}
                    aria-label={copy.clearSearch}
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Quick Staples Add Button (Desktop only) */}
            <button
              type="button"
              id="header-quick-staples-btn"
              onClick={onOpenQuickAddModal}
              className="hidden lg:flex items-center gap-1.5 h-10 sm:h-11 px-3.5 sm:px-4 text-xs sm:text-sm font-semibold bg-black/[0.02] dark:bg-white/[0.03] text-[var(--ink)] border border-[var(--border)] hover:border-[var(--ink)] rounded-xl transition-all shrink-0 cursor-pointer shadow-2xs active:scale-95"
              title={copy.quickAddTitle}
            >
              <span>{copy.quickAddLabel}</span>
            </button>

            {/* Add Item Main Button */}
            <button
              type="button"
              id="header-add-item-btn"
              onClick={onOpenAddModal}
              className="flex items-center gap-1.5 h-10 sm:h-11 px-3.5 sm:px-5 text-xs sm:text-sm font-bold bg-[var(--ink)] text-[var(--bg)] hover:opacity-90 rounded-xl transition-all shrink-0 cursor-pointer shadow-xs active:scale-95"
              title={copy.addItemTitle}
            >
              <Plus className="w-4 h-4 shrink-0 stroke-[2.5]" />
              <span className="hidden sm:inline">{copy.addItemLabel}</span>
              <span className="sm:hidden">{copy.addItemShort}</span>
            </button>

            {/* Comprehensive Settings Button (Theme, Sounds, Notifications, Database/Backup, Categories & Presets) */}
            <button
              type="button"
              id="header-manage-presets-btn"
              onClick={() => onOpenManagerModal('general')}
              className="relative flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 bg-black/[0.02] dark:bg-white/[0.03] text-[var(--ink)] border border-[var(--border)] hover:border-[var(--ink)] rounded-xl transition-all shrink-0 cursor-pointer shadow-2xs active:scale-95"
              title={copy.settingsTitle}
              aria-label={copy.settingsAria}
            >
              <Settings className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600 dark:text-purple-400" />
              {totalAlerts > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[var(--danger)] text-white text-[10px] font-mono-meta font-bold flex items-center justify-center leading-none shadow-xs">
                  {totalAlerts > 99 ? '99+' : totalAlerts}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Search Bar (Only on Pantry Tab) */}
        {activeTab === 'pantry' && (
          <div className="sm:hidden pb-3 pt-1">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 absolute left-3 text-[var(--ink-faint)] pointer-events-none" />
              <input
                id="mobile-header-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={copy.searchPlaceholder}
                className="w-full pl-9 pr-8 py-2 bg-black/[0.03] dark:bg-white/[0.04] text-[var(--ink)] text-xs rounded-xl border border-[var(--border)] focus:border-[var(--ink)] focus:bg-transparent focus:outline-none transition-all placeholder:text-[var(--ink-faint)]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="absolute right-2.5 text-[var(--ink-faint)] hover:text-[var(--ink)] p-1"
                  title={copy.clearSearch}
                  aria-label={copy.clearSearch}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
