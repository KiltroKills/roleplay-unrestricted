import type { TabId } from '../types';
import { Icon } from './Icons';
import { cn } from '../lib/cn';

interface MobileDockProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onOpenCreate: () => void;
}

const ITEMS: { id: Exclude<TabId, 'home'>; label: string; icon: string }[] = [
  { id: 'shop', label: 'Shop', icon: 'bag' },
  { id: 'profile', label: 'Profile', icon: 'user' },
  { id: 'chat', label: 'Chat', icon: 'msg' },
  { id: 'settings', label: 'Settings', icon: 'gear' },
];

export function MobileDock({ activeTab, onSelectTab, onOpenCreate }: MobileDockProps) {
  const isTabbed = activeTab !== 'home';
  const left = ITEMS.slice(0, 2);
  const right = ITEMS.slice(2);

  return (
    <>
      <div className="dock-fade" aria-hidden="true" />
      <nav
        className={cn('dock', isTabbed && 'tabbed')}
        aria-label="Main navigation"
        data-slot="mobile-dock"
      >
        {left.map((item) => {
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
        })}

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

        {right.map((item) => {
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
        })}
      </nav>
    </>
  );
}
