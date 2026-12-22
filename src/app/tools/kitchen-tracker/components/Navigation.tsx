import React from 'react';
import { 
  Package, 
  ShoppingCart
} from 'lucide-react';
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
    pantry: 'Fridge & Pantry',
    shopping: 'Shopping List',
  },
  tr: {
    pantry: 'Dolabım & Kiler',
    shopping: 'Alışveriş Listesi',
  },
  de: {
    pantry: 'Kühlschrank & Vorrat',
    shopping: 'Einkaufsliste',
  },
} as const;

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onTabChange,
  shoppingCount,
  urgentCount,
}) => {
  const { locale } = useLanguage();
  const copy = NAV_TEXT[locale];

  const navItems = [
    {
      id: 'pantry' as ActiveTab,
      label: copy.pantry,
      icon: Package,
      badge: urgentCount > 0 ? urgentCount : undefined,
    },
    {
      id: 'shopping' as ActiveTab,
      label: copy.shopping,
      icon: ShoppingCart,
      badge: shoppingCount > 0 ? shoppingCount : undefined,
    },
  ];

  return (
    <nav className="bg-[var(--bg)] border-b border-[var(--border)] transition-colors py-2.5 px-4 sm:px-8">
      <div className="max-w-[1600px] mx-auto w-full flex items-center justify-between gap-4">
        <div className="flex-1 flex items-center justify-center">
          <div className="grid grid-cols-2 gap-2 w-full max-w-xl bg-black/5 dark:bg-white/5 p-1 rounded-2xl border border-[var(--border)]">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  id={`nav-tab-${item.id}`}
                  onClick={() => onTabChange(item.id)}
                  className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[var(--ink)] text-[var(--bg)] shadow-xs font-bold'
                      : 'bg-transparent text-[var(--ink-faint)] hover:text-[var(--ink)] hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[var(--accent)]' : 'text-current'}`} />
                  <span className="truncate">{item.label}</span>
                  {item.badge !== undefined && (
                    <span className={`text-[10px] font-mono-meta px-1.5 sm:px-2 py-0.5 rounded-full font-bold shrink-0 ${
                      isActive ? 'bg-[var(--bg)] text-[var(--ink)]' : 'bg-[var(--danger)] text-white'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
};
