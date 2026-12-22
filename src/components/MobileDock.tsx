import type { TabId, Theme } from '../types';
import { Icon } from './Icons';
import { cn } from '../lib/cn';
import { isMenuItemHidden } from '../lib/theme';

interface MobileDockProps {
  activeTab: TabId;
  theme: Theme;
  onSelectTab: (tab: TabId) => void;
  onOpenCreate: () => void;
}

const ITEMS: { id: Exclude<TabId, 'home'>; label: string; icon: string }[] = [
  { id: 'shop', label: 'Shop', icon: 'bag' },
  { id: 'profile', label: 'Profile', icon: 'user' },
  { id: 'chat', label: 'Chat', icon: 'msg' },
  { id: 'settings', label: 'Settings', icon: 'gear' },
];

export function MobileDock({ activeTab, theme, onSelectTab, onOpenCreate }: MobileDockProps) {
  const isTabbed = activeTab !== 'home';
  // The dock keeps its own order until the visitor sets one for the menu.
  const ordered = theme.menuOrder
    ? theme.menuOrder.flatMap((id) => ITEMS.filter((item) => item.id === id))
    : ITEMS;
  const items = ordered.filter((item) => !isMenuItemHidden(theme, item.id));
  const middle = Math.floor(items.length / 2);

  const renderItem = (item: (typeof ITEMS)[number]) => {
    const isActive = activeTab === item.id;
    return (
      <button
        key={item.id}
        type="button"
        className={cn('dk', isActive && 'on')}
        aria-current={isActive ? 'page' : undefined}
        onClick={() => onSelectTab(isActive ? 'home' : item.id)}
      >
        <Icon name={item.icon} />
        <span>{item.label}</span>
      </button>
    );
  };

  return (
    <>
      <div className="dock-fade" aria-hidden="true" />
      <nav
        className={cn('dock', isTabbed && 'tabbed')}
        aria-label="Main navigation"
        data-slot="mobile-dock"
      >
        <div className="dock-group">{items.slice(0, middle).map(renderItem)}</div>

        <div className="fab-slot">
          <button
            type="button"
            className="fab"
            aria-label="New chat"
            onClick={onOpenCreate}
          >
            <Icon name="plus" />
          </button>
        </div>

        <div className="dock-group">{items.slice(middle).map(renderItem)}</div>
      </nav>
    </>
  );
}
