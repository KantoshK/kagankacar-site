"use client";

import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { useLanguage } from '@/components/LanguageProvider';
import './kitchen-tracker.css';
import { 
  PantryItem, 
  ShoppingItem, 
  ConsumptionLog, 
  ActiveTab, 
  StorageLocation 
} from './types';
import { 
  loadPantryItems, 
  savePantryItems, 
  loadShoppingItems, 
  saveShoppingItems, 
  loadConsumptionLogs, 
  saveConsumptionLogs,
  loadUserPreferences,
  saveUserPreferences,
  importBackupJson
} from './utils/storage';
import { getTodayString, getItemExpiryInfo } from './utils/dateUtils';
import { getCategoryLabel, getDateLocaleTag } from './utils/kitchenI18n';
import { sound } from './utils/sound';
import { syncItemNotifications } from './utils/nativeNotifications';

// Components
import { Header } from './components/Header';
import { Navigation } from './components/Navigation';
import { PantryList } from './components/PantryList';
import { ShoppingListView } from './components/ShoppingListView';
import { AddItemModal } from './components/AddItemModal';
import { QuickAddStaplesModal } from './components/QuickAddStaplesModal';
import { ManageCategoriesAndPresetsModal } from './components/ManageCategoriesAndPresetsModal';
import { ImagePreviewModal } from './components/ImagePreviewModal';

const APP_TEXT = {
  en: {
    updatedToast: (name: string) => `"${name}" updated`,
    addedMultipleNumberedToast: (count: number, name: string) =>
      `🎉 Added ${count} × "${name}" individually numbered to your pantry!`,
    addedSingleToast: (name: string) => `"${name}" added to pantry! 🎉`,
    addedStaplesToast: (count: number) =>
      `${count} ${count === 1 ? 'item' : 'items'} added to pantry! ✨`,
    autoRestockToast: (name: string) =>
      `🛒 "${name}" added to your shopping list!`,
    consumedToast: (name: string) => `✓ "${name}" marked as consumed.`,
    discardedToast: (name: string) => `"${name}" removed.`,
    addedToShoppingToast: (name: string) => `"${name}" added to list.`,
    transferredSingleToast: (name: string) => `🎉 "${name}" added to pantry!`,
    clearedShoppingToast: 'Completed items cleared from list.',
    backupRestoredToast: 'Backup restored successfully! ✅',
    backupErrorToast: 'Could not read backup file. Please select a valid JSON file.',
    openedResetToast: (name: string) => `Opened status cleared for "${name}".`,
    openedMarkedToast: (name: string) => `"${name}" marked as opened today! 📦`,
    dataRestoredToast: 'Your data has been restored successfully!',
    footerListed: (count: number) =>
      `Fridge & Pantry / ${count} ${count === 1 ? 'Item' : 'Items'} Listed`,
    footerUrgent: (count: number) =>
      `${count} ${count === 1 ? 'item needs' : 'items need'} attention or expired!`,
    footerSafe: 'All items are fresh & safe',
  },
  tr: {
    updatedToast: (name: string) => `"${name}" güncellendi`,
    addedMultipleNumberedToast: (count: number, name: string) =>
      `🎉 ${count} adet "${name}" ayrı ayrı numaralandırılarak dolaba eklendi!`,
    addedSingleToast: (name: string) => `"${name}" dolaba eklendi! 🎉`,
    addedStaplesToast: (count: number) => `${count} ürün dolaba eklendi! ✨`,
    autoRestockToast: (name: string) =>
      `🛒 "${name}" bittiği için alışveriş listesine eklendi!`,
    consumedToast: (name: string) => `✓ "${name}" tüketildi olarak işaretlendi.`,
    discardedToast: (name: string) => `"${name}" silindi.`,
    addedToShoppingToast: (name: string) => `"${name}" listeye eklendi.`,
    transferredSingleToast: (name: string) => `🎉 "${name}" dolaba eklendi!`,
    clearedShoppingToast: 'Alınan ürünler listeden temizlendi.',
    backupRestoredToast: 'Yedek başarıyla geri yüklendi! ✅',
    backupErrorToast: 'Yedek dosyası okunamadı. Lütfen geçerli bir JSON dosyası seçin.',
    openedResetToast: (name: string) => `"${name}" açılış kaydı sıfırlandı.`,
    openedMarkedToast: (name: string) => `"${name}" bugün açıldı olarak işaretlendi! 📦`,
    dataRestoredToast: 'Verileriniz başarıyla yüklendi!',
    footerListed: (count: number) => `Dolabım & Kiler / ${count} Ürün Listelendi`,
    footerUrgent: (count: number) =>
      `${count} Ürün acil tüketilmeli veya tarihi geçti!`,
    footerSafe: 'Tüm ürünler güvenli',
  },
  de: {
    updatedToast: (name: string) => `"${name}" aktualisiert`,
    addedMultipleNumberedToast: (count: number, name: string) =>
      `🎉 ${count} × "${name}" einzeln nummeriert zum Vorrat hinzugefügt!`,
    addedSingleToast: (name: string) => `"${name}" zum Vorrat hinzugefügt! 🎉`,
    addedStaplesToast: (count: number) => `${count} Artikel zum Vorrat hinzugefügt! ✨`,
    autoRestockToast: (name: string) =>
      `🛒 "${name}" zur Einkaufsliste hinzugefügt!`,
    consumedToast: (name: string) => `✓ "${name}" als verbraucht markiert.`,
    discardedToast: (name: string) => `"${name}" entfernt.`,
    addedToShoppingToast: (name: string) => `"${name}" zur Liste hinzugefügt.`,
    transferredSingleToast: (name: string) => `🎉 "${name}" zum Vorrat hinzugefügt!`,
    clearedShoppingToast: 'Erledigte Artikel aus der Liste entfernt.',
    backupRestoredToast: 'Backup erfolgreich wiederhergestellt! ✅',
    backupErrorToast: 'Backup-Datei konnte nicht gelesen werden. Bitte wähle eine gültige JSON-Datei.',
    openedResetToast: (name: string) => `Öffnungsdatum für "${name}" zurückgesetzt.`,
    openedMarkedToast: (name: string) => `"${name}" als heute geöffnet markiert! 📦`,
    dataRestoredToast: 'Deine Daten wurden erfolgreich wiederhergestellt!',
    footerListed: (count: number) => `Kühlschrank & Vorrat / ${count} Artikel gelistet`,
    footerUrgent: (count: number) =>
      `${count} Artikel bald fällig oder abgelaufen!`,
    footerSafe: 'Alle Artikel sind frisch & sicher',
  },
} as const;

export default function App() {
  const { locale } = useLanguage();
  const copy = APP_TEXT[locale];

  const [pantryItems, setPantryItems] = useState<PantryItem[]>([]);
  const [shoppingItems, setShoppingItems] = useState<ShoppingItem[]>([]);
  const [consumptionLogs, setConsumptionLogs] = useState<ConsumptionLog[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
    return loadUserPreferences().activeTab || 'pantry';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<StorageLocation | 'all'>(() => {
    return loadUserPreferences().selectedLocation || 'all';
  });

  const handleTabChange = (tab: ActiveTab) => {
    setActiveTab(tab);
    saveUserPreferences({ activeTab: tab });
  };

  const handleLocationChange = (loc: StorageLocation | 'all') => {
    setSelectedLocation(loc);
    saveUserPreferences({ selectedLocation: loc });
  };

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isQuickAddModalOpen, setIsQuickAddModalOpen] = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [manageModalTab, setManageModalTab] = useState<'general' | 'notifications' | 'backup' | 'categories' | 'presets'>('general');
  const [editingItem, setEditingItem] = useState<PantryItem | null>(null);
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string; subtitle?: string } | null>(null);

  const handleOpenSettings = (tab: 'general' | 'notifications' | 'backup' | 'categories' | 'presets' = 'general') => {
    setManageModalTab(tab);
    setIsManageModalOpen(true);
  };

  // Toast notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 3000);
  };


  // Load initial data
  useEffect(() => {
    setPantryItems(loadPantryItems());
    setShoppingItems(loadShoppingItems());
    setConsumptionLogs(loadConsumptionLogs());
  }, []);

  // Save changes
  useEffect(() => {
    savePantryItems(pantryItems);
    syncItemNotifications(pantryItems);
  }, [pantryItems]);

  useEffect(() => {
    saveShoppingItems(shoppingItems);
  }, [shoppingItems]);

  useEffect(() => {
    saveConsumptionLogs(consumptionLogs);
  }, [consumptionLogs]);

  // Helper to generate individual items with sequential numbering (e.g. Milk 1, Milk 2, Milk 3...)
  const generateNumberedPantryItems = (
    itemData: Omit<PantryItem, 'id' | 'createdAt' | 'updatedAt'>,
    currentPantry: PantryItem[]
  ): PantryItem[] => {
    const qty = Number(itemData.quantity) || 1;
    const rawName = itemData.name.trim();
    const localeTag = getDateLocaleTag(locale);
    // Extract base name by stripping any trailing number (e.g. "Milk 2" -> "Milk")
    const baseName = rawName.replace(/\s+\d+$/, '').trim();

    // Find all active items in pantry that match this base name
    const activeMatching = currentPantry.filter(i => {
      if (i.status !== 'active') return false;
      const existingBase = i.name.trim().replace(/\s+\d+$/, '').trim();
      return existingBase.toLocaleLowerCase(localeTag) === baseName.toLocaleLowerCase(localeTag);
    });

    let maxExistingNum = 0;
    let hasUnnumbered = false;
    activeMatching.forEach(item => {
      const match = item.name.trim().match(/\s+(\d+)$/);
      if (match) {
        const n = parseInt(match[1], 10);
        if (n > maxExistingNum) maxExistingNum = n;
      } else {
        hasUnnumbered = true;
      }
    });

    let startNum = 1;
    if (maxExistingNum > 0) {
      startNum = maxExistingNum + 1;
    } else if (hasUnnumbered) {
      startNum = 2;
    }

    // If quantity is an integer >= 2, split into individual items numbered sequentially
    if (qty >= 2 && Number.isInteger(qty)) {
      const items: PantryItem[] = [];
      for (let i = 0; i < qty; i++) {
        const seq = startNum + i;
        items.push({
          ...itemData,
          id: `item-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 7)}`,
          name: `${baseName} ${seq}`,
          quantity: 1,
          minQuantity: 1,
          createdAt: Date.now() + i,
          updatedAt: Date.now() + i,
        });
      }
      return items;
    }

    // If quantity is 1 and other items with the same base name already exist in pantry
    let finalName = rawName;
    if (hasUnnumbered || maxExistingNum > 0) {
      finalName = `${baseName} ${startNum}`;
    }

    return [{
      ...itemData,
      id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      name: finalName,
      quantity: qty,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }];
  };

  // Handle Add or Edit Item
  const handleSaveItem = (itemData: Omit<PantryItem, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (editingItem && editingItem.id) {
      // Edit existing
      setPantryItems(prev => prev.map(item => {
        if (item.id === editingItem.id) {
          return {
            ...item,
            ...itemData,
            updatedAt: Date.now(),
          };
        }
        return item;
      }));
      showToast(copy.updatedToast(itemData.name));
      setEditingItem(null);
    } else {
      // Create new (split & number if quantity > 1)
      setPantryItems(prev => {
        const newItems = generateNumberedPantryItems(itemData, prev);
        if (newItems.length > 1) {
          showToast(copy.addedMultipleNumberedToast(newItems.length, itemData.name));
        } else {
          showToast(copy.addedSingleToast(newItems[0]?.name || itemData.name));
        }
        return [...newItems, ...prev];
      });
      setEditingItem(null);
    }
  };

  // Handle Quick Add multiple staples
  const handleAddMultipleStaples = (items: Omit<PantryItem, 'id' | 'createdAt' | 'updatedAt'>[]) => {
    setPantryItems(prev => {
      let accumulated = [...prev];
      const createdItems: PantryItem[] = [];

      items.forEach(item => {
        const generated = generateNumberedPantryItems(item, accumulated);
        createdItems.push(...generated);
        accumulated = [...generated, ...accumulated];
      });

      showToast(copy.addedStaplesToast(createdItems.length));
      return accumulated;
    });
  };

  // Handle Quantity Increment / Decrement
  const handleUpdateQuantity = (id: string, delta: number) => {
    setPantryItems(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = Math.max(0, Number((item.quantity + delta).toFixed(2)));
        
        // If reduced to 0 and auto-restock enabled, trigger shopping list auto add
        if (newQty === 0 && item.autoRestock) {
          triggerAutoRestock(item);
        }

        return { ...item, quantity: newQty, updatedAt: Date.now() };
      }
      return item;
    }));
  };

  // Auto add to shopping list when consumed or reached 0
  const triggerAutoRestock = (item: PantryItem) => {
    const exists = shoppingItems.find(s => s.name.toLowerCase() === item.name.toLowerCase() && !s.isChecked);
    if (!exists) {
      const newShopItem: ShoppingItem = {
        id: `shop-${Date.now()}`,
        name: item.name,
        category: item.category,
        quantity: item.minQuantity || 1,
        unit: item.unit,
        isChecked: false,
        priority: 'normal',
        estimatedPrice: item.price,
        sourcePantryItemId: item.id,
        createdAt: Date.now(),
      };
      setShoppingItems(prev => [newShopItem, ...prev]);
      showToast(copy.autoRestockToast(item.name));
    }
  };

  // Mark Consumed
  const handleConsumeItem = (item: PantryItem) => {
    sound.playSuccessChime();

    // Log consumption
    const newLog: ConsumptionLog = {
      id: `log-${Date.now()}`,
      itemId: item.id,
      itemName: item.name,
      category: item.category,
      action: 'consumed',
      quantity: item.quantity,
      unit: item.unit,
      date: getTodayString(),
      estimatedValue: item.price,
    };
    setConsumptionLogs(prev => [newLog, ...prev]);

    // Check if restock is enabled
    if (item.autoRestock) {
      triggerAutoRestock(item);
    }

    // Mark status consumed or remove from active
    setPantryItems(prev => prev.filter(i => i.id !== item.id));
    showToast(copy.consumedToast(item.name));
  };

  // Mark Discarded (Waste)
  const handleDiscardItem = (item: PantryItem) => {
    const newLog: ConsumptionLog = {
      id: `log-${Date.now()}`,
      itemId: item.id,
      itemName: item.name,
      category: item.category,
      action: 'discarded',
      quantity: item.quantity,
      unit: item.unit,
      date: getTodayString(),
      estimatedValue: item.price,
    };
    setConsumptionLogs(prev => [newLog, ...prev]);

    if (item.autoRestock) {
      triggerAutoRestock(item);
    }

    setPantryItems(prev => prev.filter(i => i.id !== item.id));
    showToast(copy.discardedToast(item.name));
  };

  // Manual Add to Shopping list
  const handleAddToShoppingList = (item: PantryItem) => {
    triggerAutoRestock(item);
  };

  // Shopping List Actions
  const handleToggleShoppingItem = (id: string) => {
    sound.playSuccessChime();
    setShoppingItems(prev => prev.map(item => {
      if (item.id === id) {
        const nextState = !item.isChecked;
        if (nextState) {
          try {
            confetti({ particleCount: 35, spread: 60, origin: { y: 0.8 } });
          } catch {}
        }
        return { ...item, isChecked: nextState };
      }
      return item;
    }));
  };

  const handleDeleteShoppingItem = (id: string) => {
    setShoppingItems(prev => prev.filter(i => i.id !== id));
  };

  const handleAddShoppingItem = (itemData: Omit<ShoppingItem, 'id' | 'createdAt'>) => {
    const newItem: ShoppingItem = {
      ...itemData,
      id: `shop-${Date.now()}`,
      createdAt: Date.now(),
    };
    setShoppingItems(prev => [newItem, ...prev]);
    showToast(copy.addedToShoppingToast(newItem.name));
  };

  // Transfer bought item from Shopping List directly to Pantry
  const handleTransferToPantry = (shoppingItem: ShoppingItem, expiryDate: string) => {
    const rawPantryItem: Omit<PantryItem, 'id' | 'createdAt' | 'updatedAt'> = {
      name: shoppingItem.name,
      category: shoppingItem.category,
      storageLocation: shoppingItem.category === 'Donuk Gıda' ? 'freezer' : (shoppingItem.category === 'Süt & Kahvaltılık' || shoppingItem.category === 'Et & Tavuk & Balık' || shoppingItem.category === 'Meyve & Sebze' ? 'fridge' : 'pantry'),
      quantity: shoppingItem.quantity,
      unit: shoppingItem.unit,
      purchaseDate: getTodayString(),
      expiryDate,
      minQuantity: 1,
      autoRestock: true,
      status: 'active',
    };

    setPantryItems(prev => {
      const newItems = generateNumberedPantryItems(rawPantryItem, prev);
      if (newItems.length > 1) {
        showToast(copy.addedMultipleNumberedToast(newItems.length, shoppingItem.name));
      } else {
        showToast(copy.transferredSingleToast(newItems[0].name));
      }
      return [...newItems, ...prev];
    });

    // Remove from shopping list
    setShoppingItems(prev => prev.filter(i => i.id !== shoppingItem.id));
  };

  const handleClearCompletedShopping = () => {
    setShoppingItems(prev => prev.filter(i => !i.isChecked));
    showToast(copy.clearedShoppingToast);
  };

  // Backup import
  const handleImportBackup = (json: string) => {
    const ok = importBackupJson(json);
    if (ok) {
      setPantryItems(loadPantryItems());
      setShoppingItems(loadShoppingItems());
      setConsumptionLogs(loadConsumptionLogs());
      showToast(copy.backupRestoredToast);
    } else {
      showToast(copy.backupErrorToast);
    }
  };
  void handleImportBackup;

  // Toggle opened status for a pantry item
  const handleToggleOpened = (item: PantryItem) => {
    const today = getTodayString();
    setPantryItems(prev => prev.map(i => {
      if (i.id === item.id) {
        const isCurrentlyOpened = !!i.openedDate;
        return {
          ...i,
          openedDate: isCurrentlyOpened ? undefined : today,
          openedShelfLifeDays: i.openedShelfLifeDays || 3,
          updatedAt: Date.now(),
        };
      }
      return i;
    }));
    sound.playSuccessChime();
    showToast(item.openedDate ? copy.openedResetToast(item.name) : copy.openedMarkedToast(item.name));
  };

  // Calculate critical alerts count taking into account opened expiration
  const activePantry = pantryItems.filter(i => i.status === 'active');
  const urgentCount = activePantry.filter(i => {
    const info = getItemExpiryInfo(i, locale);
    return info.urgency === 'urgent' || info.urgency === 'expired';
  }).length;
  const shoppingCount = shoppingItems.filter(i => !i.isChecked).length;

  return (
    <div className="kitchen-tracker-scope rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] flex flex-col font-sans transition-colors selection:bg-[var(--accent)] selection:text-white overflow-hidden shadow-sm">
      {/* Toast Notification Bar */}
      {toastMessage && (
        <div className="fixed top-20 right-4 z-50 bg-[var(--ink)] text-[var(--bg)] px-4 py-2.5 rounded-md shadow-xl border border-[var(--border)] text-xs font-semibold flex items-center gap-2 animate-bounce">
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <Header
        pantryItems={pantryItems}
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q);
          if (q.trim() && activeTab !== 'pantry') {
            setActiveTab('pantry');
          }
        }}
        selectedLocation={selectedLocation}
        onLocationChange={setSelectedLocation}
        onOpenAddModal={() => {
          setEditingItem(null);
          setIsAddModalOpen(true);
        }}
        onOpenQuickAddModal={() => setIsQuickAddModalOpen(true)}
        onOpenManagerModal={handleOpenSettings}
        activeTab={activeTab}
      />

      {/* Navigation Tabs */}
      <Navigation
        activeTab={activeTab}
        onTabChange={handleTabChange}
        shoppingCount={shoppingCount}
        pantryCount={activePantry.length}
        urgentCount={urgentCount}
        onOpenAddModal={() => {
          setEditingItem(null);
          setIsAddModalOpen(true);
        }}
      />

      {/* Main View Router */}
      <div className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'pantry' && (
          <PantryList
            items={pantryItems}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedLocation={selectedLocation}
            onLocationChange={handleLocationChange}
            onUpdateQuantity={handleUpdateQuantity}
            onConsume={handleConsumeItem}
            onDiscard={handleDiscardItem}
            onEdit={(item) => {
              setEditingItem(item);
              setIsAddModalOpen(true);
            }}
            onAddToShoppingList={handleAddToShoppingList}
            onToggleOpened={handleToggleOpened}
            onPreviewImage={(item) => {
              if (item.imageUrl) {
                setPreviewImage({
                  url: item.imageUrl,
                  title: item.name,
                  subtitle: `${item.brand ? item.brand + ' • ' : ''}${getCategoryLabel(item.category, locale)}`,
                });
              }
            }}
            onOpenAddModal={() => {
              setEditingItem(null);
              setIsAddModalOpen(true);
            }}
            onOpenQuickAddModal={() => setIsQuickAddModalOpen(true)}
          />
        )}

        {activeTab === 'shopping' && (
          <ShoppingListView
            shoppingItems={shoppingItems}
            onToggleItem={handleToggleShoppingItem}
            onDeleteItem={handleDeleteShoppingItem}
            onAddShoppingItem={handleAddShoppingItem}
            onTransferToPantry={handleTransferToPantry}
            onClearCompleted={handleClearCompletedShopping}
          />
        )}
      </div>

      {/* Compact Status Footer */}
      <div className="border-t border-[var(--border)] px-4 sm:px-8 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-mono-meta text-[var(--ink-faint)] bg-[var(--bg)]">
        <div>{copy.footerListed(activePantry.length)}</div>
        <div>{urgentCount > 0 ? copy.footerUrgent(urgentCount) : copy.footerSafe}</div>
      </div>

      {/* Modals */}
      <AddItemModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingItem(null);
        }}
        onSaveItem={handleSaveItem}
        initialData={editingItem}
      />

      <QuickAddStaplesModal
        isOpen={isQuickAddModalOpen}
        onClose={() => setIsQuickAddModalOpen(false)}
        onAddMultiple={handleAddMultipleStaples}
      />

      <ManageCategoriesAndPresetsModal
        isOpen={isManageModalOpen}
        onClose={() => setIsManageModalOpen(false)}
        initialTab={manageModalTab}
        pantryItems={pantryItems}
        onConsume={handleConsumeItem}
        onAddToShoppingList={handleAddToShoppingList}
        onDataRestored={() => {
          setPantryItems(loadPantryItems());
          setShoppingItems(loadShoppingItems());
          setConsumptionLogs(loadConsumptionLogs());
          showToast(copy.dataRestoredToast);
        }}
      />

      {/* Global Image Zoom Preview Lightbox */}
      <ImagePreviewModal
        isOpen={!!previewImage}
        imageUrl={previewImage?.url || null}
        title={previewImage?.title}
        subtitle={previewImage?.subtitle}
        onClose={() => setPreviewImage(null)}
      />
    </div>
  );
}
