"use client";

import { useState } from 'react';
import { Search, Trash2, FolderOpen, Plane } from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import type { Locale } from '@/lib/i18n';
import { formatDuration, formatWeight } from '../utils/flightMath';
import type { FlightBriefing, WeightUnit } from '../types/aviation';

interface SavedHistoryViewProps {
  items: FlightBriefing[];
  activeId: string | null;
  unit: WeightUnit;
  onLoad: (briefing: FlightBriefing) => void;
  onDelete: (id: string) => void;
  onNewPlan: () => void;
}

const DATE_LOCALES: Record<Locale, string> = {
  en: 'en-GB',
  tr: 'tr-TR',
  de: 'de-DE',
};

const COPY: Record<
  Locale,
  {
    emptyTitle: string;
    emptyDesc: string;
    emptyCta: string;
    title: string;
    countLabel: (n: number) => string;
    searchPlaceholder: string;
    colCallsignRoute: string;
    colAircraft: string;
    colDistance: string;
    colEet: string;
    colFl: string;
    colBlockFuel: string;
    colDate: string;
    colActions: string;
    activeTag: string;
    open: string;
    deleteTitle: string;
    confirmDelete: string;
    cancel: string;
    noMatches: string;
  }
> = {
  en: {
    emptyTitle: 'No saved flight plans yet',
    emptyDesc: 'Save generated flight briefing packages to reopen and review them anytime.',
    emptyCta: 'Create First Flight Plan',
    title: 'Saved Flight Plans',
    countLabel: (n) => `${n} saved flight ${n === 1 ? 'plan' : 'plans'}`,
    searchPlaceholder: 'Search ICAO, city, or callsign…',
    colCallsignRoute: 'Callsign / Route',
    colAircraft: 'Aircraft',
    colDistance: 'Distance',
    colEet: 'EET',
    colFl: 'FL',
    colBlockFuel: 'Block Fuel',
    colDate: 'Date',
    colActions: 'Actions',
    activeTag: 'Active',
    open: 'Open',
    deleteTitle: 'Delete plan',
    confirmDelete: 'Delete',
    cancel: 'Cancel',
    noMatches: 'No saved plans match your search.',
  },
  tr: {
    emptyTitle: 'Henüz kayıtlı uçuş planı yok',
    emptyDesc: 'Oluşturduğunuz uçuş briefing paketlerini kaydedip dilediğiniz zaman tekrar açabilirsiniz.',
    emptyCta: 'İlk Uçuş Planını Oluştur',
    title: 'Kayıtlı Uçuş Planları',
    countLabel: (n) => `${n} kayıtlı uçuş planı`,
    searchPlaceholder: 'ICAO, şehir veya çağrı kodu ara…',
    colCallsignRoute: 'Çağrı / Rota',
    colAircraft: 'Uçak',
    colDistance: 'Mesafe',
    colEet: 'EET',
    colFl: 'FL',
    colBlockFuel: 'Block Fuel',
    colDate: 'Tarih',
    colActions: 'İşlem',
    activeTag: 'Açık',
    open: 'Aç',
    deleteTitle: 'Planı sil',
    confirmDelete: 'Sil',
    cancel: 'İptal',
    noMatches: 'Aramanızla eşleşen kayıtlı plan bulunamadı.',
  },
  de: {
    emptyTitle: 'Noch keine gespeicherten Flugpläne',
    emptyDesc: 'Speichere erstellte Flug-Briefing-Pakete, um sie jederzeit erneut zu öffnen.',
    emptyCta: 'Ersten Flugplan erstellen',
    title: 'Gespeicherte Flugpläne',
    countLabel: (n) =>
      `${n} ${n === 1 ? 'gespeicherter Flugplan' : 'gespeicherte Flugpläne'}`,
    searchPlaceholder: 'ICAO, Stadt oder Rufzeichen suchen…',
    colCallsignRoute: 'Rufzeichen / Route',
    colAircraft: 'Flugzeug',
    colDistance: 'Distanz',
    colEet: 'EET',
    colFl: 'FL',
    colBlockFuel: 'Block Fuel',
    colDate: 'Datum',
    colActions: 'Aktionen',
    activeTag: 'Aktiv',
    open: 'Öffnen',
    deleteTitle: 'Plan löschen',
    confirmDelete: 'Löschen',
    cancel: 'Abbrechen',
    noMatches: 'Keine gespeicherten Pläne für deine Suche gefunden.',
  },
};

export function SavedHistoryView({
  items,
  activeId,
  unit,
  onLoad,
  onDelete,
  onNewPlan,
}: SavedHistoryViewProps) {
  const { locale } = useLanguage();
  const t = COPY[locale] ?? COPY.en;
  const dateLocale = DATE_LOCALES[locale] ?? DATE_LOCALES.en;

  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = items.filter((b) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      b.input.callsign.toLowerCase().includes(q) ||
      b.depAirport.icao.toLowerCase().includes(q) ||
      b.arrAirport.icao.toLowerCase().includes(q) ||
      b.depAirport.city.toLowerCase().includes(q) ||
      b.arrAirport.city.toLowerCase().includes(q) ||
      b.aircraft.icao.toLowerCase().includes(q) ||
      b.aircraft.name.toLowerCase().includes(q)
    );
  });

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto bg-white border border-[#DCE3EC] rounded-xl p-6 sm:p-10 text-center">
        <Plane className="w-8 h-8 text-[#8492A6] mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-[#0F1B2D]">{t.emptyTitle}</h2>
        <p className="mt-1.5 text-sm text-[#526071]">{t.emptyDesc}</p>
        <button
          type="button"
          onClick={onNewPlan}
          className="mt-5 h-9 px-4 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
        >
          {t.emptyCta}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="min-w-0 bg-white border border-[#DCE3EC] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-[#0F1B2D]">{t.title}</h2>
          <p className="text-xs text-[#526071] mt-0.5">{t.countLabel(items.length)}</p>
        </div>

        <div className="relative w-full sm:w-72 shrink-0">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
            className="w-full h-9 pl-3.5 pr-9 rounded-lg border border-[#DCE3EC] bg-white text-sm text-[#0F1B2D] focus:outline-none focus:border-[#1D4ED8]"
          />
          <Search className="w-4 h-4 text-[#8492A6] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      <div className="min-w-0 bg-white border border-[#DCE3EC] rounded-xl overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="border-b border-[#DCE3EC] bg-[#F4F6F9] text-xs font-semibold text-[#526071]">
                <th className="py-3 px-4 whitespace-nowrap">{t.colCallsignRoute}</th>
                <th className="py-3 px-4 whitespace-nowrap">{t.colAircraft}</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">{t.colDistance}</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">{t.colEet}</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">{t.colFl}</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">{t.colBlockFuel}</th>
                <th className="py-3 px-4 whitespace-nowrap">{t.colDate}</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">{t.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF1F6] text-xs">
              {filtered.map((b) => {
                const isActive = b.id === activeId;
                const created = new Date(b.createdAt).toLocaleString(dateLocale, {
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                });
                return (
                  <tr
                    key={b.id}
                    className={`transition-colors ${isActive ? 'bg-[#EFF4FF]/60' : 'hover:bg-[#F4F6F9]'}`}
                  >
                    <td className="py-3 px-4">
                      <div className="font-mono font-semibold text-[#0F1B2D] whitespace-nowrap">
                        {b.depAirport.icao} → {b.arrAirport.icao}
                        <span className="ml-2 font-normal text-[#1D4ED8]">{b.input.callsign}</span>
                      </div>
                      <div className="text-[#526071] mt-0.5">
                        {b.depAirport.city} – {b.arrAirport.city}
                        {isActive ? ` · ${t.activeTag}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[#0F1B2D] whitespace-nowrap">
                      {b.aircraft.icao}
                      {(b.input.simulator || b.input.airacCycle || b.dispatch.airacCycle) && (
                        <div className="font-sans text-[#526071]">
                          {[
                            b.input.simulator,
                            (b.input.airacCycle || b.dispatch.airacCycle)
                              ? `AIRAC ${b.input.airacCycle || b.dispatch.airacCycle}`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#0F1B2D] whitespace-nowrap">
                      {b.fuelWeight.routeDistanceNm} NM
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#0F1B2D] whitespace-nowrap">
                      {formatDuration(b.fuelWeight.enrouteMinutes)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#0F1B2D] whitespace-nowrap">
                      FL{b.dispatch.cruiseFlightLevel}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#0F1B2D] whitespace-nowrap">
                      {formatWeight(b.fuelWeight.blockFuelKg, unit)}
                    </td>
                    <td className="py-3 px-4 text-[#526071] whitespace-nowrap">{created}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onLoad(b)}
                          className="h-8 px-2.5 rounded-md border border-[#DCE3EC] bg-white hover:bg-[#F4F6F9] text-xs font-medium text-[#0F1B2D] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                        >
                          <FolderOpen className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.open}</span>
                        </button>
                        {confirmDeleteId === b.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onDelete(b.id);
                                setConfirmDeleteId(null);
                              }}
                              className="h-8 px-2.5 rounded-md bg-[#B91C1C] text-white text-xs font-medium whitespace-nowrap cursor-pointer"
                            >
                              {t.confirmDelete}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="h-8 px-2.5 rounded-md border border-[#DCE3EC] bg-white text-[#526071] text-xs font-medium whitespace-nowrap cursor-pointer"
                            >
                              {t.cancel}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(b.id)}
                            title={t.deleteTitle}
                            aria-label={t.deleteTitle}
                            className="h-8 w-8 rounded-md border border-[#DCE3EC] bg-white hover:bg-[#FEF2F2] hover:border-[#FECACA] text-[#526071] hover:text-[#B91C1C] transition-colors inline-flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div className="py-8 text-center text-sm text-[#526071]">{t.noMatches}</div>
        )}
      </div>
    </div>
  );
}
