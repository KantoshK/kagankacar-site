export type StorageLocation = 'fridge' | 'freezer' | 'pantry' | 'other';

export type ProductCategory = string;

export type ExpiryUrgency = 'expired' | 'urgent' | 'warning' | 'fresh';

export interface PantryItem {
  id: string;
  name: string;
  brand?: string;
  category: ProductCategory;
  storageLocation: StorageLocation;
  quantity: number;
  unit: string; // adet, kg, g, lt, ml, paket, kutu, demet, koli
  purchaseDate: string; // YYYY-MM-DD
  expiryDate: string; // YYYY-MM-DD
  openedDate?: string; // YYYY-MM-DD
  openedShelfLifeDays?: number; // Gün
  barcode?: string;
  imageUrl?: string;
  emoji?: string;
  price?: number; // TL
  minQuantity?: number; // Kritik stok eşiği
  autoRestock?: boolean; // 0 olunca alışveriş listesine otomatik ekle
  notes?: string;
  status: 'active' | 'consumed' | 'discarded';
  createdAt: number;
  updatedAt: number;
}

export interface ShoppingItem {
  id: string;
  name: string;
  category: ProductCategory;
  quantity: number;
  unit: string;
  isChecked: boolean;
  priority: 'normal' | 'urgent';
  estimatedPrice?: number;
  notes?: string;
  sourcePantryItemId?: string; // Hangi kiler ürününden otomatik üretildi
  createdAt: number;
}

export interface ConsumptionLog {
  id: string;
  itemId: string;
  itemName: string;
  category: ProductCategory;
  action: 'consumed' | 'discarded';
  quantity: number;
  unit: string;
  date: string; // YYYY-MM-DD
  estimatedValue?: number;
}

export interface StaplePreset {
  name: string;
  category: ProductCategory;
  defaultLocation: StorageLocation;
  defaultUnit: string;
  defaultShelfLifeDays: number;
  emoji: string;
  barcode?: string;
  typicalMinQuantity?: number;
}

export interface AiRecipe {
  title: string;
  description: string;
  prepTimeMinutes: number;
  difficulty: 'Kolay' | 'Orta' | 'İleri';
  servings: number;
  expiringIngredientsUsed: string[];
  pantryIngredientsNeeded: string[];
  instructions: string[];
  tips?: string;
}

export type ActiveTab = 'pantry' | 'shopping';
