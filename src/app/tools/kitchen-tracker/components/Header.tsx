import React from 'react';
import { Search, Plus, AlertTriangle, X, Settings } from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import { PantryItem, StorageLocation, ActiveTab } from '../types';
import { getItemExpiryInfo } from '../utils/dateUtils';
import type { SettingsTabType } from './ManageCategoriesAndPresetsModal';

interface HeaderProps {
  pantryItems: PantryItem[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedLocation: StorageLocation | 'all';
  onLocationChange: (loc: StorageLocation | 'all') => void;
  onOpenAddModal: () => void;
  onOpenQuickAddModal: () => void;
  onOpenManagerModal: (initialTab?: SettingsTabType) => void;
  activeTab?: ActiveTab;
}

const HEADER_TEXT = {
  en: {
    expiredBanner: (n: number) => `${n} ${n === 1 ? 'item expired' : 'items expired'}`,
    urgentBanner: (n: number) => `${n} ${n === 1 ? 'item expiring within 2 days' : 'items expiring within 2 days'}`,
    searchPlaceholder: 'Search item, brand, or note...',
    clearSearch: 'Clear search',
    quickAddLabel: 'Quick add',
    addItemLabel: 'Add item',
    settingsAria: 'Settings',
  },
  tr: {
    expiredBanner: (n: number) => `${n} ürünün tarihi geçti`,
    urgentBanner: (n: number) => `${n} ürün 2 gün içinde bozulacak`,
    searchPlaceholder: 'Ürün, marka veya not ara...',
    clearSearch: 'Aramayı temizle',
    quickAddLabel: 'Hızlı ekle',
    addItemLabel: 'Ürün ekle',
    settingsAria: 'Ayarlar',
  },
  de: {
    expiredBanner: (n: number) => `${n} Artikel abgelaufen`,
    urgentBanner: (n: number) => `${n} Artikel laufen in 2 Tagen ab`,
    searchPlaceholder: 'Artikel, Marke oder Notiz suchen...',
    clearSearch: 'Suche löschen',
    quickAddLabel: 'Schnell',
    addItemLabel: 'Hinzufügen',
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
  const activeItems = pantryItems.filter((i) => i.status === 'active');

  const expiredCount = activeItems.filter((i) => getItemExpiryInfo(i, locale).urgency === 'expired').length;
  const urgentCount = activeItems.filter((i) => getItemExpiryInfo(i, locale).urgency === 'urgent').length;
  const totalAlerts = expiredCount + urgentCount;

  return (
    <div className="space-y-3">
      {totalAlerts > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/8 px-3.5 py-2 text-xs text-rose-700 dark:text-rose-300">
          <AlertTriangle className="size-3.5 shrink-0" />
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
            {expiredCount > 0 && <span className="font-medium">{copy.expiredBanner(expiredCount)}</span>}
            {urgentCount > 0 && <span>{copy.urgentBanner(urgentCount)}</span>}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {activeTab === 'pantry' && (
          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              id="header-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={copy.searchPlaceholder}
              className="h-9 w-full rounded-md border border-line bg-bg pl-9 pr-8 text-sm text-fg placeholder:text-muted transition-colors focus:border-accent focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-0.5 text-muted hover:text-fg"
                title={copy.clearSearch}
                aria-label={copy.clearSearch}
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        )}

        <div className={`flex shrink-0 items-center gap-2 ${activeTab !== 'pantry' ? 'ml-auto' : ''}`}>
          <button
            type="button"
            id="header-quick-staples-btn"
            onClick={onOpenQuickAddModal}
            className="inline-flex h-9 min-w-[96px] sm:min-w-[104px] cursor-pointer items-center justify-center whitespace-nowrap rounded-md border border-line bg-bg px-3 text-sm text-muted transition-colors hover:border-muted hover:text-fg"
          >
            {copy.quickAddLabel}
          </button>

          <button
            type="button"
            id="header-add-item-btn"
            onClick={onOpenAddModal}
            className="inline-flex h-9 min-w-[108px] sm:min-w-[116px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-fg px-3.5 text-sm font-medium text-bg transition-opacity hover:opacity-90"
          >
            <Plus className="size-4 shrink-0" />
            <span>{copy.addItemLabel}</span>
          </button>

          <button
            type="button"
            id="header-manage-presets-btn"
            onClick={() => onOpenManagerModal('categories')}
            className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-md border border-line bg-bg text-muted transition-colors hover:border-muted hover:text-fg"
            title={copy.settingsAria}
            aria-label={copy.settingsAria}
          >
            <Settings className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
