import { useEffect, useState } from 'react';
import type { AuthProvider, ChatThread, HomeTile, MediaItem } from '../types';
import { Icon } from './Icons';
import { getImageDims } from '../data/assets';
import { LANGUAGES } from '../data/seed';
import { AUTH_PROVIDER_NAMES } from '../lib/format';
import { cn } from '../lib/cn';

interface TileMenuModalProps {
  tile: HomeTile | null;
  confirmDelete: boolean;
  removeChat: ChatThread | null;
  restartChat: ChatThread | null;
  duplicateChat: ChatThread | null;
  renameChat: ChatThread | null;
  renameOpen: boolean;
  settingsModal: 'account' | 'language' | 'privacy' | 'help' | 'signout' | null;
  accountProvider: AuthProvider;
  currentLanguage: string;
  lightboxItem: MediaItem | null;
  onCloseMenu: () => void;
  onOpenRename: () => void;
  onCloseRename: () => void;
  onConfirmRename: (tileId: string, nextLabel: string) => void;
  onConfirmRenameChat: (chatId: string, nextTitle: string) => void;
  onOpenDeleteConfirm: () => void;
  onCloseDeleteConfirm: () => void;
  onConfirmDelete: (tileId: string) => void;
  onCloseRemoveChat: () => void;
  onConfirmRemoveChat: (chatId: string) => void;
  onCloseRestartChat: () => void;
  onConfirmRestartChat: (chatId: string) => void;
  onCloseDuplicateChat: () => void;
  onConfirmDuplicateChat: (chatId: string) => void;
  onDuplicateTile: (tileId: string) => void;
  onCloseSettingsModal: () => void;
  onSelectLanguage: (lang: string) => void;
  onResetDemoData: () => void;
  onSignOut: () => void;
  onCloseLightbox: () => void;
}

export function TileMenuModal({
  tile,
  confirmDelete,
  removeChat,
  restartChat,
  duplicateChat,
  renameChat,
  renameOpen,
  settingsModal,
  accountProvider,
  currentLanguage,
  lightboxItem,
  onCloseMenu,
  onOpenRename,
  onCloseRename,
  onConfirmRename,
  onConfirmRenameChat,
  onOpenDeleteConfirm,
  onCloseDeleteConfirm,
  onConfirmDelete,
  onCloseRemoveChat,
  onConfirmRemoveChat,
  onCloseRestartChat,
  onConfirmRestartChat,
  onCloseDuplicateChat,
  onConfirmDuplicateChat,
  onDuplicateTile,
  onCloseSettingsModal,
  onSelectLanguage,
  onResetDemoData,
  onSignOut,
  onCloseLightbox,
}: TileMenuModalProps) {
  const [renameValue, setRenameValue] = useState('');

  const isRenameVisible = renameOpen && (!!tile || !!renameChat);

  useEffect(() => {
    if (renameOpen) {
      const current = tile?.label ?? renameChat?.title ?? '';
      setRenameValue(current.replace(/^"|"$/g, ''));
    }
  }, [renameOpen, tile, renameChat]);

  const submitRename = () => {
    const trimmed = renameValue.trim();
    if (!trimmed) return;
    if (tile) {
      onConfirmRename(tile.id, trimmed);
    } else if (renameChat) {
      onConfirmRenameChat(renameChat.id, trimmed);
    }
  };

  const thumbSrc = tile?.photos[0] || '';
  const thumbDims = getImageDims(thumbSrc);

  return (
    <>
      {/* Home Tile Chat Options Sheet */}
      <div
        className={cn('scrim', !!tile && 'on')}
        style={{ zIndex: 46 }}
        aria-hidden="true"
        onClick={onCloseMenu}
      />
      <section
        className={cn('sheet', !!tile && 'open')}
        style={{ zIndex: 47 }}
        role="dialog"
        aria-modal="true"
        aria-label="Chat options"
        aria-hidden={!tile}
        inert={!tile}
        data-slot="tile-menu-sheet"
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-pad">
          {tile && (
            <>
              <div className="tm-head">
                <img
                  src={thumbSrc}
                  alt=""
                  width={thumbDims.width}
                  height={thumbDims.height}
                />
                <b>{tile.label}</b>
              </div>

              <div className="tm-list">
                <button type="button" className="tm-row" onClick={onOpenRename}>
                  <Icon name="pencil" />
                  Rename Chat
                </button>
                <button
                  type="button"
                  className="tm-row red"
                  onClick={onOpenDeleteConfirm}
                >
                  <Icon name="trash" />
                  Delete Chat
                </button>
                <button
                  type="button"
                  className="tm-row"
                  onClick={() => onDuplicateTile(tile.id)}
                >
                  <Icon name="copy" />
                  Duplicate Chat
                </button>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Apple-Style Delete Chat Alert */}
      <div
        className={cn('scrim', confirmDelete && 'on')}
        style={{ zIndex: 50 }}
        aria-hidden="true"
        onClick={onCloseDeleteConfirm}
      />
      <div
        className={cn('alert-dialog', confirmDelete && 'on')}
        style={{ zIndex: 51 }}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="del-alert-title"
        aria-hidden={!confirmDelete}
        inert={!confirmDelete}
        data-slot="delete-alert"
      >
        <h3 id="del-alert-title">{tile ? `Delete ${tile.label}?` : 'Delete chat?'}</h3>
        <p>This chat and its messages will be deleted. This can't be undone.</p>
        <div className="al-btns">
          <button type="button" onClick={onCloseDeleteConfirm}>
            Cancel
          </button>
          <button
            type="button"
            className="red"
            onClick={() => tile && onConfirmDelete(tile.id)}
          >
            Delete
          </button>
        </div>
      </div>

      {/* Remove Chat Confirmation Alert (from Chat header) */}
      <div
        className={cn('scrim', !!removeChat && 'on')}
        style={{ zIndex: 50 }}
        aria-hidden="true"
        onClick={onCloseRemoveChat}
      />
      <div
        className={cn('alert-dialog', !!removeChat && 'on')}
        style={{ zIndex: 51 }}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="rm-chat-alert-title"
        aria-hidden={!removeChat}
        inert={!removeChat}
        data-slot="remove-chat-alert"
      >
        <h3 id="rm-chat-alert-title">
          {removeChat ? `Remove ${removeChat.title}?` : 'Remove chat?'}
        </h3>
        <p>This chat and its messages will be removed. This can&apos;t be undone.</p>
        <div className="al-btns">
          <button type="button" onClick={onCloseRemoveChat}>
            Cancel
          </button>
          <button
            type="button"
            className="red"
            onClick={() => removeChat && onConfirmRemoveChat(removeChat.id)}
          >
            Remove
          </button>
        </div>
      </div>

      {/* Restart Chat Confirmation Alert */}
      <div
        className={cn('scrim', !!restartChat && 'on')}
        style={{ zIndex: 50 }}
        aria-hidden="true"
        onClick={onCloseRestartChat}
      />
      <div
        className={cn('alert-dialog', !!restartChat && 'on')}
        style={{ zIndex: 51 }}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="rs-chat-alert-title"
        aria-hidden={!restartChat}
        inert={!restartChat}
        data-slot="restart-chat-alert"
      >
        <h3 id="rs-chat-alert-title">
          {restartChat ? `Restart ${restartChat.title}?` : 'Restart chat?'}
        </h3>
        <p>This will clear the conversation and start over from the opening message.</p>
        <div className="al-btns">
          <button type="button" onClick={onCloseRestartChat}>
            Cancel
          </button>
          <button
            type="button"
            className="strong"
            onClick={() => restartChat && onConfirmRestartChat(restartChat.id)}
          >
            Restart
          </button>
        </div>
      </div>

      {/* Duplicate Chat Confirmation Alert */}
      <div
        className={cn('scrim', !!duplicateChat && 'on')}
        style={{ zIndex: 50 }}
        aria-hidden="true"
        onClick={onCloseDuplicateChat}
      />
      <div
        className={cn('alert-dialog', !!duplicateChat && 'on')}
        style={{ zIndex: 51 }}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="dup-chat-alert-title"
        aria-hidden={!duplicateChat}
        inert={!duplicateChat}
        data-slot="duplicate-chat-alert"
      >
        <h3 id="dup-chat-alert-title">
          {duplicateChat ? `Duplicate ${duplicateChat.title}?` : 'Duplicate chat?'}
        </h3>
        <p>A copy of this chat and its messages will be created.</p>
        <div className="al-btns">
          <button type="button" onClick={onCloseDuplicateChat}>
            Cancel
          </button>
          <button
            type="button"
            className="strong"
            onClick={() => duplicateChat && onConfirmDuplicateChat(duplicateChat.id)}
          >
            Duplicate
          </button>
        </div>
      </div>

      {/* Rename Chat Dialog */}
      <div
        className={cn('scrim', isRenameVisible && 'on')}
        style={{ zIndex: 50 }}
        aria-hidden="true"
        onClick={onCloseRename}
      />
      <div
        className={cn('alert-dialog', isRenameVisible && 'on')}
        style={{ zIndex: 51 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="rename-alert-title"
        aria-hidden={!isRenameVisible}
        inert={!isRenameVisible}
        data-slot="rename-dialog"
      >
        <h3 id="rename-alert-title">Rename Chat</h3>
        <div className="alert-input-wrap">
          <label htmlFor="rename-chat-input" className="sr-only">
            Chat name
          </label>
          <input
            id="rename-chat-input"
            type="text"
            className="field-input name-field"
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                submitRename();
              }
            }}
          />
        </div>
        <div className="al-btns">
          <button type="button" onClick={onCloseRename}>
            Cancel
          </button>
          <button
            type="button"
            className="strong"
            disabled={renameValue.trim().length === 0}
            onClick={submitRename}
          >
            Save
          </button>
        </div>
      </div>

      {/* Settings Modals */}
      <div
        className={cn('scrim', !!settingsModal && 'on')}
        style={{ zIndex: 50 }}
        aria-hidden="true"
        onClick={onCloseSettingsModal}
      />

      {settingsModal === 'language' && (
        <section
          className="sheet open"
          style={{ zIndex: 51 }}
          role="dialog"
          aria-modal="true"
          aria-label="Language"
        >
          <div className="grabber" aria-hidden="true" />
          <div className="sheet-pad">
            <div className="sheet-nav">
              <button type="button" className="nav-btn" onClick={onCloseSettingsModal}>
                Done
              </button>
              <h2>Language</h2>
              <span />
            </div>
            <div className="set-group">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  className="set-row"
                  aria-pressed={currentLanguage === lang}
                  onClick={() => {
                    onSelectLanguage(lang);
                    onCloseSettingsModal();
                  }}
                >
                  <span>{lang}</span>
                  {currentLanguage === lang && (
                    <span className="v">
                      <Icon name="check" />
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {settingsModal === 'account' && (
        <div
          className="alert-dialog on"
          style={{ zIndex: 51 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="acc-title"
        >
          <h3 id="acc-title">Account</h3>
          <p>Signed in with {AUTH_PROVIDER_NAMES[accountProvider]}.</p>
          <div className="al-btns">
            <button type="button" onClick={onResetDemoData}>
              Reset demo
            </button>
            <button type="button" className="strong" onClick={onCloseSettingsModal}>
              Done
            </button>
          </div>
        </div>
      )}

      {settingsModal === 'privacy' && (
        <div
          className="alert-dialog on"
          style={{ zIndex: 51 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="priv-title"
        >
          <h3 id="priv-title">Privacy</h3>
          <p>Your chats and uploaded photos stay on this device.</p>
          <div className="al-btns single">
            <button type="button" className="strong" onClick={onCloseSettingsModal}>
              Done
            </button>
          </div>
        </div>
      )}

      {settingsModal === 'help' && (
        <div
          className="alert-dialog on"
          style={{ zIndex: 51 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="help-title"
        >
          <h3 id="help-title">Help and support</h3>
          <p>Need help with chats, characters or gems? Reach out anytime at support@anycharacter.ai.</p>
          <div className="al-btns single">
            <button type="button" className="strong" onClick={onCloseSettingsModal}>
              Done
            </button>
          </div>
        </div>
      )}

      {settingsModal === 'signout' && (
        <div
          className="alert-dialog on"
          style={{ zIndex: 51 }}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="signout-title"
        >
          <h3 id="signout-title">Sign out?</h3>
          <p>Your chats and characters stay on this device.</p>
          <div className="al-btns">
            <button type="button" onClick={onCloseSettingsModal}>
              Cancel
            </button>
            <button type="button" className="red" onClick={onSignOut}>
              Sign out
            </button>
          </div>
        </div>
      )}

      {/* Full-Screen Media Lightbox */}
      {lightboxItem && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.alt}
          onClick={onCloseLightbox}
        >
          <button
            type="button"
            className="lightbox-close"
            aria-label="Close viewer"
            onClick={onCloseLightbox}
          >
            <Icon name="x" />
          </button>
          {lightboxItem.kind === 'video' ? (
            <video
              src={lightboxItem.src}
              poster={lightboxItem.thumb}
              controls
              autoPlay
              playsInline
              className="lightbox-media"
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <img
              src={lightboxItem.src}
              alt={lightboxItem.alt}
              className="lightbox-media"
              onClick={(e) => e.stopPropagation()}
            />
          )}
        </div>
      )}
    </>
  );
}
