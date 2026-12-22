"use client";

import React from 'react';
import { Sliders, Shield } from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import type { Locale } from '@/lib/i18n';
import { ValidationConfig } from '../types';

interface ValidationConfigPanelProps {
  config: ValidationConfig;
  onChange: (newConfig: ValidationConfig) => void;
  disabled?: boolean;
}

const COPY: Record<
  Locale,
  {
    title: string;
    configBadge: string;
    maxFileSize: string;
    headerVerification: string;
    signatureCheck: string;
    active: string;
    disabled: string;
    sizePresets: { value: number; label: string }[];
  }
> = {
  en: {
    title: 'Upload & Validation Settings',
    configBadge: 'Configuration',
    maxFileSize: 'Maximum File Size',
    headerVerification: 'Header (%PDF-) Verification',
    signatureCheck: 'Signature Check',
    active: 'Active',
    disabled: 'Disabled',
    sizePresets: [
      { value: 0, label: 'Unlimited (No limit / Personal use)' },
      { value: 50, label: '50 MB file limit' },
      { value: 100, label: '100 MB file limit' },
      { value: 250, label: '250 MB file limit' },
      { value: 500, label: '500 MB file limit' },
      { value: 1000, label: '1 GB (1000 MB) file limit' },
    ],
  },
  tr: {
    title: 'Yükleme ve Doğrulama Ayarları',
    configBadge: 'Yapılandırma',
    maxFileSize: 'Maksimum Dosya Boyutu',
    headerVerification: 'Başlık (%PDF-) Doğrulaması',
    signatureCheck: 'İmza Kontrolü',
    active: 'Aktif',
    disabled: 'Devre Dışı',
    sizePresets: [
      { value: 0, label: 'Sınırsız (Limitsiz / Kişisel Kullanım)' },
      { value: 50, label: '50 MB dosya sınırı' },
      { value: 100, label: '100 MB dosya sınırı' },
      { value: 250, label: '250 MB dosya sınırı' },
      { value: 500, label: '500 MB dosya sınırı' },
      { value: 1000, label: '1 GB (1000 MB) dosya sınırı' },
    ],
  },
  de: {
    title: 'Upload- & Validierungseinstellungen',
    configBadge: 'Konfiguration',
    maxFileSize: 'Maximale Dateigröße',
    headerVerification: 'Header-(%PDF-)-Prüfung',
    signatureCheck: 'Signaturprüfung',
    active: 'Aktiv',
    disabled: 'Deaktiviert',
    sizePresets: [
      { value: 0, label: 'Unbegrenzt (Kein Limit / Privatgebrauch)' },
      { value: 50, label: '50 MB Dateilimit' },
      { value: 100, label: '100 MB Dateilimit' },
      { value: 250, label: '250 MB Dateilimit' },
      { value: 500, label: '500 MB Dateilimit' },
      { value: 1000, label: '1 GB (1000 MB) Dateilimit' },
    ],
  },
};

export const ValidationConfigPanel: React.FC<ValidationConfigPanelProps> = ({
  config,
  onChange,
  disabled = false,
}) => {
  const { locale } = useLanguage();
  const copy = COPY[locale];

  return (
    <div
      id="validation-config-panel"
      className="p-4 rounded-xl bg-neutral-900/60 border border-neutral-800 text-neutral-300 text-xs space-y-3"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-medium text-neutral-200">
          <Sliders className="w-4 h-4 text-indigo-400" />
          <span>{copy.title}</span>
        </div>
        <span className="text-[11px] text-neutral-500 font-mono">{copy.configBadge}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Max Size Selector */}
        <div className="space-y-1.5">
          <label className="block text-neutral-400 font-medium">{copy.maxFileSize}</label>
          <select
            id="select-max-size"
            value={config.maxSizeInMB}
            disabled={disabled}
            onChange={(e) =>
              onChange({
                ...config,
                maxSizeInMB: Number(e.target.value),
              })
            }
            className="bg-neutral-800 border border-neutral-700 text-neutral-200 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500 w-full"
          >
            {copy.sizePresets.map((preset) => (
              <option key={preset.value} value={preset.value}>
                {preset.label}
              </option>
            ))}
          </select>
        </div>

        {/* Deep Binary %PDF- Header Check */}
        <div className="space-y-1.5">
          <label className="block text-neutral-400 font-medium">{copy.headerVerification}</label>
          <button
            id="toggle-verify-header"
            type="button"
            disabled={disabled}
            onClick={() =>
              onChange({
                ...config,
                verifyPdfHeader: !config.verifyPdfHeader,
              })
            }
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-xs font-medium transition-all ${
              config.verifyPdfHeader
                ? 'bg-emerald-950/60 border-emerald-700/80 text-emerald-200'
                : 'bg-neutral-800 border-neutral-700 text-neutral-400'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              {copy.signatureCheck}
            </span>
            <span className="text-[10px] font-mono uppercase font-bold">
              {config.verifyPdfHeader ? copy.active : copy.disabled}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
