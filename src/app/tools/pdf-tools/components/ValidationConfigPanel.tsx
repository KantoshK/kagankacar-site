import React from 'react';
import { Sliders, Shield } from 'lucide-react';
import { ValidationConfig } from '../types';

interface ValidationConfigPanelProps {
  config: ValidationConfig;
  onChange: (newConfig: ValidationConfig) => void;
  disabled?: boolean;
}

export const ValidationConfigPanel: React.FC<ValidationConfigPanelProps> = ({
  config,
  onChange,
  disabled = false,
}) => {
  const sizePresets = [
    { value: 0, label: 'Sınırsız (Limitsiz / Kişisel Kullanım)' },
    { value: 50, label: '50 MB dosya sınırı' },
    { value: 100, label: '100 MB dosya sınırı' },
    { value: 250, label: '250 MB dosya sınırı' },
    { value: 500, label: '500 MB dosya sınırı' },
    { value: 1000, label: '1 GB (1000 MB) dosya sınırı' },
  ];

  return (
    <div
      id="validation-config-panel"
      className="p-4 rounded-xl bg-neutral-900/60 border border-neutral-800 text-neutral-300 text-xs space-y-3"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-medium text-neutral-200">
          <Sliders className="w-4 h-4 text-indigo-400" />
          <span>Yükleme ve Doğrulama Ayarları</span>
        </div>
        <span className="text-[11px] text-neutral-500 font-mono">Yapılandırma</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Max Size Selector */}
        <div className="space-y-1.5">
          <label className="block text-neutral-400 font-medium">Maksimum Dosya Boyutu</label>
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
            {sizePresets.map((preset) => (
              <option key={preset.value} value={preset.value}>
                {preset.label}
              </option>
            ))}
          </select>
        </div>

        {/* Deep Binary %PDF- Header Check */}
        <div className="space-y-1.5">
          <label className="block text-neutral-400 font-medium">Başlık (%PDF-) Doğrulaması</label>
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
              {'İmza Kontrolü'}
            </span>
            <span className="text-[10px] font-mono uppercase font-bold">
              {config.verifyPdfHeader ? 'Aktif' : 'Devre Dışı'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
