import { PDFDocument, degrees } from 'pdf-lib';
import JSZip from 'jszip';
import type { Locale } from '@/lib/i18n';
import {
  ValidationConfig,
  FileValidationError,
  PDFFileItem,
  MergedPDFResult,
  CompressedPDFResult,
  CompressionOptions,
  RotatedPDFResult,
  PageRotationInfo,
  SplitPDFResult,
  SplitPDFFileResult
} from '../types';

function getActiveLocale(): Locale {
  if (typeof document !== 'undefined') {
    const lang = document.documentElement.lang;
    if (lang === 'en' || lang === 'tr' || lang === 'de') {
      return lang;
    }
  }
  return 'en';
}

const HELPER_TEXT: Record<
  Locale,
  {
    duplicateFile: (name: string) => string;
    invalidType: (exts: string) => string;
    exceedsSize: (size: string, maxMB: number) => string;
    corruptedHeader: string;
    defaultMergedFileName: string;
    noValidFilesToMerge: string;
    addingFile: (name: string, idx: number, total: number) => string;
    compilingMerged: string;
    completed: string;
    analyzingOriginal: string;
    optimizingStreams: string;
    optimizingPage: (idx: number, total: number) => string;
    cleaningMetadata: string;
    compilingCompressed: string;
    compressedPrefix: string;
    compressionCompleted: string;
    loadingDocument: string;
    applyingRotations: string;
    savingRotated: string;
    rotationCompleted: string;
    rotatedPrefix: string;
    emptyRange: string;
    invalidRangePart: (part: string) => string;
    invalidPageNumber: (part: string) => string;
    noValidPagesInRange: (maxPages: number) => string;
    readingOriginal: string;
    creatingSplitGroup: (idx: number, total: number, name: string) => string;
    splitCompleted: string;
  }
> = {
  en: {
    duplicateFile: (name) => `A file named "${name}" is already in the list.`,
    invalidType: (exts) => `Invalid file type. Only PDF documents (${exts}) are accepted.`,
    exceedsSize: (size, maxMB) => `File size (${size}) exceeds the maximum allowed limit of ${maxMB} MB.`,
    corruptedHeader: 'File content is not a valid PDF format (%PDF- signature missing).',
    defaultMergedFileName: 'merged-document.pdf',
    noValidFilesToMerge: 'No valid PDF files found to merge.',
    addingFile: (name, idx, total) => `Adding "${name}" (${idx}/${total})...`,
    compilingMerged: 'Compiling merged PDF file...',
    completed: 'Completed!',
    analyzingOriginal: 'Analyzing original PDF structure...',
    optimizingStreams: 'Optimizing pages and object streams...',
    optimizingPage: (idx, total) => `Optimizing page ${idx}/${total}...`,
    cleaningMetadata: 'Removing unnecessary metadata and trackers...',
    compilingCompressed: 'Compiling and saving compressed PDF...',
    compressedPrefix: 'compressed_',
    compressionCompleted: 'Compression completed!',
    loadingDocument: 'Loading PDF document...',
    applyingRotations: 'Applying page angles and orientations...',
    savingRotated: 'Saving rotated PDF file...',
    rotationCompleted: 'Rotation completed!',
    rotatedPrefix: 'rotated_',
    emptyRange: 'Please enter a valid page range (e.g., 1-3, 5, 8-10).',
    invalidRangePart: (part) => `Invalid range definition: "${part}". Example format: 1-5 or 3, 7`,
    invalidPageNumber: (part) => `Invalid page number: "${part}".`,
    noValidPagesInRange: (maxPages) => `No valid pages found between 1 and ${maxPages} in the specified range.`,
    readingOriginal: 'Reading original PDF file...',
    creatingSplitGroup: (idx, total, name) => `Creating part ${idx}/${total}: ${name}...`,
    splitCompleted: 'PDF splitting completed successfully!',
  },
  tr: {
    duplicateFile: (name) => `"${name}" isimli dosya listede zaten mevcut.`,
    invalidType: (exts) => `Geçersiz dosya tipi. Yalnızca PDF belgeleri (${exts}) kabul edilir.`,
    exceedsSize: (size, maxMB) => `Dosya boyutu (${size}), izin verilen maksimum sınır olan ${maxMB} MB'ı aşıyor.`,
    corruptedHeader: 'Dosya içeriği geçerli bir PDF formatında değil (%PDF- imzası eksik).',
    defaultMergedFileName: 'birlestirilmis-dokuman.pdf',
    noValidFilesToMerge: 'Birleştirilecek geçerli bir PDF dosyası bulunamadı.',
    addingFile: (name, idx, total) => `"${name}" ekleniyor (${idx}/${total})...`,
    compilingMerged: 'Birleştirilmiş PDF dosyası derleniyor...',
    completed: 'Tamamlandı!',
    analyzingOriginal: 'Orijinal PDF yapısı analiz ediliyor...',
    optimizingStreams: 'Sayfalar ve nesne akışları optimize ediliyor...',
    optimizingPage: (idx, total) => `Sayfa ${idx}/${total} optimize ediliyor...`,
    cleaningMetadata: 'Gereksiz meta veriler ve izleyiciler temizleniyor...',
    compilingCompressed: 'Sıkıştırılmış PDF derleniyor ve kaydediliyor...',
    compressedPrefix: 'sikistirilmis_',
    compressionCompleted: 'Sıkıştırma tamamlandı!',
    loadingDocument: 'PDF belgesi yükleniyor...',
    applyingRotations: 'Sayfa açıları ve oryantasyonları dönüştürülüyor...',
    savingRotated: 'Döndürülmüş PDF dosyası kaydediliyor...',
    rotationCompleted: 'Döndürme işlemi tamamlandı!',
    rotatedPrefix: 'dondurulmus_',
    emptyRange: 'Lütfen geçerli bir sayfa aralığı girin (örn: 1-3, 5, 8-10).',
    invalidRangePart: (part) => `Geçersiz aralık tanımı: "${part}". Örnek format: 1-5 veya 3, 7`,
    invalidPageNumber: (part) => `Geçersiz sayfa numarası: "${part}".`,
    noValidPagesInRange: (maxPages) => `Belirtilen aralıkta 1 ile ${maxPages} arasında geçerli sayfa bulunamadı.`,
    readingOriginal: 'Orijinal PDF dosyası okunuyor...',
    creatingSplitGroup: (idx, total, name) => `Bölüm ${idx}/${total} oluşturuluyor: ${name}...`,
    splitCompleted: 'PDF bölme işlemi başarıyla tamamlandı!',
  },
  de: {
    duplicateFile: (name) => `Eine Datei mit dem Namen "${name}" befindet sich bereits in der Liste.`,
    invalidType: (exts) => `Ungültiger Dateityp. Es werden nur PDF-Dokumente (${exts}) akzeptiert.`,
    exceedsSize: (size, maxMB) => `Die Dateigröße (${size}) überschreitet das zulässige Maximum von ${maxMB} MB.`,
    corruptedHeader: 'Der Dateiinhalt hat kein gültiges PDF-Format (%PDF--Signatur fehlt).',
    defaultMergedFileName: 'zusammengefuegt.pdf',
    noValidFilesToMerge: 'Keine gültigen PDF-Dateien zum Zusammenführen gefunden.',
    addingFile: (name, idx, total) => `"${name}" wird hinzugefügt (${idx}/${total})...`,
    compilingMerged: 'Zusammengeführte PDF-Datei wird erstellt...',
    completed: 'Abgeschlossen!',
    analyzingOriginal: 'Ursprüngliche PDF-Struktur wird analysiert...',
    optimizingStreams: 'Seiten und Objektströme werden optimiert...',
    optimizingPage: (idx, total) => `Seite ${idx}/${total} wird optimiert...`,
    cleaningMetadata: 'Unnötige Metadaten und Tracker werden entfernt...',
    compilingCompressed: 'Komprimiertes PDF wird erstellt und gespeichert...',
    compressedPrefix: 'komprimiert_',
    compressionCompleted: 'Komprimierung abgeschlossen!',
    loadingDocument: 'PDF-Dokument wird geladen...',
    applyingRotations: 'Seitenwinkel und Ausrichtungen werden angepasst...',
    savingRotated: 'Gedrehte PDF-Datei wird gespeichert...',
    rotationCompleted: 'Drehung abgeschlossen!',
    rotatedPrefix: 'gedreht_',
    emptyRange: 'Bitte geben Sie einen gültigen Seitenbereich ein (z. B. 1-3, 5, 8-10).',
    invalidRangePart: (part) => `Ungültige Bereichsangabe: "${part}". Beispielformat: 1-5 oder 3, 7`,
    invalidPageNumber: (part) => `Ungültige Seitenzahl: "${part}".`,
    noValidPagesInRange: (maxPages) => `Im angegebenen Bereich wurden keine gültigen Seiten zwischen 1 und ${maxPages} gefunden.`,
    readingOriginal: 'Ursprüngliche PDF-Datei wird gelesen...',
    creatingSplitGroup: (idx, total, name) => `Teil ${idx}/${total} wird erstellt: ${name}...`,
    splitCompleted: 'PDF-Aufteilung erfolgreich abgeschlossen!',
  },
};

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export function generateFileId(): string {
  return `pdf_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Validates file type, extension, size, and uses pdf-lib to verify header and extract page counts.
 */
export async function validateAndInspectPDF(
  file: File,
  config: ValidationConfig,
  existingFileNames: string[] = []
): Promise<{
  isValid: boolean;
  errors: FileValidationError[];
  headerVersion?: string;
  pageCount?: number;
}> {
  const t = HELPER_TEXT[getActiveLocale()];
  const errors: FileValidationError[] = [];

  // 1. Check duplicate name
  if (existingFileNames.includes(file.name)) {
    errors.push({
      code: 'DUPLICATE_FILE',
      message: t.duplicateFile(file.name),
    });
  }

  // 2. Check File Extension & MIME Type
  const fileName = file.name.toLowerCase();
  const hasValidExtension = config.allowedExtensions.some(ext => fileName.endsWith(ext.toLowerCase()));
  const hasValidMime = config.allowedMimeTypes.includes(file.type) || file.type === '' || file.type === 'application/pdf';

  if (!hasValidExtension || !hasValidMime) {
    errors.push({
      code: 'INVALID_TYPE',
      message: t.invalidType(config.allowedExtensions.join(', ')),
    });
  }

  // 3. Check File Size (if maxSizeInMB > 0, 0 means unlimited)
  if (config.maxSizeInMB > 0) {
    const maxBytes = config.maxSizeInMB * 1024 * 1024;
    if (file.size > maxBytes) {
      errors.push({
        code: 'EXCEEDS_SIZE',
        message: t.exceedsSize(formatFileSize(file.size), config.maxSizeInMB),
      });
    }
  }

  let headerVersion: string | undefined;
  let pageCount: number | undefined;

  // 4. Binary Inspection & Page Counting
  if (errors.length === 0 && file.size > 0) {
    try {
      const slice = file.slice(0, 1024);
      const headerBuffer = await slice.arrayBuffer();
      const headerText = new TextDecoder('ascii').decode(headerBuffer);

      if (config.verifyPdfHeader && !headerText.startsWith('%PDF-')) {
        errors.push({
          code: 'CORRUPTED_HEADER',
          message: t.corruptedHeader,
        });
      } else {
        const match = headerText.match(/%PDF-([0-9.]+)/);
        if (match) {
          headerVersion = `PDF ${match[1]}`;
        }
      }

      // Load with pdf-lib to get accurate page count
      if (errors.length === 0) {
        const fullBuffer = await file.arrayBuffer();
        const loadedPdf = await PDFDocument.load(fullBuffer, { ignoreEncryption: true });
        pageCount = loadedPdf.getPageCount();
      }
    } catch {
      // If pdf-lib throws due to encryption or strict parsing, fallback gracefully
      try {
        const fullBuffer = await file.arrayBuffer();
        const fullText = new TextDecoder('latin1').decode(fullBuffer);
        const pageMatches = fullText.match(/\/Type\s*\/Page\b/g);
        if (pageMatches) {
          pageCount = pageMatches.length;
        }
      } catch {
        pageCount = undefined;
      }
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    headerVersion,
    pageCount,
  };
}

export function createPDFFileItem(
  file: File,
  validation: {
    isValid: boolean;
    errors: FileValidationError[];
    headerVersion?: string;
    pageCount?: number;
  }
): PDFFileItem {
  let previewUrl: string | undefined;
  if (validation.isValid && typeof window !== 'undefined' && window.URL) {
    try {
      const pdfBlob = new Blob([file], { type: 'application/pdf' });
      previewUrl = URL.createObjectURL(pdfBlob);
    } catch {
      // Ignore URL creation failure
    }
  }

  return {
    id: generateFileId(),
    file,
    name: file.name,
    size: file.size,
    formattedSize: formatFileSize(file.size),
    lastModified: file.lastModified,
    previewUrl,
    status: validation.isValid ? 'ready' : 'error',
    progress: 0,
    errors: validation.errors,
    isValid: validation.isValid,
    pageCount: validation.pageCount,
    extractedMetadata: {
      headerVersion: validation.headerVersion,
    },
  };
}

/**
 * Merges multiple PDF files in the specified order client-side using pdf-lib.
 */
export async function mergePDFs(
  files: PDFFileItem[],
  customOutputName?: string,
  onProgress?: (progress: number, stepText: string) => void
): Promise<MergedPDFResult> {
  const t = HELPER_TEXT[getActiveLocale()];
  const validFiles = files.filter(f => f.isValid);
  if (validFiles.length === 0) {
    throw new Error(t.noValidFilesToMerge);
  }

  const mergedPdf = await PDFDocument.create();
  let totalPageCount = 0;

  for (let i = 0; i < validFiles.length; i++) {
    const item = validFiles[i];
    const currentPercent = Math.round((i / validFiles.length) * 85);
    onProgress?.(
      currentPercent,
      t.addingFile(item.name, i + 1, validFiles.length)
    );

    const arrayBuffer = await item.file.arrayBuffer();
    const sourcePdf = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
    const pageIndices = sourcePdf.getPageIndices();
    const copiedPages = await mergedPdf.copyPages(sourcePdf, pageIndices);

    for (const page of copiedPages) {
      mergedPdf.addPage(page);
      totalPageCount++;
    }
  }

  onProgress?.(90, t.compilingMerged);
  const mergedBytes = await mergedPdf.save();
  onProgress?.(100, t.completed);

  const blob = new Blob([new Uint8Array(mergedBytes)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);

  let cleanName = (customOutputName ?? t.defaultMergedFileName).trim();
  if (!cleanName) cleanName = t.defaultMergedFileName;
  if (!cleanName.toLowerCase().endsWith('.pdf')) {
    cleanName = `${cleanName}.pdf`;
  }

  return {
    blob,
    url,
    fileName: cleanName,
    totalPageCount,
    fileCount: validFiles.length,
    totalSize: blob.size,
    formattedSize: formatFileSize(blob.size),
    createdAt: Date.now(),
  };
}

/**
 * Client-side PDF compression.
 * Reads structure, recreates pages, cleans object streams and strips unneeded metadata.
 */
export async function compressPDF(
  fileItem: PDFFileItem,
  options: CompressionOptions,
  customOutputName?: string,
  onProgress?: (progress: number, stepText: string) => void
): Promise<CompressedPDFResult> {
  const t = HELPER_TEXT[getActiveLocale()];
  onProgress?.(15, t.analyzingOriginal);

  const arrayBuffer = await fileItem.file.arrayBuffer();
  const originalSize = fileItem.file.size;
  const sourcePdf = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });

  onProgress?.(40, t.optimizingStreams);
  const newPdf = await PDFDocument.create();

  const totalPageCount = sourcePdf.getPageCount();
  const pageIndices = sourcePdf.getPageIndices();
  const copiedPages = await newPdf.copyPages(sourcePdf, pageIndices);

  for (let i = 0; i < copiedPages.length; i++) {
    const page = copiedPages[i];
    newPdf.addPage(page);
    onProgress?.(
      40 + Math.round(((i + 1) / copiedPages.length) * 35),
      t.optimizingPage(i + 1, copiedPages.length)
    );
  }

  // Metadata cleaning
  if (options.removeMetadata) {
    onProgress?.(80, t.cleaningMetadata);
    newPdf.setTitle('');
    newPdf.setAuthor('');
    newPdf.setSubject('');
    newPdf.setKeywords([]);
    newPdf.setProducer('PDF Optimizer');
    newPdf.setCreator('PDF Optimizer');
  }

  onProgress?.(90, t.compilingCompressed);
  const compressedBytes = await newPdf.save({
    useObjectStreams: true,
    addDefaultPage: false,
  });

  const blob = new Blob([new Uint8Array(compressedBytes)], { type: 'application/pdf' });
  const compressedSize = blob.size;
  const url = URL.createObjectURL(blob);

  const rawSavings = originalSize > 0 ? ((originalSize - compressedSize) / originalSize) * 100 : 0;
  const savingsPercentage = Math.max(0, parseFloat(rawSavings.toFixed(1)));

  let cleanName = (customOutputName || `${t.compressedPrefix}${fileItem.name}`).trim();
  if (!cleanName.toLowerCase().endsWith('.pdf')) {
    cleanName = `${cleanName}.pdf`;
  }

  onProgress?.(100, t.compressionCompleted);

  return {
    blob,
    url,
    fileName: cleanName,
    originalSize,
    compressedSize,
    savingsPercentage,
    originalFormattedSize: formatFileSize(originalSize),
    compressedFormattedSize: formatFileSize(compressedSize),
    totalPageCount,
    createdAt: Date.now(),
  };
}

/**
 * Loads page rotation metadata from a PDF file.
 */
export async function getPDFPagesRotation(file: File): Promise<PageRotationInfo[]> {
  const arrayBuffer = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
  const pages = pdfDoc.getPages();

  return pages.map((page, index) => {
    const rotation = page.getRotation().angle;
    return {
      pageNumber: index + 1,
      currentAngle: (rotation % 360 + 360) % 360,
    };
  });
}

/**
 * Rotates specific pages or all pages of a PDF and outputs a new file.
 */
export async function rotatePDFPages(
  fileItem: PDFFileItem,
  pageRotations: PageRotationInfo[], // Updated angles for each page
  customOutputName?: string,
  onProgress?: (progress: number, stepText: string) => void
): Promise<RotatedPDFResult> {
  const t = HELPER_TEXT[getActiveLocale()];
  onProgress?.(20, t.loadingDocument);
  const arrayBuffer = await fileItem.file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
  const pages = pdfDoc.getPages();

  onProgress?.(50, t.applyingRotations);
  for (const rot of pageRotations) {
    const pageIdx = rot.pageNumber - 1;
    if (pageIdx >= 0 && pageIdx < pages.length) {
      pages[pageIdx].setRotation(degrees(rot.currentAngle));
    }
  }

  onProgress?.(85, t.savingRotated);
  const rotatedBytes = await pdfDoc.save();
  onProgress?.(100, t.rotationCompleted);

  const blob = new Blob([new Uint8Array(rotatedBytes)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);

  let cleanName = (customOutputName || `${t.rotatedPrefix}${fileItem.name}`).trim();
  if (!cleanName.toLowerCase().endsWith('.pdf')) {
    cleanName = `${cleanName}.pdf`;
  }

  return {
    blob,
    url,
    fileName: cleanName,
    totalPageCount: pages.length,
    totalSize: blob.size,
    formattedSize: formatFileSize(blob.size),
    createdAt: Date.now(),
  };
}

/**
 * Parses user range string like "1-3, 5, 8-10" into sorted unique 1-based page numbers.
 */
export function parsePageRangeString(
  rangeStr: string,
  maxPages: number
): { pages: number[]; error?: string } {
  const t = HELPER_TEXT[getActiveLocale()];
  const trimmed = rangeStr.trim();
  if (!trimmed) {
    return { pages: [], error: t.emptyRange };
  }

  const parts = trimmed.split(/[,;\s]+/).filter(Boolean);
  const pageSet = new Set<number>();

  for (const part of parts) {
    if (part.includes('-')) {
      const [startStr, endStr] = part.split('-');
      const start = parseInt(startStr, 10);
      const end = parseInt(endStr, 10);

      if (isNaN(start) || isNaN(end) || start < 1 || end < start) {
        return {
          pages: [],
          error: t.invalidRangePart(part),
        };
      }

      const clampedEnd = Math.min(end, maxPages);
      if (start <= maxPages) {
        for (let p = start; p <= clampedEnd; p++) {
          pageSet.add(p);
        }
      }
    } else {
      const page = parseInt(part, 10);
      if (isNaN(page) || page < 1) {
        return {
          pages: [],
          error: t.invalidPageNumber(part),
        };
      }
      if (page <= maxPages) {
        pageSet.add(page);
      }
    }
  }

  const sortedPages = Array.from(pageSet).sort((a, b) => a - b);
  if (sortedPages.length === 0) {
    return {
      pages: [],
      error: t.noValidPagesInRange(maxPages),
    };
  }

  return { pages: sortedPages };
}

function sanitizeArchiveFileName(rawName: string, fallbackIndex: number): string {
  const base = rawName
    .replace(/[/\\:*?"<>|\u0000-\u001f]/g, '_')
    .replace(/\.{2,}/g, '.')
    .replace(/^\.+/, '')
    .trim()
    .slice(0, 120);
  const safe = base || `split_${fallbackIndex + 1}`;
  return safe.toLowerCase().endsWith('.pdf') ? safe : `${safe}.pdf`;
}

/**
 * Extracts and splits pages from a PDF file into one or more new PDF documents.
 */
export async function splitPDF(
  file: File,
  splitGroups: { name: string; pages: number[] }[],
  onProgress?: (progress: number, stepText: string) => void
): Promise<SplitPDFResult> {
  const t = HELPER_TEXT[getActiveLocale()];
  onProgress?.(10, t.readingOriginal);
  const arrayBuffer = await file.arrayBuffer();
  const srcDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
  const totalSrcPages = srcDoc.getPageCount();

  const results: SplitPDFFileResult[] = [];
  const totalGroups = splitGroups.length;

  for (let i = 0; i < totalGroups; i++) {
    const group = splitGroups[i];
    const groupProgress = Math.round(15 + ((i + 1) / totalGroups) * 80);
    onProgress?.(
      groupProgress,
      t.creatingSplitGroup(i + 1, totalGroups, group.name)
    );

    // Validate page numbers (1-based to 0-based)
    const validIndices = group.pages
      .map((p) => p - 1)
      .filter((idx) => idx >= 0 && idx < totalSrcPages);

    if (validIndices.length === 0) continue;

    const newDoc = await PDFDocument.create();
    const copiedPages = await newDoc.copyPages(srcDoc, validIndices);
    copiedPages.forEach((page) => newDoc.addPage(page));

    const pdfBytes = await newDoc.save();
    const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);

    const cleanName = sanitizeArchiveFileName(group.name, i);

    results.push({
      id: `split_file_${Date.now()}_${i}_${Math.random().toString(36).substr(2, 4)}`,
      blob,
      url,
      fileName: cleanName,
      pageNumbers: group.pages,
      pageCount: validIndices.length,
      totalSize: blob.size,
      formattedSize: formatFileSize(blob.size),
    });
  }

  onProgress?.(100, t.splitCompleted);

  return {
    files: results,
    originalFileName: file.name,
    totalExtractedFiles: results.length,
    createdAt: Date.now(),
  };
}

/**
 * Creates a .zip archive containing all split PDF files.
 */
export async function createZipOfSplitFiles(
  splitResult: SplitPDFResult,
  onProgress?: (progress: number) => void
): Promise<Blob> {
  const zip = new JSZip();
  const usedNames = new Set<string>();

  splitResult.files.forEach((item, idx) => {
    let safeName = sanitizeArchiveFileName(item.fileName, idx);
    if (usedNames.has(safeName.toLowerCase())) {
      const stem = safeName.replace(/\.pdf$/i, '');
      let n = 2;
      while (usedNames.has(`${stem}_${n}.pdf`.toLowerCase())) n += 1;
      safeName = `${stem}_${n}.pdf`;
    }
    usedNames.add(safeName.toLowerCase());
    zip.file(safeName, item.blob);
  });

  return await zip.generateAsync(
    {
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    },
    (metadata) => {
      onProgress?.(Math.round(metadata.percent));
    }
  );
}
