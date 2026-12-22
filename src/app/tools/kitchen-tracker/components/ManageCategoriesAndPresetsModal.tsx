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
  Clock,
  Sparkles,
  Sun,
  Moon,
  Monitor,
  Volume2,
  VolumeX,
  Music,
  Bell,
  BellOff,
  AlertTriangle,
  ShoppingCart,
  Send,
  Database,
  Download,
  Upload,
  Copy,
  FileJson,
  Smartphone,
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
import { sound, isSoundEnabled, setSoundEnabled } from '../utils/sound';
import {
  triggerHaptic,
  checkNativeNotificationPermission,
  requestNativeNotificationPermission,
  getInitialNotificationPermission,
  scheduleExpiryNativeNotification,
  syncItemNotifications,
  getStoredNotificationSettings,
  NotificationSettings,
} from '../utils/nativeNotifications';
import { ThemeMode, getStoredTheme, applyTheme } from '../utils/theme';
import { getItemExpiryInfo } from '../utils/dateUtils';
import { exportBackupJson, importBackupJson } from '../utils/storage';
import { useLockBodyScroll } from '../utils/useLockBodyScroll';
import {
  getCategoryLabel,
  getLocationLabel,
  getUnitLabel,
  getPresetName,
  getDateLocaleTag,
} from '../utils/kitchenI18n';

export type SettingsTabType = 'general' | 'notifications' | 'backup' | 'categories' | 'presets';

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

interface QuickTimePreset {
  label: string;
  time: string;
  noteKey: 'morning' | 'default' | 'noon' | 'evening' | 'night';
}

const QUICK_TIME_PRESETS: QuickTimePreset[] = [
  { label: '08:00', time: '08:00', noteKey: 'morning' },
  { label: '09:00', time: '09:00', noteKey: 'default' },
  { label: '12:30', time: '12:30', noteKey: 'noon' },
  { label: '18:00', time: '18:00', noteKey: 'evening' },
  { label: '20:30', time: '20:30', noteKey: 'night' },
];

interface ModalCopy {
  header: {
    title: string;
    subtitle: string;
    closeAria: string;
  };
  tabs: {
    general: string;
    notifications: string;
    categories: (count: number) => string;
    presets: (count: number) => string;
    backup: string;
  };
  general: {
    themeTitle: string;
    themeDesc: string;
    light: string;
    lightDesc: string;
    dark: string;
    darkDesc: string;
    system: string;
    systemDesc: string;
    themeToast: (mode: ThemeMode) => string;
    soundTitle: string;
    soundDesc: string;
    soundOnToast: string;
    soundOffToast: string;
    testSoundsLabel: string;
    testSoundsDisabledHint: string;
    barcodeBeep: string;
    successChime: string;
    alertChime: string;
  };
  notifications: {
    masterTitle: string;
    statusActive: string;
    statusWaiting: string;
    statusDenied: string;
    statusUnsupported: string;
    statusOff: string;
    allowPermission: string;
    permissionGrantedToast: string;
    permissionDeniedToast: string;
    enabledToast: string;
    disabledToast: string;
    grantedNotifTitle: string;
    grantedNotifBody: (time: string) => string;
    testNotifTitle: string;
    testNotifBody: (time: string) => string;
    testNotifSentToast: string;
    alertRulesTitle: string;
    notify2DaysLabel: string;
    notify2DaysDesc: string;
    notifyOpenedLabel: string;
    notifyOpenedDesc: string;
    notifyExpiredLabel: string;
    notifyExpiredDesc: string;
    dailyTimeLabel: string;
    timeNotes: Record<QuickTimePreset['noteKey'], string>;
    testHint: string;
    testSent: string;
    testSend: string;
    summaryAllFreshTitle: string;
    summaryAllFreshDesc: string;
    summaryExpiredBadge: (count: number) => string;
    summaryUrgentBadge: (count: number) => string;
    urgentListTitle: (count: number) => string;
    expiryShort: string;
    consumeBtn: string;
    consumedToast: (name: string) => string;
    addToShoppingTitle: string;
    addedToShoppingToast: (name: string) => string;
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
      title: 'App Settings',
      subtitle: 'Appearance, sounds, notifications, data backup & templates',
      closeAria: 'Close settings',
    },
    tabs: {
      general: 'Appearance & Sound',
      notifications: 'Notifications',
      categories: (count) => `Categories (${count})`,
      presets: (count) => `Templates (${count})`,
      backup: 'Backup (JSON)',
    },
    general: {
      themeTitle: 'Appearance & Theme Mode',
      themeDesc: 'Set the app to light, dark, or match your device system preference.',
      light: 'Light',
      lightDesc: 'Bright & crisp',
      dark: 'Dark',
      darkDesc: 'Easy on the eyes',
      system: 'System',
      systemDesc: 'Matches device',
      themeToast: (mode) => {
        const label =
          mode === 'dark' ? 'Dark Theme' : mode === 'light' ? 'Light Theme' : 'System Theme';
        return `${label} applied`;
      },
      soundTitle: 'App Sound Effects',
      soundDesc: 'Barcode scan beep, item addition, and confirmation chimes',
      soundOnToast: 'App sounds enabled 🔊',
      soundOffToast: 'App sounds muted 🔇',
      testSoundsLabel: 'Preview & Test Sounds:',
      testSoundsDisabledHint: '(Testing is disabled while sounds are muted)',
      barcodeBeep: '🛒 Barcode Beep',
      successChime: '✨ Success Chime',
      alertChime: '🔔 Alert Chime',
    },
    notifications: {
      masterTitle: 'Expiry Date Notifications',
      statusActive: 'Browser notifications are active',
      statusWaiting: 'Waiting for browser notification permission',
      statusDenied: 'Blocked in browser settings — allow notifications to enable',
      statusUnsupported: 'Browser notifications are not supported in this browser',
      statusOff: 'Notifications are turned off',
      allowPermission: 'Allow',
      permissionGrantedToast: 'Notification permission granted!',
      permissionDeniedToast: 'Notification permission was denied.',
      enabledToast: 'Notifications enabled',
      disabledToast: 'Notifications turned off',
      grantedNotifTitle: 'Kitchen Tracker - Notifications Enabled 🔔',
      grantedNotifBody: (time) => `Your daily reminders are set for ${time}.`,
      testNotifTitle: '🔔 Kitchen Tracker Test Notification',
      testNotifBody: (time) => `Notifications for ${time} are set up and working!`,
      testNotifSentToast: 'Test notification sent!',
      alertRulesTitle: 'Alert Preferences',
      notify2DaysLabel: '2-Day Expiry Warning',
      notify2DaysDesc: 'Warn when items are within 2 days of expiring',
      notifyOpenedLabel: 'Opened Package Alerts',
      notifyOpenedDesc: 'Track shorter shelf life after a package is opened',
      notifyExpiredLabel: 'Expired Item Reminders',
      notifyExpiredDesc: 'Include already expired items in daily summaries',
      dailyTimeLabel: 'Daily Reminder Time',
      timeNotes: {
        morning: 'Morning',
        default: 'Default',
        noon: 'Noon',
        evening: 'Evening',
        night: 'Night',
      },
      testHint: 'Test the notification system:',
      testSent: 'Sent! ✓',
      testSend: 'Send Test Notification',
      summaryAllFreshTitle: 'Everything looks fresh',
      summaryAllFreshDesc: 'No expired or urgent items need your attention right now.',
      summaryExpiredBadge: (count) => `${count} expired`,
      summaryUrgentBadge: (count) => `${count} expiring soon`,
      urgentListTitle: (count) => `Urgent & Expiring Soon (${count})`,
      expiryShort: 'Exp',
      consumeBtn: 'Consumed',
      consumedToast: (name) => `"${name}" marked as consumed`,
      addToShoppingTitle: 'Add to Shopping List',
      addedToShoppingToast: (name) => `"${name}" added to shopping list`,
    },
    backup: {
      infoTitle: 'Easy Data Backup & Transfer',
      infoDesc:
        'Save your pantry items, categories, and shopping list as a JSON file, or copy and restore them across browsers and devices.',
      exportTitle: 'Export Data (Backup)',
      activeItemsCount: (count) => `${count} ${count === 1 ? 'Active Item' : 'Active Items'}`,
      downloadTitle: 'Download JSON File',
      downloadDesc: 'Save backup file to your device',
      downloadToast: 'Backup file downloaded',
      copyTitle: 'Copy JSON Code',
      copiedTitle: 'Copied! ✓',
      copyDesc: 'Copy to clipboard for quick transfer',
      copyToast: 'Backup JSON copied to clipboard',
      copyErrorToast: 'Could not copy to clipboard',
      importTitle: 'Restore Backup (Import)',
      pastePlaceholder: 'Paste your copied JSON backup text here...',
      chooseFile: 'Choose .JSON File',
      restoreBtn: 'Restore Backup',
      restoredToast: 'Your data has been updated!',
      statusMessages: {
        pasteEmpty: 'Please paste the JSON backup text to import.',
        pasteSuccess: 'All pantry and shopping data has been restored!',
        pasteError: 'Invalid JSON format. Please check the backup text you pasted.',
        fileSuccess: 'Backup file restored successfully!',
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
      confirmDelete: 'Yes, Delete',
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
      confirmDelete: 'Yes, Delete',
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
      title: 'Uygulama Ayarları',
      subtitle: 'Görünüm, sesler, bildirimler, veri yedekleme ve şablonlar',
      closeAria: 'Ayarları kapat',
    },
    tabs: {
      general: 'Görünüm & Ses',
      notifications: 'Bildirimler',
      categories: (count) => `Kategoriler (${count})`,
      presets: (count) => `Şablonlar (${count})`,
      backup: 'Veritabanı (JSON)',
    },
    general: {
      themeTitle: 'Görünüm & Tema Modu',
      themeDesc: 'Uygulamayı açık, karanlık veya cihaz sistem tercihinize göre ayarlayın.',
      light: 'Aydınlık',
      lightDesc: 'Ferah ve açık',
      dark: 'Karanlık',
      darkDesc: 'Göz yormayan koyu',
      system: 'Sistem',
      systemDesc: 'Cihaza göre oto',
      themeToast: (mode) => {
        const label =
          mode === 'dark' ? 'Karanlık Tema' : mode === 'light' ? 'Aydınlık Tema' : 'Sistem Teması';
        return `${label} uygulandı`;
      },
      soundTitle: 'Uygulama Ses Efektleri',
      soundDesc: 'Barkod okutma bip sesi, ürün ekleme ve onay tınıları',
      soundOnToast: 'Uygulama sesleri açıldı 🔊',
      soundOffToast: 'Uygulama sesleri kapatıldı 🔇',
      testSoundsLabel: 'Sesleri Dinle & Test Et:',
      testSoundsDisabledHint: '(Sesler kapalıyken test devre dışıdır)',
      barcodeBeep: '🛒 Barkod Bipi',
      successChime: '✨ Başarı Tınısı',
      alertChime: '🔔 Uyarı Sesi',
    },
    notifications: {
      masterTitle: 'Son Kullanma Tarihi Bildirimleri',
      statusActive: 'Tarayıcı bildirimleri aktif',
      statusWaiting: 'Tarayıcı bildirim izni bekleniyor',
      statusDenied: 'Tarayıcı ayarlarında engellendi — etkinleştirmek için izin verin',
      statusUnsupported: 'Bu tarayıcı bildirimleri desteklemiyor',
      statusOff: 'Bildirimler kapalı',
      allowPermission: 'İzin Ver',
      permissionGrantedToast: 'Bildirim izni başarıyla verildi!',
      permissionDeniedToast: 'Bildirim izni reddedildi.',
      enabledToast: 'Bildirimler etkinleştirildi',
      disabledToast: 'Bildirimler kapatıldı',
      grantedNotifTitle: 'Taze Tazye - Bildirimler Açıldı 🔔',
      grantedNotifBody: (time) => `Her gün saat ${time} için bildirimleriniz ayarlandı.`,
      testNotifTitle: '🔔 Taze Tazye Test Bildirimi',
      testNotifBody: (time) => `Saat ${time} için bildirimleriniz başarıyla kuruldu!`,
      testNotifSentToast: 'Test bildirimi gönderildi!',
      alertRulesTitle: 'Uyarı Tercihleri',
      notify2DaysLabel: '2 Gün Önceden Uyarı',
      notify2DaysDesc: 'Son kullanma tarihine 2 gün kala uyarı göster',
      notifyOpenedLabel: 'Açılan Paket Uyarıları',
      notifyOpenedDesc: 'Açıldıktan sonra kısalan raf ömrünü takip et',
      notifyExpiredLabel: 'Tarihi Geçen Ürün Hatırlatması',
      notifyExpiredDesc: 'Süresi dolan ürünleri günlük özete dahil et',
      dailyTimeLabel: 'Günlük Bildirim Saati',
      timeNotes: {
        morning: 'Sabah',
        default: 'Normal',
        noon: 'Öğle',
        evening: 'Akşam',
        night: 'Gece',
      },
      testHint: 'Bildirim sistemini kontrol edin:',
      testSent: 'Gönderildi! ✓',
      testSend: 'Test Bildirimi Gönder',
      summaryAllFreshTitle: 'Tüm ürünler taze görünüyor',
      summaryAllFreshDesc: 'Şu anda tarihi geçmiş veya acil tüketilmesi gereken ürün yok.',
      summaryExpiredBadge: (count) => `${count} tarihi geçmiş`,
      summaryUrgentBadge: (count) => `${count} yaklaşıyor`,
      urgentListTitle: (count) => `Acil & Tarihi Yaklaşan Ürünler (${count})`,
      expiryShort: 'SKT',
      consumeBtn: 'Tüketildi',
      consumedToast: (name) => `"${name}" tüketildi`,
      addToShoppingTitle: 'Alışveriş Listesine Ekle',
      addedToShoppingToast: (name) => `"${name}" alışverişe eklendi`,
    },
    backup: {
      infoTitle: 'Cihazlar Arası Kolay Veri Aktarımı',
      infoDesc:
        'Dolabınızdaki ürünleri, kategorileri ve alışveriş listenizi JSON dosyası olarak kaydedebilir veya kopyalayarak başka bir tarayıcıya aktarabilirsiniz.',
      exportTitle: 'Verileri Dışa Aktar (Yedek Al)',
      activeItemsCount: (count) => `${count} Ürün Aktif`,
      downloadTitle: 'JSON Dosyası İndir',
      downloadDesc: 'Yedek dosyasını cihazınıza kaydedin',
      downloadToast: 'Yedek dosyası indirildi',
      copyTitle: 'JSON Kodunu Kopyala',
      copiedTitle: 'Kopyalandı! ✓',
      copyDesc: 'Panoya alıp kolayca aktarın',
      copyToast: 'Yedek JSON panoya kopyalandı',
      copyErrorToast: 'Panoya kopyalanamadı',
      importTitle: 'Yedeği Geri Yükle (İçe Aktar)',
      pastePlaceholder: 'Kopyaladığınız JSON yedek metnini buraya yapıştırın...',
      chooseFile: '.JSON Dosyası Seç',
      restoreBtn: 'Yedeği Yükle',
      restoredToast: 'Verileriniz başarıyla güncellendi!',
      statusMessages: {
        pasteEmpty: 'Lütfen içe aktarılacak JSON metnini yapıştırın.',
        pasteSuccess: 'Tüm dolap ve alışveriş verileriniz başarıyla yüklendi!',
        pasteError: 'Geçersiz JSON formatı. Lütfen kopyaladığınız yedek metnini kontrol edin.',
        fileSuccess: 'Yedek dosyası başarıyla yüklendi!',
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
      confirmDelete: 'Evet, Sil',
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
      confirmDelete: 'Evet, Sil',
      daysUnit: 'Gün',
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
      title: 'App-Einstellungen',
      subtitle: 'Darstellung, Töne, Benachrichtigungen, Datensicherung & Vorlagen',
      closeAria: 'Einstellungen schließen',
    },
    tabs: {
      general: 'Darstellung & Ton',
      notifications: 'Benachrichtigungen',
      categories: (count) => `Kategorien (${count})`,
      presets: (count) => `Vorlagen (${count})`,
      backup: 'Sicherung (JSON)',
    },
    general: {
      themeTitle: 'Darstellung & Designmodus',
      themeDesc: 'Wähle hell, dunkel oder automatisch nach deinen Systemeinstellungen.',
      light: 'Hell',
      lightDesc: 'Hell und klar',
      dark: 'Dunkel',
      darkDesc: 'Augenschonend dunkel',
      system: 'System',
      systemDesc: 'Wie Gerät',
      themeToast: (mode) => {
        const label =
          mode === 'dark' ? 'Dunkles Design' : mode === 'light' ? 'Helles Design' : 'Systemdesign';
        return `${label} angewendet`;
      },
      soundTitle: 'App-Soundeffekte',
      soundDesc: 'Barcode-Scan-Piepton, Produkt-Hinzufügen und Bestätigungstöne',
      soundOnToast: 'App-Töne aktiviert 🔊',
      soundOffToast: 'App-Töne stummgeschaltet 🔇',
      testSoundsLabel: 'Töne anhören & testen:',
      testSoundsDisabledHint: '(Test ist deaktiviert, solange Töne stumm sind)',
      barcodeBeep: '🛒 Barcode-Piep',
      successChime: '✨ Erfolgston',
      alertChime: '🔔 Warnton',
    },
    notifications: {
      masterTitle: 'Ablaufdatum-Benachrichtigungen',
      statusActive: 'Browser-Benachrichtigungen sind aktiv',
      statusWaiting: 'Wartet auf Browser-Berechtigung',
      statusDenied: 'Im Browser blockiert — bitte in den Browsereinstellungen erlauben',
      statusUnsupported: 'Browser-Benachrichtigungen werden hier nicht unterstützt',
      statusOff: 'Benachrichtigungen sind deaktiviert',
      allowPermission: 'Erlauben',
      permissionGrantedToast: 'Benachrichtigungsberechtigung erteilt!',
      permissionDeniedToast: 'Benachrichtigungsberechtigung abgelehnt.',
      enabledToast: 'Benachrichtigungen aktiviert',
      disabledToast: 'Benachrichtigungen deaktiviert',
      grantedNotifTitle: 'Küchen-Tracker - Benachrichtigungen aktiviert 🔔',
      grantedNotifBody: (time) => `Deine täglichen Erinnerungen sind für ${time} Uhr eingestellt.`,
      testNotifTitle: '🔔 Küchen-Tracker Testbenachrichtigung',
      testNotifBody: (time) => `Benachrichtigungen für ${time} Uhr sind eingerichtet!`,
      testNotifSentToast: 'Testbenachrichtigung gesendet!',
      alertRulesTitle: 'Warnungsoptionen',
      notify2DaysLabel: '2-Tage-Vorwarnung',
      notify2DaysDesc: 'Warnen, wenn Produkte innerhalb von 2 Tagen ablaufen',
      notifyOpenedLabel: 'Hinweise für geöffnete Produkte',
      notifyOpenedDesc: 'Kürzere Haltbarkeit nach dem Öffnen verfolgen',
      notifyExpiredLabel: 'Erinnerung für Abgelaufenes',
      notifyExpiredDesc: 'Bereits abgelaufene Artikel in täglichen Hinweisen anzeigen',
      dailyTimeLabel: 'Tägliche Erinnerungszeit',
      timeNotes: {
        morning: 'Morgens',
        default: 'Standard',
        noon: 'Mittags',
        evening: 'Abends',
        night: 'Nachts',
      },
      testHint: 'Benachrichtigungssystem testen:',
      testSent: 'Gesendet! ✓',
      testSend: 'Testbenachrichtigung senden',
      summaryAllFreshTitle: 'Alles sieht frisch aus',
      summaryAllFreshDesc: 'Derzeit gibt es keine abgelaufenen oder dringenden Produkte.',
      summaryExpiredBadge: (count) => `${count} abgelaufen`,
      summaryUrgentBadge: (count) => `${count} bald ablaufend`,
      urgentListTitle: (count) => `Dringend & bald ablaufend (${count})`,
      expiryShort: 'MHD',
      consumeBtn: 'Verbraucht',
      consumedToast: (name) => `"${name}" als verbraucht markiert`,
      addToShoppingTitle: 'Zur Einkaufsliste hinzufügen',
      addedToShoppingToast: (name) => `"${name}" zur Einkaufsliste hinzugefügt`,
    },
    backup: {
      infoTitle: 'Einfache Datensicherung & Übertragung',
      infoDesc:
        'Speichere deine Vorräte, Kategorien und Einkaufsliste als JSON-Datei oder kopiere sie für einen anderen Browser.',
      exportTitle: 'Daten exportieren (Sicherung)',
      activeItemsCount: (count) => `${count} ${count === 1 ? 'aktiver Artikel' : 'aktive Artikel'}`,
      downloadTitle: 'JSON-Datei herunterladen',
      downloadDesc: 'Sicherungsdatei auf dem Gerät speichern',
      downloadToast: 'Sicherungsdatei heruntergeladen',
      copyTitle: 'JSON-Code kopieren',
      copiedTitle: 'Kopiert! ✓',
      copyDesc: 'In die Zwischenablage kopieren',
      copyToast: 'Sicherungs-JSON kopiert',
      copyErrorToast: 'Kopieren in die Zwischenablage fehlgeschlagen',
      importTitle: 'Sicherung wiederherstellen (Import)',
      pastePlaceholder: 'Kopierten JSON-Sicherungstext hier einfügen...',
      chooseFile: '.JSON-Datei wählen',
      restoreBtn: 'Sicherung laden',
      restoredToast: 'Deine Daten wurden aktualisiert!',
      statusMessages: {
        pasteEmpty: 'Bitte füge den zu importierenden JSON-Sicherungstext ein.',
        pasteSuccess: 'Alle Vorrats- und Einkaufsdaten wurden wiederhergestellt!',
        pasteError: 'Ungültiges JSON-Format. Bitte überprüfe den eingefügten Text.',
        fileSuccess: 'Sicherungsdatei erfolgreich wiederhergestellt!',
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
      confirmDelete: 'Ja, löschen',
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
      confirmDelete: 'Ja, löschen',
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

function formatLocalizedDate(dateStr: string, locale: Locale): string {
  if (!dateStr) return '-';
  try {
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString(getDateLocaleTag(locale), {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

function getLocalizedExpiryStatus(
  daysRemaining: number,
  isOpenedExpiryBinding: boolean,
  locale: Locale
): string {
  if (isOpenedExpiryBinding) {
    if (daysRemaining < 0) {
      const passed = Math.abs(daysRemaining);
      if (locale === 'tr') return `Açılış ömrü ${passed} gün önce doldu!`;
      if (locale === 'de') {
        return passed === 1
          ? 'Nach Öffnung seit 1 Tag abgelaufen!'
          : `Nach Öffnung seit ${passed} Tagen abgelaufen!`;
      }
      return passed === 1
        ? 'Opened shelf life expired 1 day ago!'
        : `Opened shelf life expired ${passed} days ago!`;
    }
    if (daysRemaining === 0) {
      if (locale === 'tr') return 'Açıldıktan sonraki son gün!';
      if (locale === 'de') return 'Letzter Tag nach Öffnung!';
      return 'Last day after opening!';
    }
    if (daysRemaining === 1) {
      if (locale === 'tr') return 'Açıldıktan sonra 1 gün kaldı';
      if (locale === 'de') return 'Noch 1 Tag nach Öffnung';
      return '1 day left after opening';
    }
    if (locale === 'tr') return `Açıldıktan sonra ${daysRemaining} gün kaldı`;
    if (locale === 'de') return `Noch ${daysRemaining} Tage nach Öffnung`;
    return `${daysRemaining} days left after opening`;
  }

  if (daysRemaining < 0) {
    const passed = Math.abs(daysRemaining);
    if (locale === 'tr') return passed === 1 ? '1 gün geçti!' : `${passed} gün geçti!`;
    if (locale === 'de') {
      return passed === 1 ? 'Vor 1 Tag abgelaufen!' : `Vor ${passed} Tagen abgelaufen!`;
    }
    return passed === 1 ? 'Expired 1 day ago!' : `Expired ${passed} days ago!`;
  }
  if (daysRemaining === 0) {
    if (locale === 'tr') return 'Bugün son gün!';
    if (locale === 'de') return 'Läuft heute ab!';
    return 'Expires today!';
  }
  if (daysRemaining === 1) {
    if (locale === 'tr') return 'Yarın son gün (1 gün)';
    if (locale === 'de') return 'Läuft morgen ab (1 Tag)';
    return 'Expires tomorrow (1 day)';
  }
  if (locale === 'tr') return `${daysRemaining} gün kaldı`;
  if (locale === 'de') return `Noch ${daysRemaining} Tage`;
  return `${daysRemaining} days left`;
}

export const ManageCategoriesAndPresetsModal: React.FC<ManageCategoriesAndPresetsModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'general',
  pantryItems = [],
  onConsume,
  onAddToShoppingList,
  onDataRestored,
}) => {
  useLockBodyScroll(isOpen);
  const { locale } = useLanguage();
  const copy = MODAL_COPY[locale];

  const [activeTab, setActiveTab] = useState<SettingsTabType>(initialTab);
  const [categories, setCategories] = useState<CategoryItem[]>(() => getAllCategories());
  const [presets, setPresets] = useState<QuickPresetItem[]>(() => getAllQuickSuggestions());

  // General Settings State
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getStoredTheme());
  const [soundActive, setSoundActive] = useState<boolean>(() => isSoundEnabled());

  // Notification State
  const [permissionState, setPermissionState] = useState<string>(() => getInitialNotificationPermission());
  const [notifSettings, setNotifSettings] = useState<NotificationSettings>(() =>
    getStoredNotificationSettings()
  );
  const [isTestSent, setIsTestSent] = useState(false);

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
  const [editPresetCategory, setEditPresetCategory] = useState<ProductCategory>('Süt & Kahvaltılık');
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
      setActiveTab(initialTab);
      refreshData();
      setThemeMode(getStoredTheme());
      setSoundActive(isSoundEnabled());
      setNotifSettings(getStoredNotificationSettings());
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
      setPermissionState(getInitialNotificationPermission());

      // Check browser notification permission
      checkNativeNotificationPermission().then((perm) => {
        setPermissionState(perm);
      });
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const notificationsSupported = typeof window !== 'undefined' && 'Notification' in window;
  const activePantryItems = pantryItems.filter((i) => i.status === 'active');
  const expiredItems = activePantryItems.filter((i) => getItemExpiryInfo(i).urgency === 'expired');
  const urgentItems = activePantryItems.filter((i) => getItemExpiryInfo(i).urgency === 'urgent');

  // --- GENERAL / THEME ACTIONS ---
  const handleSelectTheme = (mode: ThemeMode) => {
    applyTheme(mode);
    setThemeMode(mode);
    sound.playClick();
    triggerHaptic('light');
    showToast(copy.general.themeToast(mode));
  };

  const handleToggleSound = () => {
    const nextVal = !soundActive;
    setSoundEnabled(nextVal);
    setSoundActive(nextVal);
    if (nextVal) {
      sound.playSuccessChime(true);
      showToast(copy.general.soundOnToast);
    } else {
      showToast(copy.general.soundOffToast);
    }
    triggerHaptic('medium');
  };

  // --- NOTIFICATION ACTIONS ---
  const saveNotificationSettings = (newSettings: NotificationSettings) => {
    setNotifSettings(newSettings);
    try {
      localStorage.setItem('taze_tazye_notification_settings_v1', JSON.stringify(newSettings));
      syncItemNotifications(pantryItems, newSettings);
    } catch {}
  };

  const handleRequestNotificationPermission = async () => {
    try {
      const granted = await requestNativeNotificationPermission();
      const nextPerm = granted
        ? 'granted'
        : notificationsSupported && Notification.permission === 'denied'
          ? 'denied'
          : 'default';
      setPermissionState(nextPerm);

      if (granted) {
        saveNotificationSettings({ ...notifSettings, enabled: true });
        sound.playSuccessChime();
        await triggerHaptic('heavy');
        await scheduleExpiryNativeNotification(
          copy.notifications.grantedNotifTitle,
          copy.notifications.grantedNotifBody(notifSettings.dailyTime || '09:00')
        );
        showToast(copy.notifications.permissionGrantedToast);
      } else {
        showToast(copy.notifications.permissionDeniedToast);
      }
    } catch (e) {
      console.error('Notification permission error:', e);
    }
  };

  const handleToggleMasterNotification = async (enabled: boolean) => {
    if (enabled && permissionState !== 'granted') {
      await handleRequestNotificationPermission();
      return;
    }
    saveNotificationSettings({ ...notifSettings, enabled });
    if (enabled) {
      sound.playSuccessChime();
      await triggerHaptic('light');
      showToast(copy.notifications.enabledToast);
    } else {
      showToast(copy.notifications.disabledToast);
    }
  };

  const handleToggleAlertPreference = (
    key: 'notify2DaysBefore' | 'notifyOpenedExpiry' | 'notifyDailyExpired'
  ) => {
    const nextSettings: NotificationSettings = {
      ...notifSettings,
      [key]: !notifSettings[key],
    };
    saveNotificationSettings(nextSettings);
    sound.playClick();
    triggerHaptic('light');
  };

  const handleSendTestNotification = async () => {
    sound.playAlertChime();
    await triggerHaptic('heavy');
    setIsTestSent(true);
    setTimeout(() => setIsTestSent(false), 3000);

    await scheduleExpiryNativeNotification(
      copy.notifications.testNotifTitle,
      copy.notifications.testNotifBody(notifSettings.dailyTime || '09:00')
    );
    showToast(copy.notifications.testNotifSentToast);
  };

  const notificationStatusText = !notificationsSupported
    ? copy.notifications.statusUnsupported
    : !notifSettings.enabled
      ? copy.notifications.statusOff
      : permissionState === 'granted'
        ? copy.notifications.statusActive
        : permissionState === 'denied'
          ? copy.notifications.statusDenied
          : copy.notifications.statusWaiting;

  // --- BACKUP / DATABASE ACTIONS ---
  const currentBackupJson = exportBackupJson();

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(currentBackupJson);
      setCopiedBackup(true);
      sound.playSuccessChime();
      await triggerHaptic('light');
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
      sound.playSuccessChime();
      triggerHaptic('light');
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
      sound.playSuccessChime();
      setImportStatus({ success: true, messageKey: 'pasteSuccess' });
      refreshData();
      if (onDataRestored) onDataRestored();
      setTimeout(() => {
        showToast(copy.backup.restoredToast);
      }, 500);
    } else {
      sound.playAlertChime();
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
          sound.playSuccessChime();
          setImportStatus({ success: true, messageKey: 'fileSuccess' });
          refreshData();
          if (onDataRestored) onDataRestored();
          setTimeout(() => {
            showToast(copy.backup.restoredToast);
          }, 500);
        } else {
          sound.playAlertChime();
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
    sound.playSuccessChime();
    triggerHaptic('medium');
    setNewCatName('');
    setIsAddingCategory(false);
    refreshData();
    showToast(copy.categories.addedToast(getCategoryLabel(trimmedName, locale)));
  };

  const handleStartEditCategory = (cat: CategoryItem) => {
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

    sound.playSuccessChime();
    triggerHaptic('medium');
    showToast(copy.categories.updatedToast(getCategoryLabel(nextName, locale)));
    setEditingCategory(null);
    refreshData();
  };

  const handleConfirmDeleteCategory = (catName: string) => {
    deleteCategory(catName);
    sound.playSuccessChime();
    triggerHaptic('heavy');
    setDeletingCatName(null);
    refreshData();
    showToast(copy.categories.deletedToast(getCategoryLabel(catName, locale)));
  };

  const handleResetCategories = () => {
    resetCategoriesToDefault();
    sound.playSuccessChime();
    triggerHaptic('medium');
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

    sound.playSuccessChime();
    triggerHaptic('medium');
    setNewPresetName('');
    setIsAddingPreset(false);
    refreshData();
    showToast(copy.presets.addedToast(getPresetName(trimmedName, locale)));
  };

  const handleStartEditPreset = (p: QuickPresetItem) => {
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

    sound.playSuccessChime();
    triggerHaptic('medium');
    showToast(copy.presets.updatedToast(getPresetName(nextName, locale)));
    setEditingPreset(null);
    refreshData();
  };

  const handleConfirmDeletePreset = (presetName: string) => {
    deletePreset(presetName);
    sound.playSuccessChime();
    triggerHaptic('heavy');
    setDeletingPresetName(null);
    refreshData();
    showToast(copy.presets.deletedToast(getPresetName(presetName, locale)));
  };

  const handleResetPresets = () => {
    resetPresetsToDefault();
    sound.playSuccessChime();
    triggerHaptic('medium');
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 safe-area-modal bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div
        id="app-settings-modal"
        className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh] transition-colors"
      >
        {/* Feedback Toast */}
        {feedbackMessage && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-purple-900/90 backdrop-blur-md text-white text-xs font-semibold rounded-full shadow-lg flex items-center gap-2 animate-fadeIn pointer-events-none">
            <Sparkles className="w-3.5 h-3.5 text-purple-300" />
            <span>{feedbackMessage}</span>
          </div>
        )}

        {/* Modal Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-2xl bg-purple-100 dark:bg-purple-950/70 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
              <Settings className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                {copy.header.title}
              </h3>
              <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {copy.header.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.header.closeAria}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors shrink-0 ml-2 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation (Horizontal Scrollable for Clean Responsive Design) */}
        <div className="flex items-center px-2 sm:px-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 gap-1 overflow-x-auto no-scrollbar shrink-0">
          {/* Tab 1: General */}
          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={`py-2.5 sm:py-3 px-2.5 sm:px-3 text-xs font-bold transition-all border-b-2 flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
              activeTab === 'general'
                ? 'border-purple-600 text-purple-600 dark:border-purple-400 dark:text-purple-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Sun className="w-3.5 h-3.5 shrink-0" />
            <span>{copy.tabs.general}</span>
          </button>

          {/* Tab 2: Notifications */}
          <button
            type="button"
            onClick={() => setActiveTab('notifications')}
            className={`py-2.5 sm:py-3 px-2.5 sm:px-3 text-xs font-bold transition-all border-b-2 flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
              activeTab === 'notifications'
                ? 'border-purple-600 text-purple-600 dark:border-purple-400 dark:text-purple-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Bell className="w-3.5 h-3.5 shrink-0" />
            <span>{copy.tabs.notifications}</span>
            {(expiredItems.length > 0 || urgentItems.length > 0) && (
              <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
            )}
          </button>

          {/* Tab 3: Categories */}
          <button
            type="button"
            onClick={() => setActiveTab('categories')}
            className={`py-2.5 sm:py-3 px-2.5 sm:px-3 text-xs font-bold transition-all border-b-2 flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
              activeTab === 'categories'
                ? 'border-purple-600 text-purple-600 dark:border-purple-400 dark:text-purple-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>{copy.tabs.categories(categories.length)}</span>
          </button>

          {/* Tab 4: Presets */}
          <button
            type="button"
            onClick={() => setActiveTab('presets')}
            className={`py-2.5 sm:py-3 px-2.5 sm:px-3 text-xs font-bold transition-all border-b-2 flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
              activeTab === 'presets'
                ? 'border-purple-600 text-purple-600 dark:border-purple-400 dark:text-purple-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Package className="w-3.5 h-3.5 shrink-0" />
            <span>{copy.tabs.presets(presets.length)}</span>
          </button>

          {/* Tab 5: Backup / Database */}
          <button
            type="button"
            onClick={() => setActiveTab('backup')}
            className={`py-2.5 sm:py-3 px-2.5 sm:px-3 text-xs font-bold transition-all border-b-2 flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
              activeTab === 'backup'
                ? 'border-purple-600 text-purple-600 dark:border-purple-400 dark:text-purple-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Database className="w-3.5 h-3.5 shrink-0" />
            <span>{copy.tabs.backup}</span>
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
          {/* ================= TAB 1: GENERAL (THEME & SOUND) ================= */}
          {activeTab === 'general' && (
            <div className="space-y-4 animate-fadeIn">
              {/* Theme Selection */}
              <div className="bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Sun className="w-4 h-4 text-amber-500" />
                    <span>{copy.general.themeTitle}</span>
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {copy.general.themeDesc}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2.5 sm:gap-3 pt-1">
                  {/* Light */}
                  <button
                    type="button"
                    onClick={() => handleSelectTheme('light')}
                    className={`p-3 sm:p-3.5 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      themeMode === 'light'
                        ? 'border-purple-600 dark:border-purple-400 bg-purple-50/70 dark:bg-purple-950/40 text-purple-950 dark:text-purple-200 ring-2 ring-purple-600/20'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-3">
                      <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                        <Sun className="w-4 h-4" />
                      </div>
                      {themeMode === 'light' && (
                        <div className="w-5 h-5 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-xs">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="text-xs sm:text-sm font-bold">{copy.general.light}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 hidden sm:block">
                        {copy.general.lightDesc}
                      </div>
                    </div>
                  </button>

                  {/* Dark */}
                  <button
                    type="button"
                    onClick={() => handleSelectTheme('dark')}
                    className={`p-3 sm:p-3.5 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      themeMode === 'dark'
                        ? 'border-purple-600 dark:border-purple-400 bg-purple-50/70 dark:bg-purple-950/40 text-purple-950 dark:text-purple-200 ring-2 ring-purple-600/20'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-3">
                      <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                        <Moon className="w-4 h-4" />
                      </div>
                      {themeMode === 'dark' && (
                        <div className="w-5 h-5 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-xs">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="text-xs sm:text-sm font-bold">{copy.general.dark}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 hidden sm:block">
                        {copy.general.darkDesc}
                      </div>
                    </div>
                  </button>

                  {/* System */}
                  <button
                    type="button"
                    onClick={() => handleSelectTheme('system')}
                    className={`p-3 sm:p-3.5 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      themeMode === 'system'
                        ? 'border-purple-600 dark:border-purple-400 bg-purple-50/70 dark:bg-purple-950/40 text-purple-950 dark:text-purple-200 ring-2 ring-purple-600/20'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-3">
                      <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                        <Monitor className="w-4 h-4" />
                      </div>
                      {themeMode === 'system' && (
                        <div className="w-5 h-5 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-xs">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="text-xs sm:text-sm font-bold">{copy.general.system}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 hidden sm:block">
                        {copy.general.systemDesc}
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Sound Settings */}
              <div className="bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-2xl flex items-center justify-center transition-colors shrink-0 ${
                        soundActive
                          ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {soundActive ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {copy.general.soundTitle}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {copy.general.soundDesc}
                      </p>
                    </div>
                  </div>

                  {/* Toggle Switch */}
                  <button
                    type="button"
                    onClick={handleToggleSound}
                    className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      soundActive ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                    role="switch"
                    aria-checked={soundActive}
                  >
                    <span
                      className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                        soundActive ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Test Sounds */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-700/60">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="text-[11px] font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                      <Music className="w-3.5 h-3.5 text-purple-500" />
                      <span>{copy.general.testSoundsLabel}</span>
                    </div>
                    {!soundActive && (
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 italic">
                        {copy.general.testSoundsDisabledHint}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={!soundActive}
                      onClick={() => {
                        if (!soundActive) return;
                        sound.playBarcodeBeep();
                      }}
                      className={`px-3 py-2 border rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-2xs ${
                        soundActive
                          ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-750 active:scale-95 cursor-pointer'
                          : 'bg-slate-100/70 dark:bg-slate-800/40 border-slate-200/60 dark:border-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed opacity-50'
                      }`}
                    >
                      <span>{copy.general.barcodeBeep}</span>
                    </button>
                    <button
                      type="button"
                      disabled={!soundActive}
                      onClick={() => {
                        if (!soundActive) return;
                        sound.playSuccessChime();
                      }}
                      className={`px-3 py-2 border rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-2xs ${
                        soundActive
                          ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-750 active:scale-95 cursor-pointer'
                          : 'bg-slate-100/70 dark:bg-slate-800/40 border-slate-200/60 dark:border-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed opacity-50'
                      }`}
                    >
                      <span>{copy.general.successChime}</span>
                    </button>
                    <button
                      type="button"
                      disabled={!soundActive}
                      onClick={() => {
                        if (!soundActive) return;
                        sound.playAlertChime();
                      }}
                      className={`px-3 py-2 border rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-2xs ${
                        soundActive
                          ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-750 active:scale-95 cursor-pointer'
                          : 'bg-slate-100/70 dark:bg-slate-800/40 border-slate-200/60 dark:border-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed opacity-50'
                      }`}
                    >
                      <span>{copy.general.alertChime}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 2: NOTIFICATIONS ================= */}
          {activeTab === 'notifications' && (
            <div className="space-y-4 animate-fadeIn">
              {/* Notification Master Toggle */}
              <div className="p-4 bg-slate-50/80 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${
                      notifSettings.enabled && permissionState === 'granted'
                        ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {notifSettings.enabled ? (
                      <Bell className="w-5 h-5" />
                    ) : (
                      <BellOff className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="text-sm font-bold text-slate-900 dark:text-white block">
                      {copy.notifications.masterTitle}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 block">
                      {notificationStatusText}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {notificationsSupported && permissionState !== 'granted' && (
                    <button
                      type="button"
                      onClick={handleRequestNotificationPermission}
                      className="px-3 py-1.5 bg-purple-600 text-white rounded-xl text-xs font-bold hover:bg-purple-700 transition-colors cursor-pointer"
                    >
                      {copy.notifications.allowPermission}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleToggleMasterNotification(!notifSettings.enabled)}
                    role="switch"
                    aria-checked={notifSettings.enabled}
                    className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      notifSettings.enabled && permissionState === 'granted'
                        ? 'bg-emerald-600'
                        : notifSettings.enabled
                          ? 'bg-amber-500'
                          : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                        notifSettings.enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Alert Type Toggles (2-Day, Opened, Expired) */}
              <div className="p-4 bg-slate-50/80 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Bell className="w-4 h-4 text-purple-500" />
                  <span>{copy.notifications.alertRulesTitle}</span>
                </div>

                <div className="space-y-2.5">
                  {/* 2-Day Before Alert */}
                  <div className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-200/70 dark:border-slate-700/50">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        {copy.notifications.notify2DaysLabel}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {copy.notifications.notify2DaysDesc}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={notifSettings.notify2DaysBefore}
                      onClick={() => handleToggleAlertPreference('notify2DaysBefore')}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        notifSettings.notify2DaysBefore
                          ? 'bg-purple-600'
                          : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          notifSettings.notify2DaysBefore ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Opened Package Alert */}
                  <div className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-200/70 dark:border-slate-700/50">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        {copy.notifications.notifyOpenedLabel}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {copy.notifications.notifyOpenedDesc}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={notifSettings.notifyOpenedExpiry}
                      onClick={() => handleToggleAlertPreference('notifyOpenedExpiry')}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        notifSettings.notifyOpenedExpiry
                          ? 'bg-purple-600'
                          : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          notifSettings.notifyOpenedExpiry ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Daily Expired Alert */}
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        {copy.notifications.notifyExpiredLabel}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {copy.notifications.notifyExpiredDesc}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={notifSettings.notifyDailyExpired}
                      onClick={() => handleToggleAlertPreference('notifyDailyExpired')}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        notifSettings.notifyDailyExpired
                          ? 'bg-purple-600'
                          : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          notifSettings.notifyDailyExpired ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Time Selector & Test Alert */}
              <div className="p-4 bg-slate-50/80 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                    <Clock className="w-4 h-4 text-purple-500" />
                    <span>{copy.notifications.dailyTimeLabel}</span>
                  </div>
                  <input
                    type="time"
                    value={notifSettings.dailyTime || '09:00'}
                    onChange={(e) =>
                      saveNotificationSettings({ ...notifSettings, dailyTime: e.target.value })
                    }
                    className="px-2.5 py-1 text-xs font-mono font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
                  />
                </div>

                {/* Quick Presets */}
                <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                  {QUICK_TIME_PRESETS.map((p) => (
                    <button
                      key={p.time}
                      type="button"
                      onClick={() => {
                        saveNotificationSettings({ ...notifSettings, dailyTime: p.time });
                        sound.playClick();
                      }}
                      className={`py-2 px-1 rounded-xl text-center border transition-all cursor-pointer min-w-0 flex flex-col items-center justify-center ${
                        notifSettings.dailyTime === p.time
                          ? 'border-purple-600 bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 font-bold shadow-2xs'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <div className="text-[11px] sm:text-xs font-mono font-bold leading-tight mb-0.5">
                        {p.label}
                      </div>
                      <div className="text-[9px] sm:text-[10px] opacity-75 font-medium leading-tight truncate w-full text-center">
                        {copy.notifications.timeNotes[p.noteKey]}
                      </div>
                    </button>
                  ))}
                </div>

                {/* Test Alert Button */}
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700/60 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">{copy.notifications.testHint}</span>
                  <button
                    type="button"
                    onClick={handleSendTestNotification}
                    disabled={isTestSent}
                    className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/40 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs shrink-0"
                  >
                    <Send className="w-3 h-3" />
                    <span>
                      {isTestSent ? copy.notifications.testSent : copy.notifications.testSend}
                    </span>
                  </button>
                </div>
              </div>

              {/* Critical / Expired Items Overview */}
              {expiredItems.length > 0 || urgentItems.length > 0 ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                      <span>
                        {copy.notifications.urgentListTitle(
                          expiredItems.length + urgentItems.length
                        )}
                      </span>
                    </h4>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold">
                      {expiredItems.length > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                          {copy.notifications.summaryExpiredBadge(expiredItems.length)}
                        </span>
                      )}
                      {urgentItems.length > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                          {copy.notifications.summaryUrgentBadge(urgentItems.length)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {[...expiredItems, ...urgentItems].map((item) => {
                      const expInfo = getItemExpiryInfo(item);
                      const isExpired = expInfo.urgency === 'expired';
                      return (
                        <div
                          key={item.id}
                          className={`p-2.5 rounded-2xl border flex items-center justify-between gap-2 ${
                            isExpired
                              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-900 dark:text-rose-200'
                              : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-200'
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="text-xs font-bold truncate block">{item.name}</span>
                            <span className="text-[10px] opacity-80 block">
                              {copy.notifications.expiryShort}:{' '}
                              {formatLocalizedDate(expInfo.effectiveExpiryDate, locale)} •{' '}
                              {getLocalizedExpiryStatus(
                                expInfo.daysRemaining,
                                expInfo.isOpenedExpiryBinding,
                                locale
                              )}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {onConsume && (
                              <button
                                type="button"
                                onClick={() => {
                                  onConsume(item);
                                  showToast(copy.notifications.consumedToast(item.name));
                                }}
                                className="px-2 py-1 bg-white/80 dark:bg-slate-800 rounded-lg text-[10px] font-bold hover:bg-white transition-colors cursor-pointer"
                              >
                                {copy.notifications.consumeBtn}
                              </button>
                            )}
                            {onAddToShoppingList && (
                              <button
                                type="button"
                                onClick={() => {
                                  onAddToShoppingList(item);
                                  showToast(copy.notifications.addedToShoppingToast(item.name));
                                }}
                                className="p-1 bg-white/80 dark:bg-slate-800 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-white transition-colors cursor-pointer"
                                title={copy.notifications.addToShoppingTitle}
                              >
                                <ShoppingCart className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                      {copy.notifications.summaryAllFreshTitle}
                    </div>
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-300/80">
                      {copy.notifications.summaryAllFreshDesc}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 3: BACKUP / DATABASE (JSON) ================= */}
          {activeTab === 'backup' && (
            <div className="space-y-4 animate-fadeIn">
              {/* Info Card */}
              <div className="p-3.5 bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-2xl flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div className="text-xs">
                  <span className="font-bold text-blue-900 dark:text-blue-200 block mb-0.5">
                    {copy.backup.infoTitle}
                  </span>
                  <span className="text-blue-700 dark:text-blue-300/90 text-[11px] leading-relaxed block">
                    {copy.backup.infoDesc}
                  </span>
                </div>
              </div>

              {/* Status Alert */}
              {importStatus && (
                <div
                  className={`p-3 rounded-2xl border flex items-center gap-2 text-xs font-semibold animate-fadeIn ${
                    importStatus.success
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                      : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                  }`}
                >
                  {importStatus.success ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  )}
                  <span>{copy.backup.statusMessages[importStatus.messageKey]}</span>
                </div>
              )}

              {/* Export Actions */}
              <div className="p-4 bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Download className="w-4 h-4 text-purple-600" />
                    <span>{copy.backup.exportTitle}</span>
                  </h4>
                  <span className="text-[10px] font-mono text-slate-500">
                    {copy.backup.activeItemsCount(activePantryItems.length)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleDownloadJson}
                    disabled={isExporting}
                    className="p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-purple-400 dark:hover:border-purple-600 rounded-2xl flex items-center gap-3 transition-all cursor-pointer active:scale-98 text-left shadow-2xs"
                  >
                    <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950/70 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                      <FileJson className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-white block">
                        {copy.backup.downloadTitle}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                        {copy.backup.downloadDesc}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-purple-400 dark:hover:border-purple-600 rounded-2xl flex items-center gap-3 transition-all cursor-pointer active:scale-98 text-left shadow-2xs"
                  >
                    <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      {copiedBackup ? (
                        <Check className="w-4 h-4 stroke-[3]" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-white block">
                        {copiedBackup ? copy.backup.copiedTitle : copy.backup.copyTitle}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                        {copy.backup.copyDesc}
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Import Actions */}
              <div className="p-4 bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Upload className="w-4 h-4 text-emerald-600" />
                  <span>{copy.backup.importTitle}</span>
                </h4>

                <div className="space-y-2.5">
                  <textarea
                    rows={3}
                    value={pasteContent}
                    onChange={(e) => setPasteContent(e.target.value)}
                    placeholder={copy.backup.pastePlaceholder}
                    className="w-full p-2.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-purple-500"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl cursor-pointer flex items-center gap-1.5 transition-all">
                      <Upload className="w-3.5 h-3.5 text-slate-500" />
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
                      className="px-4 py-1.5 bg-purple-600 hover:bg-purple-700 active:bg-purple-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5 ml-auto"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{copy.backup.restoreBtn}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 4: CATEGORIES ================= */}
          {activeTab === 'categories' && (
            <div className="space-y-4 animate-fadeIn">
              {/* Categories Search Bar */}
              <div className="relative w-full">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={categorySearch}
                  onChange={(e) => setCategorySearch(e.target.value)}
                  placeholder={copy.categories.searchPlaceholder}
                  className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-purple-500 text-slate-900 dark:text-white"
                />
                {categorySearch && (
                  <button
                    type="button"
                    onClick={() => setCategorySearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Category Action Bar */}
              {resetConfirmType === 'categories' ? (
                <div className="w-full flex items-center justify-between p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-2xl animate-fadeIn gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <RotateCcw className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span className="text-xs font-bold text-rose-700 dark:text-rose-300 truncate">
                      {copy.categories.resetConfirmText}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleResetCategories}
                      className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer"
                    >
                      {copy.categories.confirmReset}
                    </button>
                    <button
                      type="button"
                      onClick={() => setResetConfirmType(null)}
                      className="px-3 py-1.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium rounded-xl transition-all cursor-pointer"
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
                    className="px-3 sm:px-3.5 py-1.5 sm:py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm active:scale-95 cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{copy.categories.addBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setResetConfirmType('categories')}
                    className="px-2.5 sm:px-3 py-1.5 sm:py-2 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer shrink-0"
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
                  className="p-3.5 bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900 rounded-2xl space-y-3 animate-fadeIn"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-purple-900 dark:text-purple-200">
                      {copy.categories.addFormTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsAddingCategory(false)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newCatIcon}
                      onChange={(e) => setNewCatIcon(e.target.value)}
                      className="w-12 px-2 py-2 text-center text-lg bg-white dark:bg-slate-900 rounded-xl border border-purple-300 dark:border-purple-700 focus:outline-none"
                      placeholder="🏷️"
                      title={copy.categories.iconTitle}
                    />
                    <input
                      type="text"
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder={copy.categories.namePlaceholder}
                      className="flex-1 px-3 py-2 text-xs bg-white dark:bg-slate-900 rounded-xl border border-purple-300 dark:border-purple-700 focus:outline-none text-slate-900 dark:text-white"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
                    >
                      {copy.categories.save}
                    </button>
                  </div>
                </form>
              )}

              {/* Edit Category Form */}
              {editingCategory && (
                <form
                  onSubmit={handleSaveEditCategory}
                  className="p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-2xl space-y-3 animate-fadeIn"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
                      {copy.categories.editFormTitle(
                        getCategoryLabel(editingCategory.name, locale)
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingCategory(null)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={editCatIcon}
                      onChange={(e) => setEditCatIcon(e.target.value)}
                      className="w-12 px-2 py-2 text-center text-lg bg-white dark:bg-slate-900 rounded-xl border border-amber-300 dark:border-amber-700 focus:outline-none"
                      title={copy.categories.iconTitle}
                    />
                    <input
                      type="text"
                      value={editCatName}
                      onChange={(e) => setEditCatName(e.target.value)}
                      className="flex-1 px-3 py-2 text-xs bg-white dark:bg-slate-900 rounded-xl border border-amber-300 dark:border-amber-700 focus:outline-none text-slate-900 dark:text-white"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
                    >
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
                      className={`p-3 rounded-2xl border transition-all ${
                        isDeleting
                          ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800'
                          : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-purple-300 dark:hover:border-purple-800'
                      } flex items-center justify-between gap-2`}
                    >
                      {isDeleting ? (
                        <div className="flex items-center justify-between w-full gap-2 animate-fadeIn">
                          <span className="text-xs font-bold text-rose-700 dark:text-rose-300 truncate">
                            {copy.categories.deleteConfirm(displayCatName)}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleConfirmDeleteCategory(cat.name)}
                              className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
                            >
                              {copy.categories.confirmDelete}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingCatName(null)}
                              className="px-2.5 py-1.5 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-medium transition-colors cursor-pointer"
                            >
                              {copy.categories.cancel}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-xl shrink-0">{cat.icon || '🏷️'}</span>
                            <span className="font-bold text-xs text-slate-900 dark:text-white truncate">
                              {displayCatName}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleStartEditCategory(cat)}
                              title={copy.categories.editTitle}
                              className="p-2 min-w-[34px] min-h-[34px] flex items-center justify-center rounded-xl text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-all active:scale-90 cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setDeletingPresetName(null);
                                setDeletingCatName(cat.name);
                              }}
                              title={copy.categories.deleteTitle}
                              className="p-2 min-w-[34px] min-h-[34px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all active:scale-90 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              {filteredCategories.length === 0 && (
                <div className="p-8 text-center bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
                  <Layers className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    {copy.categories.emptySearch}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 5: PRESETS ================= */}
          {activeTab === 'presets' && (
            <div className="space-y-4 animate-fadeIn">
              {/* Presets Search Bar */}
              <div className="relative w-full">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={presetSearch}
                  onChange={(e) => setPresetSearch(e.target.value)}
                  placeholder={copy.presets.searchPlaceholder}
                  className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-purple-500 text-slate-900 dark:text-white"
                />
                {presetSearch && (
                  <button
                    type="button"
                    onClick={() => setPresetSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Presets Action Bar (Matches Categories Layout) */}
              {resetConfirmType === 'presets' ? (
                <div className="w-full flex items-center justify-between p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-2xl animate-fadeIn gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <RotateCcw className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span className="text-xs font-bold text-rose-700 dark:text-rose-300 truncate">
                      {copy.presets.resetConfirmText}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleResetPresets}
                      className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer"
                    >
                      {copy.presets.confirmReset}
                    </button>
                    <button
                      type="button"
                      onClick={() => setResetConfirmType(null)}
                      className="px-3 py-1.5 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium rounded-xl transition-all cursor-pointer"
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
                    className="px-3 sm:px-3.5 py-1.5 sm:py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm active:scale-95 cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{copy.presets.addBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setResetConfirmType('presets')}
                    className="px-2.5 sm:px-3 py-1.5 sm:py-2 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer shrink-0"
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
                  className="p-4 bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900 rounded-2xl space-y-3 animate-fadeIn"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-purple-900 dark:text-purple-200">
                      {copy.presets.addFormTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsAddingPreset(false)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {copy.presets.productNameLabel}
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={newPresetEmoji}
                          onChange={(e) => setNewPresetEmoji(e.target.value)}
                          className="w-10 px-1 py-2 text-center text-base bg-white dark:bg-slate-900 rounded-xl border border-purple-300 dark:border-purple-700 focus:outline-none"
                          placeholder="🛍️"
                        />
                        <input
                          type="text"
                          value={newPresetName}
                          onChange={(e) => setNewPresetName(e.target.value)}
                          placeholder={copy.presets.productNamePlaceholder}
                          className="flex-1 px-3 py-2 text-xs bg-white dark:bg-slate-900 rounded-xl border border-purple-300 dark:border-purple-700 focus:outline-none text-slate-900 dark:text-white"
                          autoFocus
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {copy.presets.categoryLabel}
                      </label>
                      <select
                        value={newPresetCategory}
                        onChange={(e) => setNewPresetCategory(e.target.value as ProductCategory)}
                        className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-900 rounded-xl border border-purple-300 dark:border-purple-700 focus:outline-none text-slate-900 dark:text-white"
                      >
                        {categories.map((cat) => (
                          <option key={cat.name} value={cat.name}>
                            {cat.icon} {getCategoryLabel(cat.name, locale)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {copy.presets.defaultShelfLifeLabel}
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="365"
                        value={newPresetDays}
                        onChange={(e) => setNewPresetDays(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 rounded-xl border border-purple-300 dark:border-purple-700 focus:outline-none text-slate-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {copy.presets.locationLabel}
                      </label>
                      <select
                        value={newPresetLocation}
                        onChange={(e) => setNewPresetLocation(e.target.value as StorageLocation)}
                        className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-900 rounded-xl border border-purple-300 dark:border-purple-700 focus:outline-none text-slate-900 dark:text-white"
                      >
                        {STORAGE_LOCATIONS.map((loc) => (
                          <option key={loc.id} value={loc.id}>
                            {getLocationLabel(loc.id, locale)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {copy.presets.unitLabel}
                      </label>
                      <select
                        value={newPresetUnit}
                        onChange={(e) => setNewPresetUnit(e.target.value)}
                        className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-900 rounded-xl border border-purple-300 dark:border-purple-700 focus:outline-none text-slate-900 dark:text-white"
                      >
                        {UNITS.map((unit) => (
                          <option key={unit} value={unit}>
                            {getUnitLabel(unit, locale)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsAddingPreset(false)}
                      className="px-3 py-1.5 text-xs text-slate-500 hover:text-slate-700 cursor-pointer"
                    >
                      {copy.presets.cancel}
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                    >
                      {copy.presets.addSubmit}
                    </button>
                  </div>
                </form>
              )}

              {/* Edit Preset Form */}
              {editingPreset && (
                <form
                  onSubmit={handleSaveEditPreset}
                  className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-2xl space-y-3 animate-fadeIn"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
                      {copy.presets.editFormTitle(getPresetName(editingPreset.name, locale))}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingPreset(null)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {copy.presets.productNameLabel}
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={editPresetEmoji}
                          onChange={(e) => setEditPresetEmoji(e.target.value)}
                          className="w-10 px-1 py-2 text-center text-base bg-white dark:bg-slate-900 rounded-xl border border-amber-300 dark:border-amber-700 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={editPresetName}
                          onChange={(e) => setEditPresetName(e.target.value)}
                          className="flex-1 px-3 py-2 text-xs bg-white dark:bg-slate-900 rounded-xl border border-amber-300 dark:border-amber-700 focus:outline-none text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {copy.presets.categoryLabel}
                      </label>
                      <select
                        value={editPresetCategory}
                        onChange={(e) => setEditPresetCategory(e.target.value as ProductCategory)}
                        className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-900 rounded-xl border border-amber-300 dark:border-amber-700 focus:outline-none text-slate-900 dark:text-white"
                      >
                        {categories.map((cat) => (
                          <option key={cat.name} value={cat.name}>
                            {cat.icon} {getCategoryLabel(cat.name, locale)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {copy.presets.shelfLifeLabel}
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="365"
                        value={editPresetDays}
                        onChange={(e) => setEditPresetDays(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 rounded-xl border border-amber-300 dark:border-amber-700 focus:outline-none text-slate-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {copy.presets.locationLabel}
                      </label>
                      <select
                        value={editPresetLocation}
                        onChange={(e) => setEditPresetLocation(e.target.value as StorageLocation)}
                        className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-900 rounded-xl border border-amber-300 dark:border-amber-700 focus:outline-none text-slate-900 dark:text-white"
                      >
                        {STORAGE_LOCATIONS.map((loc) => (
                          <option key={loc.id} value={loc.id}>
                            {getLocationLabel(loc.id, locale)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {copy.presets.unitLabel}
                      </label>
                      <select
                        value={editPresetUnit}
                        onChange={(e) => setEditPresetUnit(e.target.value)}
                        className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-900 rounded-xl border border-amber-300 dark:border-amber-700 focus:outline-none text-slate-900 dark:text-white"
                      >
                        {UNITS.map((unit) => (
                          <option key={unit} value={unit}>
                            {getUnitLabel(unit, locale)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setEditingPreset(null)}
                      className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                    >
                      {copy.presets.cancel}
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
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
                      className={`p-3 rounded-2xl border transition-all ${
                        isDeleting
                          ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800'
                          : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-purple-300 dark:hover:border-purple-800'
                      } flex items-center justify-between gap-2`}
                    >
                      {isDeleting ? (
                        <div className="flex items-center justify-between w-full gap-2 animate-fadeIn">
                          <span className="text-xs font-bold text-rose-700 dark:text-rose-300 truncate">
                            {copy.presets.deleteConfirm(displayPresetName)}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleConfirmDeletePreset(preset.name)}
                              className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
                            >
                              {copy.presets.confirmDelete}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingPresetName(null)}
                              className="px-2.5 py-1.5 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-medium transition-colors cursor-pointer"
                            >
                              {copy.presets.cancel}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-xl shrink-0">{preset.emoji}</span>
                            <div className="truncate min-w-0">
                              <span className="font-bold text-xs text-slate-900 dark:text-white truncate block">
                                {displayPresetName}
                              </span>
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                                {getCategoryLabel(preset.category, locale)} •{' '}
                                {getLocationLabel(preset.location, locale)} • ~{preset.days}{' '}
                                {copy.presets.daysUnit} • {getUnitLabel(preset.unit, locale)}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleStartEditPreset(preset)}
                              title={copy.presets.editTitle}
                              className="p-2 min-w-[34px] min-h-[34px] flex items-center justify-center rounded-xl text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-all active:scale-90 cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setDeletingCatName(null);
                                setDeletingPresetName(preset.name);
                              }}
                              title={copy.presets.deleteTitle}
                              className="p-2 min-w-[34px] min-h-[34px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all active:scale-90 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              {filteredPresets.length === 0 && (
                <div className="p-8 text-center bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
                  <Package className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    {copy.presets.emptySearch}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
