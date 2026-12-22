import React from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import { sound } from '../utils/sound';
import { useLockBodyScroll } from '../utils/useLockBodyScroll';

interface ImagePreviewModalProps {
  isOpen: boolean;
  imageUrl: string | null;
  title?: string;
  subtitle?: string;
  onClose: () => void;
}

const IMAGE_PREVIEW_TEXT = {
  en: {
    defaultTitle: 'Product Photo',
    defaultAlt: 'Product',
    close: 'Close',
  },
  tr: {
    defaultTitle: 'Ürün Fotoğrafı',
    defaultAlt: 'Ürün',
    close: 'Kapat',
  },
  de: {
    defaultTitle: 'Produktfoto',
    defaultAlt: 'Produkt',
    close: 'Schließen',
  },
} as const;

export const ImagePreviewModal: React.FC<ImagePreviewModalProps> = ({
  isOpen,
  imageUrl,
  title,
  subtitle,
  onClose,
}) => {
  const { locale } = useLanguage();
  const copy = IMAGE_PREVIEW_TEXT[locale];
  useLockBodyScroll(isOpen);
  if (!isOpen || !imageUrl) return null;

  return (
    <div 
      className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in cursor-zoom-out"
      onClick={() => {
        sound.playClick();
        onClose();
      }}
    >
      <div 
        className="relative max-w-xl w-full bg-slate-900/90 rounded-3xl overflow-hidden shadow-2xl border border-white/10 flex flex-col max-h-[90vh] cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-slate-900/80">
          <div className="min-w-0 pr-3">
            <h3 className="text-sm font-semibold text-white truncate">
              {title || copy.defaultTitle}
            </h3>
            {subtitle && (
              <p className="text-xs text-slate-400 truncate">
                {subtitle}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="p-1.5 text-slate-400 hover:text-white rounded-full bg-white/5 hover:bg-white/15 transition-colors cursor-pointer shrink-0"
            title={copy.close}
            aria-label={copy.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Image Container */}
        <div className="relative flex-1 bg-black/50 flex items-center justify-center p-2 overflow-hidden min-h-[280px]">
          <img
            src={imageUrl}
            alt={title || copy.defaultAlt}
            className="max-w-full max-h-[70vh] object-contain rounded-xl shadow-lg select-none"
            referrerPolicy="no-referrer"
          />
        </div>
      </div>
    </div>
  );
};
