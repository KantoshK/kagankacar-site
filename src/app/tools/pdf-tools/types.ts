export interface ValidationConfig {
  maxSizeInMB: number;
  allowedMimeTypes: string[];
  allowedExtensions: string[];
  maxFiles: number;
  allowMultiple: boolean;
  verifyPdfHeader: boolean;
}

export interface FileValidationError {
  code: 'INVALID_TYPE' | 'EXCEEDS_SIZE' | 'CORRUPTED_HEADER' | 'MAX_FILES_EXCEEDED' | 'DUPLICATE_FILE';
  message: string;
}

export type ProcessingStatus = 'idle' | 'validating' | 'ready' | 'processing' | 'completed' | 'error';

export interface PDFFileItem {
  id: string;
  file: File;
  name: string;
  size: number;
  formattedSize: string;
  lastModified: number;
  previewUrl?: string;
  status: ProcessingStatus;
  progress: number;
  errors: FileValidationError[];
  isValid: boolean;
  pageCount?: number;
  extractedMetadata?: {
    headerVersion?: string;
    objectCount?: number;
  };
}

export type AppTab = 'merge' | 'split' | 'compress' | 'rotate' | 'image_to_pdf' | 'history';

export type HistoryCategory = 'merge' | 'split' | 'compress' | 'rotate' | 'image_to_pdf';

export interface HistorySourceFile {
  name: string;
  size: number;
  type?: string;
  blob?: Blob;
}

export interface HistoryItem {
  id: string;
  category: HistoryCategory;
  title: string;
  fileName: string;
  fileBlob: Blob;
  fileSize: number;
  formattedSize: string;
  pageCount?: number;
  createdAt: number;
  metadata?: {
    originalSize?: number;
    formattedOriginalSize?: string;
    compressionRatio?: string;
    imageCount?: number;
    partCount?: number;
    rotationDegrees?: number;
    notes?: string;
  };
  sourceFiles?: HistorySourceFile[];
}

export interface ImageToPdfItem {
  id: string;
  file: File;
  name: string;
  size: number;
  formattedSize: string;
  previewUrl: string;
  width?: number;
  height?: number;
}

export interface ImageToPdfSettings {
  pageSize: 'fit' | 'a4' | 'letter';
  orientation: 'auto' | 'portrait' | 'landscape';
  margin: 'none' | 'small' | 'normal';
  imageQuality: number; // 0.1 to 1.0
  mergeIntoSinglePdf: boolean;
}

export interface ImageToPdfResult {
  blob: Blob;
  url: string;
  fileName: string;
  totalPageCount: number;
  imageCount: number;
  totalSize: number;
  formattedSize: string;
  createdAt: number;
}

export interface SplitRangeDefinition {
  id: string;
  name: string;
  fromPage: number;
  toPage: number;
}

export interface SplitPDFFileResult {
  id: string;
  blob: Blob;
  url: string;
  fileName: string;
  pageNumbers: number[]; // 1-based
  pageCount: number;
  totalSize: number;
  formattedSize: string;
}

export interface SplitPDFResult {
  files: SplitPDFFileResult[];
  originalFileName: string;
  totalExtractedFiles: number;
  createdAt: number;
}

export interface MergedPDFResult {
  blob: Blob;
  url: string;
  fileName: string;
  totalPageCount: number;
  fileCount: number;
  totalSize: number;
  formattedSize: string;
  createdAt: number;
}

export interface CompressionOptions {
  level: 'low' | 'medium' | 'high';
  removeMetadata: boolean;
  cleanAnnotations: boolean;
}

export interface CompressedPDFResult {
  blob: Blob;
  url: string;
  fileName: string;
  originalSize: number;
  compressedSize: number;
  savingsPercentage: number;
  originalFormattedSize: string;
  compressedFormattedSize: string;
  totalPageCount: number;
  createdAt: number;
}

export interface RotatedPDFResult {
  blob: Blob;
  url: string;
  fileName: string;
  totalPageCount: number;
  totalSize: number;
  formattedSize: string;
  createdAt: number;
}

export interface PageRotationInfo {
  pageNumber: number; // 1-based
  currentAngle: number; // 0, 90, 180, 270
  thumbnailUrl?: string;
}
