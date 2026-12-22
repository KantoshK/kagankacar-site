"use client";

import React, { useState, useEffect } from 'react';
import { 
  ShoppingCart, 
  Plus, 
  Check, 
  Trash2, 
  Share2, 
  Refrigerator, 
  Calendar, 
  Sparkles, 
  ArrowRight,
  AlertCircle,
  Copy,
  CheckCheck
} from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import type { Locale } from '@/lib/i18n';
import { ShoppingItem, ProductCategory, PantryItem } from '../types';
import { 
  CATEGORIES, 
  UNITS, 
  QUICK_SUGGESTIONS, 
  getAllCategories, 
  saveCustomCategory, 
  CategoryItem,
  getAllQuickSuggestions,
  saveCustomPreset,
  QuickPresetItem
} from '../data/staples';
import { getTodayString, getFutureDateString } from '../utils/dateUtils';
import { getCategoryLabel, getPresetName, getUnitLabel } from '../utils/kitchenI18n';
import { sound } from '../utils/sound';

interface ShoppingListViewProps {
  shoppingItems: ShoppingItem[];
  onToggleItem: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onAddShoppingItem: (item: Omit<ShoppingItem, 'id' | 'createdAt'>) => void;
  onTransferToPantry: (shoppingItem: ShoppingItem, expiryDate: string) => void;
  onClearCompleted: () => void;
}

const SHOPPING_COPY: Record<
  Locale,
  {
    shareHeader: (count: number) => string;
    shareNoteLabel: string;
    shareUrgentTag: string;
    sharePurchasedHeader: string;
    title: string;
    toBuyCount: (count: number) => string;
    subtitle: string;
    shareTooltip: string;
    copied: string;
    shareWhatsapp: string;
    clear: string;
    newItemPlaceholder: string;
    notesPlaceholder: string;
    newCategoryPlaceholder: string;
    customTag: string;
    newCategoryOption: string;
    add: string;
    newPresetTitle: string;
    newPresetPlaceholder: string;
    save: string;
    quickPresetsPlaceholder: string;
    addNewPresetOption: string;
    itemsToBuyHeading: (count: number) => string;
    allDone: string;
    emptyState: string;
    markPurchasedTitle: string;
    autoBadge: string;
    urgentBadge: string;
    transferTooltip: string;
    addToPantry: string;
    addShort: string;
    deleteTitle: string;
    purchasedHeading: (count: number) => string;
    unmarkTitle: string;
    moveToPantry: string;
    transferModalTitle: (name: string) => string;
    transferModalSubtitle: string;
    expiryDateLabel: string;
    cancel: string;
  }
> = {
  en: {
    shareHeader: (count) => `*Shopping List (${count} To Buy)*\n\n`,
    shareNoteLabel: 'Note',
    shareUrgentTag: 'URGENT',
    sharePurchasedHeader: '\n*Purchased:*\n',
    title: 'Shopping List',
    toBuyCount: (count) => `${count} To Buy`,
    subtitle: 'Low-stock pantry items are added automatically and are easy to check off in store.',
    shareTooltip: 'Share via WhatsApp or Copy',
    copied: 'COPIED',
    shareWhatsapp: 'SHARE WHATSAPP',
    clear: 'CLEAR',
    newItemPlaceholder: 'Add a new item (e.g., Milk, Eggs, Olive Oil...)',
    notesPlaceholder: '📝 Note (e.g., Lactose-free, Brand...)',
    newCategoryPlaceholder: 'New category...',
    customTag: 'Custom',
    newCategoryOption: '➕ + New Category...',
    add: 'ADD',
    newPresetTitle: 'Save New Quick Preset',
    newPresetPlaceholder: 'Item name (e.g., Filter Coffee...)',
    save: 'SAVE',
    quickPresetsPlaceholder: '⚡ Quick Presets (Milk, Eggs, Cheese, Tomatoes...)',
    addNewPresetOption: '➕ + Add New Quick Preset...',
    itemsToBuyHeading: (count) => `Items to Buy (${count})`,
    allDone: 'All Done',
    emptyState: 'No items to buy on your shopping list yet.',
    markPurchasedTitle: 'Mark as purchased',
    autoBadge: 'Auto',
    urgentBadge: 'Urgent',
    transferTooltip: 'Purchased & Add to Pantry',
    addToPantry: 'To Pantry',
    addShort: 'Add',
    deleteTitle: 'Delete',
    purchasedHeading: (count) => `Purchased Items (${count})`,
    unmarkTitle: 'Unmark',
    moveToPantry: 'Move to Pantry',
    transferModalTitle: (name) => `Move to Pantry: ${name}`,
    transferModalSubtitle: 'Set the expiry date for the item you purchased',
    expiryDateLabel: 'Expiry Date',
    cancel: 'Cancel',
  },
  tr: {
    shareHeader: (count) => `*Alışveriş Listesi (${count} Alınacak)*\n\n`,
    shareNoteLabel: 'Not',
    shareUrgentTag: 'ACİL',
    sharePurchasedHeader: '\n*Alınanlar:*\n',
    title: 'Alışveriş Listesi',
    toBuyCount: (count) => `${count} Alınacak`,
    subtitle: 'Kilerde biten ürünler otomatik eklenir, markette kolayca takip edilir.',
    shareTooltip: 'WhatsApp ile Paylaş veya Kopyala',
    copied: 'KOPYALANDI',
    shareWhatsapp: 'WHATSAPP PAYLAŞ',
    clear: 'TEMİZLE',
    newItemPlaceholder: 'Yeni ürün ekleyin (örn: Süt, Yumurta, Zeytinyağı...)',
    notesPlaceholder: '📝 Not (örn: Laktozsuz, Marka vb...)',
    newCategoryPlaceholder: 'Yeni kategori...',
    customTag: 'Özel',
    newCategoryOption: '➕ + Yeni Kategori...',
    add: 'EKLE',
    newPresetTitle: 'Yeni Hızlı Ürün Şablonu Kaydet',
    newPresetPlaceholder: 'Ürün adı (örn: Filtre Kahve...)',
    save: 'KAYDET',
    quickPresetsPlaceholder: '⚡ Hızlı Seçenekler (Süt, Yumurta, Kaşar, Domates...)',
    addNewPresetOption: '➕ + Yeni Hızlı Ürün Şablonu Ekle...',
    itemsToBuyHeading: (count) => `Alınacak Ürünler (${count})`,
    allDone: 'Tüm Liste Alındı',
    emptyState: 'Alışveriş listenizde henüz alınacak ürün yok.',
    markPurchasedTitle: 'Alındı olarak işaretle',
    autoBadge: 'Otomatik',
    urgentBadge: 'Acil',
    transferTooltip: 'Satın Alındı & Dolaba Ekle',
    addToPantry: 'Dolaba Ekle',
    addShort: 'Ekle',
    deleteTitle: 'Sil',
    purchasedHeading: (count) => `Alınan Ürünler (${count})`,
    unmarkTitle: 'İşareti Kaldır',
    moveToPantry: 'Dolaba Aktar',
    transferModalTitle: (name) => `Dolaba Aktar: ${name}`,
    transferModalSubtitle: 'Satın aldığınız ürün için son kullanma tarihini belirleyin',
    expiryDateLabel: 'Son Kullanma Tarihi (SKT)',
    cancel: 'İptal',
  },
  de: {
    shareHeader: (count) => `*Einkaufsliste (${count} Offen)*\n\n`,
    shareNoteLabel: 'Notiz',
    shareUrgentTag: 'DRINGEND',
    sharePurchasedHeader: '\n*Gekauft:*\n',
    title: 'Einkaufsliste',
    toBuyCount: (count) => `${count} Offen`,
    subtitle: 'Aufgebrauchte Vorräte werden automatisch hinzugefügt und lassen sich beim Einkauf leicht abhaken.',
    shareTooltip: 'Per WhatsApp teilen oder kopieren',
    copied: 'KOPIERT',
    shareWhatsapp: 'PER WHATSAPP TEILEN',
    clear: 'LEEREN',
    newItemPlaceholder: 'Neuen Artikel hinzufügen (z. B. Milch, Eier, Olivenöl...)',
    notesPlaceholder: '📝 Notiz (z. B. Laktosefrei, Marke...)',
    newCategoryPlaceholder: 'Neue Kategorie...',
    customTag: 'Eigene',
    newCategoryOption: '➕ + Neue Kategorie...',
    add: 'HINZUFÜGEN',
    newPresetTitle: 'Neue Schnellvorlage speichern',
    newPresetPlaceholder: 'Produktname (z. B. Filterkaffee...)',
    save: 'SPEICHERN',
    quickPresetsPlaceholder: '⚡ Schnellauswahl (Milch, Eier, Käse, Tomaten...)',
    addNewPresetOption: '➕ + Neue Schnellvorlage hinzufügen...',
    itemsToBuyHeading: (count) => `Einkaufsartikel (${count})`,
    allDone: 'Alles erledigt',
    emptyState: 'Noch keine offenen Artikel auf deiner Einkaufsliste.',
    markPurchasedTitle: 'Als gekauft markieren',
    autoBadge: 'Auto',
    urgentBadge: 'Dringend',
    transferTooltip: 'Gekauft & Zum Vorrat hinzufügen',
    addToPantry: 'In Vorrat',
    addShort: 'Hinzuf.',
    deleteTitle: 'Löschen',
    purchasedHeading: (count) => `Gekaufte Artikel (${count})`,
    unmarkTitle: 'Markierung aufheben',
    moveToPantry: 'In Vorrat',
    transferModalTitle: (name) => `In Vorrat verschieben: ${name}`,
    transferModalSubtitle: 'Lege das Mindesthaltbarkeitsdatum für das gekaufte Produkt fest',
    expiryDateLabel: 'Mindesthaltbarkeitsdatum (MHD)',
    cancel: 'Abbrechen',
  },
};

export const ShoppingListView: React.FC<ShoppingListViewProps> = ({
  shoppingItems,
  onToggleItem,
  onDeleteItem,
  onAddShoppingItem,
  onTransferToPantry,
  onClearCompleted,
}) => {
  const { locale } = useLanguage();
  const copy = SHOPPING_COPY[locale];

  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] = useState<ProductCategory>('Süt & Kahvaltılık');
  const [newItemQuantity, setNewItemQuantity] = useState<number | string>(1);
  const [newItemUnit, setNewItemUnit] = useState<string>('adet');
  const [newItemPriority, setNewItemPriority] = useState<'normal' | 'urgent'>('normal');
  const [newItemNotes, setNewItemNotes] = useState('');
  const [isCopied, setIsCopied] = useState(false);

  // Transfer to pantry modal state
  const [transferringItem, setTransferringItem] = useState<ShoppingItem | null>(null);
  const [transferExpiryDate, setTransferExpiryDate] = useState<string>(getFutureDateString(7));
  const [categoriesList, setCategoriesList] = useState<CategoryItem[]>(() => getAllCategories());
  const [presetsList, setPresetsList] = useState<QuickPresetItem[]>(() => getAllQuickSuggestions());
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [customCategoryName, setCustomCategoryName] = useState('');
  const [isAddingPreset, setIsAddingPreset] = useState(false);
  const [customPresetName, setCustomPresetName] = useState('');
  const [customPresetCategory, setCustomPresetCategory] = useState<ProductCategory>('Süt & Kahvaltılık');

  // Real-time synchronization when categories or presets change anywhere
  useEffect(() => {
    const handleSync = () => {
      setCategoriesList(getAllCategories());
      setPresetsList(getAllQuickSuggestions());
    };

    window.addEventListener('taze_presets_updated', handleSync);
    window.addEventListener('taze_categories_updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('taze_presets_updated', handleSync);
      window.removeEventListener('taze_categories_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const handleAddCustomCategory = () => {
    const trimmed = customCategoryName.trim();
    if (!trimmed) return;
    const created = saveCustomCategory(trimmed);
    const updated = getAllCategories();
    setCategoriesList(updated);
    setNewItemCategory(created.name);
    setCustomCategoryName('');
    setIsAddingCategory(false);
    sound.playClick();
  };

  const handleAddCustomPreset = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = customPresetName.trim();
    if (!trimmed) return;

    const created = saveCustomPreset({
      name: trimmed,
      category: customPresetCategory || newItemCategory,
      unit: newItemUnit,
      location: 'fridge',
      days: 7,
      emoji: '🛍️',
    });

    const updatedPresets = getAllQuickSuggestions();
    setPresetsList(updatedPresets);
    setNewItemName(created.name);
    setNewItemCategory(created.category);
    setCustomPresetName('');
    setIsAddingPreset(false);
    sound.playSuccessChime();
  };

  const uncheckedItems = shoppingItems.filter(i => !i.isChecked);
  const checkedItems = shoppingItems.filter(i => i.isChecked);

  const handleAddNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;

    const parsedQty = (newItemQuantity === '' || newItemQuantity === undefined) ? 1 : (parseFloat(String(newItemQuantity)) || 1);

    onAddShoppingItem({
      name: newItemName.trim(),
      category: newItemCategory,
      quantity: parsedQty,
      unit: newItemUnit,
      isChecked: false,
      priority: newItemPriority,
      notes: newItemNotes.trim() || undefined,
    });

    setNewItemName('');
    setNewItemNotes('');
    setNewItemQuantity(1);
    sound.playSuccessChime();
  };

  const handleShareWhatsApp = () => {
    if (shoppingItems.length === 0) return;

    let text = copy.shareHeader(uncheckedItems.length);
    uncheckedItems.forEach((item, index) => {
      let line = `${index + 1}. [ ] ${item.name} (${item.quantity} ${getUnitLabel(item.unit, locale)})`;
      if (item.notes && item.notes.trim()) {
        line += ` 📝 *${copy.shareNoteLabel}:* ${item.notes.trim()}`;
      }
      if (item.priority === 'urgent') {
        line += ` 🚨 *${copy.shareUrgentTag}*`;
      }
      text += line + '\n';
    });

    if (checkedItems.length > 0) {
      text += copy.sharePurchasedHeader;
      checkedItems.forEach((item) => {
        let line = `✓ ~${item.name}~ (${item.quantity} ${getUnitLabel(item.unit, locale)})`;
        if (item.notes && item.notes.trim()) {
          line += ` (~${copy.shareNoteLabel}: ${item.notes.trim()}~)`;
        }
        text += line + '\n';
      });
    }

    navigator.clipboard.writeText(text).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2500);
    });

    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(whatsappUrl, '_blank');
  };

  const openTransferModal = (item: ShoppingItem) => {
    setTransferringItem(item);
    // default shelf life based on category
    let days = 7;
    if (item.category === 'Et & Tavuk & Balık') days = 3;
    else if (item.category === 'Fırın & Unlu Mamul') days = 4;
    else if (item.category === 'Bakliyat & Temel Gıda' || item.category === 'Konserve & Sos') days = 365;
    else if (item.category === 'Donuk Gıda') days = 180;
    setTransferExpiryDate(getFutureDateString(days));
  };

  const confirmTransfer = () => {
    if (!transferringItem) return;
    sound.playSuccessChime();
    onTransferToPantry(transferringItem, transferExpiryDate);
    setTransferringItem(null);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-24 md:pb-12">
      {/* Header & Quick Stats Bar */}
      <div className="border-b border-[var(--border)] pb-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-baseline gap-3">
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--ink)]">
              {copy.title}
            </h2>
            <span className="font-mono-meta text-xs uppercase tracking-wider text-[var(--ink-faint)] font-bold">
              {copy.toBuyCount(uncheckedItems.length)}
            </span>
          </div>
          <p className="text-xs text-[var(--ink-faint)] mt-1 font-medium">
            {copy.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto font-mono-meta text-xs">
          <button
            onClick={handleShareWhatsApp}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border)] hover:border-[var(--ink)] bg-black/[0.02] dark:bg-white/[0.03] text-[var(--ink)] transition-all uppercase tracking-wider font-bold cursor-pointer shadow-2xs active:scale-95"
            title={copy.shareTooltip}
          >
            {isCopied ? <CheckCheck className="w-4 h-4 text-emerald-500" /> : <Share2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
            <span>{isCopied ? copy.copied : copy.shareWhatsapp}</span>
          </button>

          {checkedItems.length > 0 && (
            <button
              onClick={onClearCompleted}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs text-[var(--ink-faint)] hover:text-[var(--danger)] hover:bg-rose-500/10 border border-[var(--border)] transition-all uppercase tracking-wider font-bold cursor-pointer active:scale-95"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{copy.clear}</span>
            </button>
          )}
        </div>
      </div>

      {/* Add New Shopping Item Form */}
      <form onSubmit={handleAddNew} className="rounded-2xl border border-[var(--border)] bg-black/[0.015] dark:bg-white/[0.02] p-3 sm:p-4 space-y-2.5 shadow-2xs">
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              required
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              placeholder={copy.newItemPlaceholder}
              className="sm:col-span-2 px-3.5 py-2.5 bg-black/[0.03] dark:bg-white/[0.04] text-[var(--ink)] text-sm rounded-xl border border-[var(--border)] focus:border-[var(--ink)] focus:bg-transparent focus:outline-none placeholder:text-[var(--ink-faint)]"
            />
            <input
              type="text"
              value={newItemNotes}
              onChange={(e) => setNewItemNotes(e.target.value)}
              placeholder={copy.notesPlaceholder}
              className="px-3.5 py-2.5 bg-black/[0.02] dark:bg-white/[0.03] text-[var(--ink)] text-xs rounded-xl border border-[var(--border)] focus:border-[var(--ink)] focus:bg-transparent focus:outline-none placeholder:text-[var(--ink-faint)]"
            />
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 text-xs">
            {isAddingCategory ? (
              <div className="flex items-center gap-1 flex-1 min-w-0">
                <input
                  type="text"
                  autoFocus
                  value={customCategoryName}
                  onChange={(e) => setCustomCategoryName(e.target.value)}
                  placeholder={copy.newCategoryPlaceholder}
                  className="flex-1 min-w-0 px-2.5 py-2 bg-transparent text-[var(--ink)] text-xs rounded-xl border border-[var(--border)] focus:outline-none"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomCategory();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={handleAddCustomCategory}
                  className="px-2.5 py-2 bg-[var(--ink)] text-[var(--bg)] text-xs font-bold rounded-xl shrink-0 cursor-pointer"
                >
                  OK
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddingCategory(false)}
                  className="px-2 py-2 text-[var(--ink-faint)] text-xs shrink-0 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            ) : (
              <select
                value={newItemCategory}
                onChange={(e) => {
                  if (e.target.value === '__NEW__') {
                    setIsAddingCategory(true);
                  } else {
                    setNewItemCategory(e.target.value as ProductCategory);
                  }
                }}
                className="flex-1 min-w-0 px-2.5 py-2 bg-[var(--bg)] text-[var(--ink)] text-xs rounded-xl border border-[var(--border)] focus:outline-none cursor-pointer font-medium truncate"
              >
                {categoriesList.map(c => (
                  <option key={c.name} value={c.name}>
                    {c.icon} {getCategoryLabel(c.name, locale)}{c.isCustom ? ` (${copy.customTag})` : ''}
                  </option>
                ))}
                <option value="__NEW__">{copy.newCategoryOption}</option>
              </select>
            )}

            <div className="flex items-center gap-1 shrink-0">
              <input
                type="number"
                min="0.1"
                step="any"
                value={newItemQuantity}
                onChange={(e) => setNewItemQuantity(e.target.value)}
                className="w-11 sm:w-14 px-1 py-2 bg-transparent text-[var(--ink)] text-xs font-semibold text-center rounded-xl border border-[var(--border)] focus:outline-none"
              />
              <select
                value={newItemUnit}
                onChange={(e) => setNewItemUnit(e.target.value)}
                className="px-2 py-2 bg-[var(--bg)] text-[var(--ink)] text-xs rounded-xl border border-[var(--border)] focus:outline-none cursor-pointer font-medium"
              >
                {UNITS.map(u => (
                  <option key={u} value={u}>{getUnitLabel(u, locale)}</option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="px-3.5 sm:px-5 py-2 bg-[var(--ink)] text-[var(--bg)] text-xs font-bold rounded-xl hover:opacity-90 transition-all shrink-0 flex items-center justify-center gap-1 cursor-pointer shadow-xs active:scale-95 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>{copy.add}</span>
            </button>
          </div>
        </div>

        {/* Quick Suggestion Dropdown & Custom Preset Creator */}
        <div className="pt-0.5">
          {isAddingPreset ? (
            <div className="p-3 bg-[var(--bg-subtle)] rounded-xl border border-[var(--border)] text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[var(--ink)]">{copy.newPresetTitle}</span>
                <button
                  type="button"
                  onClick={() => setIsAddingPreset(false)}
                  className="text-[var(--ink-faint)] hover:text-[var(--ink)] p-1 cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                <input
                  type="text"
                  autoFocus
                  value={customPresetName}
                  onChange={(e) => setCustomPresetName(e.target.value)}
                  placeholder={copy.newPresetPlaceholder}
                  className="flex-1 px-3 py-2 bg-transparent text-[var(--ink)] text-xs rounded-xl border border-[var(--border)] focus:outline-none"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomPreset();
                    }
                  }}
                />
                <select
                  value={customPresetCategory}
                  onChange={(e) => setCustomPresetCategory(e.target.value as ProductCategory)}
                  className="px-3 py-2 bg-[var(--bg)] text-[var(--ink)] text-xs rounded-xl border border-[var(--border)] focus:outline-none font-medium"
                >
                  {categoriesList.map(c => (
                    <option key={c.name} value={c.name}>{getCategoryLabel(c.name, locale)}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddCustomPreset}
                  className="px-3.5 py-2 bg-[var(--ink)] text-[var(--bg)] text-xs font-bold rounded-xl cursor-pointer"
                >
                  {copy.save}
                </button>
              </div>
            </div>
          ) : (
            <select
              onChange={(e) => {
                if (e.target.value === '__NEW_PRESET__') {
                  setCustomPresetName(newItemName.trim());
                  setCustomPresetCategory(newItemCategory);
                  setIsAddingPreset(true);
                } else {
                  const preset = presetsList.find(p => p.name === e.target.value);
                  if (preset) {
                    setNewItemName(getPresetName(preset.name, locale));
                    setNewItemCategory(preset.category);
                    setNewItemUnit(preset.unit);
                    sound.playClick();
                  }
                }
              }}
              value=""
              className="w-full px-3 py-2 bg-black/[0.02] dark:bg-white/[0.03] text-[var(--ink)] text-xs rounded-xl border border-[var(--border)] focus:outline-none cursor-pointer font-medium truncate"
            >
              <option value="" disabled>{copy.quickPresetsPlaceholder}</option>
              {presetsList.map((preset) => (
                <option key={preset.name} value={preset.name}>
                  {preset.emoji} {getPresetName(preset.name, locale)}{preset.isCustom ? ` (${copy.customTag})` : ''} - {getCategoryLabel(preset.category, locale)}
                </option>
              ))}
              <option value="__NEW_PRESET__">{copy.addNewPresetOption}</option>
            </select>
          )}
        </div>
      </form>

      {/* Unchecked Items List */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between font-mono-meta text-xs text-[var(--ink-faint)] uppercase tracking-wider px-1 font-bold">
          <span>{copy.itemsToBuyHeading(uncheckedItems.length)}</span>
          {uncheckedItems.length === 0 && <span className="text-[var(--accent)]">{copy.allDone}</span>}
        </div>

        {uncheckedItems.length === 0 ? (
          <div className="p-8 text-center rounded-2xl border border-[var(--border)] bg-black/[0.015] dark:bg-white/[0.02]">
            <ShoppingCart className="w-8 h-8 mx-auto text-[var(--ink-faint)] mb-2" />
            <p className="text-xs text-[var(--ink-faint)] font-mono-meta">
              {copy.emptyState}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] overflow-hidden bg-black/[0.015] dark:bg-white/[0.02] shadow-2xs">
            {uncheckedItems.map(item => (
              <div
                key={item.id}
                id={`shop-item-${item.id}`}
                className="group flex items-center justify-between p-3.5 sm:p-4 bg-transparent hover:bg-[var(--border)]/10 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    onClick={() => onToggleItem(item.id)}
                    className="w-8 h-8 -ml-1 shrink-0 flex items-center justify-center active:scale-90 transition-transform cursor-pointer"
                    title={copy.markPurchasedTitle}
                  >
                    <div className="w-5 h-5 border-2 border-[var(--border-strong)] rounded-lg flex items-center justify-center bg-[var(--bg)]">
                      {item.isChecked && <Check className="w-3.5 h-3.5 text-[var(--accent)]" />}
                    </div>
                  </button>

                  <div className="min-w-0 flex-1 pr-1">
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <span className="font-bold text-sm sm:text-base text-[var(--ink)] leading-snug break-words">
                        {item.name}
                      </span>
                      <span className="font-semibold text-xs sm:text-sm text-[var(--ink-faint)] font-mono-meta whitespace-nowrap">
                        ({item.quantity} {getUnitLabel(item.unit, locale)})
                      </span>
                      {item.sourcePantryItemId && (
                        <span className="text-[10px] font-mono-meta uppercase px-1.5 py-0.5 rounded border border-[var(--border)] text-[var(--ink-faint)] font-semibold shrink-0">
                          {copy.autoBadge}
                        </span>
                      )}
                      {item.priority === 'urgent' && (
                        <span className="text-[10px] font-mono-meta uppercase px-2 py-0.5 rounded-full bg-[var(--danger)] text-white font-bold shrink-0">
                          {copy.urgentBadge}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap mt-0.5">
                      <p className="text-xs font-mono-meta text-[var(--ink-faint)] font-medium">
                        {getCategoryLabel(item.category, locale)}
                      </p>
                      {item.notes && (
                        <span className="text-[11px] font-medium text-amber-800 dark:text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20 break-words">
                          📝 {item.notes}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 font-mono-meta text-xs shrink-0 ml-2">
                  <button
                    onClick={() => openTransferModal(item)}
                    className="flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] border border-[var(--border)] hover:border-[var(--ink)] text-[var(--ink)] uppercase tracking-wider transition-all active:scale-95 rounded-xl font-bold cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 shadow-2xs"
                    title={copy.transferTooltip}
                  >
                    <Refrigerator className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="hidden xs:inline">{copy.addToPantry}</span>
                    <span className="xs:hidden">{copy.addShort}</span>
                  </button>

                  <button
                    onClick={() => onDeleteItem(item.id)}
                    className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center text-[var(--ink-faint)] hover:text-[var(--danger)] hover:bg-rose-500/10 rounded-xl transition-all active:scale-90 cursor-pointer"
                    title={copy.deleteTitle}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Checked Items List */}
      {checkedItems.length > 0 && (
        <div className="space-y-2.5 pt-4 border-t border-[var(--border)]">
          <h3 className="font-mono-meta text-xs uppercase tracking-wider text-[var(--ink-faint)] px-1 font-bold">
            {copy.purchasedHeading(checkedItems.length)}
          </h3>

          <div className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] overflow-hidden bg-black/[0.015] dark:bg-white/[0.02] opacity-70">
            {checkedItems.map(item => (
              <div
                key={item.id}
                className="flex items-center justify-between p-3.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    onClick={() => onToggleItem(item.id)}
                    className="w-8 h-8 -ml-1 shrink-0 flex items-center justify-center active:scale-90 transition-transform cursor-pointer"
                    title={copy.unmarkTitle}
                  >
                    <div className="w-5 h-5 bg-[var(--ink)] text-[var(--bg)] rounded-lg flex items-center justify-center">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                  </button>
                  <div className="min-w-0 flex-1 pr-1">
                    <span className="text-xs sm:text-sm line-through text-[var(--ink-faint)] font-mono-meta break-words leading-snug block">
                      {item.name} ({item.quantity} {getUnitLabel(item.unit, locale)})
                    </span>
                    {item.notes && (
                      <span className="text-[11px] text-[var(--ink-faint)] italic block mt-0.5 break-words">
                        📝 {item.notes}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 font-mono-meta text-xs shrink-0 ml-2">
                  <button
                    onClick={() => openTransferModal(item)}
                    className="px-3 py-1.5 min-h-[34px] text-xs text-[var(--ink)] hover:underline uppercase transition-all active:scale-95 font-semibold cursor-pointer"
                  >
                    {copy.moveToPantry}
                  </button>
                  <button
                    onClick={() => onDeleteItem(item.id)}
                    className="p-2 min-w-[34px] min-h-[34px] flex items-center justify-center text-[var(--ink-faint)] hover:text-[var(--danger)] active:scale-90 rounded-xl cursor-pointer"
                    title={copy.deleteTitle}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Transfer to Pantry Expiry Date Prompt Modal */}
      {transferringItem && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-sm bg-[var(--bg)] border-t sm:border border-[var(--border)] rounded-t-[28px] sm:rounded-2xl p-5 sm:p-6 space-y-4 shadow-xl pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            {/* iOS Pull indicator for Mobile */}
            <div className="sm:hidden w-full flex justify-center pb-2 shrink-0">
              <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>

            <div>
              <h3 className="font-bold text-[var(--ink)] text-base">
                {copy.transferModalTitle(transferringItem.name)}
              </h3>
              <p className="text-xs font-mono-meta text-[var(--ink-faint)] mt-1">
                {copy.transferModalSubtitle}
              </p>
            </div>

            <div>
              <label className="block text-xs font-mono-meta uppercase tracking-wider text-[var(--ink-faint)] mb-1.5 font-semibold">
                {copy.expiryDateLabel}
              </label>
              <input
                type="date"
                required
                value={transferExpiryDate}
                onChange={(e) => setTransferExpiryDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-black/[0.03] dark:bg-white/[0.04] text-[var(--ink)] text-base sm:text-xs rounded-xl border border-[var(--border)] focus:outline-none focus:border-[var(--ink)] font-mono-meta font-bold"
              />
            </div>

            <div className="flex items-center gap-2 pt-2 font-mono-meta text-xs">
              <button
                type="button"
                onClick={() => setTransferringItem(null)}
                className="flex-1 py-3 sm:py-2.5 rounded-xl border border-[var(--border)] text-[var(--ink-faint)] hover:text-[var(--ink)] uppercase font-semibold cursor-pointer active:scale-95 transition-all text-center"
              >
                {copy.cancel}
              </button>
              <button
                type="button"
                onClick={confirmTransfer}
                className="flex-1 py-3 sm:py-2.5 rounded-xl bg-[var(--ink)] text-[var(--bg)] font-bold uppercase hover:opacity-90 cursor-pointer shadow-xs active:scale-95 transition-all text-center"
              >
                {copy.save}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
