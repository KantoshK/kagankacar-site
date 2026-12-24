"use client";

import { useEffect, useRef, useState } from 'react';
import { Info, X } from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import type { Locale } from '@/lib/i18n';
import { getGlossaryTerm } from '../data/aviationGlossary';

interface InfoPopoverProps {
  termKey: string;
  align?: 'left' | 'right' | 'center';
  size?: 'sm' | 'xs';
}

const POPOVER_COPY: Record<
  Locale,
  {
    infoAbout: (title: string) => string;
    close: string;
    whatLabel: string;
    howToSetLabel: string;
  }
> = {
  en: {
    infoAbout: (title) => `Info about ${title}`,
    close: 'Close',
    whatLabel: 'What is it?',
    howToSetLabel: 'How to set it?',
  },
  tr: {
    infoAbout: (title) => `${title} hakkında bilgi`,
    close: 'Kapat',
    whatLabel: 'Nedir?',
    howToSetLabel: 'Neye göre belirlenir?',
  },
  de: {
    infoAbout: (title) => `Info zu ${title}`,
    close: 'Schließen',
    whatLabel: 'Was ist das?',
    howToSetLabel: 'Wie wird es festgelegt?',
  },
};

export function InfoPopover({
  termKey,
  align = 'left',
  size = 'xs',
}: InfoPopoverProps) {
  const { locale } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const entry = getGlossaryTerm(termKey, locale);
  const copy = POPOVER_COPY[locale] ?? POPOVER_COPY.en;

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  if (!entry) return null;

  const alignClass =
    align === 'right'
      ? 'right-0'
      : align === 'center'
        ? 'left-1/2 -translate-x-1/2'
        : 'left-0';

  return (
    <span ref={ref} className="relative inline-flex items-center align-middle ml-1 no-print">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        title={copy.infoAbout(entry.title)}
        aria-label={copy.infoAbout(entry.title)}
        aria-expanded={open}
        className={`inline-flex items-center justify-center rounded-full text-[#64748B] hover:text-[#1D4ED8] hover:bg-[#EFF4FF] transition-colors cursor-pointer ${
          size === 'sm' ? 'w-5 h-5' : 'w-4 h-4'
        } ${open ? 'text-[#1D4ED8] bg-[#EFF4FF]' : ''}`}
      >
        <Info className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-3 h-3'} />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={entry.title}
          onClick={(e) => e.stopPropagation()}
          className={`absolute z-50 top-full mt-2 w-64 sm:w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-[#DCE3EC] bg-white p-3.5 shadow-xl text-left font-sans font-normal normal-case tracking-normal ${alignClass}`}
        >
          <div className="flex items-start justify-between gap-2 pb-2 mb-2 border-b border-[#EDF1F6]">
            <h4 className="text-xs font-semibold text-[#0F1B2D] leading-snug">
              {entry.title}
            </h4>
            <button
              type="button"
              onClick={() => setOpen(false)}
              title={copy.close}
              aria-label={copy.close}
              className="text-[#8492A6] hover:text-[#0F1B2D] p-0.5 rounded cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2 text-xs leading-relaxed">
            <div>
              <span className="font-semibold text-[#0F1B2D]">{copy.whatLabel} </span>
              <span className="text-[#526071]">{entry.what}</span>
            </div>
            <div>
              <span className="font-semibold text-[#1D4ED8]">{copy.howToSetLabel} </span>
              <span className="text-[#526071]">{entry.howToSet}</span>
            </div>
          </div>
        </div>
      )}
    </span>
  );
}
