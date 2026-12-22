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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/80 backdrop-blur-sm animate-fadeIn">
      <div 
        id="quick-add-staples-modal"
        className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-t-[28px] sm:rounded-3xl shadow-2xl border-t sm:border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[90vh]"
      >
        {/* iOS Pull indicator for Mobile */}
        <div className="sm:hidden w-full flex justify-center pt-2.5 pb-1 shrink-0 bg-slate-50/50 dark:bg-slate-800/50">
          <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold shrink-0">
              ⚡
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                {copy.title}
              </h3>
              <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {copy.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsManagerOpen(true)}
              className="px-2.5 sm:px-3 py-1.5 bg-purple-50 dark:bg-purple-950/50 hover:bg-purple-100 dark:hover:bg-purple-900/60 text-purple-700 dark:text-purple-300 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors border border-purple-200 dark:border-purple-800 cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{copy.manageFull}</span>
              <span className="sm:hidden">{copy.manageShort}</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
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
