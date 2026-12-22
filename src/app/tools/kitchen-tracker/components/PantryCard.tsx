import React from 'react';
import { 
  Plus, 
  Minus, 
  Check, 
  Trash2, 
  Edit3, 
  ShoppingCart, 
  Clock,
  PackageOpen
} from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import { PantryItem } from '../types';
import { formatTurkishDate, getItemExpiryInfo } from '../utils/dateUtils';
import { getCategoryLabel, getLocationLabel, getUnitLabel } from '../utils/kitchenI18n';

interface PantryCardProps {
  item: PantryItem;
  onUpdateQuantity: (id: string, delta: number) => void;
  onConsume: (item: PantryItem) => void;
  onDiscard: (item: PantryItem) => void;
  onEdit: (item: PantryItem) => void;
  onAddToShoppingList: (item: PantryItem) => void;
  onToggleOpened?: (item: PantryItem) => void;
  onPreviewImage?: (item: PantryItem) => void;
}

const CARD_TEXT = {
  en: {
    zoomPhoto: 'Click to zoom photo',
    edit: 'Edit',
    packageExpiry: 'Package Expiry:',
    openedPrefix: 'Opened:',
    openedOverdue: (d: number) => `${d}d overdue!`,
    openedLastDay: 'Last day!',
    openedDaysLeft: (d: number) => `${d}d left`,
    openedNoShelfLife: 'Opened',
    markOpenedTitle: 'Mark package as opened',
    markOpenedLabel: 'Mark Opened (Start Timer)',
    decreaseQty: 'Decrease by 1',
    increaseQty: 'Increase by 1',
    addToShopping: 'Add to Shopping List',
    markConsumed: 'Mark as consumed',
    done: 'Done',
    delete: 'Delete',
  },
  tr: {
    zoomPhoto: 'Fotoğrafı büyütmek için tıkla',
    edit: 'Düzenle',
    packageExpiry: 'Paket SKT:',
    openedPrefix: 'Açılış:',
    openedOverdue: (d: number) => `${d}g geçti!`,
    openedLastDay: 'Bugün son!',
    openedDaysLeft: (d: number) => `${d}g kaldı`,
    openedNoShelfLife: 'Açık paket',
    markOpenedTitle: 'Paketi açıldı olarak işaretle',
    markOpenedLabel: 'Paketi Açtım (Süreyi Başlat)',
    decreaseQty: '1 Azalt',
    increaseQty: '1 Arttır',
    addToShopping: 'Alışveriş Listesine Ekle',
    markConsumed: 'Tüketildi olarak işaretle',
    done: 'Bitti',
    delete: 'Sil',
  },
  de: {
    zoomPhoto: 'Zum Vergrößern klicken',
    edit: 'Bearbeiten',
    packageExpiry: 'MHD:',
    openedPrefix: 'Geöffnet:',
    openedOverdue: (d: number) => `${d}T überfällig!`,
    openedLastDay: 'Heute letzter Tag!',
    openedDaysLeft: (d: number) => `Noch ${d}T`,
    openedNoShelfLife: 'Geöffnet',
    markOpenedTitle: 'Als geöffnet markieren',
    markOpenedLabel: 'Geöffnet (Frist starten)',
    decreaseQty: 'Um 1 verringern',
    increaseQty: 'Um 1 erhöhen',
    addToShopping: 'Zur Einkaufsliste hinzufügen',
    markConsumed: 'Als verbraucht markieren',
    done: 'Fertig',
    delete: 'Löschen',
  },
} as const;

export const PantryCard: React.FC<PantryCardProps> = ({
  item,
  onUpdateQuantity,
  onConsume,
  onDiscard,
  onEdit,
  onAddToShoppingList,
  onToggleOpened,
  onPreviewImage,
}) => {
  const { locale } = useLanguage();
  const copy = CARD_TEXT[locale];
  const expiryInfo = getItemExpiryInfo(item, locale);

  return (
    <div
      id={`pantry-card-${item.id}`}
      className="group relative rounded-2xl border border-[var(--border)] hover:border-[var(--ink)] bg-black/[0.015] dark:bg-white/[0.02] p-4 sm:p-5 flex flex-col justify-between transition-all gap-4 shadow-2xs hover:shadow-xs"
    >
      {/* Top Header Row */}
      <div>
        <div className="flex justify-between items-start gap-2.5 mb-2">
          {item.imageUrl && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPreviewImage?.(item);
              }}
              className="relative group/img w-12 h-12 rounded-xl overflow-hidden bg-black/5 dark:bg-white/5 border border-[var(--border)] hover:border-emerald-500/60 shrink-0 shadow-2xs cursor-zoom-in transition-transform active:scale-95"
              title={copy.zoomPhoto}
            >
              <img 
                src={item.imageUrl} 
                alt={item.name} 
                className="w-full h-full object-cover group-hover/img:scale-110 transition-transform duration-300"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-black/30 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] font-bold">
                🔍
              </div>
            </button>
          )}

          <div className="flex-1 min-w-0">
            <p className="font-mono-meta text-[11px] uppercase tracking-wider text-[var(--ink-faint)] font-bold truncate">
              {getCategoryLabel(item.category, locale)}
            </p>
            <h2 className="font-bold text-base sm:text-lg text-[var(--ink)] mt-0.5 line-clamp-1">
              {item.name}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className={`text-[11px] font-mono-meta font-bold px-2.5 py-1 rounded-lg uppercase tracking-wider ${expiryInfo.tagClassName}`}>
              {expiryInfo.tagLabel}
            </span>
            <button
              type="button"
              onClick={() => onEdit(item)}
              className="text-[var(--ink-faint)] hover:text-[var(--ink)] p-2 -mr-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-all active:scale-90 cursor-pointer"
              title={copy.edit}
              aria-label={copy.edit}
            >
              <Edit3 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Location & Brand details */}
        <p className="text-xs font-medium text-[var(--ink-faint)]">
          {getLocationLabel(item.storageLocation, locale)} {item.brand ? `• ${item.brand}` : ''}
        </p>

        {/* Expiry Date string & Opened Status Tracking */}
        <div className="mt-3 pt-2.5 border-t border-[var(--border)]/70 text-xs font-mono-meta space-y-2">
          <div className="flex items-center justify-between text-[var(--ink-faint)]">
            <span className="font-semibold">{copy.packageExpiry}</span>
            <span className="text-[var(--ink)] font-bold">{formatTurkishDate(item.expiryDate, locale)}</span>
          </div>

          {item.openedDate ? (
            <div className={`p-2.5 rounded-xl text-xs flex items-center justify-between font-mono-meta ${
              expiryInfo.openedDaysRemaining !== null && expiryInfo.openedDaysRemaining <= 2
                ? 'bg-rose-500/10 border border-rose-500/30 text-rose-800 dark:text-rose-300'
                : 'bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300'
            }`}>
              <span className="flex items-center gap-1.5 font-semibold">
                <Clock className="w-4 h-4 shrink-0" />
                <span>{copy.openedPrefix} {formatTurkishDate(item.openedDate, locale)}</span>
              </span>
              <span className="font-bold">
                {item.openedShelfLifeDays 
                  ? (expiryInfo.openedDaysRemaining !== null && expiryInfo.openedDaysRemaining < 0 
                      ? copy.openedOverdue(Math.abs(expiryInfo.openedDaysRemaining))
                      : (expiryInfo.openedDaysRemaining === 0
                          ? copy.openedLastDay
                          : copy.openedDaysLeft(expiryInfo.openedDaysRemaining ?? 0)))
                  : copy.openedNoShelfLife}
              </span>
            </div>
          ) : (
            onToggleOpened && (
              <button
                type="button"
                onClick={() => onToggleOpened(item)}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-[var(--ink-faint)] hover:text-[var(--ink)] border border-dashed border-[var(--border)] hover:border-[var(--ink)] rounded-xl transition-all active:scale-98 cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                title={copy.markOpenedTitle}
              >
                <PackageOpen className="w-4 h-4 text-[var(--accent)]" />
                <span>{copy.markOpenedLabel}</span>
              </button>
            )
          )}
        </div>

        {item.notes && (
          <p className="mt-2 text-xs text-[var(--ink-faint)] italic line-clamp-1 border-l-2 border-[var(--accent)] pl-2">
            {item.notes}
          </p>
        )}
      </div>

      {/* Card Actions Footer with dashed top border */}
      <div className="mt-auto flex justify-between items-center pt-3 border-t border-[var(--border)]/70">
        {/* Quantity Stepper */}
        <div className="flex items-center gap-1 bg-black/5 dark:bg-white/5 p-0.5 rounded-xl border border-[var(--border)]">
          <button
            type="button"
            onClick={() => onUpdateQuantity(item.id, -1)}
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white dark:hover:bg-slate-800 text-[var(--ink)] transition-all active:scale-90 text-xs cursor-pointer shadow-2xs"
            title={copy.decreaseQty}
            aria-label={copy.decreaseQty}
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono-meta text-xs sm:text-sm font-bold text-[var(--ink)] px-1.5 min-w-[36px] text-center">
            {item.quantity} {getUnitLabel(item.unit, locale)}
          </span>
          <button
            type="button"
            onClick={() => onUpdateQuantity(item.id, 1)}
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white dark:hover:bg-slate-800 text-[var(--ink)] transition-all active:scale-90 text-xs cursor-pointer shadow-2xs"
            title={copy.increaseQty}
            aria-label={copy.increaseQty}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onAddToShoppingList(item)}
            className="p-2 border border-[var(--border)] hover:border-[var(--ink)] rounded-xl text-[var(--ink)] transition-all active:scale-90 flex items-center justify-center min-w-[36px] min-h-[36px] cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 shadow-2xs"
            title={copy.addToShopping}
            aria-label={copy.addToShopping}
          >
            <ShoppingCart className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onConsume(item)}
            className="px-3.5 py-1.5 text-xs font-bold bg-transparent text-[var(--ink)] border border-[var(--border)] hover:border-[var(--ink)] rounded-xl transition-all active:scale-95 flex items-center gap-1.5 min-h-[36px] cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 shadow-2xs"
            title={copy.markConsumed}
          >
            <Check className="w-4 h-4 text-[var(--accent)] stroke-[2.5]" />
            <span>{copy.done}</span>
          </button>

          <button
            type="button"
            onClick={() => onDiscard(item)}
            className="p-2 text-[var(--ink-faint)] hover:text-[var(--danger)] hover:border-[var(--danger)] border border-transparent rounded-xl transition-all active:scale-90 flex items-center justify-center min-w-[36px] min-h-[36px] cursor-pointer hover:bg-rose-500/10"
            title={copy.delete}
            aria-label={copy.delete}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

