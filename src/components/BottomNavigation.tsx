import React from 'react';
import { ActiveTab } from '../types/game';

interface BottomNavigationProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  badges?: Partial<Record<ActiveTab, boolean | number>>;
}

export const BottomNavigation: React.FC<BottomNavigationProps> = ({
  activeTab,
  onTabChange,
  badges = {},
}) => {
  const navItems: { tab: ActiveTab; label: string }[] = [
    { tab: 'adventure', label: '모험' },
    { tab: 'dungeon', label: '던전' },
    { tab: 'hero', label: '영웅' },
    { tab: 'equipment', label: '장비' },
    { tab: 'pet', label: '펫' },
    { tab: 'shop', label: '상점' },
  ];

  return (
    <nav className="game-floating-dock-nav">
      <div className="nav-dock-container">
        {navItems.map((item) => {
          const isActive = activeTab === item.tab;
          const hasBadge = Boolean(badges[item.tab]);

          return (
            <button
              key={item.tab}
              className={`nav-dock-item ${isActive ? 'nav-item-active' : 'nav-item-inactive'}`}
              onClick={() => onTabChange(item.tab)}
              aria-label={item.label}
              aria-pressed={isActive}
            >
              <div className="nav-icon-container">
                <span aria-hidden="true" className={`journal-icon icon-${item.tab}`} />
                {hasBadge && <div className="nav-ruby-dot" />}
              </div>
              <span className="nav-item-label">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
