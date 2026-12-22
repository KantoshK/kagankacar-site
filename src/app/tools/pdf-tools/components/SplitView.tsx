import React, { useState, useEffect } from 'react';
import {
  Scissors,
  Download,
  FileCheck2,
  Layers,
  Sparkles,
  Plus,
  Trash2,
  Eye,
  CheckCircle2,
  Loader2,
  Archive,
  ExternalLink,
  RefreshCw,
  ListFilter,
  CheckSquare,
  Square,
  FileText,
  ArrowRight,
  Split,
  ZoomIn,
  ZoomOut,
  X
} from 'lucide-react';
import { PDFFileItem, SplitPDFResult, SplitRangeDefinition } from '../types';
import {
  formatFileSize,
  splitPDF,
  parsePageRangeString,
  createZipOfSplitFiles
} from '../utils/fileHelpers';
import { loadAllThumbnailsProgressively } from '../utils/pdfPreviewHelper';
import { PDFDropzone } from './PDFDropzone';
import { PDFDocument } from 'pdf-lib';
import { HardDrive } from 'lucide-react';
import { addHistoryItem } from '../utils/historyDb';
import { useLanguage } from '@/components/LanguageProvider';
import type { Locale } from '@/lib/i18n';

interface SplitViewProps {
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
  onOpenGoogleDrive?: (onSelect: (files: File[]) => void) => void;
  onSaveToDrive?: (blob: Blob, fileName: string) => void;
  initialFile?: File | null;
}

type SplitMode = 'range' | 'select' | 'every_page';

interface PageItem {
  pageNumber: number;
  thumbnailUrl?: string;
  selected: boolean;
}

interface SplitMessages {
  defaultPartName: string;
  partPrefix: string;
  fallbackPartPrefix: string;
  selectedOutputPrefix: string;
  selectedFallbackPrefix: string;
  quickSplitPrefix: string;
  pageFilePrefix: string;
  zipDefaultBase: string;
  zipSuffix: string;
  invalidPdfError: string;
  detectingPageCount: string;
  noPagesFoundError: string;
  loadedSuccess: (fileName: string, pageCount: number) => string;
  fileReadError: (message?: string) => string;
  minOneRangeInfo: string;
  validatingRules: string;
  rangeStartGreaterThanEndError: (rangeIndex: number, fromPage: number, toPage: number) => string;
  rangeNoValidPagesError: (rangeIndex: number) => string;
  selectAtLeastOnePageError: string;
  noSplitGroupsError: string;
  historyTitle: (fileName: string) => string;
  splitSuccess: (fileCount: number) => string;
  splitFailed: (message?: string) => string;
  zipSuccess: string;
  zipError: (message?: string) => string;
  headerTitle: string;
  headerSubtitle: string;
  preparingPreviews: string;
  multiSplitZipBadge: string;
  totalLabel: string;
  pageCountText: (count: number) => string;
  chooseDifferentFile: string;
  modeRangeTitle: string;
  modeRangeDesc: string;
  modeSelectTitle: string;
  modeSelectDesc: string;
  modeEveryPageTitle: string;
  modeEveryPageDesc: (totalPages: number) => string;
  rangeConfigTitle: string;
  visualBlocksBtn: string;
  quickTextBtn: string;
  fileNamePlaceholder: string;
  pageLabel: string;
  rangeTotalPages: (count: number) => string;
  removeRangeTitle: string;
  addNewRange: string;
  quickTextLabel: string;
  quickTextPlaceholder: string;
  quickTextHintPrefix: string;
  quickTextHintExample: string;
  quickTextHintSuffix: string;
  selectedPagesLabel: string;
  selectAll: string;
  clearSelection: string;
  oddPages: string;
  evenPages: string;
  extractModeAriaLabel: string;
  extractSingleCombined: string;
  extractIndividualFiles: string;
  pageNumberLabel: (pageNumber: number) => string;
  loadingThumbnail: string;
  zoomInspectTitle: string;
  oneFileBadge: string;
  actionEveryPage: (totalPages: number) => string;
  actionSelect: (selectedCount: number) => string;
  actionRange: string;
  formatPercent: (value: number) => string;
  resultTitle: string;
  filesReadyBadge: (count: number) => string;
  resultSubtitle: (fileName: string) => string;
  downloadAllZip: string;
  partPagesSummary: (pageCount: number, pageNumbers: number[]) => string;
  saveToDriveTitle: string;
  downloadBtn: string;
  previewTitle: string;
  splitAnotherPdf: string;
  modalPreviewTitle: (pageNumber: number) => string;
  zoomOutTitle: string;
  zoomInTitle: string;
  closeModalTitle: string;
  loadingPageImage: string;
  previousPageBtn: string;
  pageOfTotal: (pageNumber: number, totalPages: number) => string;
  nextPageBtn: string;
  helperReadingPdf: string;
  helperCreatingPart: (current: number, total: number, name: string) => string;
  helperSplitCompleted: string;
  helperEmptyRangeError: string;
  helperInvalidRangeError: (part: string) => string;
  helperInvalidPageError: (part: string) => string;
  helperOutOfBoundsRangeError: (maxPages: number) => string;
}

const SPLIT_MESSAGES: Record<Locale, SplitMessages> = {
  en: {
    defaultPartName: 'Part_1',
    partPrefix: 'part',
    fallbackPartPrefix: 'part',
    selectedOutputPrefix: 'selected_pages',
    selectedFallbackPrefix: 'selected',
    quickSplitPrefix: 'split',
    pageFilePrefix: 'page',
    zipDefaultBase: 'split_pdf',
    zipSuffix: 'all_parts',
    invalidPdfError: 'Please select a valid PDF document.',
    detectingPageCount: 'Detecting PDF page count...',
    noPagesFoundError: 'No pages found in the PDF document.',
    loadedSuccess: (fileName, pageCount) =>
      `"${fileName}" (${pageCount} ${pageCount === 1 ? 'page' : 'pages'}) loaded. You can choose a split mode.`,
    fileReadError: (message) => `File read error: ${message || 'Unknown error'}`,
    minOneRangeInfo: 'At least one range must remain.',
    validatingRules: 'Validating split rules...',
    rangeStartGreaterThanEndError: (rangeIndex, fromPage, toPage) =>
      `For Range ${rangeIndex}, Start Page (${fromPage}) cannot be greater than End Page (${toPage}).`,
    rangeNoValidPagesError: (rangeIndex) => `No valid pages selected for Range ${rangeIndex}.`,
    selectAtLeastOnePageError: 'Please select at least one page to export.',
    noSplitGroupsError: 'Could not create any page groups to split.',
    historyTitle: (fileName) => `Split PDF (${fileName})`,
    splitSuccess: (fileCount) =>
      `PDF split successfully! Created ${fileCount} ${fileCount === 1 ? 'file' : 'files'} in total.`,
    splitFailed: (message) => `PDF split failed: ${message || 'Unknown error'}`,
    zipSuccess: 'All split PDF files downloaded as a ZIP archive.',
    zipError: (message) => `Failed to create ZIP: ${message || 'Unknown error'}`,
    headerTitle: 'Split PDF & Extract Pages',
    headerSubtitle:
      'Extract pages from your uploaded PDF by defining ranges, selecting pages individually, or turning every page into a separate file.',
    preparingPreviews: 'Preparing Page Previews',
    multiSplitZipBadge: 'Multi-Split & ZIP Supported',
    totalLabel: 'Total',
    pageCountText: (count) => `${count} ${count === 1 ? 'Page' : 'Pages'}`,
    chooseDifferentFile: 'Choose Different File',
    modeRangeTitle: 'Split by Ranges',
    modeRangeDesc: 'Split into parts by specifying page ranges (e.g. 1-5, 6-10).',
    modeSelectTitle: 'Select Pages Individually',
    modeSelectDesc: 'Click on visual thumbnails to extract the pages you want.',
    modeEveryPageTitle: 'Split Every Page into a PDF',
    modeEveryPageDesc: (totalPages) =>
      `Convert each page (${totalPages} ${totalPages === 1 ? 'file' : 'files'}) into a separate 1-page PDF.`,
    rangeConfigTitle: 'Page Range Configuration',
    visualBlocksBtn: 'Visual Blocks',
    quickTextBtn: 'Quick Text (1-5, 8, 11-14)',
    fileNamePlaceholder: 'File Name...',
    pageLabel: 'Page',
    rangeTotalPages: (count) => `(${count} ${count === 1 ? 'Page' : 'Pages'} total)`,
    removeRangeTitle: 'Remove Range',
    addNewRange: 'Add New Range',
    quickTextLabel: 'Enter Page Numbers or Ranges to Extract:',
    quickTextPlaceholder: 'Example: 1-3, 5, 8-12',
    quickTextHintPrefix: 'Example: Entering "',
    quickTextHintExample: '1-4, 7, 9-12',
    quickTextHintSuffix: '" extracts pages 1, 2, 3, 4, 7, 9, 10, 11, 12 into a single new PDF.',
    selectedPagesLabel: 'Selected Pages:',
    selectAll: 'Select All',
    clearSelection: 'Clear',
    oddPages: 'Odd Pages',
    evenPages: 'Even Pages',
    extractModeAriaLabel: 'Extraction output mode',
    extractSingleCombined: 'Combine Selected into One PDF',
    extractIndividualFiles: 'Save Each Selected Page as a Separate PDF',
    pageNumberLabel: (pageNumber) => `Page ${pageNumber}`,
    loadingThumbnail: 'Loading',
    zoomInspectTitle: 'Zoom & Inspect',
    oneFileBadge: '1 File',
    actionEveryPage: (totalPages) =>
      `Split Every Page into a PDF (${totalPages} ${totalPages === 1 ? 'File' : 'Files'})`,
    actionSelect: (selectedCount) =>
      `Export Selected Pages (${selectedCount} ${selectedCount === 1 ? 'Page' : 'Pages'})`,
    actionRange: 'Split PDF by Ranges',
    formatPercent: (value) => `${value}%`,
    resultTitle: 'PDF Split Completed Successfully!',
    filesReadyBadge: (count) => `${count} ${count === 1 ? 'File' : 'Files'} Ready`,
    resultSubtitle: (fileName) =>
      `Download the extracted parts from "${fileName}" individually below or all together as a ZIP archive.`,
    downloadAllZip: 'Download All as ZIP',
    partPagesSummary: (pageCount, pageNumbers) =>
      `${pageCount} ${pageCount === 1 ? 'Page' : 'Pages'} (${pageNumbers.join(', ')})`,
    saveToDriveTitle: 'Save to Google Drive',
    downloadBtn: 'Download',
    previewTitle: 'Preview',
    splitAnotherPdf: 'Split Another PDF',
    modalPreviewTitle: (pageNumber) => `Page ${pageNumber} Detailed Preview`,
    zoomOutTitle: 'Zoom Out',
    zoomInTitle: 'Zoom In',
    closeModalTitle: 'Close',
    loadingPageImage: 'Loading page preview...',
    previousPageBtn: '← Previous Page',
    pageOfTotal: (pageNumber, totalPages) => `Page ${pageNumber} / ${totalPages}`,
    nextPageBtn: 'Next Page →',
    helperReadingPdf: 'Reading original PDF file...',
    helperCreatingPart: (current, total, name) => `Creating part ${current}/${total}: ${name}...`,
    helperSplitCompleted: 'PDF split completed successfully!',
    helperEmptyRangeError: 'Please enter a valid page range (e.g. 1-3, 5, 8-10).',
    helperInvalidRangeError: (part) => `Invalid range definition: "${part}". Example format: 1-5 or 3, 7`,
    helperInvalidPageError: (part) => `Invalid page number: "${part}".`,
    helperOutOfBoundsRangeError: (maxPages) =>
      `No valid pages found between 1 and ${maxPages} in the specified range.`,
  },
  tr: {
    defaultPartName: 'Bolum_1',
    partPrefix: 'kisim',
    fallbackPartPrefix: 'parca',
    selectedOutputPrefix: 'secili_sayfalar',
    selectedFallbackPrefix: 'secili',
    quickSplitPrefix: 'ayrilmis',
    pageFilePrefix: 'sayfa',
    zipDefaultBase: 'bolunmus_pdf',
    zipSuffix: 'tum_parcalar',
    invalidPdfError: 'Lütfen geçerli bir PDF belgesi seçin.',
    detectingPageCount: 'PDF sayfası sayısı tespit ediliyor...',
    noPagesFoundError: 'PDF belgesinde sayfa bulunamadı.',
    loadedSuccess: (fileName, pageCount) =>
      `"${fileName}" (${pageCount} sayfa) yüklendi. Bölme modunu seçebilirsiniz.`,
    fileReadError: (message) => `Dosya okuma hatası: ${message || 'Bilinmeyen hata'}`,
    minOneRangeInfo: 'En az bir aralık kalmalıdır.',
    validatingRules: 'Bölme kuralları doğrulanıyor...',
    rangeStartGreaterThanEndError: (rangeIndex, fromPage, toPage) =>
      `Aralık ${rangeIndex} için Başlangıç Sayfası (${fromPage}), Bitiş Sayfasından (${toPage}) büyük olamaz.`,
    rangeNoValidPagesError: (rangeIndex) => `Aralık ${rangeIndex} için geçerli sayfa seçilmedi.`,
    selectAtLeastOnePageError: 'Lütfen dışa aktarılacak en az bir sayfa seçin.',
    noSplitGroupsError: 'Bölünecek sayfa grubu oluşturulamadı.',
    historyTitle: (fileName) => `PDF Bölme (${fileName})`,
    splitSuccess: (fileCount) =>
      `PDF başarıyla bölündü! Toplam ${fileCount} dosya oluşturuldu.`,
    splitFailed: (message) => `PDF bölme başarısız: ${message || 'Bilinmeyen hata'}`,
    zipSuccess: 'Tüm ayrılmış PDF dosyaları ZIP paketi olarak indirildi.',
    zipError: (message) => `ZIP oluşturulamadı: ${message || 'Bilinmeyen hata'}`,
    headerTitle: 'PDF Bölme ve Sayfa Ayıklama (Split)',
    headerSubtitle:
      "Yüklediğiniz PDF'in sayfalarını aralık belirleyerek, tek tek seçerek veya her sayfayı bağımsız bir dosya yaparak ayıklayın.",
    preparingPreviews: 'Sayfa Önizlemeleri Hazırlanıyor',
    multiSplitZipBadge: 'Çoklu Bölme & ZIP Destekli',
    totalLabel: 'Toplam',
    pageCountText: (count) => `${count} Sayfa`,
    chooseDifferentFile: 'Farklı Dosya Seç',
    modeRangeTitle: 'Aralıklar ile Böl',
    modeRangeDesc: 'Sayfa aralıkları belirleyerek (örn: 1-5, 6-10) parçalara ayırın.',
    modeSelectTitle: 'Sayfaları Tek Tek Seç',
    modeSelectDesc: 'Görsel küçük resimlere tıklayarak istediğiniz sayfaları ayıklayın.',
    modeEveryPageTitle: 'Tüm Sayfaları Ayrı PDF Yap',
    modeEveryPageDesc: (totalPages) =>
      `Her sayfayı (${totalPages} dosya) 1'er sayfalık bağımsız PDF'e dönüştürün.`,
    rangeConfigTitle: 'Sayfa Aralıkları Yapılandırması',
    visualBlocksBtn: 'Görsel Bloklar',
    quickTextBtn: 'Hızlı Metin (1-5, 8, 11-14)',
    fileNamePlaceholder: 'Dosya Adı...',
    pageLabel: 'Sayfa',
    rangeTotalPages: (count) => `(Toplam ${count} Sayfa)`,
    removeRangeTitle: 'Aralığı Kaldır',
    addNewRange: 'Yeni Aralık Ekle',
    quickTextLabel: 'Çıkarılacak Sayfa Numaralarını veya Aralıklarını Girin:',
    quickTextPlaceholder: 'Örnek: 1-3, 5, 8-12',
    quickTextHintPrefix: 'Örnek: "',
    quickTextHintExample: '1-4, 7, 9-12',
    quickTextHintSuffix:
      '" girildiğinde 1, 2, 3, 4, 7, 9, 10, 11, 12 numaralı sayfalar ayıklanıp tek bir yeni PDF yapılacaktır.',
    selectedPagesLabel: 'Seçilen Sayfalar:',
    selectAll: 'Tümünü Seç',
    clearSelection: 'Temizle',
    oddPages: 'Tek Sayfalar',
    evenPages: 'Çift Sayfalar',
    extractModeAriaLabel: 'Dışa aktarma modu',
    extractSingleCombined: 'Seçilenleri Tek PDF Olarak Birleştir',
    extractIndividualFiles: 'Her Seçili Sayfayı Ayrı PDF Yap',
    pageNumberLabel: (pageNumber) => `Sayfa ${pageNumber}`,
    loadingThumbnail: 'Yükleniyor',
    zoomInspectTitle: 'Büyüt ve İncele',
    oneFileBadge: '1 Dosya',
    actionEveryPage: (totalPages) => `Her Sayfayı Ayrı PDF Yap (${totalPages} Dosya)`,
    actionSelect: (selectedCount) => `Seçili Sayfaları Dışa Aktar (${selectedCount} Sayfa)`,
    actionRange: 'Aralıklara Göre PDF Böl',
    formatPercent: (value) => `%${value}`,
    resultTitle: 'PDF Bölme Başarıyla Tamamlandı!',
    filesReadyBadge: (count) => `${count} Dosya Hazır`,
    resultSubtitle: (fileName) =>
      `"${fileName}" dosyasından ayrılan parçaları aşağıdan tek tek veya tek tıkla topluca ZIP olarak indirebilirsiniz.`,
    downloadAllZip: 'Tümünü ZIP Olarak İndir',
    partPagesSummary: (pageCount, pageNumbers) => `${pageCount} Sayfa (${pageNumbers.join(', ')})`,
    saveToDriveTitle: "Google Drive'a Kaydet",
    downloadBtn: 'İndir',
    previewTitle: 'Önizle',
    splitAnotherPdf: 'Yeni Bir PDF Böl',
    modalPreviewTitle: (pageNumber) => `Sayfa ${pageNumber} Detaylı Önizleme`,
    zoomOutTitle: 'Uzaklaştır',
    zoomInTitle: 'Yakınlaştır',
    closeModalTitle: 'Kapat',
    loadingPageImage: 'Sayfa görüntüsü yükleniyor...',
    previousPageBtn: '← Önceki Sayfa',
    pageOfTotal: (pageNumber, totalPages) => `Sayfa ${pageNumber} / ${totalPages}`,
    nextPageBtn: 'Sonraki Sayfa →',
    helperReadingPdf: 'Orijinal PDF dosyası okunuyor...',
    helperCreatingPart: (current, total, name) => `Bölüm ${current}/${total} oluşturuluyor: ${name}...`,
    helperSplitCompleted: 'PDF bölme işlemi başarıyla tamamlandı!',
    helperEmptyRangeError: 'Lütfen geçerli bir sayfa aralığı girin (örn: 1-3, 5, 8-10).',
    helperInvalidRangeError: (part) => `Geçersiz aralık tanımı: "${part}". Örnek format: 1-5 veya 3, 7`,
    helperInvalidPageError: (part) => `Geçersiz sayfa numarası: "${part}".`,
    helperOutOfBoundsRangeError: (maxPages) =>
      `Belirtilen aralıkta 1 ile ${maxPages} arasında geçerli sayfa bulunamadı.`,
  },
  de: {
    defaultPartName: 'Teil_1',
    partPrefix: 'teil',
    fallbackPartPrefix: 'teil',
    selectedOutputPrefix: 'ausgewaehlte_seiten',
    selectedFallbackPrefix: 'ausgewaehlt',
    quickSplitPrefix: 'geteilt',
    pageFilePrefix: 'seite',
    zipDefaultBase: 'geteilte_pdf',
    zipSuffix: 'alle_teile',
    invalidPdfError: 'Bitte wähle ein gültiges PDF-Dokument aus.',
    detectingPageCount: 'Seitenzahl der PDF wird ermittelt...',
    noPagesFoundError: 'Keine Seiten im PDF-Dokument gefunden.',
    loadedSuccess: (fileName, pageCount) =>
      `„${fileName}“ (${pageCount} ${pageCount === 1 ? 'Seite' : 'Seiten'}) geladen. Du kannst jetzt einen Teilungsmodus wählen.`,
    fileReadError: (message) => `Fehler beim Lesen der Datei: ${message || 'Unbekannter Fehler'}`,
    minOneRangeInfo: 'Mindestens ein Bereich muss bestehen bleiben.',
    validatingRules: 'Teilungsregeln werden überprüft...',
    rangeStartGreaterThanEndError: (rangeIndex, fromPage, toPage) =>
      `Für Bereich ${rangeIndex} darf die Startseite (${fromPage}) nicht größer als die Endseite (${toPage}) sein.`,
    rangeNoValidPagesError: (rangeIndex) => `Keine gültigen Seiten für Bereich ${rangeIndex} ausgewählt.`,
    selectAtLeastOnePageError: 'Bitte wähle mindestens eine Seite zum Exportieren aus.',
    noSplitGroupsError: 'Es konnten keine Seitengruppen zum Teilen erstellt werden.',
    historyTitle: (fileName) => `PDF teilen (${fileName})`,
    splitSuccess: (fileCount) =>
      `PDF erfolgreich geteilt! Insgesamt ${fileCount} ${fileCount === 1 ? 'Datei' : 'Dateien'} erstellt.`,
    splitFailed: (message) => `PDF-Teilung fehlgeschlagen: ${message || 'Unbekannter Fehler'}`,
    zipSuccess: 'Alle geteilten PDF-Dateien wurden als ZIP-Archiv heruntergeladen.',
    zipError: (message) => `ZIP konnte nicht erstellt werden: ${message || 'Unbekannter Fehler'}`,
    headerTitle: 'PDF teilen & Seiten extrahieren',
    headerSubtitle:
      'Extrahiere Seiten aus deiner hochgeladenen PDF durch Seitenbereiche, Einzelauswahl oder indem du jede Seite als eigene Datei speicherst.',
    preparingPreviews: 'Seitenvorschauen werden erstellt',
    multiSplitZipBadge: 'Mehrfach-Teilung & ZIP unterstützt',
    totalLabel: 'Insgesamt',
    pageCountText: (count) => `${count} ${count === 1 ? 'Seite' : 'Seiten'}`,
    chooseDifferentFile: 'Andere Datei wählen',
    modeRangeTitle: 'Nach Bereichen teilen',
    modeRangeDesc: 'Durch Festlegen von Seitenbereichen (z. B. 1-5, 6-10) in Teile zerlegen.',
    modeSelectTitle: 'Seiten einzeln auswählen',
    modeSelectDesc: 'Klicke auf die Vorschauen, um die gewünschten Seiten zu extrahieren.',
    modeEveryPageTitle: 'Jede Seite als eigene PDF',
    modeEveryPageDesc: (totalPages) =>
      `Wandle jede Seite (${totalPages} ${totalPages === 1 ? 'Datei' : 'Dateien'}) in eine eigene 1-seitige PDF um.`,
    rangeConfigTitle: 'Seitenbereichs-Konfiguration',
    visualBlocksBtn: 'Visuelle Blöcke',
    quickTextBtn: 'Schnelltext (1-5, 8, 11-14)',
    fileNamePlaceholder: 'Dateiname...',
    pageLabel: 'Seite',
    rangeTotalPages: (count) => `(Insgesamt ${count} ${count === 1 ? 'Seite' : 'Seiten'})`,
    removeRangeTitle: 'Bereich entfernen',
    addNewRange: 'Neuen Bereich hinzufügen',
    quickTextLabel: 'Gib die zu extrahierenden Seitenzahlen oder Bereiche ein:',
    quickTextPlaceholder: 'Beispiel: 1-3, 5, 8-12',
    quickTextHintPrefix: 'Beispiel: Bei Eingabe von „',
    quickTextHintExample: '1-4, 7, 9-12',
    quickTextHintSuffix:
      '“ werden die Seiten 1, 2, 3, 4, 7, 9, 10, 11, 12 in eine einzige neue PDF extrahiert.',
    selectedPagesLabel: 'Ausgewählte Seiten:',
    selectAll: 'Alle auswählen',
    clearSelection: 'Auswahl aufheben',
    oddPages: 'Ungerade Seiten',
    evenPages: 'Gerade Seiten',
    extractModeAriaLabel: 'Ausgabemodus',
    extractSingleCombined: 'Ausgewählte in eine PDF zusammenführen',
    extractIndividualFiles: 'Jede ausgewählte Seite als eigene PDF speichern',
    pageNumberLabel: (pageNumber) => `Seite ${pageNumber}`,
    loadingThumbnail: 'Wird geladen',
    zoomInspectTitle: 'Vergrößern & ansehen',
    oneFileBadge: '1 Datei',
    actionEveryPage: (totalPages) =>
      `Jede Seite als eigene PDF (${totalPages} ${totalPages === 1 ? 'Datei' : 'Dateien'})`,
    actionSelect: (selectedCount) =>
      `Ausgewählte Seiten exportieren (${selectedCount} ${selectedCount === 1 ? 'Seite' : 'Seiten'})`,
    actionRange: 'PDF nach Bereichen teilen',
    formatPercent: (value) => `${value}%`,
    resultTitle: 'PDF-Teilung erfolgreich abgeschlossen!',
    filesReadyBadge: (count) => `${count} ${count === 1 ? 'Datei' : 'Dateien'} bereit`,
    resultSubtitle: (fileName) =>
      `Du kannst die extrahierten Teile aus „${fileName}“ unten einzeln oder gesammelt mit einem Klick als ZIP herunterladen.`,
    downloadAllZip: 'Alle als ZIP herunterladen',
    partPagesSummary: (pageCount, pageNumbers) =>
      `${pageCount} ${pageCount === 1 ? 'Seite' : 'Seiten'} (${pageNumbers.join(', ')})`,
    saveToDriveTitle: 'In Google Drive speichern',
    downloadBtn: 'Herunterladen',
    previewTitle: 'Vorschau',
    splitAnotherPdf: 'Weitere PDF teilen',
    modalPreviewTitle: (pageNumber) => `Seite ${pageNumber} Detailvorschau`,
    zoomOutTitle: 'Verkleinern',
    zoomInTitle: 'Vergrößern',
    closeModalTitle: 'Schließen',
    loadingPageImage: 'Seitenvorschau wird geladen...',
    previousPageBtn: '← Vorherige Seite',
    pageOfTotal: (pageNumber, totalPages) => `Seite ${pageNumber} / ${totalPages}`,
    nextPageBtn: 'Nächste Seite →',
    helperReadingPdf: 'Original-PDF-Datei wird gelesen...',
    helperCreatingPart: (current, total, name) => `Teil ${current}/${total} wird erstellt: ${name}...`,
    helperSplitCompleted: 'PDF-Teilung erfolgreich abgeschlossen!',
    helperEmptyRangeError: 'Bitte gib einen gültigen Seitenbereich ein (z. B. 1-3, 5, 8-10).',
    helperInvalidRangeError: (part) => `Ungültige Bereichsangabe: „${part}“. Beispielformat: 1-5 oder 3, 7`,
    helperInvalidPageError: (part) => `Ungültige Seitenzahl: „${part}“.`,
    helperOutOfBoundsRangeError: (maxPages) =>
      `Im angegebenen Bereich wurden keine gültigen Seiten zwischen 1 und ${maxPages} gefunden.`,
  },
};

function translateSplitStep(step: string, m: SplitMessages): string {
  if (step === 'Orijinal PDF dosyası okunuyor...') {
    return m.helperReadingPdf;
  }
  const partMatch = step.match(/^Bölüm (\d+)\/(\d+) oluşturuluyor: (.+)\.\.\.$/);
  if (partMatch) {
    return m.helperCreatingPart(Number(partMatch[1]), Number(partMatch[2]), partMatch[3]);
  }
  if (step === 'PDF bölme işlemi başarıyla tamamlandı!') {
    return m.helperSplitCompleted;
  }
  return step;
}

function translateRangeError(error: string, m: SplitMessages): string {
  if (error === 'Lütfen geçerli bir sayfa aralığı girin (örn: 1-3, 5, 8-10).') {
    return m.helperEmptyRangeError;
  }
  const invalidRangeMatch = error.match(/^Geçersiz aralık tanımı: "(.+)"\. Örnek format: 1-5 veya 3, 7$/);
  if (invalidRangeMatch) {
    return m.helperInvalidRangeError(invalidRangeMatch[1]);
  }
  const invalidPageMatch = error.match(/^Geçersiz sayfa numarası: "(.+)"\.$/);
  if (invalidPageMatch) {
    return m.helperInvalidPageError(invalidPageMatch[1]);
  }
  const outOfBoundsMatch = error.match(/^Belirtilen aralıkta 1 ile (\d+) arasında geçerli sayfa bulunamadı\.$/);
  if (outOfBoundsMatch) {
    return m.helperOutOfBoundsRangeError(Number(outOfBoundsMatch[1]));
  }
  return error;
}

export const SplitView: React.FC<SplitViewProps> = ({
  onNotify,
  onOpenGoogleDrive,
  onSaveToDrive,
  initialFile,
}) => {
  const { locale } = useLanguage();
  const m = SPLIT_MESSAGES[locale];

  const [fileItem, setFileItem] = useState<PDFFileItem | null>(null);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [pages, setPages] = useState<PageItem[]>([]);
  const [isLoadingThumbnails, setIsLoadingThumbnails] = useState(false);

  const [mode, setMode] = useState<SplitMode>('range');

  // Mode 1: Range input state
  const [rangeString, setRangeString] = useState<string>('');
  const [rangeDefinitions, setRangeDefinitions] = useState<SplitRangeDefinition[]>([
    { id: 'rng_1', name: SPLIT_MESSAGES[locale].defaultPartName, fromPage: 1, toPage: 1 },
  ]);
  const [rangeInputType, setRangeInputType] = useState<'visual_blocks' | 'quick_text'>('visual_blocks');

  // Mode 2: Selected pages single vs individual
  const [selectedExtractMode, setSelectedExtractMode] = useState<'single_combined' | 'individual_files'>('single_combined');
  const [selectedOutputName, setSelectedOutputName] = useState<string>('');

  // Processing & Result State
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressStep, setProgressStep] = useState('');
  const [result, setResult] = useState<SplitPDFResult | null>(null);
  const [isZipping, setIsZipping] = useState(false);

  // Zoom preview modal
  const [previewingPageNumber, setPreviewingPageNumber] = useState<number | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);

  // Handle file load
  const handleFilesSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      onNotify('error', m.invalidPdfError);
      return;
    }

    try {
      setIsProcessing(true);
      setProgress(15);
      setProgressStep(m.detectingPageCount);

      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
      const pageCount = pdfDoc.getPageCount();

      if (pageCount === 0) {
        throw new Error(m.noPagesFoundError);
      }

      setTotalPages(pageCount);

      const initialPages: PageItem[] = Array.from({ length: pageCount }, (_, i) => ({
        pageNumber: i + 1,
        selected: true,
      }));
      setPages(initialPages);

      const baseName = file.name.replace(/\.[^/.]+$/, '');
      const item: PDFFileItem = {
        id: `split_${Date.now()}`,
        file,
        name: file.name,
        size: file.size,
        formattedSize: formatFileSize(file.size),
        lastModified: file.lastModified,
        status: 'ready',
        progress: 0,
        errors: [],
        isValid: true,
        pageCount,
      };

      setFileItem(item);
      setSelectedOutputName(`${m.selectedOutputPrefix}_${baseName}`);
      setRangeDefinitions([
        {
          id: `rng_${Date.now()}_1`,
          name: `${baseName}_${m.partPrefix}_1`,
          fromPage: 1,
          toPage: Math.min(pageCount, Math.ceil(pageCount / 2)),
        },
        ...(pageCount > 1
          ? [
              {
                id: `rng_${Date.now()}_2`,
                name: `${baseName}_${m.partPrefix}_2`,
                fromPage: Math.min(pageCount, Math.ceil(pageCount / 2) + 1),
                toPage: pageCount,
              },
            ]
          : []),
      ]);
      setRangeString(`1-${pageCount}`);
      setResult(null);
      setIsProcessing(false);

      // Load thumbnails in background
      setIsLoadingThumbnails(true);
      loadAllThumbnailsProgressively(file, (pageNum, dataUrl) => {
        setPages((prev) =>
          prev.map((p) => (p.pageNumber === pageNum ? { ...p, thumbnailUrl: dataUrl } : p))
        );
      }).finally(() => {
        setIsLoadingThumbnails(false);
      });

      onNotify('success', m.loadedSuccess(file.name, pageCount));
    } catch (err: any) {
      setIsProcessing(false);
      onNotify('error', m.fileReadError(err?.message));
    }
  };

  useEffect(() => {
    if (initialFile) {
      handleFilesSelected([initialFile]);
    }
  }, [initialFile]);

  // Add a new range block
  const handleAddRangeBlock = () => {
    if (!fileItem) return;
    const baseName = fileItem.name.replace(/\.[^/.]+$/, '');
    const nextIdx = rangeDefinitions.length + 1;
    const lastDef = rangeDefinitions[rangeDefinitions.length - 1];
    const newFrom = lastDef ? Math.min(totalPages, lastDef.toPage + 1) : 1;
    const newTo = Math.min(totalPages, newFrom + 1);

    setRangeDefinitions((prev) => [
      ...prev,
      {
        id: `rng_${Date.now()}_${nextIdx}`,
        name: `${baseName}_${m.partPrefix}_${nextIdx}`,
        fromPage: newFrom,
        toPage: newTo,
      },
    ]);
  };

  // Remove range block
  const handleRemoveRangeBlock = (id: string) => {
    if (rangeDefinitions.length <= 1) {
      onNotify('info', m.minOneRangeInfo);
      return;
    }
    setRangeDefinitions((prev) => prev.filter((r) => r.id !== id));
  };

  // Page selection toggles
  const handleTogglePage = (pageNumber: number) => {
    setPages((prev) =>
      prev.map((p) => (p.pageNumber === pageNumber ? { ...p, selected: !p.selected } : p))
    );
  };

  const handleSelectAll = (select: boolean) => {
    setPages((prev) => prev.map((p) => ({ ...p, selected: select })));
  };

  const handleSelectOddEven = (type: 'odd' | 'even') => {
    setPages((prev) =>
      prev.map((p) => ({
        ...p,
        selected: type === 'odd' ? p.pageNumber % 2 !== 0 : p.pageNumber % 2 === 0,
      }))
    );
  };

  // Execute Split
  const handleExecuteSplit = async () => {
    if (!fileItem) return;

    try {
      setIsProcessing(true);
      setProgress(10);
      setProgressStep(m.validatingRules);

      let splitGroups: { name: string; pages: number[] }[] = [];
      const baseName = fileItem.name.replace(/\.[^/.]+$/, '');

      if (mode === 'range') {
        if (rangeInputType === 'quick_text') {
          const parsed = parsePageRangeString(rangeString, totalPages);
          if (parsed.error) {
            setIsProcessing(false);
            onNotify('error', translateRangeError(parsed.error, m));
            return;
          }
          splitGroups = [
            {
              name: `${m.quickSplitPrefix}_${baseName}`,
              pages: parsed.pages,
            },
          ];
        } else {
          // Visual blocks
          for (let i = 0; i < rangeDefinitions.length; i++) {
            const def = rangeDefinitions[i];
            if (def.fromPage > def.toPage) {
              setIsProcessing(false);
              onNotify('error', m.rangeStartGreaterThanEndError(i + 1, def.fromPage, def.toPage));
              return;
            }

            const groupPages: number[] = [];
            for (let p = def.fromPage; p <= def.toPage; p++) {
              if (p <= totalPages) groupPages.push(p);
            }

            if (groupPages.length === 0) {
              setIsProcessing(false);
              onNotify('error', m.rangeNoValidPagesError(i + 1));
              return;
            }

            splitGroups.push({
              name: def.name.trim() || `${baseName}_${m.fallbackPartPrefix}_${i + 1}`,
              pages: groupPages,
            });
          }
        }
      } else if (mode === 'select') {
        const selectedPages = pages.filter((p) => p.selected).map((p) => p.pageNumber);
        if (selectedPages.length === 0) {
          setIsProcessing(false);
          onNotify('error', m.selectAtLeastOnePageError);
          return;
        }

        if (selectedExtractMode === 'single_combined') {
          splitGroups = [
            {
              name: selectedOutputName.trim() || `${m.selectedFallbackPrefix}_${baseName}`,
              pages: selectedPages,
            },
          ];
        } else {
          // Individual files for each selected page
          splitGroups = selectedPages.map((pageNum) => ({
            name: `${baseName}_${m.pageFilePrefix}_${pageNum}`,
            pages: [pageNum],
          }));
        }
      } else if (mode === 'every_page') {
        // Every single page into its own PDF
        splitGroups = Array.from({ length: totalPages }, (_, idx) => ({
          name: `${baseName}_${m.pageFilePrefix}_${idx + 1}`,
          pages: [idx + 1],
        }));
      }

      if (splitGroups.length === 0) {
        setIsProcessing(false);
        onNotify('error', m.noSplitGroupsError);
        return;
      }

      const splitResult = await splitPDF(fileItem.file, splitGroups, (prog, step) => {
        setProgress(prog);
        setProgressStep(translateSplitStep(step, m));
      });

      setResult(splitResult);

      // Save each split part to History
      try {
        for (const f of splitResult.files) {
          await addHistoryItem({
            category: 'split',
            title: m.historyTitle(f.fileName),
            fileName: f.fileName,
            fileBlob: f.blob,
            fileSize: f.totalSize,
            formattedSize: f.formattedSize,
            pageCount: f.pageCount,
            sourceFiles: [{ name: fileItem.name, size: fileItem.size, blob: fileItem.file }],
          });
        }
      } catch (histErr) {
        console.error('Failed to save to history:', histErr);
      }

      onNotify('success', m.splitSuccess(splitResult.files.length));
    } catch (err: any) {
      onNotify('error', m.splitFailed(err?.message));
    } finally {
      setIsProcessing(false);
    }
  };

  // Download a single split part
  const handleDownloadSingle = (fileResult: any) => {
    const a = document.createElement('a');
    a.href = fileResult.url;
    a.download = fileResult.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Download all as ZIP
  const handleDownloadZip = async () => {
    if (!result) return;
    try {
      setIsZipping(true);
      const zipBlob = await createZipOfSplitFiles(result);
      const zipUrl = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = zipUrl;
      const baseName = fileItem?.name.replace(/\.[^/.]+$/, '') || m.zipDefaultBase;
      a.download = `${baseName}_${m.zipSuffix}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(zipUrl);
      onNotify('success', m.zipSuccess);
    } catch (err: any) {
      onNotify('error', m.zipError(err?.message));
    } finally {
      setIsZipping(false);
    }
  };

  // Reset entire view
  const handleReset = () => {
    if (result) {
      result.files.forEach((f) => URL.revokeObjectURL(f.url));
    }
    setFileItem(null);
    setTotalPages(0);
    setPages([]);
    setResult(null);
    setProgress(0);
  };

  const selectedCount = pages.filter((p) => p.selected).length;
  const activeModalPage = pages.find((p) => p.pageNumber === previewingPageNumber);

  return (
    <div id="split-view-container" className="space-y-6 animate-fadeIn">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-neutral-900/50 border border-neutral-800">
        <div>
          <h2 className="text-base font-semibold text-neutral-100 flex items-center gap-2">
            <Scissors className="w-5 h-5 text-indigo-400" />
            {m.headerTitle}
          </h2>
          <p className="text-xs text-neutral-400 mt-1">
            {m.headerSubtitle}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isLoadingThumbnails && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800 text-[11px] font-mono">
              <Loader2 className="w-3 h-3 animate-spin text-indigo-400" />
              {m.preparingPreviews}
            </span>
          )}
          <span className="px-3 py-1 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 text-[11px] font-mono">
            {m.multiSplitZipBadge}
          </span>
        </div>
      </div>

      {/* Upload Dropzone */}
      {!fileItem && !result && (
        <PDFDropzone
          onFilesSelected={handleFilesSelected}
          onOpenGoogleDrive={
            onOpenGoogleDrive ? () => onOpenGoogleDrive(handleFilesSelected) : undefined
          }
          config={{
            maxSizeInMB: 0,
            allowedMimeTypes: ['application/pdf'],
            allowedExtensions: ['.pdf'],
            maxFiles: 1,
            allowMultiple: false,
            verifyPdfHeader: true,
          }}
          disabled={isProcessing}
        />
      )}

      {/* Main Workspace when file is loaded */}
      {fileItem && !result && (
        <div className="space-y-6">
          {/* Loaded File Info Card */}
          <div className="p-4 rounded-xl bg-neutral-900 border border-neutral-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-indigo-950/70 border border-indigo-800/80 flex items-center justify-center text-indigo-400 flex-shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-neutral-200 truncate">{fileItem.name}</p>
                <p className="text-xs text-neutral-400 mt-0.5">
                  {m.totalLabel} <strong className="text-indigo-300">{m.pageCountText(totalPages)}</strong> • {fileItem.formattedSize}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-300 hover:text-rose-400 transition-colors flex items-center gap-1.5 self-start md:self-center"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{m.chooseDifferentFile}</span>
            </button>
          </div>

          {/* Mode Selector Tabs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-1.5 bg-neutral-900/70 border border-neutral-800 rounded-2xl">
            <button
              type="button"
              onClick={() => setMode('range')}
              className={`p-3.5 rounded-xl text-left transition-all flex items-start gap-3 ${
                mode === 'range'
                  ? 'bg-indigo-950/80 border border-indigo-600/90 text-white shadow-md'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/50 border border-transparent'
              }`}
            >
              <Split className={`w-5 h-5 mt-0.5 ${mode === 'range' ? 'text-indigo-400' : 'text-neutral-500'}`} />
              <div>
                <div className="text-xs font-bold text-neutral-200">{m.modeRangeTitle}</div>
                <div className="text-[11px] text-neutral-400 mt-0.5">
                  {m.modeRangeDesc}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMode('select')}
              className={`p-3.5 rounded-xl text-left transition-all flex items-start gap-3 ${
                mode === 'select'
                  ? 'bg-indigo-950/80 border border-indigo-600/90 text-white shadow-md'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/50 border border-transparent'
              }`}
            >
              <CheckSquare className={`w-5 h-5 mt-0.5 ${mode === 'select' ? 'text-indigo-400' : 'text-neutral-500'}`} />
              <div>
                <div className="text-xs font-bold text-neutral-200">{m.modeSelectTitle}</div>
                <div className="text-[11px] text-neutral-400 mt-0.5">
                  {m.modeSelectDesc}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMode('every_page')}
              className={`p-3.5 rounded-xl text-left transition-all flex items-start gap-3 ${
                mode === 'every_page'
                  ? 'bg-indigo-950/80 border border-indigo-600/90 text-white shadow-md'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/50 border border-transparent'
              }`}
            >
              <Layers className={`w-5 h-5 mt-0.5 ${mode === 'every_page' ? 'text-indigo-400' : 'text-neutral-500'}`} />
              <div>
                <div className="text-xs font-bold text-neutral-200">{m.modeEveryPageTitle}</div>
                <div className="text-[11px] text-neutral-400 mt-0.5">
                  {m.modeEveryPageDesc(totalPages)}
                </div>
              </div>
            </button>
          </div>

          {/* Mode 1: Range Definitions Panel */}
          {mode === 'range' && (
            <div className="p-5 rounded-2xl bg-neutral-900/50 border border-neutral-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-800">
                <div className="flex items-center gap-2">
                  <Split className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-semibold text-neutral-200 uppercase tracking-wider">
                    {m.rangeConfigTitle}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRangeInputType('visual_blocks')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      rangeInputType === 'visual_blocks'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-neutral-800 text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    {m.visualBlocksBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRangeInputType('quick_text')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      rangeInputType === 'quick_text'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-neutral-800 text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    {m.quickTextBtn}
                  </button>
                </div>
              </div>

              {rangeInputType === 'visual_blocks' ? (
                <div className="space-y-3">
                  {rangeDefinitions.map((rangeDef, index) => (
                    <div
                      key={rangeDef.id}
                      className="p-4 rounded-xl bg-neutral-900 border border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-indigo-950 border border-indigo-800 text-indigo-300 text-xs font-mono font-bold flex items-center justify-center">
                          {index + 1}
                        </span>
                        <input
                          type="text"
                          value={rangeDef.name}
                          onChange={(e) =>
                            setRangeDefinitions((prev) =>
                              prev.map((r) => (r.id === rangeDef.id ? { ...r, name: e.target.value } : r))
                            )
                          }
                          placeholder={m.fileNamePlaceholder}
                          aria-label={m.fileNamePlaceholder}
                          className="px-3 py-1.5 rounded-lg bg-neutral-800 border border-neutral-700 text-xs text-neutral-200 outline-none focus:border-indigo-500 w-44"
                        />
                      </div>

                      <div className="flex items-center gap-3 flex-wrap">
                        <div className="flex items-center gap-1.5 text-xs text-neutral-300">
                          <span>{m.pageLabel}</span>
                          <input
                            type="number"
                            min={1}
                            max={totalPages}
                            value={rangeDef.fromPage}
                            onChange={(e) =>
                              setRangeDefinitions((prev) =>
                                prev.map((r) =>
                                  r.id === rangeDef.id
                                    ? { ...r, fromPage: Math.max(1, Math.min(totalPages, parseInt(e.target.value) || 1)) }
                                    : r
                                )
                              )
                            }
                            className="w-16 px-2 py-1.5 rounded-lg bg-neutral-800 border border-neutral-700 text-center text-xs font-mono text-neutral-200 outline-none focus:border-indigo-500"
                          />
                          <ArrowRight className="w-3.5 h-3.5 text-neutral-500 mx-1" />
                          <span>{m.pageLabel}</span>
                          <input
                            type="number"
                            min={1}
                            max={totalPages}
                            value={rangeDef.toPage}
                            onChange={(e) =>
                              setRangeDefinitions((prev) =>
                                prev.map((r) =>
                                  r.id === rangeDef.id
                                    ? { ...r, toPage: Math.max(1, Math.min(totalPages, parseInt(e.target.value) || 1)) }
                                    : r
                                )
                              )
                            }
                            className="w-16 px-2 py-1.5 rounded-lg bg-neutral-800 border border-neutral-700 text-center text-xs font-mono text-neutral-200 outline-none focus:border-indigo-500"
                          />
                          <span className="text-neutral-500 text-[11px]">
                            {m.rangeTotalPages(Math.max(0, rangeDef.toPage - rangeDef.fromPage + 1))}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveRangeBlock(rangeDef.id)}
                          disabled={rangeDefinitions.length <= 1}
                          className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-rose-400 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                          title={m.removeRangeTitle}
                          aria-label={m.removeRangeTitle}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={handleAddRangeBlock}
                    className="w-full py-2.5 rounded-xl border border-dashed border-neutral-700 hover:border-indigo-500 bg-neutral-900/40 hover:bg-indigo-950/20 text-xs font-semibold text-neutral-300 hover:text-indigo-300 transition-all flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{m.addNewRange}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <label htmlFor="split-range-text" className="text-xs text-neutral-300 block">
                    {m.quickTextLabel}
                  </label>
                  <input
                    id="split-range-text"
                    type="text"
                    value={rangeString}
                    onChange={(e) => setRangeString(e.target.value)}
                    placeholder={m.quickTextPlaceholder}
                    className="w-full px-3.5 py-2 rounded-xl bg-neutral-900 border border-neutral-700 text-xs text-neutral-200 outline-none focus:border-indigo-500 font-mono"
                  />
                  <p className="text-[11px] text-neutral-500">
                    {m.quickTextHintPrefix}<strong>{m.quickTextHintExample}</strong>{m.quickTextHintSuffix}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Mode 2 & Mode 3: Interactive Visual Thumbnail Grid */}
          {(mode === 'select' || mode === 'every_page') && (
            <div className="p-5 rounded-2xl bg-neutral-900/50 border border-neutral-800 space-y-4">
              {mode === 'select' && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-800">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold text-neutral-200">
                      {m.selectedPagesLabel} <strong className="text-indigo-400 font-mono">{selectedCount} / {totalPages}</strong>
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleSelectAll(true)}
                        className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-[11px] text-neutral-300 transition-colors"
                      >
                        {m.selectAll}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectAll(false)}
                        className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-[11px] text-neutral-300 transition-colors"
                      >
                        {m.clearSelection}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectOddEven('odd')}
                        className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-[11px] text-neutral-300 transition-colors"
                      >
                        {m.oddPages}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectOddEven('even')}
                        className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-[11px] text-neutral-300 transition-colors"
                      >
                        {m.evenPages}
                      </button>
                    </div>
                  </div>

                  {/* Extract Option */}
                  <div className="flex items-center gap-2">
                    <select
                      value={selectedExtractMode}
                      onChange={(e: any) => setSelectedExtractMode(e.target.value)}
                      aria-label={m.extractModeAriaLabel}
                      className="px-3 py-1.5 rounded-lg bg-neutral-800 border border-neutral-700 text-xs text-neutral-200 outline-none focus:border-indigo-500"
                    >
                      <option value="single_combined">{m.extractSingleCombined}</option>
                      <option value="individual_files">{m.extractIndividualFiles}</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Thumbnails Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {pages.map((p) => {
                  const isSelected = mode === 'every_page' || p.selected;
                  return (
                    <div
                      key={p.pageNumber}
                      onClick={() => mode === 'select' && handleTogglePage(p.pageNumber)}
                      className={`p-2.5 rounded-xl border transition-all flex flex-col items-center group relative cursor-pointer ${
                        isSelected
                          ? 'bg-neutral-900 border-indigo-600/80 shadow-md ring-1 ring-indigo-500/30'
                          : 'bg-neutral-900/40 border-neutral-800 opacity-60 hover:opacity-100 hover:border-neutral-700'
                      }`}
                    >
                      {/* Thumbnail Container */}
                      <div className="w-full h-36 bg-neutral-950 rounded-lg border border-neutral-800 flex items-center justify-center p-1.5 relative overflow-hidden">
                        {p.thumbnailUrl ? (
                          <img
                            src={p.thumbnailUrl}
                            alt={m.pageNumberLabel(p.pageNumber)}
                            className="max-h-full max-w-full object-contain rounded pointer-events-none"
                          />
                        ) : (
                          <div className="flex flex-col items-center justify-center text-neutral-400 text-[10px]">
                            <Loader2 className="w-4 h-4 text-indigo-400 animate-spin mb-1" />
                            <span>{m.loadingThumbnail}</span>
                          </div>
                        )}

                        {/* Zoom Button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewingPageNumber(p.pageNumber);
                            setZoomLevel(1);
                          }}
                          className="absolute top-1.5 right-1.5 p-1 rounded bg-neutral-900/90 border border-neutral-700 text-neutral-300 hover:text-white hover:bg-indigo-600 transition-all opacity-0 group-hover:opacity-100 shadow"
                          title={m.zoomInspectTitle}
                          aria-label={m.zoomInspectTitle}
                        >
                          <Eye className="w-3 h-3" />
                        </button>

                        {/* Selected Check Indicator */}
                        {mode === 'select' && (
                          <div
                            className={`absolute top-1.5 left-1.5 w-5 h-5 rounded-md flex items-center justify-center transition-colors border ${
                              p.selected
                                ? 'bg-indigo-600 border-indigo-500 text-white'
                                : 'bg-neutral-900/80 border-neutral-700 text-transparent'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </div>
                        )}
                      </div>

                      {/* Footer Badge */}
                      <div className="w-full mt-2 flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-neutral-300">{m.pageNumberLabel(p.pageNumber)}</span>
                        {mode === 'every_page' && (
                          <span className="text-[10px] text-indigo-400 font-mono">{m.oneFileBadge}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Action Trigger Button */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              id="btn-execute-split"
              type="button"
              onClick={handleExecuteSplit}
              disabled={isProcessing || (mode === 'select' && selectedCount === 0)}
              className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors flex items-center gap-2 shadow-lg disabled:opacity-50"
            >
              <Scissors className="w-4 h-4" />
              <span>
                {mode === 'every_page'
                  ? m.actionEveryPage(totalPages)
                  : mode === 'select'
                  ? m.actionSelect(selectedCount)
                  : m.actionRange}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Progress Bar */}
      {isProcessing && (
        <div className="p-6 rounded-2xl bg-indigo-950/30 border border-indigo-800/60 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-neutral-200">{progressStep}</span>
            <span className="font-mono text-indigo-400 font-bold">{m.formatPercent(progress)}</span>
          </div>
          <div className="w-full bg-neutral-800 rounded-full h-2 overflow-hidden">
            <div
              className="bg-indigo-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Results Overview & Download Section */}
      {result && (
        <div id="split-results-panel" className="p-6 sm:p-8 rounded-2xl bg-emerald-950/20 border border-emerald-800/60 space-y-6 shadow-xl animate-fadeIn">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-3.5">
              <div className="w-12 h-12 rounded-xl bg-emerald-900/60 border border-emerald-700/80 flex items-center justify-center text-emerald-400 flex-shrink-0">
                <FileCheck2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-neutral-100 flex items-center gap-2">
                  {m.resultTitle}
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 text-xs font-semibold">
                    {m.filesReadyBadge(result.files.length)}
                  </span>
                </h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  {m.resultSubtitle(result.originalFileName)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {result.files.length > 1 && (
                <button
                  id="btn-download-split-zip"
                  type="button"
                  onClick={handleDownloadZip}
                  disabled={isZipping}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors flex items-center gap-2 shadow-md disabled:opacity-50"
                >
                  {isZipping ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Archive className="w-3.5 h-3.5" />}
                  <span>{m.downloadAllZip}</span>
                </button>
              )}
            </div>
          </div>

          {/* Cards Grid for Each Split Part */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {result.files.map((part, idx) => (
              <div
                key={part.id}
                className="p-4 rounded-xl bg-neutral-900 border border-neutral-800 hover:border-emerald-800/80 transition-all flex items-center justify-between gap-3 shadow"
              >
                <div className="flex items-center space-x-3 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-lg bg-neutral-800 border border-neutral-700 flex items-center justify-center text-emerald-400 font-mono text-xs font-bold flex-shrink-0">
                    #{idx + 1}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-neutral-200 truncate">{part.fileName}</p>
                    <div className="text-[11px] text-neutral-400 font-mono mt-0.5 flex items-center gap-2">
                      <span>{m.partPagesSummary(part.pageCount, part.pageNumbers)}</span>
                      <span>•</span>
                      <span className="text-emerald-400 font-bold">{part.formattedSize}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {onSaveToDrive && (
                    <button
                      type="button"
                      onClick={() => onSaveToDrive(part.blob, part.fileName)}
                      className="px-2.5 py-1.5 rounded-lg bg-indigo-950/70 border border-indigo-700/80 hover:bg-indigo-900 text-indigo-300 text-xs font-medium transition-colors flex items-center gap-1 cursor-pointer"
                      title={m.saveToDriveTitle}
                      aria-label={m.saveToDriveTitle}
                    >
                      <HardDrive className="w-3.5 h-3.5 text-indigo-400" />
                      <span className="hidden sm:inline">Drive</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDownloadSingle(part)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors flex items-center gap-1 shadow cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{m.downloadBtn}</span>
                  </button>

                  <a
                    href={part.url}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-colors"
                    title={m.previewTitle}
                    aria-label={m.previewTitle}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>

          {/* Action Footer */}
          <div className="flex items-center justify-end pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="text-xs text-neutral-400 hover:text-neutral-200 transition-colors flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{m.splitAnotherPdf}</span>
            </button>
          </div>
        </div>
      )}

      {/* Large Detailed Page Zoom Preview Modal */}
      {previewingPageNumber !== null && activeModalPage && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-neutral-800 flex items-center justify-between">
              <span className="font-semibold text-neutral-100 text-sm">
                {m.modalPreviewTitle(activeModalPage.pageNumber)}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setZoomLevel((z) => Math.max(0.75, z - 0.25))}
                  className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-colors"
                  title={m.zoomOutTitle}
                  aria-label={m.zoomOutTitle}
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-[11px] font-mono text-neutral-400 px-1">
                  {m.formatPercent(Math.round(zoomLevel * 100))}
                </span>
                <button
                  type="button"
                  onClick={() => setZoomLevel((z) => Math.min(2.5, z + 0.25))}
                  className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-colors"
                  title={m.zoomInTitle}
                  aria-label={m.zoomInTitle}
                >
                  <ZoomIn className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewingPageNumber(null)}
                  className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white transition-colors ml-2"
                  title={m.closeModalTitle}
                  aria-label={m.closeModalTitle}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 p-6 overflow-auto flex items-center justify-center bg-neutral-950 min-h-[400px]">
              {activeModalPage.thumbnailUrl ? (
                <img
                  src={activeModalPage.thumbnailUrl}
                  alt={m.pageNumberLabel(activeModalPage.pageNumber)}
                  className="max-h-[65vh] object-contain rounded-lg shadow-2xl transition-transform duration-300"
                  style={{ transform: `scale(${zoomLevel})` }}
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-neutral-400 text-xs">
                  <Loader2 className="w-8 h-8 text-indigo-400 animate-spin mb-2" />
                  <span>{m.loadingPageImage}</span>
                </div>
              )}
            </div>

            <div className="p-3 border-t border-neutral-800 bg-neutral-900/90 flex items-center justify-between text-xs text-neutral-400">
              <button
                type="button"
                disabled={activeModalPage.pageNumber <= 1}
                onClick={() => setPreviewingPageNumber((num) => (num && num > 1 ? num - 1 : num))}
                className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              >
                {m.previousPageBtn}
              </button>

              <span>
                {m.pageOfTotal(activeModalPage.pageNumber, totalPages)}
              </span>

              <button
                type="button"
                disabled={activeModalPage.pageNumber >= totalPages}
                onClick={() => setPreviewingPageNumber((num) => (num && num < totalPages ? num + 1 : num))}
                className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              >
                {m.nextPageBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
