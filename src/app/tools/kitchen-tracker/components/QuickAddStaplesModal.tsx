"use client";

import React, { useState, useEffect } from 'react';
import { X, Zap, Plus, Check, Search, Settings, Edit3 } from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import type { Locale } from '@/lib/i18n';
import { getAllQuickSuggestions, QuickPresetItem } from '../data/staples';
import { PantryItem } from '../types';
import { getFutureDateString, getTodayString } from '../utils/dateUtils';
import {
  getCategoryLabel,
  getDateLocaleTag,
  getLocationLabel,
  getPresetName,
  getUnitLabel,
} from '../utils/kitchenI18n';
import { sound } from '../utils/sound';
import { useLockBodyScroll } from '../utils/useLockBodyScroll';
import { ManageCategoriesAndPresetsModal } from './ManageCategoriesAndPresetsModal';

interface QuickAddStaplesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddMultiple: (items: Omit<PantryItem, 'id' | 'createdAt' | 'updatedAt'>[]) => void;
}

const QUICK_ADD_COPY: Record<
  Locale,
  {
    title: string;
    subtitle: string;
    manageFull: string;
    manageShort: string;
    searchPlaceholder: string;
    noResults: string;
    dayShort: string;
    itemCountLabel: (count: number) => string;
    close: string;
    addButton: (count: number) => string;
  }
> = {
  en: {
    title: 'Quick Add Staples',
    subtitle: 'Add everyday items to your pantry in one tap',
    manageFull: 'Manage Presets & Categories',
    manageShort: 'Presets',
    searchPlaceholder: 'Search staples (Milk, Bread, Eggs, Tomatoes...)',
    noResults: 'No matching staples found.',
    dayShort: 'd',
    itemCountLabel: (count) => (count === 1 ? 'item' : 'items'),
    close: 'Close',
    addButton: (count) => `Add (${count})`,
  },
  tr: {
    title: 'Sık Alınanları Hızlı Ekle',
    subtitle: 'Tek dokunuşla sepetinize ekleyin',
    manageFull: 'Şablonları & Kategorileri Yönet',
    manageShort: 'Şablonlar',
    searchPlaceholder: 'Temel ürün ara (Süt, Ekmek, Yumurta, Domates...)',
    noResults: 'Eşleşen temel ürün bulunamadı.',
    dayShort: 'g',
    itemCountLabel: () => 'ürün',
    close: 'Kapat',
    addButton: (count) => `Aktar (${count})`,
  },
  de: {
    title: 'Grundzutaten schnell hinzufügen',
    subtitle: 'Mit einem Tipp zum Vorrat hinzufügen',
    manageFull: 'Vorlagen & Kategorien verwalten',
    manageShort: 'Vorlagen',
    searchPlaceholder: 'Grundzutaten suchen (Milch, Brot, Eier, Tomaten...)',
    noResults: 'Keine passenden Grundzutaten gefunden.',
    dayShort: 'T',
    itemCountLabel: () => 'Artikel',
    close: 'Schließen',
    addButton: (count) => `Hinzufügen (${count})`,
  },
};

export const QuickAddStaplesModal: React.FC<QuickAddStaplesModalProps> = ({
  isOpen,
  onClose,
  onAddMultiple,
}) => {
  const { locale } = useLanguage();
  const copy = QUICK_ADD_COPY[locale];
  const localeTag = getDateLocaleTag(locale);
  useLockBodyScroll(isOpen);
  const [search, setSearch] = useState('');
  const [selectedStaples, setSelectedStaples] = useState<Map<string, number>>(new Map());
  const [staples, setStaples] = useState<QuickPresetItem[]>(() => getAllQuickSuggestions());
  const [isManagerOpen, setIsManagerOpen] = useState(false);

  const refreshStaples = () => {
    setStaples(getAllQuickSuggestions());
  };

  useEffect(() => {
    if (isOpen) {
      refreshStaples();
      setSelectedStaples(new Map());
      setSearch('');
    }
  }, [isOpen]);

  useEffect(() => {
    const handleUpdate = () => refreshStaples();
    window.addEventListener('taze_presets_updated', handleUpdate);
    window.addEventListener('taze_categories_updated', handleUpdate);
    return () => {
      window.removeEventListener('taze_presets_updated', handleUpdate);
      window.removeEventListener('taze_categories_updated', handleUpdate);
    };
  }, []);

  if (!isOpen) return null;

  const normalizedSearch = search.trim().toLocaleLowerCase(localeTag);
  const filteredStaples = normalizedSearch.length > 0
    ? staples.filter(s =>
        s.name.toLocaleLowerCase(localeTag).includes(normalizedSearch) ||
        s.category.toLocaleLowerCase(localeTag).includes(normalizedSearch) ||
        getPresetName(s.name, locale).toLocaleLowerCase(localeTag).includes(normalizedSearch) ||
        getCategoryLabel(s.category, locale).toLocaleLowerCase(localeTag).includes(normalizedSearch) ||
        getLocationLabel(s.location, locale).toLocaleLowerCase(localeTag).includes(normalizedSearch)
      )
    : staples;

  const toggleSelect = (staple: QuickPresetItem) => {
    sound.playBarcodeBeep();
    setSelectedStaples(prev => {
      const next = new Map(prev);
      const current = next.get(staple.name) || 0;
      if (current === 0) {
        next.set(staple.name, 1);
      } else {
        next.delete(staple.name);
      }
      return next;
    });
  };

  const handleIncrement = (name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedStaples(prev => {
      const next = new Map(prev);
      const current = Number(next.get(name) || 1);
      next.set(name, current + 1);
      return next;
    });
  };

  const handleSaveAll = () => {
    if (selectedStaples.size === 0) return;

    sound.playSuccessChime();

    const itemsToAdd: Omit<PantryItem, 'id' | 'createdAt' | 'updatedAt'>[] = [];

    selectedStaples.forEach((qty, name) => {
      const preset = staples.find(s => s.name === name);
      if (preset) {
        itemsToAdd.push({
          name: getPresetName(preset.name, locale),
          category: preset.category,
          storageLocation: preset.location,
          quantity: qty,
          unit: preset.unit,
          purchaseDate: getTodayString(),
          expiryDate: getFutureDateString(preset.days),
          emoji: preset.emoji,
          minQuantity: 1,
          autoRestock: true,
          status: 'active',
        });
      }
    });

    onAddMultiple(itemsToAdd);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 pt-[max(env(safe-area-inset-top,0px),16px)] pb-[max(env(safe-area-inset-bottom,0px),16px)] bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        id="quick-add-staples-modal"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-bg text-fg rounded-xl border border-line overflow-hidden flex flex-col max-h-[85dvh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-line bg-bg shrink-0">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-semibold text-fg truncate">
              {copy.title}
            </h3>
            <p className="text-xs text-muted truncate">
              {copy.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 ml-2">
            <button
              type="button"
              onClick={() => setIsManagerOpen(true)}
              className="px-2.5 sm:px-3 py-1.5 bg-bg hover:border-muted text-muted hover:text-fg rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors border border-line cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{copy.manageFull}</span>
              <span className="sm:hidden">{copy.manageShort}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-md text-muted hover:text-fg hover:bg-line/40 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="p-3.5 sm:p-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={copy.searchPlaceholder}
              className="w-full pl-9 pr-4 py-2.5 sm:py-2 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white text-base sm:text-xs rounded-xl border border-transparent focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Grid of Staples */}
        <div className="p-3.5 sm:p-6 overflow-y-auto overscroll-contain grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 flex-1">
          {filteredStaples.length === 0 ? (
            <div className="col-span-full py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              {copy.noResults}
            </div>
          ) : (
            filteredStaples.map(staple => {
              const isSelected = selectedStaples.has(staple.name);
              const count = selectedStaples.get(staple.name) || 1;
              const localizedName = getPresetName(staple.name, locale);
              const localizedCategory = getCategoryLabel(staple.category, locale);
              const localizedLocation = getLocationLabel(staple.location, locale);
              const localizedUnit = getUnitLabel(staple.unit, locale);

              return (
                <div
                  key={staple.name}
                  onClick={() => toggleSelect(staple)}
                  className={`cursor-pointer p-3 rounded-2xl border transition-all text-left flex flex-col justify-between active:scale-98 ${
                    isSelected
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 ring-2 ring-emerald-500/20'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <span className="text-2xl sm:text-3xl mb-1">{staple.emoji}</span>
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      isSelected ? 'bg-emerald-600 text-white' : 'border border-slate-300 dark:border-slate-600'
                    }`}>
                      {isSelected && <Check className="w-3 h-3" />}
                    </div>
                  </div>

                  <div className="min-w-0">
                    <h4 className="font-bold text-xs text-slate-900 dark:text-white line-clamp-1 truncate">
                      {localizedName}
                    </h4>
                    <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                      <span className="truncate pr-1">{localizedCategory}</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                        +{staple.days}{copy.dayShort}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                      {localizedLocation}
                    </div>
                  </div>

                  {isSelected && (
                    <div className="mt-2 pt-2 border-t border-emerald-200 dark:border-emerald-800 flex items-center justify-between text-xs">
                      <span className="font-bold text-emerald-800 dark:text-emerald-200 truncate">
                        {count} {localizedUnit}
                      </span>
                      <button
                        onClick={(e) => handleIncrement(staple.name, e)}
                        className="px-2 py-0.5 bg-emerald-600 text-white rounded-md text-[11px] font-bold shrink-0 cursor-pointer"
                      >
                        +1
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-3.5 sm:p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 pb-[max(0.75rem,env(safe-area-inset-bottom))] shrink-0">
          <div className="text-xs text-slate-600 dark:text-slate-300">
            <strong>{selectedStaples.size}</strong> {copy.itemCountLabel(selectedStaples.size)}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              {copy.close}
            </button>
            <button
              disabled={selectedStaples.size === 0}
              onClick={handleSaveAll}
              className="px-4 sm:px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 shadow-md shadow-emerald-600/30 transition-all cursor-pointer"
            >
              {copy.addButton(selectedStaples.size)}
            </button>
          </div>
        </div>
      </div>

      {/* Category and Preset Manager Modal */}
      <ManageCategoriesAndPresetsModal
        isOpen={isManagerOpen}
        onClose={() => setIsManagerOpen(false)}
        initialTab="presets"
      />
    </div>
  );
};
