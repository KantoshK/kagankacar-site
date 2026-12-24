"use client";

import { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import type { Locale } from '@/lib/i18n';
import { findCatalogAirport, searchCatalogAirports } from '../data/airports';
import type { AirportInfo } from '../types/aviation';
import { InfoPopover } from './InfoPopover';

interface AirportInputProps {
  id: string;
  label: string;
  infoKey?: string;
  value: string;
  placeholder: string;
  optional?: boolean;
  onChange: (icao: string) => void;
}

const INPUT_COPY: Record<
  Locale,
  {
    optionalSuffix: string;
    liveLookupHint: string;
    noMatchPrefix: string;
    noMatchSuffix: string;
  }
> = {
  en: {
    optionalSuffix: ' (Optional)',
    liveLookupHint: 'Not in catalog · Live coordinates will be looked up',
    noMatchPrefix: 'No catalog match. Enter any 4-letter ICAO code (e.g. ',
    noMatchSuffix: ') to use it directly.',
  },
  tr: {
    optionalSuffix: ' (İsteğe bağlı)',
    liveLookupHint: 'Katalog dışı · Canlı koordinat sorgulanır',
    noMatchPrefix: 'Katalogda eşleşme yok. 4 harfli ICAO kodunu (ör. ',
    noMatchSuffix: ') yazıp doğrudan kullanabilirsiniz.',
  },
  de: {
    optionalSuffix: ' (Optional)',
    liveLookupHint: 'Nicht im Katalog · Koordinaten werden live abgefragt',
    noMatchPrefix: 'Kein Katalogtreffer. Gib einen 4-stelligen ICAO-Code (z. B. ',
    noMatchSuffix: ') direkt ein.',
  },
};

export function AirportInput({
  id,
  label,
  infoKey,
  value,
  placeholder,
  optional = false,
  onChange,
}: AirportInputProps) {
  const { locale } = useLanguage();
  const copy = INPUT_COPY[locale] ?? INPUT_COPY.en;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const matches = searchCatalogAirports(query);
  const resolved = value.trim().length === 4 ? findCatalogAirport(value) : undefined;

  const handleSelect = (airport: AirportInfo) => {
    onChange(airport.icao);
    setQuery(airport.icao);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative min-w-0">
      <div className="flex items-center justify-between gap-2 mb-1.5 min-w-0">
        <label htmlFor={id} className="flex items-center text-xs font-medium text-[#526071] min-w-0">
          <span className="truncate">
            {label}
            {optional ? copy.optionalSuffix : ''}
          </span>
          {infoKey && <InfoPopover termKey={infoKey} />}
        </label>
        {resolved && (
          <span className="text-xs text-[#526071] truncate max-w-[140px] shrink-0">
            {resolved.city} · {resolved.iata || resolved.icao}
          </span>
        )}
      </div>

      <div className="relative">
        <input
          id={id}
          type="text"
          value={query}
          maxLength={24}
          autoComplete="off"
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            const raw = e.target.value.toUpperCase();
            setQuery(raw);
            setOpen(true);
            if (/^[A-Z0-9]{0,4}$/.test(raw)) {
              onChange(raw);
            }
          }}
          className="w-full h-10 pl-3 pr-9 rounded-md border border-[#D8E0EA] bg-white text-[#0F1B2D] font-mono text-sm font-medium tracking-wider placeholder:font-sans placeholder:tracking-normal placeholder:font-normal placeholder:text-[#8492A6] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 transition-colors"
        />
        <Search className="w-4 h-4 text-[#8492A6] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>

      {value.length === 4 && !resolved && (
        <p className="mt-1 text-xs text-[#526071]">
          {copy.liveLookupHint}
        </p>
      )}

      {open && (
        <div className="absolute z-40 left-0 right-0 mt-1.5 max-h-64 overflow-y-auto rounded-md border border-[#D8E0EA] bg-white shadow-lg">
          {matches.length === 0 ? (
            <div className="px-3.5 py-3 text-xs text-[#526071]">
              {copy.noMatchPrefix}
              <span className="font-mono font-medium text-[#0F1B2D]">LTFM</span>
              {copy.noMatchSuffix}
            </div>
          ) : (
            <ul className="divide-y divide-[#EDF1F6]">
              {matches.map((ap) => (
                <li key={ap.icao}>
                  <button
                    type="button"
                    onClick={() => handleSelect(ap)}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-[#F4F6F9] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#0F1B2D] truncate">
                        {ap.name}
                      </div>
                      <div className="text-xs text-[#526071] truncate">
                        {ap.city}, {ap.country}
                      </div>
                    </div>
                    <div className="font-mono text-xs font-semibold text-[#1D4ED8] whitespace-nowrap shrink-0">
                      {ap.icao}
                      {ap.iata ? <span className="text-[#526071] font-normal"> / {ap.iata}</span> : null}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
