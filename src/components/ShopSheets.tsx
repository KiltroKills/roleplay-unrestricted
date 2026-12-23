import { useEffect, useState } from 'react';
import type { GemPack } from '../types';
import { GemIcon, Icon } from './Icons';
import { GEM_PACKS } from '../data/seed';
import { cn } from '../lib/cn';
import { useLater } from '../lib/later';

interface ShopSheetsProps {
  shopOpen: boolean;
  selectedPack: GemPack | null;
  currentGems: number;
  onCloseShop: () => void;
  onSelectPack: (pack: GemPack) => void;
  onClosePay: () => void;
  onCompletePurchase: (pack: GemPack) => void;
}

export function ShopSheets({
  shopOpen,
  selectedPack,
  currentGems,
  onCloseShop,
  onSelectPack,
  onClosePay,
  onCompletePurchase,
}: ShopSheetsProps) {
  const [payState, setPayState] = useState<'idle' | 'loading' | 'done'>('idle');
  const later = useLater(!!selectedPack);

  useEffect(() => {
    if (selectedPack) {
      setPayState('idle');
    }
  }, [selectedPack]);

  const handlePay = () => {
    if (!selectedPack || payState !== 'idle') return;
    setPayState('loading');
    later(() => {
      setPayState('done');
      later(() => {
        onCompletePurchase(selectedPack);
      }, 600);
    }, 850);
  };

  return (
    <>
      {/* Get Gems Sheet */}
      <div
        className={cn('scrim', shopOpen && 'on')}
        style={{ zIndex: 40 }}
        aria-hidden="true"
        onClick={onCloseShop}
      />
      <section
        className={cn('sheet', shopOpen && 'open')}
        style={{ zIndex: 41 }}
        role="dialog"
        aria-modal="true"
        aria-label="Get gems"
        aria-hidden={!shopOpen}
        inert={!shopOpen}
        data-slot="shop-sheet"
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-pad">
          <div className="shop-head">
            <GemIcon />
            <div>
              <h2>Get gems</h2>
              <p>Use gems for new chats, photos, videos and styles.</p>
            </div>
          </div>

          <div className="group">
            {GEM_PACKS.map((pack) => (
              <button
                key={pack.id}
                type="button"
                className={cn('pack', pack.popular && 'best')}
                onClick={() => onSelectPack(pack)}
              >
                <GemIcon />
                <div className="pk">
                  <b>
                    {pack.label}
                    {pack.popular && <span className="tag">Popular</span>}
                  </b>
                  <span>{pack.subtitle}</span>
                </div>
                <span className="price">{pack.price}</span>
              </button>
            ))}
          </div>

          <p className="fine">Gems never expire.</p>
        </div>
      </section>

      {/* Confirm Purchase Sheet */}
      <div
        className={cn('scrim', !!selectedPack && 'on')}
        style={{ zIndex: 43 }}
        aria-hidden="true"
        onClick={payState === 'idle' ? onClosePay : undefined}
      />
      <section
        className={cn('sheet', !!selectedPack && 'open')}
        style={{ zIndex: 44 }}
        role="dialog"
        aria-modal="true"
        aria-label="Confirm purchase"
        aria-hidden={!selectedPack}
        inert={!selectedPack}
        data-slot="pay-sheet"
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-pad">
          <div className="pay-title">Confirm purchase</div>
          {selectedPack && (
            <>
              <div className="pay-item">
                <GemIcon />
                <div>
                  <b>{selectedPack.label}</b>
                  <span>anycharacter.ai</span>
                </div>
                <span className="amt">{selectedPack.price}</span>
              </div>

              <div className="pay-rows">
                <span>New balance</span>
                <span>{(currentGems + selectedPack.gems).toLocaleString()} gems</span>
              </div>

              <button
                type="button"
                className={cn('btn-primary', payState === 'loading' && 'loading')}
                disabled={payState !== 'idle'}
                onClick={handlePay}
              >
                {payState === 'loading' ? (
                  <span className="spin" aria-label="Processing payment" />
                ) : payState === 'done' ? (
                  <span className="ok">
                    <Icon name="check" />
                    Done
                  </span>
                ) : (
                  <span>Pay {selectedPack.price}</span>
                )}
              </button>
            </>
          )}
        </div>
      </section>
    </>
  );
}
