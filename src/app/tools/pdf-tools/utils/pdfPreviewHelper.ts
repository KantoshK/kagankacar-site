import * as pdfjsLib from 'pdfjs-dist';

// Configure pdfjs worker
if (typeof window !== 'undefined') {
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  } catch (e) {
    console.warn('PDF.js worker setup warning:', e);
  }
}

/**
 * Renders a specific page of a PDF file to a base64 Data URL thumbnail image.
 */
export async function renderPageThumbnail(
  fileData: ArrayBuffer,
  pageNumber: number,
  scale: number = 0.6
): Promise<string> {
  try {
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(fileData.slice(0)),
    });
    const pdfDoc = await loadingTask.promise;
    const page = await pdfDoc.getPage(pageNumber);
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    if (!context) {
      throw new Error('Canvas context could not be created.');
    }

    await page.render({
      canvas,
      canvasContext: context,
      viewport,
    }).promise;
    return canvas.toDataURL('image/jpeg', 0.85);
  } catch (error) {
    console.warn(`Failed to render thumbnail for page ${pageNumber}:`, error);
    return '';
  }
}

/**
 * Loads all page thumbnails progressively with a callback.
 */
export async function loadAllThumbnailsProgressively(
  file: File,
  onThumbnailReady: (pageNumber: number, dataUrl: string) => void
): Promise<void> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(arrayBuffer.slice(0)),
    });
    const pdfDoc = await loadingTask.promise;
    const numPages = pdfDoc.numPages;

    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      try {
        const page = await pdfDoc.getPage(pageNum);
        // Scale for crisp thumbnail preview
        const viewport = page.getViewport({ scale: 0.5 });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        if (context) {
          await page.render({ canvas, canvasContext: context, viewport }).promise;
          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          onThumbnailReady(pageNum, dataUrl);
        }
      } catch (err) {
        console.warn(`Error generating thumbnail for page ${pageNum}`, err);
      }
    }
  } catch (err) {
    console.error('Error loading PDF document for thumbnails:', err);
  }
}
