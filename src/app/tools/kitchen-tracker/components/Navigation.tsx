import React from 'react';
import { Package, ShoppingCart } from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import { ActiveTab } from '../types';

interface NavigationProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  shoppingCount: number;
  pantryCount: number;
  urgentCount: number;
  onOpenAddModal: () => void;
}

const NAV_TEXT = {
  en: {
    pantry: 'Pantry',
    shopping: 'Shopping list',
  },
  tr: {
    pantry: 'Kiler',
    shopping: 'Alışveriş listesi',
  },
  de: {
    pantry: 'Vorrat',
    shopping: 'Einkaufsliste',
  },
} as const;

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onTabChange,
  shoppingCount,
  pantryCount,
  urgentCount,
}) => {
  const { locale } = useLanguage();
  const copy = NAV_TEXT[locale];

  const navItems = [
    {
      id: 'pantry' as ActiveTab,
      label: copy.pantry,
      icon: Package,
      count: pantryCount,
      alert: urgentCount > 0,
    },
    {
      id: 'shopping' as ActiveTab,
      label: copy.shopping,
      icon: ShoppingCart,
      count: shoppingCount,
      alert: false,
    },
  ];

  return (
    <nav className="border-b border-line">
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              id={`nav-tab-${item.id}`}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`flex h-10 min-w-[116px] sm:min-w-[140px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap border-b-2 px-3 text-sm transition-colors ${
                isActive
                  ? 'border-fg font-medium text-fg'
                  : 'border-transparent text-muted hover:text-fg'
              }`}
            >
              <Icon className="size-3.5 shrink-0" />
              <span>{item.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
                  item.alert
                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                    : 'bg-line/70 text-muted'
                }`}
              >
                {item.count}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
