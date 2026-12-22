import { PDFDocument } from 'pdf-lib';
import type { Locale } from '@/lib/i18n';
import { ImageToPdfItem, ImageToPdfSettings, ImageToPdfResult } from '../types';
import { formatFileSize } from './fileHelpers';

function getActiveLocale(): Locale {
  if (typeof document !== 'undefined') {
    const lang = document.documentElement.lang;
    if (lang === 'en' || lang === 'tr' || lang === 'de') {
      return lang;
    }
  }
  return 'en';
}

const IMAGE_HELPER_TEXT: Record<
  Locale,
  {
    loadError: string;
    canvasError: string;
    conversionError: string;
    emptyImagesError: string;
    defaultOutputFileName: string;
  }
> = {
  en: {
    loadError: 'Failed to load image file.',
    canvasError: 'Failed to initialize canvas context.',
    conversionError: 'Image conversion failed.',
    emptyImagesError: 'No images found to convert.',
    defaultOutputFileName: 'images.pdf',
  },
  tr: {
    loadError: 'Görsel dosyası yüklenemedi.',
    canvasError: 'Canvas context başlatılamadı.',
    conversionError: 'Görsel dönüştürme başarısız oldu.',
    emptyImagesError: 'Dönüştürülecek fotoğraf bulunamadı.',
    defaultOutputFileName: 'fotograflar.pdf',
  },
  de: {
    loadError: 'Bilddatei konnte nicht geladen werden.',
    canvasError: 'Canvas-Kontext konnte nicht initialisiert werden.',
    conversionError: 'Bildkonvertierung fehlgeschlagen.',
    emptyImagesError: 'Keine Bilder zum Konvertieren gefunden.',
    defaultOutputFileName: 'bilder.pdf',
  },
};

// Standard Page Sizes in PDF Points (1 pt = 1/72 inch)
const PAGE_SIZES = {
  a4: { width: 595.28, height: 841.89 },
  letter: { width: 612.0, height: 792.0 },
};

/**
 * Loads image into an HTMLImageElement to obtain dimensions and prepare for canvas drawing
 */
const loadImageElement = (src: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(IMAGE_HELPER_TEXT[getActiveLocale()].loadError));
    img.src = src;
  });
};

/**
 * Converts any image file to a clean JPEG ArrayBuffer with given quality
 */
const convertImageToJpegBytes = async (
  img: HTMLImageElement,
  quality: number
): Promise<{ bytes: Uint8Array; width: number; height: number }> => {
  const t = IMAGE_HELPER_TEXT[getActiveLocale()];
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || img.width;
  canvas.height = img.naturalHeight || img.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error(t.canvasError);
  }

  // Draw white background in case of transparent PNG/WEBP
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          reject(new Error(t.conversionError));
          return;
        }
        const arrayBuffer = await blob.arrayBuffer();
        resolve({
          bytes: new Uint8Array(arrayBuffer),
          width: canvas.width,
          height: canvas.height,
        });
      },
      'image/jpeg',
      quality
    );
  });
};

/**
 * Converts a list of image items into a single compiled PDF file
 */
export const convertImagesToPDF = async (
  items: ImageToPdfItem[],
  settings: ImageToPdfSettings,
  outputFileName?: string
): Promise<ImageToPdfResult> => {
  const t = IMAGE_HELPER_TEXT[getActiveLocale()];
  if (!items.length) {
    throw new Error(t.emptyImagesError);
  }

  const pdfDoc = await PDFDocument.create();

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const imgElem = await loadImageElement(item.previewUrl);
    const { bytes, width: imgW, height: imgH } = await convertImageToJpegBytes(
      imgElem,
      settings.imageQuality || 0.92
    );

    const embeddedImage = await pdfDoc.embedJpg(bytes);

    let pageWidth = 0;
    let pageHeight = 0;

    if (settings.pageSize === 'fit') {
      // Fit mode: page dimension mirrors image dimension in pts (72 DPI scale)
      pageWidth = imgW * 0.75;
      pageHeight = imgH * 0.75;

      let marginPx = 0;
      if (settings.margin === 'small') marginPx = 15;
      if (settings.margin === 'normal') marginPx = 30;

      const page = pdfDoc.addPage([pageWidth + marginPx * 2, pageHeight + marginPx * 2]);
      page.drawImage(embeddedImage, {
        x: marginPx,
        y: marginPx,
        width: pageWidth,
        height: pageHeight,
      });
    } else {
      // Standard A4 or Letter
      const base = PAGE_SIZES[settings.pageSize] || PAGE_SIZES.a4;
      const isImgLandscape = imgW > imgH;

      let isLandscape = false;
      if (settings.orientation === 'landscape') {
        isLandscape = true;
      } else if (settings.orientation === 'portrait') {
        isLandscape = false;
      } else {
        // Auto
        isLandscape = isImgLandscape;
      }

      pageWidth = isLandscape ? Math.max(base.width, base.height) : Math.min(base.width, base.height);
      pageHeight = isLandscape ? Math.min(base.width, base.height) : Math.max(base.width, base.height);

      let margin = 0;
      if (settings.margin === 'small') margin = 20;
      if (settings.margin === 'normal') margin = 40;

      const availableWidth = pageWidth - margin * 2;
      const availableHeight = pageHeight - margin * 2;

      // Scale to fit while maintaining aspect ratio
      const scaleX = availableWidth / imgW;
      const scaleY = availableHeight / imgH;
      const scale = Math.min(scaleX, scaleY);

      const drawWidth = imgW * scale;
      const drawHeight = imgH * scale;

      // Center within printable area
      const x = margin + (availableWidth - drawWidth) / 2;
      const y = margin + (availableHeight - drawHeight) / 2;

      const page = pdfDoc.addPage([pageWidth, pageHeight]);
      page.drawImage(embeddedImage, {
        x,
        y,
        width: drawWidth,
        height: drawHeight,
      });
    }
  }

  const pdfBytes = await pdfDoc.save();
  const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);

  const resolvedName = (outputFileName ?? t.defaultOutputFileName).trim() || t.defaultOutputFileName;
  const cleanName = resolvedName.toLowerCase().endsWith('.pdf') ? resolvedName : `${resolvedName}.pdf`;

  return {
    blob,
    url,
    fileName: cleanName,
    totalPageCount: items.length,
    imageCount: items.length,
    totalSize: blob.size,
    formattedSize: formatFileSize(blob.size),
    createdAt: Date.now(),
  };
};
