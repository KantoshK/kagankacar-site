"use client";

import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Plus, 
  Calendar, 
  Refrigerator, 
  Snowflake, 
  Archive, 
  Box, 
  HelpCircle,
  Tag,
  Clock,
  DollarSign,
  AlertTriangle,
  Layers,
  Settings,
  Camera,
  Image as ImageIcon,
  Trash2,
  Info
} from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import type { Locale } from '@/lib/i18n';
import { PantryItem, ProductCategory, StorageLocation } from '../types';
import { 
  CATEGORIES, 
  STORAGE_LOCATIONS, 
  UNITS, 
  POPULAR_STAPLES, 
  QUICK_SUGGESTIONS,
  getAllCategories,
  saveCustomCategory,
  CategoryItem,
  getAllQuickSuggestions,
  saveCustomPreset,
  QuickPresetItem
} from '../data/staples';
import { getTodayString, getFutureDateString, addDaysToDateString, getDaysRemaining } from '../utils/dateUtils';
import {
  getCategoryLabel,
  getDateLocaleTag,
  getLocationDescription,
  getLocationLabel,
  getPresetName,
  getUnitLabel,
} from '../utils/kitchenI18n';
import { sound } from '../utils/sound';
import { useLockBodyScroll } from '../utils/useLockBodyScroll';
import { ManageCategoriesAndPresetsModal } from './ManageCategoriesAndPresetsModal';
import { CameraCaptureModal } from './CameraCaptureModal';
import { ImagePreviewModal } from './ImagePreviewModal';

interface AddItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveItem: (item: Omit<PantryItem, 'id' | 'createdAt' | 'updatedAt'>) => void;
  initialData?: Partial<PantryItem> | null;
}

const ADD_ITEM_COPY: Record<
  Locale,
  {
    editTitle: string;
    addTitle: string;
    productNameLabel: string;
    productNamePlaceholder: string;
    matchingPresets: string;
    approxDaysExpiry: (days: number) => string;
    quickSuggestions: string;
    managePresets: string;
    add: string;
    newPresetTitle: string;
    newPresetNamePlaceholder: string;
    expiryDaysPlaceholder: string;
    daysExpiryLabel: string;
    saveAndFill: string;
    quickPresetsPlaceholder: string;
    customTag: string;
    addNewPresetOption: string;
    productPhotoLabel: string;
    enlargePhotoTitle: string;
    productPhotoAlt: string;
    processingPhoto: string;
    photoAdded: string;
    clickToEnlarge: string;
    retakePhoto: string;
    changeFromGallery: string;
    removePhoto: string;
    takePhoto: string;
    chooseFromGallery: string;
    categoryLabel: string;
    manage: string;
    newCategoryPlaceholder: string;
    createNewCategoryOption: string;
    storageLocationLabel: string;
    expiryDateLabel: string;
    daysFromNow: (days: number) => string;
    chip3Days: string;
    chip1Week: string;
    chip2Weeks: string;
    chip1Month: string;
    chip6Months: string;
    openedTrackingHeading: string;
    openedDateLabel: string;
    clear: string;
    openedToday: string;
    openedShelfLifeLabel: string;
    openedShelfLifePlaceholder: string;
    openedPresets: { label: string; days: number }[];
    packageExpiryApplies: (pkgDate: string, openedDate: string) => string;
    consumeByAfterOpening: (openedDate: string) => string;
    quantityLabel: string;
    unitLabel: string;
    autoRestockLabel: string;
    notesLabel: string;
    notesPlaceholder: string;
    cancel: string;
    saveChanges: string;
    addToPantry: string;
  }
> = {
  en: {
    editTitle: 'Edit Item Details',
    addTitle: 'Add New Pantry Item',
    productNameLabel: 'Product Name *',
    productNamePlaceholder: 'e.g., Milk, Eggs, Tomatoes, Ground Beef, or type custom...',
    matchingPresets: 'Matching Quick Presets',
    approxDaysExpiry: (days) => `~${days}d expiry`,
    quickSuggestions: 'Quick Suggestions',
    managePresets: 'Manage Presets',
    add: 'Add',
    newPresetTitle: 'Save New Quick Preset',
    newPresetNamePlaceholder: 'Item name (e.g., Filter Coffee...)',
    expiryDaysPlaceholder: 'Days',
    daysExpiryLabel: 'Days Shelf Life',
    saveAndFill: 'Save & Fill',
    quickPresetsPlaceholder: '⚡ Quick Presets (Milk, Eggs, Cheese, Tomatoes...)',
    customTag: 'Custom',
    addNewPresetOption: '➕ + Add New Quick Preset...',
    productPhotoLabel: 'Product Photo (Optional)',
    enlargePhotoTitle: 'Click to enlarge photo',
    productPhotoAlt: 'Product Photo',
    processingPhoto: 'Processing...',
    photoAdded: 'Photo added',
    clickToEnlarge: 'Click image to enlarge',
    retakePhoto: 'Retake',
    changeFromGallery: 'Change from Gallery',
    removePhoto: 'Remove',
    takePhoto: 'Take Photo',
    chooseFromGallery: 'Choose from Gallery',
    categoryLabel: 'Category',
    manage: 'Manage',
    newCategoryPlaceholder: 'New category (e.g., Spices...)',
    createNewCategoryOption: '➕ + Create New Category...',
    storageLocationLabel: 'Storage Location',
    expiryDateLabel: 'Expiry Date *',
    daysFromNow: (days) => `+${days} days from now`,
    chip3Days: '3 Days',
    chip1Week: '1 Week',
    chip2Weeks: '2 Weeks',
    chip1Month: '1 Month',
    chip6Months: '6 Months',
    openedTrackingHeading: '📦 Opened Item & Shelf Life Tracking',
    openedDateLabel: 'Opened Date',
    clear: 'Clear',
    openedToday: 'Opened Today',
    openedShelfLifeLabel: 'Shelf Life After Opening (Days)',
    openedShelfLifePlaceholder: 'e.g., 3',
    openedPresets: [
      { label: '2 Days (Milk/Meat)', days: 2 },
      { label: '3 Days (Paste/Cheese)', days: 3 },
      { label: '5 Days (Yogurt)', days: 5 },
      { label: '7 Days (1 Week)', days: 7 },
      { label: '14 Days (2 Weeks)', days: 14 },
      { label: '30 Days (Sauce/Jam)', days: 30 },
    ],
    packageExpiryApplies: (pkgDate, openedDate) =>
      `Package expiry (${pkgDate}) comes sooner than opened shelf life (${openedDate}), so package expiry applies.`,
    consumeByAfterOpening: (openedDate) => `Consume by after opening: ${openedDate}`,
    quantityLabel: 'Quantity *',
    unitLabel: 'Unit',
    autoRestockLabel: '🛒 Automatically add to shopping list when empty',
    notesLabel: 'Notes',
    notesPlaceholder: 'e.g., Consume within 3 days after opening...',
    cancel: 'Cancel',
    saveChanges: 'Save Changes',
    addToPantry: 'Add to Pantry',
  },
  tr: {
    editTitle: 'Ürün Detayını Düzenle',
    addTitle: 'Yeni Market Ürünü Ekle',
    productNameLabel: 'Ürün Adı *',
    productNamePlaceholder: 'Örn: Süt, Yumurta, Domates, Kıyma veya özel ürün yazın...',
    matchingPresets: 'Eşleşen Otomatik Seçenekler',
    approxDaysExpiry: (days) => `~${days} Gün SKT`,
    quickSuggestions: 'Hızlı Seçenekler',
    managePresets: 'Şablonları Düzenle',
    add: 'Ekle',
    newPresetTitle: 'Yeni Hızlı Ürün Şablonu Kaydet',
    newPresetNamePlaceholder: 'Ürün adı (örn: Filtre Kahve...)',
    expiryDaysPlaceholder: 'SKT gün',
    daysExpiryLabel: 'Gün SKT',
    saveAndFill: 'Kaydet & Doldur',
    quickPresetsPlaceholder: '⚡ Hızlı Seçenekler (Süt, Yumurta, Kaşar, Domates...)',
    customTag: 'Özel',
    addNewPresetOption: '➕ + Yeni Hızlı Ürün Şablonu Ekle...',
    productPhotoLabel: 'Ürün Fotoğrafı (Opsiyonel)',
    enlargePhotoTitle: 'Fotoğrafı büyütmek için tıkla',
    productPhotoAlt: 'Ürün Fotoğrafı',
    processingPhoto: 'İşleniyor...',
    photoAdded: 'Fotoğraf eklendi',
    clickToEnlarge: 'Büyütmek için görsele tıklayın',
    retakePhoto: 'Tekrar Çek',
    changeFromGallery: 'Galeriden Değiştir',
    removePhoto: 'Kaldır',
    takePhoto: 'Kamera ile Çek',
    chooseFromGallery: 'Galeriden Seç',
    categoryLabel: 'Kategori',
    manage: 'Düzenle',
    newCategoryPlaceholder: 'Yeni kategori (örn: Baharat...)',
    createNewCategoryOption: '➕ + Yeni Kategori Oluştur...',
    storageLocationLabel: 'Saklama Yeri',
    expiryDateLabel: 'Son Kullanma Tarihi (SKT) *',
    daysFromNow: (days) => `+${days} gün sonra`,
    chip3Days: '3 Gün',
    chip1Week: '1 Hafta',
    chip2Weeks: '2 Hafta',
    chip1Month: '1 Ay',
    chip6Months: '6 Ay',
    openedTrackingHeading: '📦 Açılmış Ürün & Tüketim Ömrü Takibi',
    openedDateLabel: 'Açılış Tarihi',
    clear: 'Temizle',
    openedToday: 'Bugün Açıldı',
    openedShelfLifeLabel: 'Açıldıktan Sonra Ömür (Gün)',
    openedShelfLifePlaceholder: 'Örn: 3',
    openedPresets: [
      { label: '2 Gün (Süt/Et)', days: 2 },
      { label: '3 Gün (Açık Salça/Peynir)', days: 3 },
      { label: '5 Gün (Yoğurt)', days: 5 },
      { label: '7 Gün (1 Hafta)', days: 7 },
      { label: '14 Gün (2 Hafta)', days: 14 },
      { label: '30 Gün (Sos/Reçel)', days: 30 },
    ],
    packageExpiryApplies: (pkgDate, openedDate) =>
      `Ana SKT (${pkgDate}) açılış ömründen (${openedDate}) daha önce dolduğu için paket SKT'si geçerlidir.`,
    consumeByAfterOpening: (openedDate) => `Açıldıktan sonraki son tüketim tarihi: ${openedDate}`,
    quantityLabel: 'Miktar *',
    unitLabel: 'Birim',
    autoRestockLabel: '🛒 Bittiğinde Otomatik Alışveriş Listesine Ekle',
    notesLabel: 'Notlar',
    notesPlaceholder: 'Örn: Açıldıktan sonra 3 gün içinde tüketin...',
    cancel: 'İptal',
    saveChanges: 'Değişiklikleri Kaydet',
    addToPantry: 'Envantere Ekle',
  },
  de: {
    editTitle: 'Produktdetails bearbeiten',
    addTitle: 'Neues Produkt hinzufügen',
    productNameLabel: 'Produktname *',
    productNamePlaceholder: 'z. B. Milch, Eier, Tomaten, Hackfleisch oder eigenes Produkt...',
    matchingPresets: 'Passende Schnellvorlagen',
    approxDaysExpiry: (days) => `~${days} T. MHD`,
    quickSuggestions: 'Schnellauswahl',
    managePresets: 'Vorlagen verwalten',
    add: 'Hinzufügen',
    newPresetTitle: 'Neue Schnellvorlage speichern',
    newPresetNamePlaceholder: 'Produktname (z. B. Filterkaffee...)',
    expiryDaysPlaceholder: 'Tage',
    daysExpiryLabel: 'Tage MHD',
    saveAndFill: 'Speichern & Ausfüllen',
    quickPresetsPlaceholder: '⚡ Schnellauswahl (Milch, Eier, Käse, Tomaten...)',
    customTag: 'Eigene',
    addNewPresetOption: '➕ + Neue Schnellvorlage hinzufügen...',
    productPhotoLabel: 'Produktfoto (Optional)',
    enlargePhotoTitle: 'Klicken, um Foto zu vergrößern',
    productPhotoAlt: 'Produktfoto',
    processingPhoto: 'Wird verarbeitet...',
    photoAdded: 'Foto hinzugefügt',
    clickToEnlarge: 'Auf das Bild klicken zum Vergrößern',
    retakePhoto: 'Neu aufnehmen',
    changeFromGallery: 'Aus Galerie ändern',
    removePhoto: 'Entfernen',
    takePhoto: 'Foto aufnehmen',
    chooseFromGallery: 'Aus Galerie wählen',
    categoryLabel: 'Kategorie',
    manage: 'Verwalten',
    newCategoryPlaceholder: 'Neue Kategorie (z. B. Gewürze...)',
    createNewCategoryOption: '➕ + Neue Kategorie erstellen...',
    storageLocationLabel: 'Lagerort',
    expiryDateLabel: 'Mindesthaltbarkeitsdatum (MHD) *',
    daysFromNow: (days) => `in +${days} Tagen`,
    chip3Days: '3 Tage',
    chip1Week: '1 Woche',
    chip2Weeks: '2 Wochen',
    chip1Month: '1 Monat',
    chip6Months: '6 Monate',
    openedTrackingHeading: '📦 Geöffnetes Produkt & Haltbarkeit',
    openedDateLabel: 'Öffnungsdatum',
    clear: 'Löschen',
    openedToday: 'Heute geöffnet',
    openedShelfLifeLabel: 'Haltbarkeit nach Öffnung (Tage)',
    openedShelfLifePlaceholder: 'z. B. 3',
    openedPresets: [
      { label: '2 Tage (Milch/Fleisch)', days: 2 },
      { label: '3 Tage (Mark/Käse)', days: 3 },
      { label: '5 Tage (Joghurt)', days: 5 },
      { label: '7 Tage (1 Woche)', days: 7 },
      { label: '14 Tage (2 Wochen)', days: 14 },
      { label: '30 Tage (Soße/Marmelade)', days: 30 },
    ],
    packageExpiryApplies: (pkgDate, openedDate) =>
      `Das reguläre MHD (${pkgDate}) liegt vor der Haltbarkeit nach Öffnung (${openedDate}), daher gilt das reguläre MHD.`,
    consumeByAfterOpening: (openedDate) => `Verbrauchen bis nach Öffnung: ${openedDate}`,
    quantityLabel: 'Menge *',
    unitLabel: 'Einheit',
    autoRestockLabel: '🛒 Bei Aufbrauch automatisch zur Einkaufsliste hinzufügen',
    notesLabel: 'Notizen',
    notesPlaceholder: 'z. B. Nach dem Öffnen innerhalb von 3 Tagen verbrauchen...',
    cancel: 'Abbrechen',
    saveChanges: 'Änderungen speichern',
    addToPantry: 'Zum Vorrat hinzufügen',
  },
};

export const AddItemModal: React.FC<AddItemModalProps> = ({
  isOpen,
  onClose,
  onSaveItem,
  initialData,
}) => {
  const { locale } = useLanguage();
  const copy = ADD_ITEM_COPY[locale];
  const localeTag = getDateLocaleTag(locale);
  useLockBodyScroll(isOpen);
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Süt & Kahvaltılık');
  const [storageLocation, setStorageLocation] = useState<StorageLocation>('fridge');
  const [quantity, setQuantity] = useState<number | string>(1);
  const [unit, setUnit] = useState<string>('adet');
  const [purchaseDate, setPurchaseDate] = useState<string>(getTodayString());
  const [expiryDate, setExpiryDate] = useState<string>(getFutureDateString(7));
  const [openedDate, setOpenedDate] = useState<string>('');
  const [openedShelfLifeDays, setOpenedShelfLifeDays] = useState<number | string | undefined>(undefined);
  const [price, setPrice] = useState<number | string | undefined>(undefined);
  const [minQuantity, setMinQuantity] = useState<number | string>(1);
  const [autoRestock, setAutoRestock] = useState<boolean>(true);
  const [notes, setNotes] = useState('');
  const [emoji, setEmoji] = useState('🛒');
  const [shelfLifeDays, setShelfLifeDays] = useState<number>(7);
  const [showDropdown, setShowDropdown] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const [isPhotoLoading, setIsPhotoLoading] = useState(false);
  const [isCameraCaptureOpen, setIsCameraCaptureOpen] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const galleryFileInputRef = useRef<HTMLInputElement>(null);

  const [categoriesList, setCategoriesList] = useState<CategoryItem[]>(() => getAllCategories());
  const [isAddingCustomCategory, setIsAddingCustomCategory] = useState(false);
  const [newCategoryInput, setNewCategoryInput] = useState('');

  const [presetsList, setPresetsList] = useState<QuickPresetItem[]>(() => getAllQuickSuggestions());
  const [isAddingCustomPreset, setIsAddingCustomPreset] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');
  const [newPresetCategory, setNewPresetCategory] = useState<ProductCategory>('Süt & Kahvaltılık');
  const [newPresetDays, setNewPresetDays] = useState<number | string>(7);
  const [newPresetLocation, setNewPresetLocation] = useState<StorageLocation>('fridge');
  const [newPresetUnit, setNewPresetUnit] = useState<string>('adet');

  const [isManagerModalOpen, setIsManagerModalOpen] = useState(false);
  const [managerTab, setManagerTab] = useState<'categories' | 'presets'>('categories');

  // Refresh categories & presets on open or update
  useEffect(() => {
    const handleSync = () => {
      setCategoriesList(getAllCategories());
      setPresetsList(getAllQuickSuggestions());
    };

    if (isOpen) {
      handleSync();
      setIsAddingCustomCategory(false);
      setNewCategoryInput('');
      setIsAddingCustomPreset(false);
      setNewPresetName('');
    }

    window.addEventListener('taze_presets_updated', handleSync);
    window.addEventListener('taze_categories_updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('taze_presets_updated', handleSync);
      window.removeEventListener('taze_categories_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [isOpen]);

  const handleCreateCustomCategory = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newCategoryInput.trim();
    if (!trimmed) return;

    const created = saveCustomCategory(trimmed);
    const updated = getAllCategories();
    setCategoriesList(updated);
    setCategory(created.name);
    setNewCategoryInput('');
    setIsAddingCustomCategory(false);
    sound.playSuccessChime();
  };

  const handleCreateCustomPreset = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newPresetName.trim();
    if (!trimmed) return;

    const created = saveCustomPreset({
      name: trimmed,
      category: newPresetCategory || category,
      days: Number(newPresetDays) || 7,
      location: newPresetLocation,
      unit: newPresetUnit,
      emoji: '🛍️',
    });

    const updatedPresets = getAllQuickSuggestions();
    setPresetsList(updatedPresets);
    handleSelectSuggestion(created);
    setNewPresetName('');
    setIsAddingCustomPreset(false);
    sound.playSuccessChime();
  };

  const handleSaveCurrentAsPreset = () => {
    const trimmed = name.trim();
    if (!trimmed) return;

    const created = saveCustomPreset({
      name: trimmed,
      category: category,
      days: shelfLifeDays || 7,
      location: storageLocation,
      unit: unit,
      emoji: emoji || '🛍️',
    });

    const updatedPresets = getAllQuickSuggestions();
    setPresetsList(updatedPresets);
    sound.playSuccessChime();
  };

  const formatLocalizedDate = (dateStr: string) => {
    if (!dateStr) return '-';
    try {
      const [year, month, day] = dateStr.split('-').map(Number);
      const date = new Date(year, month - 1, day);
      return date.toLocaleDateString(localeTag, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  // Filter suggestions based on typed input (matching both canonical and localized names)
  const normalizedQuery = name.trim().toLocaleLowerCase(localeTag);
  const filteredSuggestions = normalizedQuery.length > 0
    ? presetsList.filter(item =>
        item.name.toLocaleLowerCase(localeTag).includes(normalizedQuery) ||
        item.fullName.toLocaleLowerCase(localeTag).includes(normalizedQuery) ||
        getPresetName(item.name, locale).toLocaleLowerCase(localeTag).includes(normalizedQuery) ||
        getPresetName(item.fullName, locale).toLocaleLowerCase(localeTag).includes(normalizedQuery)
      )
    : [];

  const handleSelectSuggestion = (preset: QuickPresetItem) => {
    setName(getPresetName(preset.name, locale));
    setCategory(preset.category);
    setStorageLocation(preset.location);
    setUnit(preset.unit);
    setEmoji(preset.emoji);
    handleSetShelfLife(preset.days);
    setShowDropdown(false);
    sound.playClick();
  };

  const compressAndSetImageFile = async (file: File) => {
    setIsPhotoLoading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new window.Image();
          img.onload = () => {
            const maxDim = 800;
            let width = img.width;
            let height = img.height;
            if (width > maxDim || height > maxDim) {
              if (width > height) {
                height = Math.round((height * maxDim) / width);
                width = maxDim;
              } else {
                width = Math.round((width * maxDim) / height);
                height = maxDim;
              }
            }
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, width, height);
              resolve(canvas.toDataURL('image/jpeg', 0.8));
            } else {
              resolve(e.target?.result as string);
            }
          };
          img.onerror = reject;
          img.src = e.target?.result as string;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      setImageUrl(dataUrl);
      sound.playClick();
    } catch (err) {
      console.error('Failed to process photo:', err);
    } finally {
      setIsPhotoLoading(false);
    }
  };

  const handleTakePhoto = () => {
    sound.playClick();
    // Open in-app live web camera modal
    setIsCameraCaptureOpen(true);
  };

  const handlePickGallery = () => {
    sound.playClick();
    galleryFileInputRef.current?.click();
  };

  const handleRemovePhoto = () => {
    setImageUrl(undefined);
    if (galleryFileInputRef.current) galleryFileInputRef.current.value = '';
    sound.playClick();
  };

  useEffect(() => {
    if (initialData) {
      setName(initialData.name || '');
      setBrand(initialData.brand || '');
      if (initialData.category) setCategory(initialData.category);
      if (initialData.storageLocation) setStorageLocation(initialData.storageLocation);
      if (initialData.quantity !== undefined) setQuantity(initialData.quantity);
      if (initialData.unit) setUnit(initialData.unit);
      if (initialData.purchaseDate) setPurchaseDate(initialData.purchaseDate);
      if (initialData.expiryDate) setExpiryDate(initialData.expiryDate);
      if (initialData.openedDate) setOpenedDate(initialData.openedDate);
      if (initialData.openedShelfLifeDays) setOpenedShelfLifeDays(initialData.openedShelfLifeDays);
      if (initialData.imageUrl) setImageUrl(initialData.imageUrl);
      if (initialData.price !== undefined) setPrice(initialData.price);
      if (initialData.minQuantity !== undefined) setMinQuantity(initialData.minQuantity);
      if (initialData.autoRestock !== undefined) setAutoRestock(initialData.autoRestock);
      if (initialData.notes) setNotes(initialData.notes);
      if (initialData.emoji) setEmoji(initialData.emoji);
    } else {
      resetForm();
    }
  }, [initialData, isOpen]);

  const resetForm = () => {
    setName('');
    setBrand('');
    setCategory('Süt & Kahvaltılık');
    setStorageLocation('fridge');
    setQuantity(1);
    setUnit('adet');
    setPurchaseDate(getTodayString());
    setExpiryDate(getFutureDateString(7));
    setOpenedDate('');
    setOpenedShelfLifeDays(undefined);
    setImageUrl(undefined);
    setPrice(undefined);
    setMinQuantity(1);
    setAutoRestock(true);
    setNotes('');
    setEmoji('🛒');
    setShelfLifeDays(7);
  };

  // Quick preset shelf life buttons
  const handleSetShelfLife = (days: number) => {
    setShelfLifeDays(days);
    setExpiryDate(getFutureDateString(days));
  };

  // Category changed -> adjust default shelf life & location
  const handleCategoryChange = (newCat: ProductCategory) => {
    setCategory(newCat);
    if (newCat === 'Süt & Kahvaltılık') {
      setStorageLocation('fridge');
      handleSetShelfLife(7);
      setEmoji('🥛');
    } else if (newCat === 'Et & Tavuk & Balık') {
      setStorageLocation('fridge');
      handleSetShelfLife(3);
      setEmoji('🥩');
    } else if (newCat === 'Meyve & Sebze') {
      setStorageLocation('fridge');
      handleSetShelfLife(7);
      setEmoji('🥗');
    } else if (newCat === 'Fırın & Unlu Mamul') {
      setStorageLocation('pantry');
      handleSetShelfLife(4);
      setEmoji('🍞');
    } else if (newCat === 'Bakliyat & Temel Gıda') {
      setStorageLocation('pantry');
      handleSetShelfLife(365);
      setEmoji('🍚');
    } else if (newCat === 'Konserve & Sos') {
      setStorageLocation('pantry');
      handleSetShelfLife(365);
      setEmoji('🥫');
    } else if (newCat === 'Donuk Gıda') {
      setStorageLocation('freezer');
      handleSetShelfLife(180);
      setEmoji('❄️');
    } else if (newCat === 'İçecek') {
      setStorageLocation('pantry');
      handleSetShelfLife(30);
      setEmoji('🧃');
    } else if (newCat === 'Atıştırmalık') {
      setStorageLocation('pantry');
      handleSetShelfLife(90);
      setEmoji('🍫');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    sound.playSuccessChime();

    const parsedQty = (quantity === '' || quantity === undefined) ? 1 : (parseFloat(String(quantity)) || 1);
    const parsedOpenedDays = (openedShelfLifeDays !== '' && openedShelfLifeDays !== undefined) ? parseInt(String(openedShelfLifeDays), 10) : undefined;
    const parsedPrice = (price !== '' && price !== undefined) ? parseFloat(String(price)) : undefined;
    const parsedMinQty = (minQuantity === '' || minQuantity === undefined) ? 1 : (parseFloat(String(minQuantity)) || 1);

    onSaveItem({
      name: name.trim(),
      brand: brand.trim() || undefined,
      category,
      storageLocation,
      quantity: parsedQty,
      unit,
      purchaseDate,
      expiryDate,
      openedDate: openedDate || undefined,
      openedShelfLifeDays: parsedOpenedDays,
      imageUrl: imageUrl || undefined,
      price: parsedPrice,
      minQuantity: parsedMinQty,
      autoRestock,
      notes: notes.trim() || undefined,
      emoji,
      status: 'active',
    });

    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/80 backdrop-blur-sm animate-fadeIn">
      <div 
        id="add-item-modal"
        className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-t-[28px] sm:rounded-3xl shadow-2xl border-t sm:border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[90vh]"
      >
        {/* iOS Pull indicator for Mobile */}
        <div className="sm:hidden w-full flex justify-center pt-2.5 pb-1 shrink-0 bg-slate-50/50 dark:bg-slate-800/50">
          <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                {initialData?.name ? copy.editTitle : copy.addTitle}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4">
          {/* Product Name Input with Quick Select Dropdown & Autocomplete */}
          <div className="space-y-2">
            <div className="relative">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {copy.productNameLabel}
              </label>

              <div className="relative">
                <input
                  id="item-name-input"
                  type="text"
                  required
                  value={name}
                  onFocus={() => setShowDropdown(true)}
                  onChange={(e) => {
                    setName(e.target.value);
                    setShowDropdown(true);
                  }}
                  placeholder={copy.productNamePlaceholder}
                  className="w-full pl-3.5 pr-9 py-2.5 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none transition-all box-border min-w-0"
                  autoComplete="off"
                />

                {name.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setName('');
                      setShowDropdown(false);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Live Autocomplete Dropdown */}
              {showDropdown && filteredSuggestions.length > 0 && (
                <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 max-h-48 overflow-y-auto p-1.5 space-y-1 animate-fadeIn">
                  <div className="px-2.5 py-1 text-[10px] uppercase font-bold text-slate-400 font-mono-meta">
                    {copy.matchingPresets}
                  </div>
                  {filteredSuggestions.slice(0, 6).map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => handleSelectSuggestion(preset)}
                      className="w-full text-left px-3 py-2 rounded-xl flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-xs cursor-pointer"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-base shrink-0">{preset.emoji}</span>
                        <div className="min-w-0">
                          <span className="font-semibold text-slate-900 dark:text-white truncate">
                            {getPresetName(preset.name, locale)}
                          </span>
                          <span className="text-[11px] text-slate-400 ml-1.5 truncate">
                            ({getCategoryLabel(preset.category, locale)})
                          </span>
                        </div>
                      </div>
                      <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium shrink-0 ml-2">
                        {copy.approxDaysExpiry(preset.days)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Suggestions Dropdown & Custom Product Creator */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  {copy.quickSuggestions}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setManagerTab('presets');
                      setIsManagerModalOpen(true);
                    }}
                    className="text-[11px] text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-0.5 font-medium cursor-pointer"
                  >
                    <Settings className="w-3 h-3 shrink-0" />
                    <span>{copy.managePresets}</span>
                  </button>

                  {!isAddingCustomPreset && (
                    <button
                      type="button"
                      onClick={() => {
                        setNewPresetName(name.trim());
                        setNewPresetCategory(category);
                        setNewPresetDays(shelfLifeDays || 7);
                        setNewPresetLocation(storageLocation);
                        setNewPresetUnit(unit);
                        setIsAddingCustomPreset(true);
                      }}
                      className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-0.5 font-medium cursor-pointer"
                    >
                      <Plus className="w-3 h-3 shrink-0" />
                      <span>{copy.add}</span>
                    </button>
                  )}
                </div>
              </div>

              {isAddingCustomPreset ? (
                <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                      {copy.newPresetTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsAddingCustomPreset(false)}
                      className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      autoFocus
                      value={newPresetName}
                      onChange={(e) => setNewPresetName(e.target.value)}
                      placeholder={copy.newPresetNamePlaceholder}
                      className="px-2.5 py-1.5 text-base sm:text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-lg border border-slate-300 dark:border-slate-700 focus:outline-none focus:border-emerald-500"
                    />

                    <select
                      value={newPresetCategory}
                      onChange={(e) => setNewPresetCategory(e.target.value as ProductCategory)}
                      className="px-2.5 py-1.5 text-base sm:text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-lg border border-slate-300 dark:border-slate-700 focus:outline-none"
                    >
                      {categoriesList.map(c => (
                        <option key={c.name} value={c.name}>{getCategoryLabel(c.name, locale)}</option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="1"
                        value={newPresetDays}
                        onChange={(e) => setNewPresetDays(Number(e.target.value))}
                        placeholder={copy.expiryDaysPlaceholder}
                        className="w-20 px-2.5 py-1.5 text-base sm:text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-lg border border-slate-300 dark:border-slate-700 focus:outline-none"
                      />
                      <span className="text-[11px] text-slate-500">{copy.daysExpiryLabel}</span>
                    </div>

                    <div className="flex items-center gap-1.5 justify-end">
                      <button
                        type="button"
                        onClick={handleCreateCustomPreset}
                        className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                      >
                        {copy.saveAndFill}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <select
                  id="quick-staples-select"
                  onChange={(e) => {
                    if (e.target.value === '__NEW_PRESET__') {
                      setNewPresetName(name.trim());
                      setNewPresetCategory(category);
                      setNewPresetDays(shelfLifeDays || 7);
                      setNewPresetLocation(storageLocation);
                      setNewPresetUnit(unit);
                      setIsAddingCustomPreset(true);
                    } else {
                      const selected = presetsList.find(p => p.name === e.target.value);
                      if (selected) {
                        handleSelectSuggestion(selected);
                      }
                    }
                  }}
                  value=""
                  className="w-full px-3.5 py-2.5 sm:py-2 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-base sm:text-xs rounded-xl border border-slate-200 dark:border-slate-700 focus:border-emerald-500 focus:outline-none cursor-pointer font-medium truncate"
                >
                  <option value="" disabled>{copy.quickPresetsPlaceholder}</option>
                  {presetsList.map((preset) => (
                    <option key={preset.name} value={preset.name}>
                      {preset.emoji} {getPresetName(preset.name, locale)}{preset.isCustom ? ` (${copy.customTag})` : ''} ({copy.approxDaysExpiry(preset.days)} - {getCategoryLabel(preset.category, locale)})
                    </option>
                  ))}
                  <option value="__NEW_PRESET__">{copy.addNewPresetOption}</option>
                </select>
              )}
            </div>
          </div>

          {/* Product Photo (Camera or Gallery) */}
          <div className="space-y-1.5">
            <input
              ref={galleryFileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  compressAndSetImageFile(e.target.files[0]);
                }
              }}
            />

            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {copy.productPhotoLabel}
            </label>

            {imageUrl ? (
              <div className="flex items-center gap-3 p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsPreviewModalOpen(true)}
                  className="relative group/mimg w-16 h-16 rounded-xl overflow-hidden bg-black/10 border border-slate-200 dark:border-slate-600 shrink-0 cursor-zoom-in transition-transform active:scale-95"
                  title={copy.enlargePhotoTitle}
                >
                  <img
                    src={imageUrl}
                    alt={copy.productPhotoAlt}
                    className="w-full h-full object-cover group-hover/mimg:scale-105 transition-transform duration-200"
                    referrerPolicy="no-referrer"
                  />
                  {isPhotoLoading ? (
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-white text-xs">
                      {copy.processingPhoto}
                    </div>
                  ) : (
                    <div className="absolute inset-0 bg-black/25 opacity-0 group-hover/mimg:opacity-100 transition-opacity flex items-center justify-center text-white text-[11px] font-bold">
                      🔍
                    </div>
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {copy.photoAdded}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {copy.clickToEnlarge}
                  </p>

                  <div className="flex items-center gap-2 mt-2">
                    <button
                      type="button"
                      onClick={handleTakePhoto}
                      className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-600 flex items-center gap-1 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{copy.retakePhoto}</span>
                    </button>
                    <span className="text-slate-300 dark:text-slate-600">•</span>
                    <button
                      type="button"
                      onClick={handlePickGallery}
                      className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-600 flex items-center gap-1 cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>{copy.changeFromGallery}</span>
                    </button>
                    <span className="text-slate-300 dark:text-slate-600">•</span>
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{copy.removePhoto}</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleTakePhoto}
                  disabled={isPhotoLoading}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 bg-slate-50 dark:bg-slate-800/80 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-300 border border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 rounded-xl text-xs font-semibold transition-colors active:scale-98 cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{copy.takePhoto}</span>
                </button>

                <button
                  type="button"
                  onClick={handlePickGallery}
                  disabled={isPhotoLoading}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 bg-slate-50 dark:bg-slate-800/80 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-300 border border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 rounded-xl text-xs font-semibold transition-colors active:scale-98 cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4 text-purple-600 shrink-0" />
                  <span>{copy.chooseFromGallery}</span>
                </button>
              </div>
            )}
          </div>

          {/* Category & Storage Location */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {copy.categoryLabel}
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setManagerTab('categories');
                      setIsManagerModalOpen(true);
                    }}
                    className="text-[11px] text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-0.5 font-medium cursor-pointer"
                  >
                    <Settings className="w-3 h-3 shrink-0" />
                    <span>{copy.manage}</span>
                  </button>

                  {!isAddingCustomCategory && (
                    <button
                      type="button"
                      onClick={() => setIsAddingCustomCategory(true)}
                      className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-0.5 font-medium cursor-pointer"
                    >
                      <Plus className="w-3 h-3 shrink-0" />
                      <span>{copy.add}</span>
                    </button>
                  )}
                </div>
              </div>

              {isAddingCustomCategory ? (
                <div className="space-y-1.5 p-2 bg-emerald-50/60 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-800">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      autoFocus
                      value={newCategoryInput}
                      onChange={(e) => setNewCategoryInput(e.target.value)}
                      placeholder={copy.newCategoryPlaceholder}
                      className="flex-1 px-2.5 py-1.5 text-base sm:text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-lg border border-slate-300 dark:border-slate-700 focus:outline-none focus:border-emerald-500"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleCreateCustomCategory();
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => handleCreateCustomCategory()}
                      className="px-2.5 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                    >
                      {copy.add}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingCustomCategory(false);
                        setNewCategoryInput('');
                      }}
                      className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg text-xs cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <select
                  value={category}
                  onChange={(e) => {
                    if (e.target.value === '__NEW_CUSTOM__') {
                      setIsAddingCustomCategory(true);
                    } else {
                      handleCategoryChange(e.target.value as ProductCategory);
                    }
                  }}
                  className="w-full px-3.5 py-2.5 sm:py-2 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-base sm:text-xs rounded-xl border border-slate-200 dark:border-slate-700 focus:border-emerald-500 focus:outline-none cursor-pointer truncate"
                >
                  {categoriesList.map(c => (
                    <option key={c.name} value={c.name}>
                      {c.icon} {getCategoryLabel(c.name, locale)}{c.isCustom ? ` (${copy.customTag})` : ''}
                    </option>
                  ))}
                  <option value="__NEW_CUSTOM__">{copy.createNewCategoryOption}</option>
                </select>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {copy.storageLocationLabel}
              </label>
              <div className="grid grid-cols-4 gap-1 sm:gap-1.5">
                {STORAGE_LOCATIONS.map(loc => {
                  const isSel = storageLocation === loc.id;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => setStorageLocation(loc.id)}
                      title={getLocationDescription(loc.id, locale)}
                      className={`p-2 sm:p-1.5 rounded-xl text-[11px] sm:text-xs font-medium border text-center transition-all cursor-pointer truncate ${
                        isSel
                          ? 'bg-emerald-600 text-white border-emerald-600 font-bold shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {getLocationLabel(loc.id, locale)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Expiry Date & Smart Quick Presets */}
          <div className="p-3 sm:p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3 w-full box-border">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{copy.expiryDateLabel}</span>
              </label>
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold shrink-0">
                {shelfLifeDays > 0 ? copy.daysFromNow(shelfLifeDays) : ''}
              </span>
            </div>

            <div className="space-y-2.5 w-full min-w-0">
              <div className="relative w-full min-w-0">
                <input
                  id="item-expiry-date-input"
                  type="date"
                  required
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full box-border pl-3.5 pr-10 py-2.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm sm:text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-600 focus:border-emerald-500 focus:outline-none cursor-pointer min-h-[42px]"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
              </div>

              {/* Quick shelf life helper chips */}
              <div className="flex flex-wrap items-center gap-1.5 py-0.5 w-full">
                <button
                  type="button"
                  onClick={() => handleSetShelfLife(3)}
                  className="px-2.5 py-1.5 bg-white dark:bg-slate-900 hover:bg-slate-100 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  {copy.chip3Days}
                </button>
                <button
                  type="button"
                  onClick={() => handleSetShelfLife(7)}
                  className="px-2.5 py-1.5 bg-white dark:bg-slate-900 hover:bg-slate-100 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  {copy.chip1Week}
                </button>
                <button
                  type="button"
                  onClick={() => handleSetShelfLife(14)}
                  className="px-2.5 py-1.5 bg-white dark:bg-slate-900 hover:bg-slate-100 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  {copy.chip2Weeks}
                </button>
                <button
                  type="button"
                  onClick={() => handleSetShelfLife(30)}
                  className="px-2.5 py-1.5 bg-white dark:bg-slate-900 hover:bg-slate-100 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  {copy.chip1Month}
                </button>
                <button
                  type="button"
                  onClick={() => handleSetShelfLife(180)}
                  className="px-2.5 py-1.5 bg-white dark:bg-slate-900 hover:bg-slate-100 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  {copy.chip6Months}
                </button>
              </div>
            </div>

            {/* Opened Date Tracking */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-700/60 space-y-2.5 w-full">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  {copy.openedTrackingHeading}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 w-full min-w-0">
                <div className="min-w-0 w-full">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] text-slate-600 dark:text-slate-400 font-semibold">
                      {copy.openedDateLabel}
                    </label>
                    <button
                      type="button"
                      onClick={() => setOpenedDate(openedDate ? '' : getTodayString())}
                      className="text-[10px] font-bold text-emerald-600 hover:underline cursor-pointer"
                    >
                      {openedDate ? copy.clear : copy.openedToday}
                    </button>
                  </div>
                  <div className="relative w-full min-w-0">
                    <input
                      type="date"
                      value={openedDate}
                      onChange={(e) => setOpenedDate(e.target.value)}
                      className="w-full box-border pl-3.5 pr-10 py-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-sm sm:text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 focus:border-emerald-500 focus:outline-none cursor-pointer min-h-[38px]"
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500 dark:text-slate-400 flex items-center justify-center">
                      <Calendar className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </div>

                <div className="min-w-0 w-full">
                  <label className="block text-[11px] text-slate-600 dark:text-slate-400 font-semibold mb-1">
                    {copy.openedShelfLifeLabel}
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={openedShelfLifeDays ?? ''}
                    onChange={(e) => setOpenedShelfLifeDays(e.target.value)}
                    placeholder={copy.openedShelfLifePlaceholder}
                    className="w-full max-w-full box-border px-3 py-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-sm sm:text-xs rounded-xl border border-slate-200 dark:border-slate-700 min-w-0 min-h-[38px]"
                  />
                </div>
              </div>

              {/* Quick Preset Buttons for Opened Shelf Life */}
              <div className="flex flex-wrap items-center gap-1.5 py-0.5 w-full">
                {copy.openedPresets.map(p => (
                  <button
                    key={p.days}
                    type="button"
                    onClick={() => setOpenedShelfLifeDays(p.days)}
                    className={`px-2.5 py-1 text-[11px] rounded-lg border whitespace-nowrap transition-colors cursor-pointer ${
                      Number(openedShelfLifeDays) === p.days
                        ? 'bg-emerald-600 text-white border-emerald-600 font-bold'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {openedDate && openedShelfLifeDays && expiryDate && (
                (() => {
                  const rawOpenedExp = addDaysToDateString(openedDate, Number(openedShelfLifeDays));
                  const isSktCloser = getDaysRemaining(rawOpenedExp) > getDaysRemaining(expiryDate);
                  return (
                    <div className={`p-2.5 rounded-xl text-xs flex items-center gap-2 ${
                      isSktCloser 
                        ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                        : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                    }`}>
                      <Info className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      <span className="leading-tight">
                        {isSktCloser
                          ? copy.packageExpiryApplies(formatLocalizedDate(expiryDate), formatLocalizedDate(rawOpenedExp))
                          : copy.consumeByAfterOpening(formatLocalizedDate(rawOpenedExp))}
                      </span>
                    </div>
                  );
                })()
              )}
            </div>
          </div>

          {/* Quantity & Unit */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {copy.quantityLabel}
              </label>
              <input
                type="number"
                step="any"
                min="0.1"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3.5 py-2.5 sm:py-2 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-base sm:text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 focus:border-emerald-500 focus:outline-none min-w-0"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {copy.unitLabel}
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full px-3.5 py-2.5 sm:py-2 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-base sm:text-xs rounded-xl border border-slate-200 dark:border-slate-700 focus:border-emerald-500 focus:outline-none cursor-pointer"
              >
                {UNITS.map(u => (
                  <option key={u} value={u}>{getUnitLabel(u, locale)}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Auto Restock */}
          <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/60 rounded-2xl">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                {copy.autoRestockLabel}
              </span>
              <input
                type="checkbox"
                checked={autoRestock}
                onChange={(e) => setAutoRestock(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer"
              />
            </label>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {copy.notesLabel}
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={copy.notesPlaceholder}
              className="w-full px-3.5 py-2.5 sm:py-2 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-base sm:text-xs rounded-xl border border-slate-200 dark:border-slate-700 focus:border-emerald-500 focus:outline-none min-w-0 box-border resize-none"
            />
          </div>

          {/* Footer Submit */}
          <div className="pt-3 border-t border-slate-200/90 dark:border-slate-800 flex items-center justify-between sm:justify-end gap-2.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-initial px-4 py-2.5 rounded-2xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-center cursor-pointer"
            >
              {copy.cancel}
            </button>
            <button
              id="save-item-submit-btn"
              type="submit"
              className="flex-1 sm:flex-initial px-6 py-2.5 rounded-2xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all active:scale-98 text-center cursor-pointer"
            >
              {initialData?.name ? copy.saveChanges : copy.addToPantry}
            </button>
          </div>
        </form>
      </div>

      {/* Category & Preset Manager Modal */}
      <ManageCategoriesAndPresetsModal
        isOpen={isManagerModalOpen}
        onClose={() => setIsManagerModalOpen(false)}
        initialTab={managerTab}
      />

      {/* Live Camera Viewfinder Modal */}
      <CameraCaptureModal
        isOpen={isCameraCaptureOpen}
        onClose={() => setIsCameraCaptureOpen(false)}
        onCapture={(dataUrl) => {
          setImageUrl(dataUrl);
        }}
      />

      {/* Full Image Zoom Preview Modal */}
      <ImagePreviewModal
        isOpen={isPreviewModalOpen}
        imageUrl={imageUrl || null}
        title={name || copy.productPhotoAlt}
        subtitle={getCategoryLabel(category, locale)}
        onClose={() => setIsPreviewModalOpen(false)}
      />
    </div>
  );
};
