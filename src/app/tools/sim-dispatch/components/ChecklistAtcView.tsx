"use client";

import { useMemo, useState } from 'react';
import { Check, Copy, RotateCcw, Radio } from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import type { Locale } from '@/lib/i18n';
import {
  getChecklistPhases,
  getFlightChecklist,
  type ChecklistPhaseId,
} from '../data/checklists';
import type { FlightBriefing } from '../types/aviation';

interface ChecklistAtcViewProps {
  briefing: FlightBriefing;
  onToggleItem: (itemId: string) => void;
  onResetChecklist: () => void;
}

const COPY: Record<
  Locale,
  {
    checklistTitle: string;
    progress: (done: number, total: number, pct: number) => string;
    reset: string;
    allPhases: string;
    atcTitle: string;
    copy: string;
    copied: string;
    typicalFreq: string;
  }
> = {
  en: {
    checklistTitle: 'Pre-Flight & Flight Checklist',
    progress: (done, total, pct) => `${done} / ${total} items completed (${pct}%)`,
    reset: 'Reset',
    allPhases: 'All',
    atcTitle: 'ATC Callouts & Readback Notes',
    copy: 'Copy',
    copied: 'Copied',
    typicalFreq: 'Typical frequency:',
  },
  tr: {
    checklistTitle: 'Uçuş Öncesi & Operasyon Kontrol Listesi',
    progress: (done, total, pct) => `${done} / ${total} madde tamamlandı (%${pct})`,
    reset: 'Sıfırla',
    allPhases: 'Tümü',
    atcTitle: 'ATC Çağrı & Readback Notları',
    copy: 'Kopyala',
    copied: 'Kopyalandı',
    typicalFreq: 'Tipik frekans:',
  },
  de: {
    checklistTitle: 'Vorflug- & Flug-Checkliste',
    progress: (done, total, pct) => `${done} / ${total} Punkte erledigt (${pct} %)`,
    reset: 'Zurücksetzen',
    allPhases: 'Alle',
    atcTitle: 'ATC-Funksprüche & Readback-Hinweise',
    copy: 'Kopieren',
    copied: 'Kopiert',
    typicalFreq: 'Typische Frequenz:',
  },
};

export function ChecklistAtcView({
  briefing,
  onToggleItem,
  onResetChecklist,
}: ChecklistAtcViewProps) {
  const { locale } = useLanguage();
  const t = COPY[locale] ?? COPY.en;

  const [activePhase, setActivePhase] = useState<'ALL' | ChecklistPhaseId>('ALL');
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const phases = useMemo(() => getChecklistPhases(locale), [locale]);
  const checklistItems = useMemo(() => getFlightChecklist(locale), [locale]);

  const checklistState = briefing.checklistState || {};
  const completedCount = checklistItems.filter((i) => checklistState[i.id]).length;
  const totalCount = checklistItems.length;
  const progressPct = Math.round((completedCount / Math.max(1, totalCount)) * 100);

  const visibleItems =
    activePhase === 'ALL'
      ? checklistItems
      : checklistItems.filter((i) => i.phaseId === activePhase);

  const groupedPhases =
    activePhase === 'ALL'
      ? phases
      : phases.filter((p) => p.id === activePhase);

  const handleCopyScript = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-6 items-start">
      {/* Interactive Pre-flight & Flight Checklists */}
      <section className="min-w-0 bg-white border border-[#DCE3EC] rounded-xl p-4 sm:p-6 print-flat">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EDF1F6]">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#0F1B2D]">
              {t.checklistTitle}
            </h2>
            <p className="text-xs text-[#526071] mt-0.5 font-mono tabular-nums">
              {t.progress(completedCount, totalCount, progressPct)}
            </p>
          </div>

          <button
            type="button"
            onClick={onResetChecklist}
            className="h-8 px-3 rounded-lg border border-[#DCE3EC] bg-white hover:bg-[#F4F6F9] text-xs font-medium text-[#526071] hover:text-[#0F1B2D] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer no-print"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>{t.reset}</span>
          </button>
        </div>

        <div className="mt-3 h-1.5 w-full rounded-full bg-[#EDF1F6] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#1D4ED8] transition-all duration-150"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Phase Filter Tabs */}
        <div className="mt-4 flex flex-wrap gap-1 p-1 bg-[#F4F6F9] rounded-lg no-print">
          <button
            type="button"
            onClick={() => setActivePhase('ALL')}
            className={`h-8 px-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activePhase === 'ALL'
                ? 'bg-white text-[#0F1B2D] shadow-sm'
                : 'text-[#526071] hover:text-[#0F1B2D]'
            }`}
          >
            {t.allPhases}
          </button>
          {phases.map((phase) => (
            <button
              key={phase.id}
              type="button"
              onClick={() => setActivePhase(phase.id)}
              className={`h-8 px-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activePhase === phase.id
                  ? 'bg-white text-[#0F1B2D] shadow-sm'
                  : 'text-[#526071] hover:text-[#0F1B2D]'
              }`}
            >
              {phase.label}
            </button>
          ))}
        </div>

        <div className="mt-5 space-y-6">
          {groupedPhases.map((phase) => {
            const items = visibleItems.filter((i) => i.phaseId === phase.id);
            if (items.length === 0) return null;
            const phaseDone = items.filter((i) => checklistState[i.id]).length;
            return (
              <div key={phase.id}>
                <div className="flex items-baseline justify-between gap-2 mb-2">
                  <h3 className="text-xs font-semibold text-[#526071]">{phase.label}</h3>
                  <span className="font-mono text-[11px] tabular-nums text-[#526071]">
                    {phaseDone}/{items.length}
                  </span>
                </div>
                <ul className="divide-y divide-[#EDF1F6] border-t border-b border-[#EDF1F6]">
                  {items.map((item) => {
                    const checked = Boolean(checklistState[item.id]);
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => onToggleItem(item.id)}
                          className="w-full text-left py-3 px-1 flex items-start gap-3 hover:bg-[#F4F6F9] transition-colors cursor-pointer"
                        >
                          <span
                            className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                              checked
                                ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                                : 'bg-white border-[#CBD5E1]'
                            }`}
                          >
                            {checked && <Check className="w-3 h-3" />}
                          </span>
                          <div className="min-w-0">
                            <div
                              className={`text-sm font-medium ${
                                checked ? 'text-[#526071] line-through' : 'text-[#0F1B2D]'
                              }`}
                            >
                              {item.label}
                            </div>
                            <div className="text-xs text-[#526071] mt-0.5">{item.detail}</div>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* ATC Radio Callout Scripts */}
      <section className="min-w-0 bg-white border border-[#DCE3EC] rounded-xl p-4 sm:p-6 print-flat">
        <div className="pb-4 border-b border-[#EDF1F6]">
          <h2 className="text-base font-semibold text-[#0F1B2D] flex items-center gap-2">
            <Radio className="w-4 h-4 text-[#1D4ED8] shrink-0" />
            <span>{t.atcTitle}</span>
          </h2>
          <p className="text-xs text-[#526071] mt-0.5 break-words">
            {briefing.input.callsign} · {briefing.depAirport.icao} ({briefing.dispatch.recommendedDepRunway}) → {briefing.arrAirport.icao} ({briefing.dispatch.recommendedArrRunway})
          </p>
        </div>

        <div className="divide-y divide-[#EDF1F6]">
          {briefing.dispatch.atcScripts.map((script, idx) => (
            <div key={`${script.phase}-${idx}`} className="py-4 first:pt-4 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
                  <span className="text-sm font-semibold text-[#0F1B2D]">{script.phase}</span>
                  <span className="text-[#DCE3EC]" aria-hidden="true">·</span>
                  <span className="font-mono text-xs text-[#526071]">{script.stationCall}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyScript(script.readbackEnglish, idx)}
                  className="h-8 px-2.5 rounded-lg border border-[#DCE3EC] bg-white hover:bg-[#F4F6F9] text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer no-print"
                >
                  {copiedIdx === idx ? (
                    <Check className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{copiedIdx === idx ? t.copied : t.copy}</span>
                </button>
              </div>
              {script.frequencyHint && (
                <div className="text-[11px] font-mono text-[#526071] mb-1.5">
                  {t.typicalFreq} {script.frequencyHint}
                </div>
              )}
              <div className="px-3.5 py-2.5 rounded-lg bg-[#F4F6F9] font-mono text-xs text-[#0F1B2D] leading-relaxed break-words">
                “{script.readbackEnglish}”
              </div>
              {script.noteTr && (
                <p className="mt-1.5 text-xs text-[#526071] leading-relaxed">{script.noteTr}</p>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
