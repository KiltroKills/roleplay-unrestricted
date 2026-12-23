import type { AuthProvider, Character, ChatThread, HomePage, MediaItem } from '../types';
import { Icon } from './Icons';
import { LANGUAGES } from '../data/seed';
import { AUTH_PROVIDER_NAMES } from '../lib/format';
import { cn } from '../lib/cn';

interface AppDialogsProps {
  removeChat: ChatThread | null;
  restartChat: ChatThread | null;
  duplicateChat: ChatThread | null;
  /** What a chat is called. */
  nameOf: (chat: ChatThread) => string;
  removeCharacter: Character | null;
  /** How many chats they are in. */
  removeCharacterChats: number;
  removePage: HomePage | null;
  /** The page its characters go to. Missing when it is the last one. */
  removePageTo?: string;
  settingsModal: 'account' | 'language' | 'privacy' | 'help' | 'signout' | null;
  accountProvider: AuthProvider;
  currentLanguage: string;
  lightboxItem: MediaItem | null;
  onCloseRemoveChat: () => void;
  onConfirmRemoveChat: (chatId: string) => void;
  onCloseRestartChat: () => void;
  onConfirmRestartChat: (chatId: string) => void;
  onCloseDuplicateChat: () => void;
  onConfirmDuplicateChat: (chatId: string) => void;
  onCloseRemoveCharacter: () => void;
  onConfirmRemoveCharacter: (characterId: string) => void;
  onCloseRemovePage: () => void;
  onConfirmRemovePage: (pageId: string) => void;
  onCloseSettingsModal: () => void;
  onSelectLanguage: (lang: string) => void;
  onResetDemoData: () => void;
  onSignOut: () => void;
  onCloseLightbox: () => void;
}

/** The questions, settings and pictures that open on top of everything else. */
export function AppDialogs({
  removeChat,
  restartChat,
  duplicateChat,
  nameOf,
  removeCharacter,
  removeCharacterChats,
  removePage,
  removePageTo,
  settingsModal,
  accountProvider,
  currentLanguage,
  lightboxItem,
  onCloseRemoveChat,
  onConfirmRemoveChat,
  onCloseRestartChat,
  onConfirmRestartChat,
  onCloseDuplicateChat,
  onConfirmDuplicateChat,
  onCloseRemoveCharacter,
  onConfirmRemoveCharacter,
  onCloseRemovePage,
  onConfirmRemovePage,
  onCloseSettingsModal,
  onSelectLanguage,
  onResetDemoData,
  onSignOut,
  onCloseLightbox,
}: AppDialogsProps) {
  return (
    <>
      {/* Remove Chat Confirmation Alert */}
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
          {removeChat ? `Remove ${nameOf(removeChat)}?` : 'Remove chat?'}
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

      {/* Remove Character Confirmation Alert */}
      <div
        className={cn('scrim', !!removeCharacter && 'on')}
        style={{ zIndex: 50 }}
        aria-hidden="true"
        onClick={onCloseRemoveCharacter}
      />
      <div
        className={cn('alert-dialog', !!removeCharacter && 'on')}
        style={{ zIndex: 51 }}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="rm-character-alert-title"
        aria-describedby="rm-character-alert-text"
        aria-hidden={!removeCharacter}
        inert={!removeCharacter}
        data-slot="remove-character-alert"
      >
        <h3 id="rm-character-alert-title">
          {removeCharacter ? `Remove ${removeCharacter.name}?` : 'Remove character?'}
        </h3>
        <p id="rm-character-alert-text">
          {removeCharacterChats > 0 &&
            `${removeCharacterChats === 1 ? 'Your chat with them stays' : `Your ${removeCharacterChats} chats with them stay`}, and can be removed on Home. `}
          This can&apos;t be undone.
        </p>
        <div className="al-btns">
          <button type="button" onClick={onCloseRemoveCharacter}>
            Cancel
          </button>
          <button
            type="button"
            className="red"
            onClick={() => removeCharacter && onConfirmRemoveCharacter(removeCharacter.id)}
          >
            Remove
          </button>
        </div>
      </div>

      {/* Remove Page Confirmation Alert */}
      <div
        className={cn('scrim', !!removePage && 'on')}
        style={{ zIndex: 50 }}
        aria-hidden="true"
        onClick={onCloseRemovePage}
      />
      <div
        className={cn('alert-dialog', !!removePage && 'on')}
        style={{ zIndex: 51 }}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="rm-page-alert-title"
        aria-describedby="rm-page-alert-text"
        aria-hidden={!removePage}
        inert={!removePage}
        data-slot="remove-page-alert"
      >
        <h3 id="rm-page-alert-title">{removePage ? `Remove ${removePage.name}?` : 'Remove page?'}</h3>
        <p id="rm-page-alert-text">
          {removePageTo
            ? `Its characters move to ${removePageTo}. The page and its background are removed.`
            : 'It is your last page, so Home will be blank. Your chats stay in the chat list, and go on the next page you make.'}
        </p>
        <div className="al-btns">
          <button type="button" onClick={onCloseRemovePage}>
            Cancel
          </button>
          <button
            type="button"
            className="red"
            onClick={() => removePage && onConfirmRemovePage(removePage.id)}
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
          {restartChat ? `Restart ${nameOf(restartChat)}?` : 'Restart chat?'}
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
          {duplicateChat ? `Duplicate ${nameOf(duplicateChat)}?` : 'Duplicate chat?'}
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
          <p>Your chats, photos and videos stay on this device.</p>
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
