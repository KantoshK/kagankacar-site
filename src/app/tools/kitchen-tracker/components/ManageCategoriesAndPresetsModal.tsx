'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Settings,
  Trash2,
  Edit3,
  Plus,
  Check,
  RotateCcw,
  Search,
  Layers,
  Package,
  AlertCircle,
  Database,
  Download,
  Upload,
  Copy,
  FileJson,
  CheckCircle2,
} from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import type { Locale } from '@/lib/i18n';
import { PantryItem, ProductCategory, StorageLocation } from '../types';
import {
  CategoryItem,
  QuickPresetItem,
  getAllCategories,
  getAllQuickSuggestions,
  saveCustomCategory,
  updateCategory,
  deleteCategory,
  resetCategoriesToDefault,
  saveCustomPreset,
  updatePreset,
  deletePreset,
  resetPresetsToDefault,
  STORAGE_LOCATIONS,
  UNITS,
} from '../data/staples';
import { exportBackupJson, importBackupJson } from '../utils/storage';
import { useLockBodyScroll } from '../utils/useLockBodyScroll';
import {
  getCategoryLabel,
  getLocationLabel,
  getUnitLabel,
  getPresetName,
} from '../utils/kitchenI18n';

export type SettingsTabType = 'categories' | 'presets' | 'backup';

interface ManageCategoriesAndPresetsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: SettingsTabType;
  pantryItems?: PantryItem[];
  onConsume?: (item: PantryItem) => void;
  onAddToShoppingList?: (item: PantryItem) => void;
  onDataRestored?: () => void;
}

type BackupStatusKey =
  | 'pasteEmpty'
  | 'pasteSuccess'
  | 'pasteError'
  | 'fileSuccess'
  | 'fileError';

interface ModalCopy {
  header: {
    title: string;
    subtitle: string;
    closeAria: string;
  };
  tabs: {
    categories: (count: number) => string;
    presets: (count: number) => string;
    backup: string;
  };
  backup: {
    infoTitle: string;
    infoDesc: string;
    exportTitle: string;
    activeItemsCount: (count: number) => string;
    downloadTitle: string;
    downloadDesc: string;
    downloadToast: string;
    copyTitle: string;
    copiedTitle: string;
    copyDesc: string;
    copyToast: string;
    copyErrorToast: string;
    importTitle: string;
    pastePlaceholder: string;
    chooseFile: string;
    restoreBtn: string;
    restoredToast: string;
    statusMessages: Record<BackupStatusKey, string>;
  };
  categories: {
    searchPlaceholder: string;
    resetConfirmText: string;
    confirmReset: string;
    cancel: string;
    addBtn: string;
    resetBtn: string;
    resetBtnTitle: string;
    addFormTitle: string;
    iconTitle: string;
    namePlaceholder: string;
    save: string;
    editFormTitle: (name: string) => string;
    update: string;
    deleteConfirm: (name: string) => string;
    confirmDelete: string;
    editTitle: string;
    deleteTitle: string;
    emptySearch: string;
    addedToast: (name: string) => string;
    updatedToast: (name: string) => string;
    deletedToast: (name: string) => string;
    resetToast: string;
  };
  presets: {
    searchPlaceholder: string;
    resetConfirmText: string;
    confirmReset: string;
    cancel: string;
    addBtn: string;
    resetBtn: string;
    resetBtnTitle: string;
    addFormTitle: string;
    editFormTitle: (name: string) => string;
    productNameLabel: string;
    productNamePlaceholder: string;
    categoryLabel: string;
    defaultShelfLifeLabel: string;
    shelfLifeLabel: string;
    locationLabel: string;
    unitLabel: string;
    addSubmit: string;
    update: string;
    deleteConfirm: (name: string) => string;
    confirmDelete: string;
    daysUnit: string;
    editTitle: string;
    deleteTitle: string;
    emptySearch: string;
    addedToast: (name: string) => string;
    updatedToast: (name: string) => string;
    deletedToast: (name: string) => string;
    resetToast: string;
  };
}

const MODAL_COPY: Record<Locale, ModalCopy> = {
  en: {
    header: {
      title: 'Settings',
      subtitle: 'Categories, product templates & JSON backup',
      closeAria: 'Close settings',
    },
    tabs: {
      categories: (count) => `Categories (${count})`,
      presets: (count) => `Templates (${count})`,
      backup: 'Backup (JSON)',
    },
    backup: {
      infoTitle: 'Data Backup & Transfer',
      infoDesc:
        'Save your pantry items, categories, and shopping list as a JSON file, or copy and restore them across browsers and devices.',
      exportTitle: 'Export Data (Backup)',
      activeItemsCount: (count) => `${count} ${count === 1 ? 'Active Item' : 'Active Items'}`,
      downloadTitle: 'Download JSON File',
      downloadDesc: 'Save backup file to your device',
      downloadToast: 'Backup file downloaded',
      copyTitle: 'Copy JSON',
      copiedTitle: 'Copied',
      copyDesc: 'Copy to clipboard for quick transfer',
      copyToast: 'Backup JSON copied to clipboard',
      copyErrorToast: 'Could not copy to clipboard',
      importTitle: 'Restore Backup (Import)',
      pastePlaceholder: 'Paste your copied JSON backup text here...',
      chooseFile: 'Choose .JSON File',
      restoreBtn: 'Restore Backup',
      restoredToast: 'Your data has been updated.',
      statusMessages: {
        pasteEmpty: 'Please paste the JSON backup text to import.',
        pasteSuccess: 'All pantry and shopping data has been restored.',
        pasteError: 'Invalid JSON format. Please check the backup text you pasted.',
        fileSuccess: 'Backup file restored successfully.',
        fileError: 'Could not read the backup file or the format is invalid.',
      },
    },
    categories: {
      searchPlaceholder: 'Search categories...',
      resetConfirmText: 'Reset categories to defaults?',
      confirmReset: 'Yes, Reset',
      cancel: 'Cancel',
      addBtn: 'Add Category',
      resetBtn: 'Reset to Defaults',
      resetBtnTitle: 'Restore default categories',
      addFormTitle: 'Create New Category',
      iconTitle: 'Emoji Icon',
      namePlaceholder: 'Category name (e.g. Sauces & Spices)',
      save: 'Save',
      editFormTitle: (name) => `Edit Category: ${name}`,
      update: 'Update',
      deleteConfirm: (name) => `Delete "${name}"?`,
      confirmDelete: 'Delete',
      editTitle: 'Edit',
      deleteTitle: 'Delete',
      emptySearch: 'No categories match your search.',
      addedToast: (name) => `Category "${name}" added`,
      updatedToast: (name) => `Category updated to "${name}"`,
      deletedToast: (name) => `Category "${name}" deleted`,
      resetToast: 'All categories reset to defaults',
    },
    presets: {
      searchPlaceholder: 'Search product templates...',
      resetConfirmText: 'Reset all templates to defaults?',
      confirmReset: 'Yes, Reset',
      cancel: 'Cancel',
      addBtn: 'Add Template',
      resetBtn: 'Reset to Defaults',
      resetBtnTitle: 'Restore default templates',
      addFormTitle: 'Add Quick Product Template',
      editFormTitle: (name) => `Edit Template: ${name}`,
      productNameLabel: 'Product Name',
      productNamePlaceholder: 'e.g. Cheddar Cheese',
      categoryLabel: 'Category',
      defaultShelfLifeLabel: 'Default Shelf Life (Days)',
      shelfLifeLabel: 'Shelf Life (Days)',
      locationLabel: 'Storage Location',
      unitLabel: 'Default Unit',
      addSubmit: 'Add Template',
      update: 'Update',
      deleteConfirm: (name) => `Delete "${name}"?`,
      confirmDelete: 'Delete',
      daysUnit: 'days',
      editTitle: 'Edit',
      deleteTitle: 'Delete',
      emptySearch: 'No product templates match your search.',
      addedToast: (name) => `Template "${name}" added`,
      updatedToast: (name) => `Template "${name}" updated`,
      deletedToast: (name) => `Template "${name}" deleted`,
      resetToast: 'All templates reset to defaults',
    },
  },
  tr: {
    header: {
      title: 'Ayarlar',
      subtitle: 'Kategoriler, ürün şablonları ve JSON yedekleme',
      closeAria: 'Ayarları kapat',
    },
    tabs: {
      categories: (count) => `Kategoriler (${count})`,
      presets: (count) => `Şablonlar (${count})`,
      backup: 'Yedekleme (JSON)',
    },
    backup: {
      infoTitle: 'Veri Yedekleme & Aktarım',
      infoDesc:
        'Dolabınızdaki ürünleri, kategorileri ve alışveriş listenizi JSON dosyası olarak kaydedebilir veya kopyalayarak başka bir tarayıcıya aktarabilirsiniz.',
      exportTitle: 'Verileri Dışa Aktar (Yedek Al)',
      activeItemsCount: (count) => `${count} Aktif Ürün`,
      downloadTitle: 'JSON Dosyası İndir',
      downloadDesc: 'Yedek dosyasını cihazınıza kaydedin',
      downloadToast: 'Yedek dosyası indirildi',
      copyTitle: 'JSON Kodunu Kopyala',
      copiedTitle: 'Kopyalandı',
      copyDesc: 'Panoya alıp kolayca aktarın',
      copyToast: 'Yedek JSON panoya kopyalandı',
      copyErrorToast: 'Panoya kopyalanamadı',
      importTitle: 'Yedeği Geri Yükle (İçe Aktar)',
      pastePlaceholder: 'Kopyaladığınız JSON yedek metnini buraya yapıştırın...',
      chooseFile: '.JSON Dosyası Seç',
      restoreBtn: 'Yedeği Yükle',
      restoredToast: 'Verileriniz başarıyla güncellendi.',
      statusMessages: {
        pasteEmpty: 'Lütfen içe aktarılacak JSON metnini yapıştırın.',
        pasteSuccess: 'Tüm dolap ve alışveriş verileriniz başarıyla yüklendi.',
        pasteError: 'Geçersiz JSON formatı. Lütfen kopyaladığınız yedek metnini kontrol edin.',
        fileSuccess: 'Yedek dosyası başarıyla yüklendi.',
        fileError: 'Yedek dosyası okunamadı veya bozuk format.',
      },
    },
    categories: {
      searchPlaceholder: 'Kategorilerde ara...',
      resetConfirmText: 'Varsayılana sıfırlansın mı?',
      confirmReset: 'Evet, Sıfırla',
      cancel: 'Vazgeç',
      addBtn: 'Yeni Kategori Ekle',
      resetBtn: 'Varsayılana Sıfırla',
      resetBtnTitle: 'Varsayılan kategorilere dön',
      addFormTitle: 'Yeni Kategori Tanımla',
      iconTitle: 'Emoji Simgesi',
      namePlaceholder: 'Kategori Adı (Örn: Soslar & Baharatlar)',
      save: 'Kaydet',
      editFormTitle: (name) => `Kategoriyi Düzenle: ${name}`,
      update: 'Güncelle',
      deleteConfirm: (name) => `"${name}" silinsin mi?`,
      confirmDelete: 'Sil',
      editTitle: 'Düzenle',
      deleteTitle: 'Sil',
      emptySearch: 'Aramanızla eşleşen kategori bulunamadı.',
      addedToast: (name) => `"${name}" kategorisi eklendi`,
      updatedToast: (name) => `Kategori "${name}" olarak güncellendi`,
      deletedToast: (name) => `"${name}" kategorisi silindi`,
      resetToast: 'Tüm kategoriler varsayılana sıfırlandı',
    },
    presets: {
      searchPlaceholder: 'Şablon ürünlerde ara...',
      resetConfirmText: 'Tüm şablonlar varsayılana sıfırlansın mı?',
      confirmReset: 'Evet, Sıfırla',
      cancel: 'Vazgeç',
      addBtn: 'Yeni Şablon Ekle',
      resetBtn: 'Varsayılana Sıfırla',
      resetBtnTitle: 'Varsayılan şablonlara dön',
      addFormTitle: 'Yeni Hızlı Ürün Şablonu Ekle',
      editFormTitle: (name) => `Şablonu Düzenle: ${name}`,
      productNameLabel: 'Ürün Adı',
      productNamePlaceholder: 'Örn: Kaşar Peyniri',
      categoryLabel: 'Kategori',
      defaultShelfLifeLabel: 'Varsayılan Raf Ömrü (Gün)',
      shelfLifeLabel: 'Raf Ömrü (Gün)',
      locationLabel: 'Saklama Alanı',
      unitLabel: 'Varsayılan Birim',
      addSubmit: 'Şablonu Ekle',
      update: 'Güncelle',
      deleteConfirm: (name) => `"${name}" silinsin mi?`,
      confirmDelete: 'Sil',
      daysUnit: 'gün',
      editTitle: 'Düzenle',
      deleteTitle: 'Sil',
      emptySearch: 'Aramanızla eşleşen ürün şablonu bulunamadı.',
      addedToast: (name) => `"${name}" şablonu eklendi`,
      updatedToast: (name) => `"${name}" şablonu güncellendi`,
      deletedToast: (name) => `"${name}" şablonu silindi`,
      resetToast: 'Tüm şablonlar varsayılana sıfırlandı',
    },
  },
  de: {
    header: {
      title: 'Einstellungen',
      subtitle: 'Kategorien, Produktvorlagen & JSON-Sicherung',
      closeAria: 'Einstellungen schließen',
    },
    tabs: {
      categories: (count) => `Kategorien (${count})`,
      presets: (count) => `Vorlagen (${count})`,
      backup: 'Sicherung (JSON)',
    },
    backup: {
      infoTitle: 'Datensicherung & Übertragung',
      infoDesc:
        'Speichere deine Vorräte, Kategorien und Einkaufsliste als JSON-Datei oder kopiere sie für einen anderen Browser.',
      exportTitle: 'Daten exportieren (Sicherung)',
      activeItemsCount: (count) => `${count} ${count === 1 ? 'aktiver Artikel' : 'aktive Artikel'}`,
      downloadTitle: 'JSON-Datei herunterladen',
      downloadDesc: 'Sicherungsdatei auf dem Gerät speichern',
      downloadToast: 'Sicherungsdatei heruntergeladen',
      copyTitle: 'JSON kopieren',
      copiedTitle: 'Kopiert',
      copyDesc: 'In die Zwischenablage kopieren',
      copyToast: 'Sicherungs-JSON kopiert',
      copyErrorToast: 'Kopieren in die Zwischenablage fehlgeschlagen',
      importTitle: 'Sicherung wiederherstellen (Import)',
      pastePlaceholder: 'Kopierten JSON-Sicherungstext hier einfügen...',
      chooseFile: '.JSON-Datei wählen',
      restoreBtn: 'Sicherung laden',
      restoredToast: 'Deine Daten wurden aktualisiert.',
      statusMessages: {
        pasteEmpty: 'Bitte füge den zu importierenden JSON-Sicherungstext ein.',
        pasteSuccess: 'Alle Vorrats- und Einkaufsdaten wurden wiederhergestellt.',
        pasteError: 'Ungültiges JSON-Format. Bitte überprüfe den eingefügten Text.',
        fileSuccess: 'Sicherungsdatei erfolgreich wiederhergestellt.',
        fileError: 'Sicherungsdatei konnte nicht gelesen werden oder ist beschädigt.',
      },
    },
    categories: {
      searchPlaceholder: 'Kategorien durchsuchen...',
      resetConfirmText: 'Kategorien auf Standard zurücksetzen?',
      confirmReset: 'Ja, zurücksetzen',
      cancel: 'Abbrechen',
      addBtn: 'Kategorie hinzufügen',
      resetBtn: 'Zurücksetzen',
      resetBtnTitle: 'Standardkategorien wiederherstellen',
      addFormTitle: 'Neue Kategorie erstellen',
      iconTitle: 'Emoji-Symbol',
      namePlaceholder: 'Kategoriename (z. B. Soßen & Gewürze)',
      save: 'Speichern',
      editFormTitle: (name) => `Kategorie bearbeiten: ${name}`,
      update: 'Aktualisieren',
      deleteConfirm: (name) => `"${name}" löschen?`,
      confirmDelete: 'Löschen',
      editTitle: 'Bearbeiten',
      deleteTitle: 'Löschen',
      emptySearch: 'Keine passenden Kategorien gefunden.',
      addedToast: (name) => `Kategorie "${name}" hinzugefügt`,
      updatedToast: (name) => `Kategorie auf "${name}" aktualisiert`,
      deletedToast: (name) => `Kategorie "${name}" gelöscht`,
      resetToast: 'Alle Kategorien auf Standard zurückgesetzt',
    },
    presets: {
      searchPlaceholder: 'Produktvorlagen durchsuchen...',
      resetConfirmText: 'Alle Vorlagen auf Standard zurücksetzen?',
      confirmReset: 'Ja, zurücksetzen',
      cancel: 'Abbrechen',
      addBtn: 'Vorlage hinzufügen',
      resetBtn: 'Zurücksetzen',
      resetBtnTitle: 'Standardvorlagen wiederherstellen',
      addFormTitle: 'Neue Schnellvorlage hinzufügen',
      editFormTitle: (name) => `Vorlage bearbeiten: ${name}`,
      productNameLabel: 'Produktname',
      productNamePlaceholder: 'z. B. Schnittkäse',
      categoryLabel: 'Kategorie',
      defaultShelfLifeLabel: 'Standard-Haltbarkeit (Tage)',
      shelfLifeLabel: 'Haltbarkeit (Tage)',
      locationLabel: 'Lagerort',
      unitLabel: 'Standardeinheit',
      addSubmit: 'Vorlage hinzufügen',
      update: 'Aktualisieren',
      deleteConfirm: (name) => `"${name}" löschen?`,
      confirmDelete: 'Löschen',
      daysUnit: 'Tage',
      editTitle: 'Bearbeiten',
      deleteTitle: 'Löschen',
      emptySearch: 'Keine passenden Produktvorlagen gefunden.',
      addedToast: (name) => `Vorlage "${name}" hinzugefügt`,
      updatedToast: (name) => `Vorlage "${name}" aktualisiert`,
      deletedToast: (name) => `Vorlage "${name}" gelöscht`,
      resetToast: 'Alle Vorlagen auf Standard zurückgesetzt',
    },
  },
};

function normalizeSettingsTab(tab?: SettingsTabType): SettingsTabType {
  if (tab === 'categories' || tab === 'presets' || tab === 'backup') {
    return tab;
  }
  return 'categories';
}

export const ManageCategoriesAndPresetsModal: React.FC<ManageCategoriesAndPresetsModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'categories',
  pantryItems = [],
  onDataRestored,
}) => {
  useLockBodyScroll(isOpen);
  const { locale } = useLanguage();
  const copy = MODAL_COPY[locale];

  const [activeTab, setActiveTab] = useState<SettingsTabType>(() =>
    normalizeSettingsTab(initialTab)
  );
  const [categories, setCategories] = useState<CategoryItem[]>(() => getAllCategories());
  const [presets, setPresets] = useState<QuickPresetItem[]>(() => getAllQuickSuggestions());

  // Backup / JSON State
  const [copiedBackup, setCopiedBackup] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [pasteContent, setPasteContent] = useState('');
  const [importStatus, setImportStatus] = useState<{
    success: boolean;
    messageKey: BackupStatusKey;
  } | null>(null);

  // Category State
  const [categorySearch, setCategorySearch] = useState('');
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('🏷️');
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatIcon, setEditCatIcon] = useState('🏷️');
  const [deletingCatName, setDeletingCatName] = useState<string | null>(null);

  // Preset State
  const [presetSearch, setPresetSearch] = useState('');
  const [isAddingPreset, setIsAddingPreset] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');
  const [newPresetCategory, setNewPresetCategory] = useState<ProductCategory>('Süt & Kahvaltılık');
  const [newPresetDays, setNewPresetDays] = useState<number | string>(7);
  const [newPresetLocation, setNewPresetLocation] = useState<StorageLocation>('fridge');
  const [newPresetUnit, setNewPresetUnit] = useState<string>('adet');
  const [newPresetEmoji, setNewPresetEmoji] = useState<string>('🛍️');

  const [editingPreset, setEditingPreset] = useState<QuickPresetItem | null>(null);
  const [editPresetName, setEditPresetName] = useState('');
  const [editPresetCategory, setEditPresetCategory] =
    useState<ProductCategory>('Süt & Kahvaltılık');
  const [editPresetDays, setEditPresetDays] = useState<number | string>(7);
  const [editPresetLocation, setEditPresetLocation] = useState<StorageLocation>('fridge');
  const [editPresetUnit, setEditPresetUnit] = useState<string>('adet');
  const [editPresetEmoji, setEditPresetEmoji] = useState<string>('🛍️');
  const [deletingPresetName, setDeletingPresetName] = useState<string | null>(null);

  const [resetConfirmType, setResetConfirmType] = useState<'categories' | 'presets' | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    setFeedbackMessage(msg);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setFeedbackMessage(null);
    }, 2500);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const refreshData = () => {
    setCategories(getAllCategories());
    setPresets(getAllQuickSuggestions());
  };

  useEffect(() => {
    if (isOpen) {
      setActiveTab(normalizeSettingsTab(initialTab));
      refreshData();
      setPasteContent('');
      setImportStatus(null);
      setCategorySearch('');
      setPresetSearch('');
      setIsAddingCategory(false);
      setEditingCategory(null);
      setDeletingCatName(null);
      setIsAddingPreset(false);
      setEditingPreset(null);
      setDeletingPresetName(null);
      setResetConfirmType(null);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activePantryItems = pantryItems.filter((i) => i.status === 'active');

  // --- BACKUP / JSON ACTIONS ---
  const currentBackupJson = exportBackupJson();

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(currentBackupJson);
      setCopiedBackup(true);
      showToast(copy.backup.copyToast);
      setTimeout(() => setCopiedBackup(false), 2500);
    } catch (e) {
      console.error('Copy error:', e);
      showToast(copy.backup.copyErrorToast);
    }
  };

  const handleDownloadJson = () => {
    try {
      setIsExporting(true);
      const dateStr = new Date().toISOString().slice(0, 10);
      const fileName = `kitchen-tracker-backup-${dateStr}.json`;

      const blob = new Blob([currentBackupJson], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(copy.backup.downloadToast);
    } catch (e) {
      console.error('Download error:', e);
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportText = () => {
    if (!pasteContent.trim()) {
      setImportStatus({ success: false, messageKey: 'pasteEmpty' });
      return;
    }

    const ok = importBackupJson(pasteContent.trim());
    if (ok) {
      setImportStatus({ success: true, messageKey: 'pasteSuccess' });
      refreshData();
      if (onDataRestored) onDataRestored();
      setTimeout(() => {
        showToast(copy.backup.restoredToast);
      }, 300);
    } else {
      setImportStatus({ success: false, messageKey: 'pasteError' });
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        const ok = importBackupJson(text);
        if (ok) {
          setImportStatus({ success: true, messageKey: 'fileSuccess' });
          refreshData();
          if (onDataRestored) onDataRestored();
          setTimeout(() => {
            showToast(copy.backup.restoredToast);
          }, 300);
        } else {
          setImportStatus({ success: false, messageKey: 'fileError' });
        }
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // --- CATEGORY ACTIONS ---
  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newCatName.trim();
    if (!trimmedName) return;

    saveCustomCategory(trimmedName, newCatIcon.trim() || '🏷️');
    setNewCatName('');
    setIsAddingCategory(false);
    refreshData();
    showToast(copy.categories.addedToast(getCategoryLabel(trimmedName, locale)));
  };

  const handleStartEditCategory = (cat: CategoryItem) => {
    setIsAddingCategory(false);
    setEditingPreset(null);
    setDeletingCatName(null);
    setEditingCategory(cat);
    setEditCatName(getCategoryLabel(cat.name, locale));
    setEditCatIcon(cat.icon || '🏷️');
  };

  const handleSaveEditCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory || !editCatName.trim()) return;

    const trimmedInput = editCatName.trim();
    const localizedOriginal = getCategoryLabel(editingCategory.name, locale);
    const nextName = trimmedInput === localizedOriginal ? editingCategory.name : trimmedInput;

    updateCategory(editingCategory.name, {
      name: nextName,
      icon: editCatIcon.trim() || '🏷️',
    });

    showToast(copy.categories.updatedToast(getCategoryLabel(nextName, locale)));
    setEditingCategory(null);
    refreshData();
  };

  const handleConfirmDeleteCategory = (catName: string) => {
    deleteCategory(catName);
    setDeletingCatName(null);
    refreshData();
    showToast(copy.categories.deletedToast(getCategoryLabel(catName, locale)));
  };

  const handleResetCategories = () => {
    resetCategoriesToDefault();
    setResetConfirmType(null);
    refreshData();
    showToast(copy.categories.resetToast);
  };

  // --- PRESET ACTIONS ---
  const handleCreatePreset = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newPresetName.trim();
    if (!trimmedName) return;

    saveCustomPreset({
      name: trimmedName,
      category: newPresetCategory,
      days: Number(newPresetDays) || 7,
      location: newPresetLocation,
      unit: newPresetUnit,
      emoji: newPresetEmoji.trim() || '🛍️',
    });

    setNewPresetName('');
    setIsAddingPreset(false);
    refreshData();
    showToast(copy.presets.addedToast(getPresetName(trimmedName, locale)));
  };

  const handleStartEditPreset = (p: QuickPresetItem) => {
    setIsAddingPreset(false);
    setEditingCategory(null);
    setDeletingPresetName(null);
    setEditingPreset(p);
    setEditPresetName(getPresetName(p.name, locale));
    setEditPresetCategory(p.category);
    setEditPresetDays(p.days);
    setEditPresetLocation(p.location);
    setEditPresetUnit(p.unit);
    setEditPresetEmoji(p.emoji);
  };

  const handleSaveEditPreset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPreset || !editPresetName.trim()) return;

    const trimmedInput = editPresetName.trim();
    const localizedOriginal = getPresetName(editingPreset.name, locale);
    const nextName = trimmedInput === localizedOriginal ? editingPreset.name : trimmedInput;

    updatePreset(editingPreset.name, {
      name: nextName,
      category: editPresetCategory,
      days: Number(editPresetDays) || 7,
      location: editPresetLocation,
      unit: editPresetUnit,
      emoji: editPresetEmoji.trim() || '🛍️',
    });

    showToast(copy.presets.updatedToast(getPresetName(nextName, locale)));
    setEditingPreset(null);
    refreshData();
  };

  const handleConfirmDeletePreset = (presetName: string) => {
    deletePreset(presetName);
    setDeletingPresetName(null);
    refreshData();
    showToast(copy.presets.deletedToast(getPresetName(presetName, locale)));
  };

  const handleResetPresets = () => {
    resetPresetsToDefault();
    setResetConfirmType(null);
    refreshData();
    showToast(copy.presets.resetToast);
  };

  const catQuery = categorySearch.trim().toLowerCase();
  const filteredCategories = categories.filter((c) => {
    if (!catQuery) return true;
    const localized = getCategoryLabel(c.name, locale).toLowerCase();
    return c.name.toLowerCase().includes(catQuery) || localized.includes(catQuery);
  });

  const presetQuery = presetSearch.trim().toLowerCase();
  const filteredPresets = presets.filter((p) => {
    if (!presetQuery) return true;
    const localizedName = getPresetName(p.name, locale).toLowerCase();
    const localizedCategory = getCategoryLabel(p.category, locale).toLowerCase();
    const localizedLocation = getLocationLabel(p.location, locale).toLowerCase();
    return (
      p.name.toLowerCase().includes(presetQuery) ||
      localizedName.includes(presetQuery) ||
      p.category.toLowerCase().includes(presetQuery) ||
      localizedCategory.includes(presetQuery) ||
      localizedLocation.includes(presetQuery)
    );
  });

  const inputClass =
    'px-3 py-2 text-xs rounded-md border border-line bg-bg text-fg placeholder:text-muted focus:outline-none focus:border-fg transition-colors';
  const primaryButtonClass =
    'px-3.5 py-1.5 rounded-md bg-fg text-bg hover:opacity-90 text-xs font-medium transition-opacity inline-flex items-center justify-center gap-1.5 cursor-pointer';
  const secondaryButtonClass =
    'px-3 py-1.5 rounded-md border border-line text-muted hover:border-muted hover:text-fg text-xs font-medium transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 pt-[max(env(safe-area-inset-top,0px),16px)] pb-[max(env(safe-area-inset-bottom,0px),16px)] bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        id="app-settings-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-bg text-fg rounded-xl border border-line overflow-hidden flex flex-col max-h-[85dvh]"
      >
        {/* Feedback Toast */}
        {feedbackMessage && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 bg-fg text-bg text-xs font-medium rounded-md flex items-center gap-1.5 pointer-events-none">
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>{feedbackMessage}</span>
          </div>
        )}

        {/* Modal Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-line bg-bg shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-md border border-line text-muted flex items-center justify-center shrink-0">
              <Settings className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3
                id="settings-modal-title"
                className="text-sm sm:text-base font-semibold text-fg truncate"
              >
                {copy.header.title}
              </h3>
              <p className="text-xs text-muted truncate">{copy.header.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.header.closeAria}
            className="p-1.5 rounded-md text-muted hover:text-fg hover:bg-line/40 transition-colors shrink-0 ml-2 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Underline Tab Navigation */}
        <div
          role="tablist"
          className="flex items-center px-4 sm:px-6 border-b border-line bg-bg gap-5 overflow-x-auto no-scrollbar shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'categories'}
            onClick={() => setActiveTab('categories')}
            className={`py-3 text-xs font-medium transition-colors border-b-2 -mb-px flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
              activeTab === 'categories'
                ? 'border-fg text-fg'
                : 'border-transparent text-muted hover:text-fg'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>{copy.tabs.categories(categories.length)}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'presets'}
            onClick={() => setActiveTab('presets')}
            className={`py-3 text-xs font-medium transition-colors border-b-2 -mb-px flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
              activeTab === 'presets'
                ? 'border-fg text-fg'
                : 'border-transparent text-muted hover:text-fg'
            }`}
          >
            <Package className="w-3.5 h-3.5 shrink-0" />
            <span>{copy.tabs.presets(presets.length)}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'backup'}
            onClick={() => setActiveTab('backup')}
            className={`py-3 text-xs font-medium transition-colors border-b-2 -mb-px flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
              activeTab === 'backup'
                ? 'border-fg text-fg'
                : 'border-transparent text-muted hover:text-fg'
            }`}
          >
            <Database className="w-3.5 h-3.5 shrink-0" />
            <span>{copy.tabs.backup}</span>
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1 bg-bg">
          {/* ================= TAB 1: CATEGORIES ================= */}
          {activeTab === 'categories' && (
            <div className="space-y-4">
              {/* Categories Search Bar */}
              <div className="relative w-full">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                <input
                  type="text"
                  value={categorySearch}
                  onChange={(e) => setCategorySearch(e.target.value)}
                  placeholder={copy.categories.searchPlaceholder}
                  className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-md border border-line bg-bg text-fg placeholder:text-muted focus:outline-none focus:border-fg transition-colors"
                />
                {categorySearch && (
                  <button
                    type="button"
                    onClick={() => setCategorySearch('')}
                    aria-label={copy.categories.cancel}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-fg p-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Category Action Bar */}
              {resetConfirmType === 'categories' ? (
                <div className="w-full flex items-center justify-between p-3 rounded-lg border border-rose-500/30 bg-bg gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <RotateCcw className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                    <span className="text-xs font-medium text-fg truncate">
                      {copy.categories.resetConfirmText}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleResetCategories}
                      className="px-3 py-1.5 rounded-md border border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-medium transition-colors cursor-pointer"
                    >
                      {copy.categories.confirmReset}
                    </button>
                    <button
                      type="button"
                      onClick={() => setResetConfirmType(null)}
                      className={secondaryButtonClass}
                    >
                      {copy.categories.cancel}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingCategory(true);
                      setEditingCategory(null);
                      setDeletingCatName(null);
                    }}
                    className={primaryButtonClass}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{copy.categories.addBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setResetConfirmType('categories')}
                    className={secondaryButtonClass}
                    title={copy.categories.resetBtnTitle}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{copy.categories.resetBtn}</span>
                  </button>
                </div>
              )}

              {/* Add New Category Form */}
              {isAddingCategory && (
                <form
                  onSubmit={handleCreateCategory}
                  className="p-4 rounded-lg border border-line bg-bg space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-fg">
                      {copy.categories.addFormTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsAddingCategory(false)}
                      className="p-1 rounded-md text-muted hover:text-fg cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newCatIcon}
                      onChange={(e) => setNewCatIcon(e.target.value)}
                      className="w-11 px-1.5 py-1.5 text-center text-base rounded-md border border-line bg-bg text-fg focus:outline-none focus:border-fg"
                      placeholder="🏷️"
                      title={copy.categories.iconTitle}
                    />
                    <input
                      type="text"
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder={copy.categories.namePlaceholder}
                      className={`flex-1 ${inputClass}`}
                      autoFocus
                    />
                    <button type="submit" className={primaryButtonClass}>
                      {copy.categories.save}
                    </button>
                  </div>
                </form>
              )}

              {/* Edit Category Form */}
              {editingCategory && (
                <form
                  onSubmit={handleSaveEditCategory}
                  className="p-4 rounded-lg border border-fg/30 bg-bg space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-fg">
                      {copy.categories.editFormTitle(
                        getCategoryLabel(editingCategory.name, locale)
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingCategory(null)}
                      className="p-1 rounded-md text-muted hover:text-fg cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={editCatIcon}
                      onChange={(e) => setEditCatIcon(e.target.value)}
                      className="w-11 px-1.5 py-1.5 text-center text-base rounded-md border border-line bg-bg text-fg focus:outline-none focus:border-fg"
                      title={copy.categories.iconTitle}
                    />
                    <input
                      type="text"
                      value={editCatName}
                      onChange={(e) => setEditCatName(e.target.value)}
                      className={`flex-1 ${inputClass}`}
                    />
                    <button type="submit" className={primaryButtonClass}>
                      {copy.categories.update}
                    </button>
                  </div>
                </form>
              )}

              {/* Categories Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredCategories.map((cat) => {
                  const isDeleting = deletingCatName === cat.name;
                  const displayCatName = getCategoryLabel(cat.name, locale);
                  return (
                    <div
                      key={cat.name}
                      className={`p-3 rounded-lg border transition-colors flex items-center justify-between gap-2 bg-bg ${
                        isDeleting
                          ? 'border-rose-500/40'
                          : 'border-line hover:border-muted'
                      }`}
                    >
                      {isDeleting ? (
                        <div className="flex items-center justify-between w-full gap-2">
                          <span className="text-xs font-medium text-rose-600 dark:text-rose-400 truncate">
                            {copy.categories.deleteConfirm(displayCatName)}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleConfirmDeleteCategory(cat.name)}
                              className="px-2.5 py-1 rounded-md border border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-medium transition-colors cursor-pointer"
                            >
                              {copy.categories.confirmDelete}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingCatName(null)}
                              className="px-2.5 py-1 rounded-md border border-line text-muted hover:border-muted hover:text-fg text-xs font-medium transition-colors cursor-pointer"
                            >
                              {copy.categories.cancel}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-base shrink-0">{cat.icon || '🏷️'}</span>
                            <span className="font-medium text-xs text-fg truncate">
                              {displayCatName}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleStartEditCategory(cat)}
                              title={copy.categories.editTitle}
                              aria-label={copy.categories.editTitle}
                              className="p-1.5 rounded-md text-muted hover:text-fg hover:bg-line/40 transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setDeletingPresetName(null);
                                setDeletingCatName(cat.name);
                              }}
                              title={copy.categories.deleteTitle}
                              aria-label={copy.categories.deleteTitle}
                              className="p-1.5 rounded-md text-muted hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              {filteredCategories.length === 0 && (
                <div className="p-8 text-center rounded-lg border border-dashed border-line bg-bg">
                  <Layers className="w-6 h-6 text-muted mx-auto mb-2" />
                  <p className="text-xs text-muted">{copy.categories.emptySearch}</p>
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 2: PRESETS / TEMPLATES ================= */}
          {activeTab === 'presets' && (
            <div className="space-y-4">
              {/* Presets Search Bar */}
              <div className="relative w-full">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                <input
                  type="text"
                  value={presetSearch}
                  onChange={(e) => setPresetSearch(e.target.value)}
                  placeholder={copy.presets.searchPlaceholder}
                  className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-md border border-line bg-bg text-fg placeholder:text-muted focus:outline-none focus:border-fg transition-colors"
                />
                {presetSearch && (
                  <button
                    type="button"
                    onClick={() => setPresetSearch('')}
                    aria-label={copy.presets.cancel}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-fg p-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Presets Action Bar */}
              {resetConfirmType === 'presets' ? (
                <div className="w-full flex items-center justify-between p-3 rounded-lg border border-rose-500/30 bg-bg gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <RotateCcw className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                    <span className="text-xs font-medium text-fg truncate">
                      {copy.presets.resetConfirmText}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleResetPresets}
                      className="px-3 py-1.5 rounded-md border border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-medium transition-colors cursor-pointer"
                    >
                      {copy.presets.confirmReset}
                    </button>
                    <button
                      type="button"
                      onClick={() => setResetConfirmType(null)}
                      className={secondaryButtonClass}
                    >
                      {copy.presets.cancel}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingPreset(true);
                      setEditingPreset(null);
                      setDeletingPresetName(null);
                    }}
                    className={primaryButtonClass}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{copy.presets.addBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setResetConfirmType('presets')}
                    className={secondaryButtonClass}
                    title={copy.presets.resetBtnTitle}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{copy.presets.resetBtn}</span>
                  </button>
                </div>
              )}

              {/* Add New Preset Form */}
              {isAddingPreset && (
                <form
                  onSubmit={handleCreatePreset}
                  className="p-4 rounded-lg border border-line bg-bg space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-fg">
                      {copy.presets.addFormTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsAddingPreset(false)}
                      className="p-1 rounded-md text-muted hover:text-fg cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-muted mb-1">
                        {copy.presets.productNameLabel}
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={newPresetEmoji}
                          onChange={(e) => setNewPresetEmoji(e.target.value)}
                          className="w-10 px-1 py-1.5 text-center text-base rounded-md border border-line bg-bg text-fg focus:outline-none focus:border-fg"
                          placeholder="🛍️"
                        />
                        <input
                          type="text"
                          value={newPresetName}
                          onChange={(e) => setNewPresetName(e.target.value)}
                          placeholder={copy.presets.productNamePlaceholder}
                          className={`flex-1 ${inputClass}`}
                          autoFocus
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-muted mb-1">
                        {copy.presets.categoryLabel}
                      </label>
                      <select
                        value={newPresetCategory}
                        onChange={(e) => setNewPresetCategory(e.target.value as ProductCategory)}
                        className={`w-full ${inputClass}`}
                      >
                        {categories.map((cat) => (
                          <option key={cat.name} value={cat.name}>
                            {cat.icon} {getCategoryLabel(cat.name, locale)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-muted mb-1">
                        {copy.presets.defaultShelfLifeLabel}
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="365"
                        value={newPresetDays}
                        onChange={(e) => setNewPresetDays(e.target.value)}
                        className={`w-full ${inputClass}`}
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-muted mb-1">
                        {copy.presets.locationLabel}
                      </label>
                      <select
                        value={newPresetLocation}
                        onChange={(e) => setNewPresetLocation(e.target.value as StorageLocation)}
                        className={`w-full ${inputClass}`}
                      >
                        {STORAGE_LOCATIONS.map((loc) => (
                          <option key={loc.id} value={loc.id}>
                            {getLocationLabel(loc.id, locale)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs text-muted mb-1">
                        {copy.presets.unitLabel}
                      </label>
                      <select
                        value={newPresetUnit}
                        onChange={(e) => setNewPresetUnit(e.target.value)}
                        className={`w-full ${inputClass}`}
                      >
                        {UNITS.map((unit) => (
                          <option key={unit} value={unit}>
                            {getUnitLabel(unit, locale)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsAddingPreset(false)}
                      className={secondaryButtonClass}
                    >
                      {copy.presets.cancel}
                    </button>
                    <button type="submit" className={primaryButtonClass}>
                      {copy.presets.addSubmit}
                    </button>
                  </div>
                </form>
              )}

              {/* Edit Preset Form */}
              {editingPreset && (
                <form
                  onSubmit={handleSaveEditPreset}
                  className="p-4 rounded-lg border border-fg/30 bg-bg space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-fg">
                      {copy.presets.editFormTitle(getPresetName(editingPreset.name, locale))}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingPreset(null)}
                      className="p-1 rounded-md text-muted hover:text-fg cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-muted mb-1">
                        {copy.presets.productNameLabel}
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={editPresetEmoji}
                          onChange={(e) => setEditPresetEmoji(e.target.value)}
                          className="w-10 px-1 py-1.5 text-center text-base rounded-md border border-line bg-bg text-fg focus:outline-none focus:border-fg"
                        />
                        <input
                          type="text"
                          value={editPresetName}
                          onChange={(e) => setEditPresetName(e.target.value)}
                          className={`flex-1 ${inputClass}`}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-muted mb-1">
                        {copy.presets.categoryLabel}
                      </label>
                      <select
                        value={editPresetCategory}
                        onChange={(e) => setEditPresetCategory(e.target.value as ProductCategory)}
                        className={`w-full ${inputClass}`}
                      >
                        {categories.map((cat) => (
                          <option key={cat.name} value={cat.name}>
                            {cat.icon} {getCategoryLabel(cat.name, locale)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-muted mb-1">
                        {copy.presets.shelfLifeLabel}
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="365"
                        value={editPresetDays}
                        onChange={(e) => setEditPresetDays(e.target.value)}
                        className={`w-full ${inputClass}`}
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-muted mb-1">
                        {copy.presets.locationLabel}
                      </label>
                      <select
                        value={editPresetLocation}
                        onChange={(e) => setEditPresetLocation(e.target.value as StorageLocation)}
                        className={`w-full ${inputClass}`}
                      >
                        {STORAGE_LOCATIONS.map((loc) => (
                          <option key={loc.id} value={loc.id}>
                            {getLocationLabel(loc.id, locale)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs text-muted mb-1">
                        {copy.presets.unitLabel}
                      </label>
                      <select
                        value={editPresetUnit}
                        onChange={(e) => setEditPresetUnit(e.target.value)}
                        className={`w-full ${inputClass}`}
                      >
                        {UNITS.map((unit) => (
                          <option key={unit} value={unit}>
                            {getUnitLabel(unit, locale)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setEditingPreset(null)}
                      className={secondaryButtonClass}
                    >
                      {copy.presets.cancel}
                    </button>
                    <button type="submit" className={primaryButtonClass}>
                      <Check className="w-3.5 h-3.5" />
                      <span>{copy.presets.update}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Presets Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredPresets.map((preset) => {
                  const isDeleting = deletingPresetName === preset.name;
                  const displayPresetName = getPresetName(preset.name, locale);
                  return (
                    <div
                      key={preset.name}
                      className={`p-3 rounded-lg border transition-colors flex items-center justify-between gap-2 bg-bg ${
                        isDeleting
                          ? 'border-rose-500/40'
                          : 'border-line hover:border-muted'
                      }`}
                    >
                      {isDeleting ? (
                        <div className="flex items-center justify-between w-full gap-2">
                          <span className="text-xs font-medium text-rose-600 dark:text-rose-400 truncate">
                            {copy.presets.deleteConfirm(displayPresetName)}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleConfirmDeletePreset(preset.name)}
                              className="px-2.5 py-1 rounded-md border border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-medium transition-colors cursor-pointer"
                            >
                              {copy.presets.confirmDelete}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingPresetName(null)}
                              className="px-2.5 py-1 rounded-md border border-line text-muted hover:border-muted hover:text-fg text-xs font-medium transition-colors cursor-pointer"
                            >
                              {copy.presets.cancel}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-base shrink-0">{preset.emoji}</span>
                            <div className="truncate min-w-0">
                              <span className="font-medium text-xs text-fg truncate block">
                                {displayPresetName}
                              </span>
                              <span className="text-[11px] text-muted block truncate tabular-nums">
                                {getCategoryLabel(preset.category, locale)} ·{' '}
                                {getLocationLabel(preset.location, locale)} · ~{preset.days}{' '}
                                {copy.presets.daysUnit} · {getUnitLabel(preset.unit, locale)}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleStartEditPreset(preset)}
                              title={copy.presets.editTitle}
                              aria-label={copy.presets.editTitle}
                              className="p-1.5 rounded-md text-muted hover:text-fg hover:bg-line/40 transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setDeletingCatName(null);
                                setDeletingPresetName(preset.name);
                              }}
                              title={copy.presets.deleteTitle}
                              aria-label={copy.presets.deleteTitle}
                              className="p-1.5 rounded-md text-muted hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              {filteredPresets.length === 0 && (
                <div className="p-8 text-center rounded-lg border border-dashed border-line bg-bg">
                  <Package className="w-6 h-6 text-muted mx-auto mb-2" />
                  <p className="text-xs text-muted">{copy.presets.emptySearch}</p>
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 3: BACKUP (JSON) ================= */}
          {activeTab === 'backup' && (
            <div className="space-y-4">
              {/* Info Card */}
              <div className="p-4 rounded-lg border border-line bg-bg flex items-start gap-3">
                <div className="w-8 h-8 rounded-md border border-line text-muted flex items-center justify-center shrink-0 mt-0.5">
                  <Database className="w-4 h-4" />
                </div>
                <div className="text-xs">
                  <span className="font-semibold text-fg block mb-0.5">
                    {copy.backup.infoTitle}
                  </span>
                  <span className="text-muted leading-relaxed block">{copy.backup.infoDesc}</span>
                </div>
              </div>

              {/* Status Alert */}
              {importStatus && (
                <div
                  className={`p-3 rounded-lg border bg-bg flex items-center gap-2 text-xs font-medium ${
                    importStatus.success
                      ? 'border-emerald-500/30 text-emerald-700 dark:text-emerald-400'
                      : 'border-rose-500/30 text-rose-700 dark:text-rose-400'
                  }`}
                >
                  {importStatus.success ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{copy.backup.statusMessages[importStatus.messageKey]}</span>
                </div>
              )}

              {/* Export Actions */}
              <div className="p-4 rounded-lg border border-line bg-bg space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold text-fg flex items-center gap-2">
                    <Download className="w-4 h-4 text-muted" />
                    <span>{copy.backup.exportTitle}</span>
                  </h4>
                  <span className="text-xs text-muted tabular-nums">
                    {copy.backup.activeItemsCount(activePantryItems.length)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleDownloadJson}
                    disabled={isExporting}
                    className="p-3 rounded-md border border-line hover:border-muted bg-bg flex items-center gap-3 transition-colors cursor-pointer text-left disabled:opacity-50"
                  >
                    <div className="w-8 h-8 rounded-md border border-line text-fg flex items-center justify-center shrink-0">
                      <FileJson className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-medium text-fg block">
                        {copy.backup.downloadTitle}
                      </span>
                      <span className="text-[11px] text-muted block truncate">
                        {copy.backup.downloadDesc}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="p-3 rounded-md border border-line hover:border-muted bg-bg flex items-center gap-3 transition-colors cursor-pointer text-left"
                  >
                    <div className="w-8 h-8 rounded-md border border-line text-fg flex items-center justify-center shrink-0">
                      {copiedBackup ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-medium text-fg block">
                        {copiedBackup ? copy.backup.copiedTitle : copy.backup.copyTitle}
                      </span>
                      <span className="text-[11px] text-muted block truncate">
                        {copy.backup.copyDesc}
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Import Actions */}
              <div className="p-4 rounded-lg border border-line bg-bg space-y-3">
                <h4 className="text-xs font-semibold text-fg flex items-center gap-2">
                  <Upload className="w-4 h-4 text-muted" />
                  <span>{copy.backup.importTitle}</span>
                </h4>

                <div className="space-y-3">
                  <textarea
                    rows={4}
                    value={pasteContent}
                    onChange={(e) => setPasteContent(e.target.value)}
                    placeholder={copy.backup.pastePlaceholder}
                    className="w-full p-3 text-xs font-mono rounded-md border border-line bg-bg text-fg placeholder:text-muted focus:outline-none focus:border-fg transition-colors"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className={secondaryButtonClass}>
                      <Upload className="w-3.5 h-3.5" />
                      <span>{copy.backup.chooseFile}</span>
                      <input
                        type="file"
                        accept=".json"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={handleImportText}
                      className={`${primaryButtonClass} ml-auto`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{copy.backup.restoreBtn}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
