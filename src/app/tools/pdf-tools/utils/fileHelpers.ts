import { PDFDocument, degrees } from 'pdf-lib';
import JSZip from 'jszip';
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
  const errors: FileValidationError[] = [];
  const maxBytes = config.maxSizeInMB * 1024 * 1024;

  // 1. Check duplicate name
  if (existingFileNames.includes(file.name)) {
    errors.push({
      code: 'DUPLICATE_FILE',
      message: `"${file.name}" isimli dosya listede zaten mevcut.`,
    });
  }

  // 2. Check File Extension & MIME Type
  const fileName = file.name.toLowerCase();
  const hasValidExtension = config.allowedExtensions.some(ext => fileName.endsWith(ext.toLowerCase()));
  const hasValidMime = config.allowedMimeTypes.includes(file.type) || file.type === '' || file.type === 'application/pdf';

  if (!hasValidExtension || !hasValidMime) {
    errors.push({
      code: 'INVALID_TYPE',
      message: `Geçersiz dosya tipi. Yalnızca PDF belgeleri (${config.allowedExtensions.join(', ')}) kabul edilir.`,
    });
  }

  // 3. Check File Size (if maxSizeInMB > 0, 0 means unlimited)
  if (config.maxSizeInMB > 0) {
    const maxBytes = config.maxSizeInMB * 1024 * 1024;
    if (file.size > maxBytes) {
      errors.push({
        code: 'EXCEEDS_SIZE',
        message: `Dosya boyutu (${formatFileSize(file.size)}), izin verilen maksimum sınır olan ${config.maxSizeInMB} MB'ı aşıyor.`,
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
          message: 'Dosya içeriği geçerli bir PDF formatında değil (%PDF- imzası eksik).',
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
      previewUrl = URL.createObjectURL(file);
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
  customOutputName: string = 'birlestirilmis-dokuman.pdf',
  onProgress?: (progress: number, stepText: string) => void
): Promise<MergedPDFResult> {
  const validFiles = files.filter(f => f.isValid);
  if (validFiles.length === 0) {
    throw new Error('Birleştirilecek geçerli bir PDF dosyası bulunamadı.');
  }

  const mergedPdf = await PDFDocument.create();
  let totalPageCount = 0;

  for (let i = 0; i < validFiles.length; i++) {
    const item = validFiles[i];
    const currentPercent = Math.round((i / validFiles.length) * 85);
    onProgress?.(
      currentPercent,
      `"${item.name}" ekleniyor (${i + 1}/${validFiles.length})...`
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

  onProgress?.(90, 'Birleştirilmiş PDF dosyası derleniyor...');
  const mergedBytes = await mergedPdf.save();
  onProgress?.(100, 'Tamamlandı!');

  const blob = new Blob([new Uint8Array(mergedBytes)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);

  let cleanName = customOutputName.trim();
  if (!cleanName) cleanName = 'birlestirilmis-dokuman.pdf';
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
  onProgress?.(15, 'Orijinal PDF yapısı analiz ediliyor...');

  const arrayBuffer = await fileItem.file.arrayBuffer();
  const originalSize = fileItem.file.size;
  const sourcePdf = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });

  onProgress?.(40, 'Sayfalar ve nesne akışları optimize ediliyor...');
  const newPdf = await PDFDocument.create();

  const totalPageCount = sourcePdf.getPageCount();
  const pageIndices = sourcePdf.getPageIndices();
  const copiedPages = await newPdf.copyPages(sourcePdf, pageIndices);

  for (let i = 0; i < copiedPages.length; i++) {
    const page = copiedPages[i];
    newPdf.addPage(page);
    onProgress?.(
      40 + Math.round(((i + 1) / copiedPages.length) * 35),
      `Sayfa ${i + 1}/${copiedPages.length} optimize ediliyor...`
    );
  }

  // Metadata cleaning
  if (options.removeMetadata) {
    onProgress?.(80, 'Gereksiz meta veriler ve izleyiciler temizleniyor...');
    newPdf.setTitle('');
    newPdf.setAuthor('');
    newPdf.setSubject('');
    newPdf.setKeywords([]);
    newPdf.setProducer('PDF Optimizer');
    newPdf.setCreator('PDF Optimizer');
  }

  onProgress?.(90, 'Sıkıştırılmış PDF derleniyor ve kaydediliyor...');
  const compressedBytes = await newPdf.save({
    useObjectStreams: true,
    addDefaultPage: false,
  });

  const blob = new Blob([new Uint8Array(compressedBytes)], { type: 'application/pdf' });
  const compressedSize = blob.size;
  const url = URL.createObjectURL(blob);

  const rawSavings = originalSize > 0 ? ((originalSize - compressedSize) / originalSize) * 100 : 0;
  const savingsPercentage = Math.max(0, parseFloat(rawSavings.toFixed(1)));

  let cleanName = (customOutputName || `sikistirilmis_${fileItem.name}`).trim();
  if (!cleanName.toLowerCase().endsWith('.pdf')) {
    cleanName = `${cleanName}.pdf`;
  }

  onProgress?.(100, 'Sıkıştırma tamamlandı!');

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
  onProgress?.(20, 'PDF belgesi yükleniyor...');
  const arrayBuffer = await fileItem.file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
  const pages = pdfDoc.getPages();

  onProgress?.(50, 'Sayfa açıları ve oryantasyonları dönüştürülüyor...');
  for (const rot of pageRotations) {
    const pageIdx = rot.pageNumber - 1;
    if (pageIdx >= 0 && pageIdx < pages.length) {
      pages[pageIdx].setRotation(degrees(rot.currentAngle));
    }
  }

  onProgress?.(85, 'Döndürülmüş PDF dosyası kaydediliyor...');
  const rotatedBytes = await pdfDoc.save();
  onProgress?.(100, 'Döndürme işlemi tamamlandı!');

  const blob = new Blob([new Uint8Array(rotatedBytes)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);

  let cleanName = (customOutputName || `dondurulmus_${fileItem.name}`).trim();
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
  const trimmed = rangeStr.trim();
  if (!trimmed) {
    return { pages: [], error: 'Lütfen geçerli bir sayfa aralığı girin (örn: 1-3, 5, 8-10).' };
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
          error: `Geçersiz aralık tanımı: "${part}". Örnek format: 1-5 veya 3, 7`,
        };
      }

      for (let p = start; p <= end; p++) {
        if (p <= maxPages) {
          pageSet.add(p);
        }
      }
    } else {
      const page = parseInt(part, 10);
      if (isNaN(page) || page < 1) {
        return {
          pages: [],
          error: `Geçersiz sayfa numarası: "${part}".`,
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
      error: `Belirtilen aralıkta 1 ile ${maxPages} arasında geçerli sayfa bulunamadı.`,
    };
  }

  return { pages: sortedPages };
}

/**
 * Extracts and splits pages from a PDF file into one or more new PDF documents.
 */
export async function splitPDF(
  file: File,
  splitGroups: { name: string; pages: number[] }[],
  onProgress?: (progress: number, stepText: string) => void
): Promise<SplitPDFResult> {
  onProgress?.(10, 'Orijinal PDF dosyası okunuyor...');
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
      `Bölüm ${i + 1}/${totalGroups} oluşturuluyor: ${group.name}...`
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

    let cleanName = group.name.trim();
    if (!cleanName.toLowerCase().endsWith('.pdf')) {
      cleanName = `${cleanName}.pdf`;
    }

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

  onProgress?.(100, 'PDF bölme işlemi başarıyla tamamlandı!');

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

  splitResult.files.forEach((item) => {
    zip.file(item.fileName, item.blob);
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
