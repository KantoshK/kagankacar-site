import React, { useState } from 'react';
import {
  FileCheck2,
  Download,
  ExternalLink,
  Layers,
  HardDrive,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  Eye
} from 'lucide-react';
import { MergedPDFResult } from '../types';

interface MergeResultCardProps {
  result: MergedPDFResult;
  onReset: () => void;
  onPreview: () => void;
  onSaveToDrive?: () => void;
}

export const MergeResultCard: React.FC<MergeResultCardProps> = ({
  result,
  onReset,
  onPreview,
  onSaveToDrive,
}) => {
  const [downloadFileName, setDownloadFileName] = useState(result.fileName);

  const handleDownload = () => {
    let name = downloadFileName.trim();
    if (!name) name = 'birlestirilmis-dokuman.pdf';
    if (!name.toLowerCase().endsWith('.pdf')) name = `${name}.pdf`;

    const a = document.createElement('a');
    a.href = result.url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div
      id="merge-result-card"
      className="p-6 sm:p-8 rounded-2xl bg-emerald-950/20 border border-emerald-800/60 space-y-6 shadow-xl animate-fadeIn"
    >
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-xl bg-emerald-900/60 border border-emerald-700/80 flex items-center justify-center text-emerald-400 shadow-md">
            <FileCheck2 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-bold text-neutral-100">
                PDF'ler Başarıyla Birleştirildi!
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 text-xs font-semibold">
                Hazır
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-0.5">
              {result.fileCount} adet PDF belgesi tek bir dosyada sıralı olarak birleştirildi.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            id="btn-preview-merged"
            type="button"
            onClick={onPreview}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-neutral-900 border border-neutral-700 hover:bg-neutral-800 text-neutral-200 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-4 h-4 text-indigo-400" />
            <span>Önizle</span>
          </button>

          {onSaveToDrive && (
            <button
              id="btn-save-drive-merged"
              type="button"
              onClick={onSaveToDrive}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-950/70 border border-indigo-700 hover:bg-indigo-900/80 text-indigo-200 transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <HardDrive className="w-4 h-4 text-indigo-400" />
              <span>Drive'a Kaydet</span>
            </button>
          )}

          <button
            id="btn-download-merged"
            type="button"
            onClick={handleDownload}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors flex items-center gap-1.5 shadow-md cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>İndir ({result.formattedSize})</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-neutral-900/80 border border-neutral-800">
          <span className="text-[11px] text-neutral-400 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
            Toplam Sayfa Sayısı
          </span>
          <span className="text-base font-bold text-neutral-100 mt-1 block">
            {result.totalPageCount} Sayfa
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-neutral-900/80 border border-neutral-800">
          <span className="text-[11px] text-neutral-400 flex items-center gap-1">
            <HardDrive className="w-3.5 h-3.5 text-indigo-400" />
            Toplam Dosya Boyutu
          </span>
          <span className="text-base font-bold text-neutral-100 mt-1 block">
            {result.formattedSize}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-neutral-900/80 border border-neutral-800">
          <span className="text-[11px] text-neutral-400 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            Birleştirilen Belge
          </span>
          <span className="text-base font-bold text-neutral-100 mt-1 block">
            {result.fileCount} PDF
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-neutral-900/80 border border-neutral-800">
          <span className="text-[11px] text-neutral-400 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            İşlem Süreci
          </span>
          <span className="text-base font-bold text-emerald-400 mt-1 block">
            %100 Tamamlandı
          </span>
        </div>
      </div>

      {/* Output Filename Customizer */}
      <div className="p-4 rounded-xl bg-neutral-900/60 border border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <label htmlFor="output-filename-input" className="text-xs font-semibold text-neutral-300">
            Çıktı Dosyası Adı
          </label>
          <p className="text-[11px] text-neutral-500">
            İndirmeden önce birleştirilen PDF'in ismini değiştirebilirsiniz.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            id="output-filename-input"
            type="text"
            value={downloadFileName}
            onChange={(e) => setDownloadFileName(e.target.value)}
            placeholder="birlestirilmis-dokuman.pdf"
            className="px-3 py-1.5 rounded-lg bg-neutral-800 border border-neutral-700 text-xs text-neutral-200 outline-none focus:border-indigo-500 w-64"
          />
          <button
            type="button"
            onClick={handleDownload}
            className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-medium text-neutral-200 transition-colors flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            Kaydet
          </button>
        </div>
      </div>

      {/* Embedded Live Viewer */}
      <div className="w-full h-80 bg-neutral-900 rounded-xl border border-neutral-800 overflow-hidden relative">
        <object
          data={`${result.url}#toolbar=1&navpanes=0`}
          type="application/pdf"
          className="w-full h-full"
        >
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
            <FileCheck2 className="w-10 h-10 text-emerald-500 mb-2" />
            <p className="text-xs text-neutral-300">
              Birleştirilmiş PDF hazır. Görüntülemek için aşağıdaki bağlantıyı kullanabilirsiniz:
            </p>
            <a
              href={result.url}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Yeni Sekmede Aç
            </a>
          </div>
        </object>
      </div>

      {/* Reset button */}
      <div className="flex items-center justify-end">
        <button
          id="btn-new-merge"
          type="button"
          onClick={onReset}
          className="text-xs text-neutral-400 hover:text-neutral-200 transition-colors flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Farklı PDF'lerle Yeni Birleştirme Yap</span>
        </button>
      </div>
    </div>
  );
};
