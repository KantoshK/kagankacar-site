import type { Locale } from '@/lib/i18n';
import type { ExpiryUrgency } from '../types';
import { getKitchenLocale, getDateLocaleTag } from './kitchenI18n';

/**
 * Adds days to a YYYY-MM-DD date string.
 */
export function addDaysToDateString(dateStr: string, days: number): string {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  d.setDate(d.getDate() + days);
  return toDateString(d);
}

/**
 * Calculates opened expiry date (openedDate + openedShelfLifeDays), capped at original SKT if provided.
 */
export function getOpenedExpiryDate(openedDateStr?: string, openedShelfLifeDays?: number, originalSKTStr?: string): string | null {
  if (!openedDateStr || !openedShelfLifeDays || openedShelfLifeDays <= 0) {
    return null;
  }
  const calcOpenedDate = addDaysToDateString(openedDateStr, openedShelfLifeDays);
  if (originalSKTStr) {
    const calcOpenedDays = getDaysRemaining(calcOpenedDate);
    const origDays = getDaysRemaining(originalSKTStr);
    if (calcOpenedDays > origDays) {
      // Opening an item can NEVER extend its life beyond its original package SKT
      return originalSKTStr;
    }
  }
  return calcOpenedDate;
}

/**
 * Calculates days remaining until the given expiry date.
 * Returns negative numbers if expired.
 */
export function getDaysRemaining(expiryDateStr: string): number {
  if (!expiryDateStr) return 999;
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [year, month, day] = expiryDateStr.split('-').map(Number);
  const expiry = new Date(year, month - 1, day);
  expiry.setHours(0, 0, 0, 0);

  const diffTime = expiry.getTime() - today.getTime();
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
}

export interface ItemExpiryDetails {
  effectiveExpiryDate: string;
  daysRemaining: number;
  originalDaysRemaining: number;
  openedExpiryDate: string | null;
  openedDaysRemaining: number | null;
  isOpened: boolean;
  isOpenedExpiryBinding: boolean;
  urgency: ExpiryUrgency;
  statusText: string;
  tagLabel: string;
  tagClassName: string;
  openedDetailText?: string;
}

/**
 * Primary calculation for effective item expiry considering both original SKT and opened date + shelf life.
 */
export function getItemExpiryInfo(
  item: {
    expiryDate: string;
    openedDate?: string;
    openedShelfLifeDays?: number;
  },
  locale?: Locale
): ItemExpiryDetails {
  const activeLocale = locale ?? getKitchenLocale();
  const originalDays = getDaysRemaining(item.expiryDate);
  const openedExpDate = getOpenedExpiryDate(item.openedDate, item.openedShelfLifeDays);
  const isOpened = Boolean(item.openedDate);

  let openedDays: number | null = null;
  let isOpenedExpiryBinding = false;
  let effectiveExpiryDate = item.expiryDate;
  let effectiveDays = originalDays;

  if (openedExpDate) {
    openedDays = getDaysRemaining(openedExpDate);
    // If opened expiry is sooner than the original package expiry, it becomes binding!
    if (openedDays < originalDays) {
      isOpenedExpiryBinding = true;
      effectiveExpiryDate = openedExpDate;
      effectiveDays = openedDays;
    }
  }

  // Calculate Urgency based on effectiveDays
  let urgency: ExpiryUrgency = 'fresh';
  if (effectiveDays < 0) {
    urgency = 'expired';
  } else if (effectiveDays <= 2) {
    urgency = 'urgent';
  } else if (effectiveDays <= 7) {
    urgency = 'warning';
  } else {
    urgency = 'fresh';
  }

  // Generate Tag & Label
  let tagLabel = '';
  let tagClassName = '';
  let statusText = '';
  let openedDetailText: string | undefined = undefined;

  if (isOpened && item.openedDate) {
    const openedDaysAgo = Math.abs(getDaysRemaining(item.openedDate));
    const openedAgoText =
      activeLocale === 'tr'
        ? openedDaysAgo === 0
          ? 'Bugün'
          : `${openedDaysAgo} gün önce`
        : activeLocale === 'de'
          ? openedDaysAgo === 0
            ? 'Heute'
            : openedDaysAgo === 1
              ? 'vor 1 Tag'
              : `vor ${openedDaysAgo} Tagen`
          : openedDaysAgo === 0
            ? 'Today'
            : openedDaysAgo === 1
              ? '1 day ago'
              : `${openedDaysAgo} days ago`;

    if (item.openedShelfLifeDays) {
      const rawOpenedExp = addDaysToDateString(item.openedDate, item.openedShelfLifeDays);
      const rawOpenedDays = getDaysRemaining(rawOpenedExp);
      const formattedOrigDate = formatTurkishDate(item.expiryDate, activeLocale);
      if (rawOpenedDays > originalDays) {
        openedDetailText =
          activeLocale === 'tr'
            ? `Açıldı: ${openedAgoText} (Ana SKT daha yakın olduğu için ${formattedOrigDate} geçerlidir)`
            : activeLocale === 'de'
              ? `Geöffnet: ${openedAgoText} (Originales MHD ${formattedOrigDate} ist früher)`
              : `Opened: ${openedAgoText} (Original expiry ${formattedOrigDate} is sooner)`;
      } else {
        openedDetailText =
          activeLocale === 'tr'
            ? `Açıldı: ${openedAgoText} (${item.openedShelfLifeDays} gün ömür)`
            : activeLocale === 'de'
              ? `Geöffnet: ${openedAgoText} (${item.openedShelfLifeDays} Tage haltbar)`
              : `Opened: ${openedAgoText} (${item.openedShelfLifeDays}-day shelf life)`;
      }
    } else {
      openedDetailText =
        activeLocale === 'tr'
          ? `Açıldı: ${openedAgoText}`
          : activeLocale === 'de'
            ? `Geöffnet: ${openedAgoText}`
            : `Opened: ${openedAgoText}`;
    }
  }

  if (isOpenedExpiryBinding) {
    if (effectiveDays < 0) {
      const passed = Math.abs(effectiveDays);
      tagLabel =
        activeLocale === 'tr'
          ? 'AÇILIŞ SÜRESİ GEÇTİ'
          : activeLocale === 'de'
            ? 'GEÖFFNET ABGELAUFEN'
            : 'OPENED EXPIRED';
      tagClassName = 'bg-[var(--danger)] text-white font-mono-meta font-bold';
      statusText =
        activeLocale === 'tr'
          ? `Açılış ömrü ${passed} gün önce doldu!`
          : activeLocale === 'de'
            ? passed === 1
              ? 'Nach Öffnen seit 1 Tag abgelaufen!'
              : `Nach Öffnen seit ${passed} Tagen abgelaufen!`
            : passed === 1
              ? 'Opened shelf life expired 1 day ago!'
              : `Opened shelf life expired ${passed} days ago!`;
    } else if (effectiveDays === 0) {
      tagLabel =
        activeLocale === 'tr'
          ? 'AÇILIŞ: BUGÜN SON GÜN'
          : activeLocale === 'de'
            ? 'GEÖFFNET: HEUTE LETZTER TAG'
            : 'OPENED: LAST DAY';
      tagClassName = 'bg-[var(--danger)] text-white font-mono-meta font-bold animate-pulse';
      statusText =
        activeLocale === 'tr'
          ? 'Açıldıktan sonraki son gün!'
          : activeLocale === 'de'
            ? 'Letzter Tag nach dem Öffnen!'
            : 'Last day after opening!';
    } else if (effectiveDays === 1) {
      tagLabel =
        activeLocale === 'tr'
          ? 'AÇILIŞ: YARIN BİTİYOR'
          : activeLocale === 'de'
            ? 'GEÖFFNET: MORGEN'
            : 'OPENED: TOMORROW';
      tagClassName = 'bg-[var(--warning)] text-white font-mono-meta font-bold';
      statusText =
        activeLocale === 'tr'
          ? 'Açıldıktan sonra 1 gün kaldı'
          : activeLocale === 'de'
            ? 'Noch 1 Tag nach dem Öffnen'
            : '1 day left after opening';
    } else if (effectiveDays <= 2) {
      tagLabel =
        activeLocale === 'tr'
          ? `AÇILIŞ: ${effectiveDays} GÜN`
          : activeLocale === 'de'
            ? `GEÖFFNET: ${effectiveDays} TAGE`
            : `OPENED: ${effectiveDays} DAYS`;
      tagClassName = 'bg-[var(--danger)] text-white font-mono-meta font-bold';
      statusText =
        activeLocale === 'tr'
          ? `Açıldıktan sonra ${effectiveDays} gün kaldı`
          : activeLocale === 'de'
            ? `Noch ${effectiveDays} Tage nach dem Öffnen`
            : `${effectiveDays} days left after opening`;
    } else if (effectiveDays <= 7) {
      tagLabel =
        activeLocale === 'tr'
          ? `AÇILIŞ: ${effectiveDays} GÜN`
          : activeLocale === 'de'
            ? `GEÖFFNET: ${effectiveDays} TAGE`
            : `OPENED: ${effectiveDays} DAYS`;
      tagClassName = 'bg-[var(--warning)] text-white font-mono-meta font-bold';
      statusText =
        activeLocale === 'tr'
          ? `Açıldıktan sonra ${effectiveDays} gün kaldı`
          : activeLocale === 'de'
            ? `Noch ${effectiveDays} Tage nach dem Öffnen`
            : `${effectiveDays} days left after opening`;
    } else {
      tagLabel =
        activeLocale === 'tr'
          ? `AÇILIŞ: ${effectiveDays} GÜN`
          : activeLocale === 'de'
            ? `GEÖFFNET: ${effectiveDays} TAGE`
            : `OPENED: ${effectiveDays} DAYS`;
      tagClassName = 'border border-[var(--border)] text-[var(--ink)] font-mono-meta font-medium';
      statusText =
        activeLocale === 'tr'
          ? `Açıldıktan sonra ${effectiveDays} gün kaldı`
          : activeLocale === 'de'
            ? `Noch ${effectiveDays} Tage nach dem Öffnen`
            : `${effectiveDays} days left after opening`;
    }
  } else {
    // Normal package expiry
    if (effectiveDays < 0) {
      const passed = Math.abs(effectiveDays);
      tagLabel =
        activeLocale === 'tr'
          ? 'TARİHİ GEÇTİ'
          : activeLocale === 'de'
            ? 'ABGELAUFEN'
            : 'EXPIRED';
      tagClassName = 'bg-[var(--danger)] text-white font-mono-meta font-bold';
      statusText =
        activeLocale === 'tr'
          ? passed === 1
            ? '1 gün geçti!'
            : `${passed} gün geçti!`
          : activeLocale === 'de'
            ? passed === 1
              ? 'Vor 1 Tag abgelaufen!'
              : `Vor ${passed} Tagen abgelaufen!`
            : passed === 1
              ? 'Expired 1 day ago!'
              : `Expired ${passed} days ago!`;
    } else if (effectiveDays === 0) {
      tagLabel =
        activeLocale === 'tr'
          ? 'BUGÜN'
          : activeLocale === 'de'
            ? 'HEUTE'
            : 'TODAY';
      tagClassName = 'bg-[var(--danger)] text-white font-mono-meta font-bold animate-pulse';
      statusText =
        activeLocale === 'tr'
          ? 'Bugün son gün!'
          : activeLocale === 'de'
            ? 'Läuft heute ab!'
            : 'Expires today!';
    } else if (effectiveDays === 1) {
      tagLabel =
        activeLocale === 'tr'
          ? 'YARIN'
          : activeLocale === 'de'
            ? 'MORGEN'
            : 'TOMORROW';
      tagClassName = 'bg-[var(--warning)] text-white font-mono-meta font-bold';
      statusText =
        activeLocale === 'tr'
          ? 'Yarın son gün (1 gün)'
          : activeLocale === 'de'
            ? 'Läuft morgen ab (1 Tag)'
            : 'Expires tomorrow (1 day)';
    } else if (effectiveDays <= 2) {
      tagLabel =
        activeLocale === 'tr'
          ? `${effectiveDays} GÜN`
          : activeLocale === 'de'
            ? `${effectiveDays} TAGE`
            : `${effectiveDays} DAYS`;
      tagClassName = 'bg-[var(--danger)] text-white font-mono-meta font-bold';
      statusText =
        activeLocale === 'tr'
          ? `${effectiveDays} gün kaldı`
          : activeLocale === 'de'
            ? `Noch ${effectiveDays} Tage`
            : `${effectiveDays} days left`;
    } else if (effectiveDays <= 7) {
      tagLabel =
        activeLocale === 'tr'
          ? `${effectiveDays} GÜN`
          : activeLocale === 'de'
            ? `${effectiveDays} TAGE`
            : `${effectiveDays} DAYS`;
      tagClassName = 'bg-[var(--warning)] text-white font-mono-meta font-bold';
      statusText =
        activeLocale === 'tr'
          ? `${effectiveDays} gün kaldı`
          : activeLocale === 'de'
            ? `Noch ${effectiveDays} Tage`
            : `${effectiveDays} days left`;
    } else {
      tagLabel =
        activeLocale === 'tr'
          ? `${effectiveDays} GÜN`
          : activeLocale === 'de'
            ? `${effectiveDays} TAGE`
            : `${effectiveDays} DAYS`;
      tagClassName = 'border border-[var(--border)] text-[var(--ink)] font-mono-meta font-medium';
      statusText =
        activeLocale === 'tr'
          ? `${effectiveDays} gün kaldı`
          : activeLocale === 'de'
            ? `Noch ${effectiveDays} Tage`
            : `${effectiveDays} days left`;
    }
  }

  return {
    effectiveExpiryDate,
    daysRemaining: effectiveDays,
    originalDaysRemaining: originalDays,
    openedExpiryDate: openedExpDate,
    openedDaysRemaining: openedDays,
    isOpened,
    isOpenedExpiryBinding,
    urgency,
    statusText,
    tagLabel,
    tagClassName,
    openedDetailText,
  };
}

/**
 * Determines urgency classification
 */
export function getExpiryUrgency(expiryDateStr: string): ExpiryUrgency {
  const days = getDaysRemaining(expiryDateStr);
  if (days < 0) return 'expired';
  if (days <= 2) return 'urgent';
  if (days <= 7) return 'warning';
  return 'fresh';
}

/**
 * Formats countdown in the active locale
 */
export function formatRemainingDaysText(
  expiryDateStr: string,
  locale?: Locale
): {
  text: string;
  badgeClass: string;
  dotColor: string;
  iconType: 'alert' | 'clock' | 'check' | 'expired';
} {
  const activeLocale = locale ?? getKitchenLocale();
  const days = getDaysRemaining(expiryDateStr);

  if (days < 0) {
    const passed = Math.abs(days);
    return {
      text:
        activeLocale === 'tr'
          ? passed === 1
            ? '1 gün geçti!'
            : `${passed} gün geçti!`
          : activeLocale === 'de'
            ? passed === 1
              ? 'Vor 1 Tag abgelaufen!'
              : `Vor ${passed} Tagen abgelaufen!`
            : passed === 1
              ? 'Expired 1 day ago!'
              : `Expired ${passed} days ago!`,
      badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
      dotColor: 'bg-rose-500',
      iconType: 'expired',
    };
  }

  if (days === 0) {
    return {
      text:
        activeLocale === 'tr'
          ? 'Bugün son gün!'
          : activeLocale === 'de'
            ? 'Läuft heute ab!'
            : 'Expires today!',
      badgeClass: 'bg-rose-100 text-rose-800 border-rose-300 font-semibold animate-pulse dark:bg-rose-900/60 dark:text-rose-200 dark:border-rose-700',
      dotColor: 'bg-rose-600',
      iconType: 'alert',
    };
  }

  if (days === 1) {
    return {
      text:
        activeLocale === 'tr'
          ? 'Yarın son gün (1 gün)'
          : activeLocale === 'de'
            ? 'Läuft morgen ab (1 Tag)'
            : 'Expires tomorrow (1 day)',
      badgeClass: 'bg-orange-100 text-orange-800 border-orange-300 font-medium dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-700',
      dotColor: 'bg-orange-500',
      iconType: 'alert',
    };
  }

  if (days === 2) {
    return {
      text:
        activeLocale === 'tr'
          ? '2 gün kaldı'
          : activeLocale === 'de'
            ? 'Noch 2 Tage'
            : '2 days left',
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700',
      dotColor: 'bg-amber-500',
      iconType: 'clock',
    };
  }

  if (days <= 7) {
    return {
      text:
        activeLocale === 'tr'
          ? `${days} gün kaldı`
          : activeLocale === 'de'
            ? `Noch ${days} Tage`
            : `${days} days left`,
      badgeClass: 'bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-950/40 dark:text-yellow-300 dark:border-yellow-800',
      dotColor: 'bg-yellow-500',
      iconType: 'clock',
    };
  }

  if (days <= 30) {
    return {
      text:
        activeLocale === 'tr'
          ? `${days} gün kaldı`
          : activeLocale === 'de'
            ? `Noch ${days} Tage`
            : `${days} days left`,
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
      dotColor: 'bg-emerald-500',
      iconType: 'check',
    };
  }

  const months = Math.floor(days / 30);
  return {
    text:
      activeLocale === 'tr'
        ? `${months} ay kaldı`
        : activeLocale === 'de'
          ? months === 1
            ? 'Noch 1 Monat'
            : `Noch ${months} Monate`
          : months === 1
            ? '1 month left'
            : `${months} months left`,
    badgeClass: 'bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    dotColor: 'bg-slate-400',
    iconType: 'check',
  };
}

/**
 * Returns formatted date in the active locale (e.g. Aug 15, 2026 / 15 Ağu 2026 / 15. Aug. 2026)
 */
export function formatTurkishDate(dateStr: string, locale?: Locale): string {
  if (!dateStr) return '-';
  try {
    const activeLocale = locale ?? getKitchenLocale();
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString(getDateLocaleTag(activeLocale), {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

/**
 * Generates ISO Date string YYYY-MM-DD from today + addDays
 */
export function getFutureDateString(addDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + addDays);
  return toDateString(d);
}

/**
 * Generates today's date in YYYY-MM-DD format
 */
export function getTodayString(): string {
  return toDateString(new Date());
}

export function toDateString(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
