"use client";

import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  FileCheck2,
  AlertCircle,
  RotateCcw,
  Sparkles,
  Layers,
  HardDrive,
  Info,
  CheckCircle2,
  Combine,
  ArrowDownUp,
  ArrowUpDown,
  RotateCw,
  Minimize2,
  Scissors,
  ImageIcon,
  History,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import type { Locale } from '@/lib/i18n';
import {
  PDFFileItem,
  ValidationConfig,
  MergedPDFResult,
  AppTab,
  HistorySourceFile,
} from './types';
import {
  validateAndInspectPDF,
  createPDFFileItem,
  formatFileSize,
  mergePDFs,
} from './utils/fileHelpers';
import { addHistoryItem } from './utils/historyDb';
import { PDFDropzone } from './components/PDFDropzone';
import { PDFFileCard } from './components/PDFFileCard';
import { PDFPreviewModal } from './components/PDFPreviewModal';
import { MergeResultCard } from './components/MergeResultCard';
import { ValidationConfigPanel } from './components/ValidationConfigPanel';
import { SplitView } from './components/SplitView';
import { CompressView } from './components/CompressView';
import { RotateView } from './components/RotateView';
import { ImageToPdfView } from './components/ImageToPdfView';
import { HistoryView } from './components/HistoryView';
import './pdf-tools.css';

const DEFAULT_CONFIG: ValidationConfig = {
  maxSizeInMB: 0, // 0 = Unlimited file size
  allowedMimeTypes: ['application/pdf'],
  allowedExtensions: ['.pdf'],
  maxFiles: 0, // 0 = Unlimited file count
  allowMultiple: true,
  verifyPdfHeader: true,
};

const COPY: Record<
  Locale,
  {
    headerTitle: string;
    headerBadge: string;
    headerSubtitle: string;
    browserOnlyBadge: string;
    mergeHeaderTitle: string;
    mergeHeaderDescription: string;
    prevTabsAria: string;
    nextTabsAria: string;
    tabs: {
      merge: string;
      split: string;
      compress: string;
      rotate: string;
      imageToPdf: string;
      history: string;
    };
    close: string;
    dropzoneAriaLabel: string;
    mergingHeading: string;
    formatPercent: (progress: number) => string;
    queueHeading: (total: number) => string;
    validBadge: (count: number) => string;
    invalidBadge: (count: number) => string;
    queueDescription: string;
    mergeCta: (count: number) => string;
    sortByNameTitle: string;
    sortByNameLabel: string;
    reverseOrderTitle: string;
    reverseOrderLabel: string;
    clearLabel: string;
    metrics: {
      totalFileSize: string;
      totalPageCount: string;
      estimatedPages: (count: number) => string;
      validationStatus: string;
      validRatio: (valid: number, total: number) => string;
      outputFormat: string;
      singlePdfDocument: string;
    };
    mergeCtaBottom: (count: number) => string;
    howItWorksTitle: string;
    howItWorksStep1: string;
    howItWorksStep2Before: string;
    howItWorksStep2After: string;
    howItWorksStep3Before: string;
    howItWorksStep3Highlight: string;
    howItWorksStep3After: string;
    howItWorksStep4Before: string;
    howItWorksStep4Highlight: string;
    howItWorksStep4After: string;
    footer: string;
    defaultMergedFileName: string;
    notifications: {
      mixedValidInvalid: (valid: number, invalid: number) => string;
      allInvalid: (invalid: number) => string;
      allValid: (valid: number) => string;
      listCleared: string;
      orderReversed: string;
      sortedAlphabetically: string;
      needTwoValidFiles: string;
      readingPdfFiles: string;
      historyMergeTitle: (fileName: string) => string;
      historyMergeNote: (count: number) => string;
      mergeSuccess: string;
      unknownError: string;
      mergeError: (msg: string) => string;
      loadedSourcesToMerge: (fileName: string, count: number) => string;
      loadedSingleToMerge: (fileName: string) => string;
      openedInSplit: (fileName: string) => string;
      openedInCompress: (fileName: string) => string;
      openedInRotate: (fileName: string) => string;
      loadedImagesToPdf: (fileName: string) => string;
    };
  }
> = {
  en: {
    headerTitle: 'PDF Tools & Editor',
    headerBadge: 'Unlimited / Local',
    headerSubtitle: 'Merge, Split, Compress, Rotate Pages, and Image to PDF',
    browserOnlyBadge: '100% Processed in Browser',
    mergeHeaderTitle: 'Merge PDF',
    mergeHeaderDescription: 'Combine multiple PDF documents into a single file in your chosen order.',
    prevTabsAria: 'Scroll tabs left',
    nextTabsAria: 'Scroll tabs right',
    tabs: {
      merge: 'Merge',
      split: 'Split',
      compress: 'Compress',
      rotate: 'Rotate',
      imageToPdf: 'Image to PDF',
      history: 'History',
    },
    close: 'Close',
    dropzoneAriaLabel: 'Upload PDF File',
    mergingHeading: 'Merging PDF Pages...',
    formatPercent: (progress) => `${progress}%`,
    queueHeading: (total) => `PDF Queue to Merge (${total})`,
    validBadge: (count) => `${count} valid`,
    invalidBadge: (count) => `${count} invalid`,
    queueDescription: 'Files will be merged sequentially from top to bottom. Click the arrows to reorder them.',
    mergeCta: (count) => `Merge PDFs in Order (${count})`,
    sortByNameTitle: 'Sort alphabetically by name',
    sortByNameLabel: 'A-Z',
    reverseOrderTitle: 'Reverse order',
    reverseOrderLabel: 'Reverse',
    clearLabel: 'Clear',
    metrics: {
      totalFileSize: 'Total File Size',
      totalPageCount: 'Total Page Count',
      estimatedPages: (count) => `${count} ${count === 1 ? 'Page' : 'Pages'} (Estimated)`,
      validationStatus: 'Validation Status',
      validRatio: (valid, total) => `${valid}/${total} Valid`,
      outputFormat: 'Output Format',
      singlePdfDocument: 'Single .PDF Document',
    },
    mergeCtaBottom: (count) => `Merge ${count} PDFs in Order`,
    howItWorksTitle: 'How Does PDF Merging Work?',
    howItWorksStep1: 'Drag and drop the PDF documents you want to merge or select them from your device.',
    howItWorksStep2Before: 'The ',
    howItWorksStep2After: ' order numbers shown in the list determine the page merging sequence.',
    howItWorksStep3Before: 'Use the up / down arrows to reorder files, or use the ',
    howItWorksStep3Highlight: 'A-Z / Reverse',
    howItWorksStep3After: ' buttons.',
    howItWorksStep4Before: 'When you click ',
    howItWorksStep4Highlight: '"Merge PDFs in Order"',
    howItWorksStep4After: ', all pages are compiled into a single PDF in your browser for immediate download.',
    footer: 'Local PDF Tools (Merge, Split, Compress, Rotate & Image to PDF) • Unlimited & Private in Browser',
    defaultMergedFileName: 'merged-document.pdf',
    notifications: {
      mixedValidInvalid: (valid, invalid) =>
        `${valid} valid ${valid === 1 ? 'PDF' : 'PDFs'} added; ${invalid} ${invalid === 1 ? 'file' : 'files'} failed validation.`,
      allInvalid: (invalid) =>
        `${invalid} ${invalid === 1 ? 'file' : 'files'} failed validation checks.`,
      allValid: (valid) =>
        `${valid} ${valid === 1 ? 'PDF' : 'PDFs'} successfully added to the queue.`,
      listCleared: 'PDF list cleared.',
      orderReversed: 'Order reversed.',
      sortedAlphabetically: 'Files sorted alphabetically.',
      needTwoValidFiles: 'You must upload at least 2 valid PDF files to merge.',
      readingPdfFiles: 'Reading PDF files...',
      historyMergeTitle: (fileName) => `Merge PDF (${fileName})`,
      historyMergeNote: (count) => `${count} PDFs merged`,
      mergeSuccess: 'All PDF pages were successfully merged in order!',
      unknownError: 'Unknown error',
      mergeError: (msg) => `Merge error: ${msg}`,
      loadedSourcesToMerge: (fileName, count) =>
        `Loaded ${count} source ${count === 1 ? 'file' : 'files'} from "${fileName}" into the Merge queue.`,
      loadedSingleToMerge: (fileName) => `Loaded "${fileName}" into the Merge queue.`,
      openedInSplit: (fileName) => `Opened "${fileName}" in the Split tool.`,
      openedInCompress: (fileName) => `Opened "${fileName}" in the Compress tool.`,
      openedInRotate: (fileName) => `Opened "${fileName}" in the Rotate Pages tool.`,
      loadedImagesToPdf: (fileName) =>
        `Loaded source images from "${fileName}" into the Image to PDF tool.`,
    },
  },
  tr: {
    headerTitle: 'PDF Araçları & Düzenleyici',
    headerBadge: 'Sınırsız / Yerel',
    headerSubtitle: 'Birleştirme, Bölme, Sıkıştırma, Sayfa Döndürme ve Fotoğraftan PDF',
    browserOnlyBadge: '%100 Tarayıcıda İşlenir',
    mergeHeaderTitle: 'PDF Birleştirme',
    mergeHeaderDescription: 'Birden fazla PDF belgesini seçtiğiniz sırayla tek bir dosyada birleştirin.',
    prevTabsAria: 'Sekmeleri sola kaydır',
    nextTabsAria: 'Sekmeleri sağa kaydır',
    tabs: {
      merge: 'Birleştir',
      split: 'Böl',
      compress: 'Sıkıştır',
      rotate: 'Döndür',
      imageToPdf: 'Fotoğraftan PDF',
      history: 'Geçmiş',
    },
    close: 'Kapat',
    dropzoneAriaLabel: 'PDF Dosyası Yükleme',
    mergingHeading: 'PDF Sayfaları Birleştiriliyor...',
    formatPercent: (progress) => `%${progress}`,
    queueHeading: (total) => `Birleştirilecek PDF Listesi (${total})`,
    validBadge: (count) => `${count} geçerli`,
    invalidBadge: (count) => `${count} geçersiz`,
    queueDescription: 'Dosyalar yukarıdan aşağıya doğru sıralı olarak birleştirilecektir. Sıralamayı değiştirmek için oklara tıklayabilirsiniz.',
    mergeCta: (count) => `PDF'leri Sıralı Birleştir (${count})`,
    sortByNameTitle: 'Ada göre alfabetik sırala',
    sortByNameLabel: 'A-Z',
    reverseOrderTitle: 'Sırayı tersine çevir',
    reverseOrderLabel: 'Ters Çevir',
    clearLabel: 'Temizle',
    metrics: {
      totalFileSize: 'Toplam Dosya Hacmi',
      totalPageCount: 'Toplam Sayfa Sayısı',
      estimatedPages: (count) => `${count} Sayfa (Tahmini)`,
      validationStatus: 'Doğrulama Durumu',
      validRatio: (valid, total) => `${valid}/${total} Geçerli`,
      outputFormat: 'Çıktı Formatı',
      singlePdfDocument: 'Tekil .PDF Belgesi',
    },
    mergeCtaBottom: (count) => `Sıralı Olarak ${count} PDF'i Birleştir`,
    howItWorksTitle: 'PDF Birleştirme Nasıl Çalışır?',
    howItWorksStep1: 'Birleştirmek istediğiniz PDF belgelerini sürükleyip bırakın veya cihazınızdan seçin.',
    howItWorksStep2Before: 'Listede görünen ',
    howItWorksStep2After: ' sıra numaraları sayfaların birleşme sırasını belirler.',
    howItWorksStep3Before: 'Yukarı / Aşağı oklarıyla dosyaların yerini değiştirebilir veya ',
    howItWorksStep3Highlight: 'A-Z / Ters Çevir',
    howItWorksStep3After: ' butonlarını kullanabilirsiniz.',
    howItWorksStep4Before: '',
    howItWorksStep4Highlight: '"PDF\'leri Sıralı Birleştir"',
    howItWorksStep4After: ' butonuna tıkladığınızda tüm sayfalar tek bir PDF olarak tarayıcınızda derlenir ve hemen indirebilirsiniz.',
    footer: 'Yerel PDF Araçları (Birleştirme, Bölme, Sıkıştırma, Döndürme & Fotoğraftan PDF) • Sınırsız & Tarayıcıda Güvenli',
    defaultMergedFileName: 'birlestirilmis-dokuman.pdf',
    notifications: {
      mixedValidInvalid: (valid, invalid) =>
        `${valid} geçerli PDF eklendi; ${invalid} dosya doğrulanamadı.`,
      allInvalid: (invalid) => `${invalid} dosya doğrulama testlerini geçemedi.`,
      allValid: (valid) => `${valid} adet PDF başarıyla sıraya eklendi.`,
      listCleared: 'PDF listesi temizlendi.',
      orderReversed: 'Sıralama tersine çevrildi.',
      sortedAlphabetically: 'Dosyalar alfabetik olarak sıralandı.',
      needTwoValidFiles: 'Birleştirme yapabilmek için en az 2 geçerli PDF dosyası yüklemelisiniz.',
      readingPdfFiles: 'PDF dosyaları okunuyor...',
      historyMergeTitle: (fileName) => `PDF Birleştirme (${fileName})`,
      historyMergeNote: (count) => `${count} PDF birleştirildi`,
      mergeSuccess: 'Tüm PDF sayfaları başarıyla sıralı olarak birleştirildi!',
      unknownError: 'Bilinmeyen hata',
      mergeError: (msg) => `Birleştirme hatası: ${msg}`,
      loadedSourcesToMerge: (fileName, count) =>
        `"${fileName}" işlemindeki ${count} kaynak dosya Birleştirme sırasına yüklendi.`,
      loadedSingleToMerge: (fileName) => `"${fileName}" Birleştirme sırasına yüklendi.`,
      openedInSplit: (fileName) => `"${fileName}" Bölme aracında açıldı.`,
      openedInCompress: (fileName) => `"${fileName}" Sıkıştırma aracında açıldı.`,
      openedInRotate: (fileName) => `"${fileName}" Sayfa Döndürme aracında açıldı.`,
      loadedImagesToPdf: (fileName) =>
        `"${fileName}" kaynak görselleri Fotoğraftan PDF aracına yüklendi.`,
    },
  },
  de: {
    headerTitle: 'PDF-Werkzeuge & Editor',
    headerBadge: 'Unbegrenzt / Lokal',
    headerSubtitle: 'Zusammenführen, Aufteilen, Komprimieren, Seiten drehen und Bild zu PDF',
    browserOnlyBadge: '100 % lokal im Browser',
    mergeHeaderTitle: 'PDF zusammenführen',
    mergeHeaderDescription: 'Füge mehrere PDF-Dokumente in deiner gewünschten Reihenfolge zu einer Datei zusammen.',
    prevTabsAria: 'Tabs nach links verschieben',
    nextTabsAria: 'Tabs nach rechts verschieben',
    tabs: {
      merge: 'Verbinden',
      split: 'Teilen',
      compress: 'Komprimieren',
      rotate: 'Drehen',
      imageToPdf: 'Bild zu PDF',
      history: 'Verlauf',
    },
    close: 'Schließen',
    dropzoneAriaLabel: 'PDF-Datei hochladen',
    mergingHeading: 'PDF-Seiten werden zusammengeführt...',
    formatPercent: (progress) => `${progress}%`,
    queueHeading: (total) => `PDF-Liste zum Zusammenführen (${total})`,
    validBadge: (count) => `${count} gültig`,
    invalidBadge: (count) => `${count} ungültig`,
    queueDescription: 'Dateien werden der Reihe nach von oben nach unten zusammengeführt. Klicken Sie auf die Pfeile, um die Reihenfolge zu ändern.',
    mergeCta: (count) => `PDFs der Reihe nach zusammenführen (${count})`,
    sortByNameTitle: 'Alphabetisch nach Name sortieren',
    sortByNameLabel: 'A-Z',
    reverseOrderTitle: 'Reihenfolge umkehren',
    reverseOrderLabel: 'Umkehren',
    clearLabel: 'Leeren',
    metrics: {
      totalFileSize: 'Gesamtdateigröße',
      totalPageCount: 'Gesamtseitenzahl',
      estimatedPages: (count) => `${count} ${count === 1 ? 'Seite' : 'Seiten'} (Geschätzt)`,
      validationStatus: 'Validierungsstatus',
      validRatio: (valid, total) => `${valid}/${total} Gültig`,
      outputFormat: 'Ausgabeformat',
      singlePdfDocument: 'Einzelnes .PDF-Dokument',
    },
    mergeCtaBottom: (count) => `${count} PDFs der Reihe nach zusammenführen`,
    howItWorksTitle: 'Wie funktioniert das Zusammenführen von PDFs?',
    howItWorksStep1: 'Ziehen Sie die PDF-Dokumente, die Sie zusammenführen möchten, hierher oder wählen Sie sie von Ihrem Gerät aus.',
    howItWorksStep2Before: 'Die in der Liste angezeigten Positionsnummern ',
    howItWorksStep2After: ' bestimmen die Reihenfolge der Seiten beim Zusammenführen.',
    howItWorksStep3Before: 'Mit den Auf-/Ab-Pfeilen können Sie die Dateien neu anordnen oder die Schaltflächen ',
    howItWorksStep3Highlight: 'A-Z / Umkehren',
    howItWorksStep3After: ' verwenden.',
    howItWorksStep4Before: 'Wenn Sie auf ',
    howItWorksStep4Highlight: '„PDFs der Reihe nach zusammenführen“',
    howItWorksStep4After: ' klicken, werden alle Seiten direkt in Ihrem Browser zu einem einzigen PDF zusammengefügt und können sofort heruntergeladen werden.',
    footer: 'Lokale PDF-Werkzeuge (Zusammenführen, Aufteilen, Komprimieren, Drehen & Bild zu PDF) • Unbegrenzt & Sicher im Browser',
    defaultMergedFileName: 'zusammengefuegt.pdf',
    notifications: {
      mixedValidInvalid: (valid, invalid) =>
        `${valid} gültige ${valid === 1 ? 'PDF-Datei' : 'PDF-Dateien'} hinzugefügt; ${invalid} ${invalid === 1 ? 'Datei' : 'Dateien'} fehlgeschlagen.`,
      allInvalid: (invalid) =>
        `${invalid} ${invalid === 1 ? 'Datei hat' : 'Dateien haben'} die Validierungsprüfung nicht bestanden.`,
      allValid: (valid) =>
        `${valid} ${valid === 1 ? 'PDF' : 'PDFs'} erfolgreich zur Warteschlange hinzugefügt.`,
      listCleared: 'PDF-Liste geleert.',
      orderReversed: 'Reihenfolge umgekehrt.',
      sortedAlphabetically: 'Dateien alphabetisch sortiert.',
      needTwoValidFiles: 'Zum Zusammenführen müssen mindestens 2 gültige PDF-Dateien hochgeladen werden.',
      readingPdfFiles: 'PDF-Dateien werden gelesen...',
      historyMergeTitle: (fileName) => `PDF zusammenführen (${fileName})`,
      historyMergeNote: (count) => `${count} PDFs zusammengeführt`,
      mergeSuccess: 'Alle PDF-Seiten wurden erfolgreich der Reihe nach zusammengeführt!',
      unknownError: 'Unbekannter Fehler',
      mergeError: (msg) => `Fehler beim Zusammenführen: ${msg}`,
      loadedSourcesToMerge: (fileName, count) =>
        `${count} ${count === 1 ? 'Quelldatei' : 'Quelldateien'} aus "${fileName}" in die Zusammenführen-Warteschlange geladen.`,
      loadedSingleToMerge: (fileName) => `"${fileName}" in die Zusammenführen-Warteschlange geladen.`,
      openedInSplit: (fileName) => `"${fileName}" im Aufteilen-Werkzeug geöffnet.`,
      openedInCompress: (fileName) => `"${fileName}" im Komprimieren-Werkzeug geöffnet.`,
      openedInRotate: (fileName) => `"${fileName}" im Seiten-drehen-Werkzeug geöffnet.`,
      loadedImagesToPdf: (fileName) =>
        `Quellbilder aus "${fileName}" im Bild-zu-PDF-Werkzeug geladen.`,
    },
  },
};

export default function PdfToolsApp() {
  const { locale } = useLanguage();
  const copy = COPY[locale];

  const [activeTab, setActiveTab] = useState<AppTab>('merge');

  useEffect(() => {
    const parseTab = (raw: string | null | undefined): AppTab | null => {
      if (!raw) return null;
      const normalized = raw === 'image-to-pdf' ? 'image_to_pdf' : raw;
      const allowed: AppTab[] = ['merge', 'split', 'compress', 'rotate', 'image_to_pdf', 'history'];
      return allowed.includes(normalized as AppTab) ? (normalized as AppTab) : null;
    };

    const syncFromUrl = () => {
      const tab = parseTab(new URLSearchParams(window.location.search).get('tab'));
      if (tab) setActiveTab(tab);
    };

    syncFromUrl();

    const handleToolTab = (e: Event) => {
      const detail = (e as CustomEvent<{ slug?: string; tab?: string }>).detail;
      if (detail?.slug !== 'pdf-tools') return;
      const tab = parseTab(detail.tab);
      if (tab) setActiveTab(tab);
    };

    window.addEventListener('site:set-tool-tab', handleToolTab);
    window.addEventListener('popstate', syncFromUrl);
    return () => {
      window.removeEventListener('site:set-tool-tab', handleToolTab);
      window.removeEventListener('popstate', syncFromUrl);
    };
  }, []);

  const [config, setConfig] = useState<ValidationConfig>(DEFAULT_CONFIG);
  const [files, setFiles] = useState<PDFFileItem[]>([]);
  const [previewItem, setPreviewItem] = useState<PDFFileItem | null>(null);
  const [isMerging, setIsMerging] = useState<boolean>(false);
  const [mergeProgress, setMergeProgress] = useState<number>(0);
  const [mergeStepText, setMergeStepText] = useState<string>('');
  const [mergedResult, setMergedResult] = useState<MergedPDFResult | null>(null);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  // States for opening history items in tools
  const [initialSplitFile, setInitialSplitFile] = useState<File | null>(null);
  const [initialCompressFiles, setInitialCompressFiles] = useState<File[]>([]);
  const [initialRotateFile, setInitialRotateFile] = useState<File | null>(null);
  const [initialImageFiles, setInitialImageFiles] = useState<File[]>([]);

  const showNotification = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification((current) => (current?.message === message ? null : current));
    }, 4000);
  }, []);

  // Handle incoming files for merge tab
  const handleFilesSelected = useCallback(
    async (incomingFiles: File[]) => {
      if (incomingFiles.length === 0) return;

      const filesToProcess = config.allowMultiple
        ? incomingFiles
        : [incomingFiles[0]];

      const currentNames = files.map((f) => f.name);
      const newItems: PDFFileItem[] = [];

      let validCount = 0;
      let invalidCount = 0;

      for (const file of filesToProcess) {
        const validation = await validateAndInspectPDF(file, config, currentNames);
        const item = createPDFFileItem(file, validation);
        newItems.push(item);
        if (item.isValid) {
          validCount++;
          currentNames.push(file.name);
        } else {
          invalidCount++;
        }
      }

      setFiles((prev) => (config.allowMultiple ? [...prev, ...newItems] : newItems));

      if (invalidCount > 0 && validCount > 0) {
        showNotification(
          'info',
          copy.notifications.mixedValidInvalid(validCount, invalidCount)
        );
      } else if (invalidCount > 0) {
        showNotification('error', copy.notifications.allInvalid(invalidCount));
      } else {
        showNotification(
          'success',
          copy.notifications.allValid(validCount)
        );
      }
    },
    [config, files, showNotification, copy]
  );

  // Remove single file
  const handleRemoveFile = (id: string) => {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((f) => f.id !== id);
    });
  };

  // Clear all files
  const handleClearAll = () => {
    files.forEach((f) => {
      if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
    });
    setFiles([]);
    setMergedResult(null);
    showNotification('info', copy.notifications.listCleared);
  };

  // Move item up in the list
  const handleMoveUp = (index: number) => {
    if (index <= 0) return;
    setFiles((prev) => {
      const updated = [...prev];
      const temp = updated[index];
      updated[index] = updated[index - 1];
      updated[index - 1] = temp;
      return updated;
    });
  };

  // Move item down in the list
  const handleMoveDown = (index: number) => {
    if (index >= files.length - 1) return;
    setFiles((prev) => {
      const updated = [...prev];
      const temp = updated[index];
      updated[index] = updated[index + 1];
      updated[index + 1] = temp;
      return updated;
    });
  };

  // Invert order
  const handleReverseOrder = () => {
    setFiles((prev) => [...prev].reverse());
    showNotification('info', copy.notifications.orderReversed);
  };

  // Sort alphabetically by filename
  const handleSortByName = () => {
    setFiles((prev) =>
      [...prev].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
    );
    showNotification('info', copy.notifications.sortedAlphabetically);
  };

  // Perform Merge using pdf-lib
  const handleMergePDFs = async () => {
    const validFiles = files.filter((f) => f.isValid);
    if (validFiles.length < 2) {
      showNotification('error', copy.notifications.needTwoValidFiles);
      return;
    }

    try {
      setIsMerging(true);
      setMergeProgress(10);
      setMergeStepText(copy.notifications.readingPdfFiles);

      const result = await mergePDFs(
        validFiles,
        copy.defaultMergedFileName,
        (prog, stepText) => {
          setMergeProgress(prog);
          setMergeStepText(stepText);
        }
      );

      setMergedResult(result);
      setFiles((prev) =>
        prev.map((f) => (f.isValid ? { ...f, status: 'completed' } : f))
      );

      // Save to History
      try {
        await addHistoryItem({
          category: 'merge',
          title: copy.notifications.historyMergeTitle(result.fileName),
          fileName: result.fileName,
          fileBlob: result.blob,
          fileSize: result.totalSize,
          formattedSize: result.formattedSize,
          pageCount: result.totalPageCount,
          metadata: {
            notes: copy.notifications.historyMergeNote(validFiles.length),
          },
          sourceFiles: validFiles.map((f) => ({
            name: f.name,
            size: f.size,
            type: f.file.type,
            blob: f.file,
          })),
        });
      } catch (histErr) {
        console.error('Failed to save history:', histErr);
      }

      showNotification('success', copy.notifications.mergeSuccess);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : copy.notifications.unknownError;
      showNotification('error', copy.notifications.mergeError(msg));
    } finally {
      setIsMerging(false);
    }
  };

  // Open history item into appropriate tool
  const handleOpenInTool = async (
    targetTab: AppTab,
    fileBlob: Blob,
    fileName: string,
    sourceFiles?: HistorySourceFile[]
  ) => {
    if (targetTab === 'merge') {
      files.forEach((f) => {
        if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
      });
      if (mergedResult?.url) {
        URL.revokeObjectURL(mergedResult.url);
      }
      setMergedResult(null);

      if (sourceFiles && sourceFiles.length > 0) {
        const reconstructed: File[] = [];
        for (const sf of sourceFiles) {
          if (sf.blob) {
            reconstructed.push(new File([sf.blob], sf.name, { type: sf.type || 'application/pdf' }));
          }
        }
        if (reconstructed.length > 0) {
          const newItems: PDFFileItem[] = [];
          const currentNames: string[] = [];
          for (const file of reconstructed) {
            const validation = await validateAndInspectPDF(file, config, currentNames);
            const item = createPDFFileItem(file, validation);
            newItems.push(item);
            if (item.isValid) {
              currentNames.push(file.name);
            }
          }
          setFiles(newItems);
          setActiveTab('merge');
          showNotification('info', copy.notifications.loadedSourcesToMerge(fileName, reconstructed.length));
          return;
        }
      }
      const single = new File([fileBlob], fileName, { type: 'application/pdf' });
      const validation = await validateAndInspectPDF(single, config, []);
      const item = createPDFFileItem(single, validation);
      setFiles([item]);
      setActiveTab('merge');
      showNotification('info', copy.notifications.loadedSingleToMerge(fileName));
    } else if (targetTab === 'split') {
      const file = new File([fileBlob], fileName, { type: 'application/pdf' });
      setInitialSplitFile(file);
      setActiveTab('split');
      showNotification('info', copy.notifications.openedInSplit(fileName));
    } else if (targetTab === 'compress') {
      const file = new File([fileBlob], fileName, { type: 'application/pdf' });
      setInitialCompressFiles([file]);
      setActiveTab('compress');
      showNotification('info', copy.notifications.openedInCompress(fileName));
    } else if (targetTab === 'rotate') {
      const file = new File([fileBlob], fileName, { type: 'application/pdf' });
      setInitialRotateFile(file);
      setActiveTab('rotate');
      showNotification('info', copy.notifications.openedInRotate(fileName));
    } else if (targetTab === 'image_to_pdf') {
      if (sourceFiles && sourceFiles.length > 0) {
        const imgFiles: File[] = [];
        for (const sf of sourceFiles) {
          if (sf.blob) {
            imgFiles.push(new File([sf.blob], sf.name, { type: sf.blob.type || 'image/jpeg' }));
          }
        }
        if (imgFiles.length > 0) {
          setInitialImageFiles(imgFiles);
          setActiveTab('image_to_pdf');
          showNotification('info', copy.notifications.loadedImagesToPdf(fileName));
          return;
        }
      }
      setActiveTab('image_to_pdf');
    }
  };

  // Reset merge to start fresh
  const handleResetMerge = () => {
    if (mergedResult?.url) {
      URL.revokeObjectURL(mergedResult.url);
    }
    setMergedResult(null);
    setFiles((prev) =>
      prev.map((f) => (f.isValid ? { ...f, status: 'ready' } : f))
    );
  };

  // Aggregate stats for merge
  const totalFiles = files.length;
  const validFiles = files.filter((f) => f.isValid);
  const invalidFiles = files.filter((f) => !f.isValid);
  const totalSizeBytes = files.reduce((acc, f) => acc + f.size, 0);
  const totalEstimatedPages = validFiles.reduce((acc, f) => acc + (f.pageCount || 1), 0);

  const tabItems = [
    ['merge', 'tab-merge', Combine, copy.tabs.merge],
    ['split', 'tab-split', Scissors, copy.tabs.split],
    ['compress', 'tab-compress', Minimize2, copy.tabs.compress],
    ['rotate', 'tab-rotate', RotateCw, copy.tabs.rotate],
    ['image_to_pdf', 'tab-image-to-pdf', ImageIcon, copy.tabs.imageToPdf],
    ['history', 'tab-history', History, copy.tabs.history],
  ] as const;

  const tabListRef = useRef<HTMLDivElement>(null);
  const [tabScrollState, setTabScrollState] = useState({
    hasOverflow: false,
    canLeft: false,
    canRight: false,
  });

  const syncTabScrollState = useCallback(() => {
    const el = tabListRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setTabScrollState({
      hasOverflow: maxScroll > 2,
      canLeft: el.scrollLeft > 2,
      canRight: maxScroll - el.scrollLeft > 2,
    });
  }, []);

  useEffect(() => {
    syncTabScrollState();
    const el = tabListRef.current;
    if (!el) return;
    const ro = new ResizeObserver(syncTabScrollState);
    ro.observe(el);
    window.addEventListener('resize', syncTabScrollState);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncTabScrollState);
    };
  }, [syncTabScrollState, locale]);

  useEffect(() => {
    const el = tabListRef.current;
    const activeBtn = el?.querySelector<HTMLButtonElement>('[data-active="true"]');
    if (el && activeBtn) {
      const targetLeft = activeBtn.offsetLeft - (el.clientWidth - activeBtn.clientWidth) / 2;
      el.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
      const timer = setTimeout(syncTabScrollState, 220);
      return () => clearTimeout(timer);
    }
  }, [activeTab, syncTabScrollState]);

  const activeTabIndex = tabItems.findIndex(([key]) => key === activeTab);

  const handleTabArrow = (direction: -1 | 1) => {
    const el = tabListRef.current;
    if (el && tabScrollState.hasOverflow) {
      el.scrollBy({ left: direction * 200, behavior: 'smooth' });
      setTimeout(syncTabScrollState, 220);
      return;
    }
    const nextIdx = activeTabIndex + direction;
    if (nextIdx >= 0 && nextIdx < tabItems.length) {
      setActiveTab(tabItems[nextIdx][0]);
    }
  };

  const canStepLeft = tabScrollState.hasOverflow ? tabScrollState.canLeft : activeTabIndex > 0;
  const canStepRight = tabScrollState.hasOverflow
    ? tabScrollState.canRight
    : activeTabIndex < tabItems.length - 1;

  return (
    <div className="pdf-tools-scope flex flex-col font-sans text-fg">
      <div id="app-root" className="flex flex-col">
        {/* Arrow-navigated Tab Bar (no scrollbar) */}
        <div
          id="main-header"
          className="flex items-center gap-1.5 border-b border-line pb-1"
        >
          <button
            type="button"
            onClick={() => handleTabArrow(-1)}
            disabled={!canStepLeft}
            aria-label={copy.prevTabsAria}
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-md border border-line bg-bg text-muted transition-colors hover:border-muted hover:text-fg disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ChevronLeft className="size-4" />
          </button>

          <div
            ref={tabListRef}
            onScroll={syncTabScrollState}
            className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden"
          >
            {tabItems.map(([tabKey, tabId, Icon, label]) => {
              const isActive = activeTab === tabKey;
              return (
                <button
                  key={tabKey}
                  id={tabId}
                  type="button"
                  data-active={isActive ? 'true' : 'false'}
                  onClick={() => setActiveTab(tabKey)}
                  className={`flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap border-b-2 px-3 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
                    isActive
                      ? 'border-fg font-medium text-fg'
                      : 'border-transparent text-muted hover:text-fg'
                  }`}
                >
                  <Icon className="size-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => handleTabArrow(1)}
            disabled={!canStepRight}
            aria-label={copy.nextTabsAria}
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-md border border-line bg-bg text-muted transition-colors hover:border-muted hover:text-fg disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        {/* Main Content Area */}
        <div id="main-content" className="flex-1 w-full pt-5 space-y-6">
          {/* Floating Notification Toast */}
          {notification && (
            <div
              id="notification-toast"
              className={`
                p-3.5 rounded-xl border text-xs flex items-center justify-between transition-all shadow-lg
                ${
                  notification.type === 'success'
                    ? 'bg-emerald-950/90 border-emerald-800 text-emerald-200'
                    : notification.type === 'error'
                    ? 'bg-rose-950/90 border-rose-800 text-rose-200'
                    : 'bg-indigo-950/90 border-indigo-800 text-indigo-200'
                }
              `}
            >
              <div className="flex items-center gap-2">
                {notification.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                ) : notification.type === 'error' ? (
                  <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                ) : (
                  <Info className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                )}
                <span>{notification.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setNotification(null)}
                className="text-neutral-400 hover:text-neutral-200 ml-3 text-xs"
              >
                {copy.close}
              </button>
            </div>
          )}

          {/* TAB 1: PDF MERGE */}
          {activeTab === 'merge' && (
            <div className="space-y-6 animate-fadeIn">
              {/* View Header (Unified across all PDF Tools tabs) */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-neutral-900/50 border border-neutral-800">
                <div>
                  <h2 className="text-base font-semibold text-neutral-100 flex items-center gap-2">
                    <Combine className="w-5 h-5 text-indigo-400 shrink-0" />
                    <span>{copy.mergeHeaderTitle}</span>
                  </h2>
                  <p className="text-xs text-neutral-400 mt-1">
                    {copy.mergeHeaderDescription}
                  </p>
                </div>
              </div>

              {/* Show Merged Result Prominently if Available */}
              {mergedResult && (
                <MergeResultCard
                  result={mergedResult}
                  onReset={handleResetMerge}
                  onPreview={() =>
                    setPreviewItem({
                      id: 'merged_preview',
                      file: new File([mergedResult.blob], mergedResult.fileName, {
                        type: 'application/pdf',
                      }),
                      name: mergedResult.fileName,
                      size: mergedResult.totalSize,
                      formattedSize: mergedResult.formattedSize,
                      lastModified: mergedResult.createdAt,
                      previewUrl: mergedResult.url,
                      status: 'completed',
                      progress: 100,
                      errors: [],
                      isValid: true,
                      pageCount: mergedResult.totalPageCount,
                    })
                  }
                />
              )}

              {/* Validation Configuration Accordion/Panel */}
              <ValidationConfigPanel
                config={config}
                onChange={setConfig}
                disabled={isMerging}
              />

              {/* Drag-and-Drop Area */}
              <section id="dropzone-section" aria-label={copy.dropzoneAriaLabel}>
                <PDFDropzone
                  onFilesSelected={handleFilesSelected}
                  config={config}
                  disabled={isMerging}
                />
              </section>

              {/* Merge Progress Overlay / Card during merging */}
              {isMerging && (
                <div
                  id="merge-progress-card"
                  className="p-6 rounded-2xl bg-indigo-950/40 border border-indigo-800/80 space-y-4 animate-pulse"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <RotateCw className="w-5 h-5 text-indigo-400 animate-spin" />
                      <div>
                        <h3 className="text-sm font-semibold text-neutral-100">
                          {copy.mergingHeading}
                        </h3>
                        <p className="text-xs text-indigo-300 font-mono mt-0.5">{mergeStepText}</p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-indigo-400 font-mono">
                      {copy.formatPercent(mergeProgress)}
                    </span>
                  </div>

                  <div className="w-full bg-neutral-800 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-indigo-500 h-2 rounded-full transition-all duration-300 ease-out"
                      style={{ width: `${mergeProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Selected Files Section & Sequencing Controls */}
              {totalFiles > 0 && (
                <section id="selected-files-section" className="space-y-4 pt-2">
                  {/* Header & Sequencing Actions */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-neutral-800">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-neutral-100">
                          {copy.queueHeading(totalFiles)}
                        </h3>

                        {validFiles.length > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-950 text-emerald-400 border border-emerald-800">
                            {copy.validBadge(validFiles.length)}
                          </span>
                        )}

                        {invalidFiles.length > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-rose-950 text-rose-400 border border-rose-800">
                            {copy.invalidBadge(invalidFiles.length)}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-neutral-400">
                        {copy.queueDescription}
                      </p>
                    </div>

                    {/* Sorting & Merge CTA Button */}
                    <div className="flex items-center gap-2 flex-wrap">
                      {validFiles.length >= 2 && (
                        <button
                          id="btn-merge-all"
                          type="button"
                          onClick={handleMergePDFs}
                          disabled={isMerging || validFiles.length < 2}
                          className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition-colors flex items-center gap-2 shadow-lg disabled:opacity-50"
                        >
                          <Combine className="w-4 h-4" />
                          <span>{copy.mergeCta(validFiles.length)}</span>
                        </button>
                      )}

                      <button
                        id="btn-sort-name"
                        type="button"
                        onClick={handleSortByName}
                        disabled={isMerging}
                        title={copy.sortByNameTitle}
                        className="px-2.5 py-2 rounded-xl text-xs font-medium bg-neutral-900 border border-neutral-800 hover:border-neutral-700 text-neutral-300 transition-colors flex items-center gap-1.5"
                      >
                        <ArrowDownUp className="w-3.5 h-3.5 text-neutral-400" />
                        <span>{copy.sortByNameLabel}</span>
                      </button>

                      <button
                        id="btn-reverse-order"
                        type="button"
                        onClick={handleReverseOrder}
                        disabled={isMerging}
                        title={copy.reverseOrderTitle}
                        className="px-2.5 py-2 rounded-xl text-xs font-medium bg-neutral-900 border border-neutral-800 hover:border-neutral-700 text-neutral-300 transition-colors flex items-center gap-1.5"
                      >
                        <ArrowUpDown className="w-3.5 h-3.5 text-neutral-400" />
                        <span>{copy.reverseOrderLabel}</span>
                      </button>

                      <button
                        id="btn-clear-all"
                        type="button"
                        onClick={handleClearAll}
                        disabled={isMerging}
                        className="px-2.5 py-2 rounded-xl text-xs font-medium bg-neutral-900 border border-neutral-800 hover:border-neutral-700 text-neutral-300 hover:text-rose-400 transition-colors flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{copy.clearLabel}</span>
                      </button>
                    </div>
                  </div>

                  {/* Metrics Overview Bar */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3.5 rounded-xl bg-neutral-900/60 border border-neutral-800">
                      <span className="text-[11px] text-neutral-400 block">{copy.metrics.totalFileSize}</span>
                      <span className="text-xs font-semibold text-neutral-200 flex items-center gap-1 mt-1">
                        <HardDrive className="w-3.5 h-3.5 text-indigo-400" />
                        {formatFileSize(totalSizeBytes)}
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-neutral-900/60 border border-neutral-800">
                      <span className="text-[11px] text-neutral-400 block">{copy.metrics.totalPageCount}</span>
                      <span className="text-xs font-semibold text-neutral-200 flex items-center gap-1 mt-1">
                        <Layers className="w-3.5 h-3.5 text-indigo-400" />
                        {copy.metrics.estimatedPages(totalEstimatedPages)}
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-neutral-900/60 border border-neutral-800">
                      <span className="text-[11px] text-neutral-400 block">{copy.metrics.validationStatus}</span>
                      <span className="text-xs font-semibold text-neutral-200 flex items-center gap-1 mt-1">
                        <FileCheck2 className="w-3.5 h-3.5 text-emerald-400" />
                        {copy.metrics.validRatio(validFiles.length, totalFiles)}
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-neutral-900/60 border border-neutral-800">
                      <span className="text-[11px] text-neutral-400 block">{copy.metrics.outputFormat}</span>
                      <span className="text-xs font-semibold text-neutral-200 flex items-center gap-1 mt-1">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                        {copy.metrics.singlePdfDocument}
                      </span>
                    </div>
                  </div>

                  {/* Reorderable File Cards List */}
                  <div id="pdf-cards-list" className="space-y-3">
                    {files.map((fileItem, index) => (
                      <PDFFileCard
                        key={fileItem.id}
                        item={fileItem}
                        index={index}
                        totalCount={files.length}
                        onRemove={handleRemoveFile}
                        onPreview={(item) => setPreviewItem(item)}
                        onMoveUp={handleMoveUp}
                        onMoveDown={handleMoveDown}
                      />
                    ))}
                  </div>

                  {/* Merge CTA at bottom of long list */}
                  {validFiles.length >= 2 && (
                    <div className="pt-2 flex items-center justify-center">
                      <button
                        id="btn-merge-all-bottom"
                        type="button"
                        onClick={handleMergePDFs}
                        disabled={isMerging}
                        className="w-full sm:w-auto px-8 py-3 rounded-xl text-sm font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-xl flex items-center justify-center gap-2"
                      >
                        <Combine className="w-5 h-5" />
                        <span>{copy.mergeCtaBottom(validFiles.length)}</span>
                      </button>
                    </div>
                  )}
                </section>
              )}

              {/* Empty State Instruction Note */}
              {totalFiles === 0 && !mergedResult && (
                <div
                  id="empty-state-card"
                  className="p-5 rounded-2xl bg-neutral-900/40 border border-neutral-800/80 text-neutral-400 text-xs flex items-start gap-3"
                >
                  <Info className="w-4 h-4 text-indigo-400 flex-shrink-0 mt-0.5" />
                  <div className="space-y-1.5">
                    <p className="font-medium text-neutral-200 text-sm">
                      {copy.howItWorksTitle}
                    </p>
                    <ul className="list-disc list-inside text-neutral-400 space-y-1 text-xs">
                      <li>{copy.howItWorksStep1}</li>
                      <li>
                        {copy.howItWorksStep2Before}
                        <code className="text-neutral-200">#1, #2, #3</code>
                        {copy.howItWorksStep2After}
                      </li>
                      <li>
                        {copy.howItWorksStep3Before}
                        <strong>{copy.howItWorksStep3Highlight}</strong>
                        {copy.howItWorksStep3After}
                      </li>
                      <li>
                        {copy.howItWorksStep4Before}
                        <strong>{copy.howItWorksStep4Highlight}</strong>
                        {copy.howItWorksStep4After}
                      </li>
                    </ul>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: PDF SPLIT */}
          {activeTab === 'split' && (
            <SplitView
              onNotify={showNotification}
              initialFile={initialSplitFile}
            />
          )}

          {/* TAB 3: PDF COMPRESS */}
          {activeTab === 'compress' && (
            <CompressView
              onNotify={showNotification}
              initialFiles={initialCompressFiles}
            />
          )}

          {/* TAB 4: PDF ROTATE */}
          {activeTab === 'rotate' && (
            <RotateView
              onNotify={showNotification}
              initialFile={initialRotateFile}
            />
          )}

          {/* TAB 5: IMAGE TO PDF */}
          {activeTab === 'image_to_pdf' && (
            <ImageToPdfView
              onNotify={showNotification}
              onPreviewPDF={(item) => setPreviewItem(item)}
              initialFiles={initialImageFiles}
            />
          )}

          {/* TAB 6: HISTORY */}
          {activeTab === 'history' && (
            <HistoryView
              onNotify={showNotification}
              onPreviewPDF={(item) => setPreviewItem(item)}
              onOpenInTool={handleOpenInTool}
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          )}
        </div>
      </div>

      {/* PDF Inspection / Preview Modal */}
      <PDFPreviewModal item={previewItem} onClose={() => setPreviewItem(null)} />
    </div>
  );
}
