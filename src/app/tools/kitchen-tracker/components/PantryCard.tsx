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
      className="group relative flex flex-col justify-between gap-3 overflow-hidden rounded-lg border border-line bg-bg p-4 transition-colors hover:border-muted"
    >
      {/* Top Header & Content */}
      <div className="min-w-0">
        {/* Category + Status Badge + Edit */}
        <div className="flex items-center justify-between gap-2">
          <p className="min-w-0 truncate text-[11px] font-medium uppercase tracking-wider text-muted">
            {getCategoryLabel(item.category, locale)}
          </p>

          <div className="flex shrink-0 items-center gap-1">
            <span
              className={`whitespace-nowrap rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${expiryInfo.tagClassName}`}
            >
              {expiryInfo.tagLabel}
            </span>
            <button
              type="button"
              onClick={() => onEdit(item)}
              className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-transparent text-muted transition-colors hover:border-line hover:text-fg"
              title={copy.edit}
              aria-label={copy.edit}
            >
              <Edit3 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Title + Optional Thumbnail + Location/Brand */}
        <div className="mt-2 flex items-start gap-3">
          {item.imageUrl && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPreviewImage?.(item);
              }}
              className="group/img relative h-11 w-11 shrink-0 cursor-zoom-in overflow-hidden rounded-md border border-line bg-line/20 transition-colors hover:border-muted"
              title={copy.zoomPhoto}
              aria-label={copy.zoomPhoto}
            >
              <img
                src={item.imageUrl}
                alt={item.name}
                className="h-full w-full object-cover transition-transform duration-200 group-hover/img:scale-105"
                referrerPolicy="no-referrer"
              />
            </button>
          )}

          <div className="min-w-0 flex-1">
            <h2 className="break-words text-base font-semibold leading-snug text-fg">
              {item.name}
            </h2>
            <p className="mt-0.5 truncate text-xs text-muted">
              {getLocationLabel(item.storageLocation, locale)}
              {item.brand ? ` · ${item.brand}` : ''}
            </p>
          </div>
        </div>

        {/* Expiry Date & Opened Status */}
        <div className="mt-3 space-y-2 border-t border-line pt-2.5 text-xs">
          <div className="flex items-center justify-between gap-2 text-muted">
            <span className="truncate">{copy.packageExpiry}</span>
            <span className="shrink-0 font-medium tabular-nums text-fg">
              {formatTurkishDate(item.expiryDate, locale)}
            </span>
          </div>

          {item.openedDate ? (
            <div
              className={`flex flex-wrap items-center justify-between gap-1.5 rounded-md border px-2.5 py-1.5 text-xs ${
                expiryInfo.openedDaysRemaining !== null && expiryInfo.openedDaysRemaining <= 2
                  ? 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
              }`}
            >
              <span className="flex items-center gap-1.5 font-medium">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {copy.openedPrefix} {formatTurkishDate(item.openedDate, locale)}
                </span>
              </span>
              <span className="font-semibold tabular-nums">
                {item.openedShelfLifeDays
                  ? expiryInfo.openedDaysRemaining !== null && expiryInfo.openedDaysRemaining < 0
                    ? copy.openedOverdue(Math.abs(expiryInfo.openedDaysRemaining))
                    : expiryInfo.openedDaysRemaining === 0
                      ? copy.openedLastDay
                      : copy.openedDaysLeft(expiryInfo.openedDaysRemaining ?? 0)
                  : copy.openedNoShelfLife}
              </span>
            </div>
          ) : (
            onToggleOpened && (
              <button
                type="button"
                onClick={() => onToggleOpened(item)}
                className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border border-dashed border-line px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:border-muted hover:text-fg"
                title={copy.markOpenedTitle}
              >
                <PackageOpen className="h-3.5 w-3.5 shrink-0 text-accent" />
                <span className="truncate">{copy.markOpenedLabel}</span>
              </button>
            )
          )}
        </div>

        {item.notes && (
          <p className="mt-2.5 line-clamp-2 border-l-2 border-accent pl-2 text-xs text-muted">
            {item.notes}
          </p>
        )}
      </div>

      {/* Card Actions Footer */}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        {/* Quantity Stepper */}
        <div className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-line bg-bg p-0.5">
          <button
            type="button"
            onClick={() => onUpdateQuantity(item.id, -1)}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded text-muted transition-colors hover:bg-line/40 hover:text-fg"
            title={copy.decreaseQty}
            aria-label={copy.decreaseQty}
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[44px] whitespace-nowrap px-1.5 text-center text-xs font-medium tabular-nums text-fg">
            {item.quantity} {getUnitLabel(item.unit, locale)}
          </span>
          <button
            type="button"
            onClick={() => onUpdateQuantity(item.id, 1)}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded text-muted transition-colors hover:bg-line/40 hover:text-fg"
            title={copy.increaseQty}
            aria-label={copy.increaseQty}
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => onAddToShoppingList(item)}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-line text-muted transition-colors hover:border-muted hover:text-fg"
            title={copy.addToShopping}
            aria-label={copy.addToShopping}
          >
            <ShoppingCart className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onConsume(item)}
            className="inline-flex h-8 min-w-[74px] cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-md border border-line px-2.5 text-xs font-medium text-fg transition-colors hover:border-muted hover:bg-line/30"
            title={copy.markConsumed}
          >
            <Check className="h-3.5 w-3.5 text-accent" />
            <span>{copy.done}</span>
          </button>

          <button
            type="button"
            onClick={() => onDiscard(item)}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-transparent text-muted transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
            title={copy.delete}
            aria-label={copy.delete}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

