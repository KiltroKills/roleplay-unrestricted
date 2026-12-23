import type { TabId, Theme } from '../types';
import { Icon } from './Icons';
import { cn } from '../lib/cn';
import { getOwnPageOrder, isMenuItemHidden } from '../lib/theme';

interface MobileDockProps {
  activeTab: TabId;
  theme: Theme;
  onSelectTab: (tab: TabId) => void;
  onOpenCreate: () => void;
  onOpenCustomize: () => void;
}

const ITEMS: { id: Exclude<TabId, 'home'>; label: string; icon: string }[] = [
  { id: 'shop', label: 'Shop', icon: 'bag' },
  { id: 'profile', label: 'Profile', icon: 'user' },
  { id: 'chat', label: 'Chat', icon: 'msg' },
  { id: 'settings', label: 'Settings', icon: 'gear' },
];

export function MobileDock({
  activeTab,
  theme,
  onSelectTab,
  onOpenCreate,
  onOpenCustomize,
}: MobileDockProps) {
  const isTabbed = activeTab !== 'home';
  // The dock keeps its own order until the visitor sets one for the menu.
  const ordered =
    getOwnPageOrder(theme)?.flatMap((id) => ITEMS.filter((item) => item.id === id)) ?? ITEMS;
  // The open page keeps its button even when hidden: tapping it is the way back to Home.
  const isShown = (id: TabId) => !isMenuItemHidden(theme, id) || activeTab === id;
  // Settings holds the way to Customize, which takes its place when it is hidden.
  const items = ordered.filter((item) => item.id === 'settings' || isShown(item.id));
  const middle = Math.floor(items.length / 2);

  const renderItem = (item: (typeof ITEMS)[number]) => {
    if (!isShown(item.id)) {
      return (
        <button
          key="customize"
          type="button"
          className="dk"
          aria-haspopup="dialog"
          onClick={onOpenCustomize}
        >
          <Icon name="sliders" />
          <span>Customize</span>
        </button>
      );
    }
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
            <Icon name="plus" part="fab" />
          </button>
        </div>

        <div className="dock-group">{items.slice(middle).map(renderItem)}</div>
      </nav>
    </>
  );
}
