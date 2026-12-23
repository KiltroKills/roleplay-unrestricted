import { useId, useRef } from 'react';
import type { AuthProvider, Character, ChatThread, HomePage, MediaItem, Persona } from '../types';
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
  removePersona: Persona | null;
  /** How many chats the visitor plays as them in. */
  removePersonaChats: number;
  /** What is asked about a message, and how many come after it. */
  messageAsk: 'remove' | 'rewind' | null;
  rewindCount: number;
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
  onCloseRemovePersona: () => void;
  onConfirmRemovePersona: (personaId: string) => void;
  onCloseMessageAsk: () => void;
  onConfirmMessageAsk: () => void;
  onCloseRemovePage: () => void;
  onConfirmRemovePage: (pageId: string) => void;
  onCloseSettingsModal: () => void;
  onSelectLanguage: (lang: string) => void;
  onResetDemoData: () => void;
  onSignOut: () => void;
  onCloseLightbox: () => void;
}

interface AlertProps {
  open: boolean;
  title: string;
  text: string;
  /** What the button that goes through with it says. */
  confirm: string;
  slot: string;
  onClose: () => void;
  onConfirm: () => void;
}

/** Asks before something is gone for good. */
function Alert({ open, title, text, confirm, slot, onClose, onConfirm }: AlertProps) {
  const id = useId();
  // It keeps its words while it fades out, when what it was about is gone already.
  const shown = useRef({ title, text });
  if (open) shown.current = { title, text };
  return (
    <>
      <div className={cn('scrim', open && 'on')} style={{ zIndex: 50 }} aria-hidden="true" onClick={onClose} />
      <div
        className={cn('alert-dialog', open && 'on')}
        style={{ zIndex: 51 }}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-text`}
        aria-hidden={!open}
        inert={!open}
        data-slot={slot}
      >
        <h3 id={`${id}-title`}>{shown.current.title}</h3>
        <p id={`${id}-text`}>{shown.current.text}</p>
        <div className="al-btns">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="red" onClick={onConfirm}>
            {confirm}
          </button>
        </div>
      </div>
    </>
  );
}

/** The questions, settings and pictures that open on top of everything else. */
export function AppDialogs({
  removeChat,
  restartChat,
  duplicateChat,
  nameOf,
  removeCharacter,
  removeCharacterChats,
  removePersona,
  removePersonaChats,
  messageAsk,
  rewindCount,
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
  onCloseRemovePersona,
  onConfirmRemovePersona,
  onCloseMessageAsk,
  onConfirmMessageAsk,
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

      <Alert
        open={!!removePersona}
        title={`Remove ${removePersona?.name}?`}
        text={`${
          removePersonaChats > 0
            ? `You no longer play as them in ${removePersonaChats === 1 ? 'your chat' : `${removePersonaChats} chats`}. `
            : ''
        }This can't be undone.`}
        confirm="Remove"
        slot="remove-persona-alert"
        onClose={onCloseRemovePersona}
        onConfirm={() => removePersona && onConfirmRemovePersona(removePersona.id)}
      />

      <Alert
        open={messageAsk === 'remove'}
        title="Remove this message?"
        text="What was remembered from it goes too. This can't be undone."
        confirm="Remove"
        slot="remove-message-alert"
        onClose={onCloseMessageAsk}
        onConfirm={onConfirmMessageAsk}
      />

      <Alert
        open={messageAsk === 'rewind'}
        title="Rewind to here?"
        text={`${
          rewindCount === 1 ? 'The message after this one is' : `The ${rewindCount} messages after this one are`
        } removed. This can't be undone.`}
        confirm="Rewind"
        slot="rewind-alert"
        onClose={onCloseMessageAsk}
        onConfirm={onConfirmMessageAsk}
      />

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

      {/* Reset Chat Confirmation Alert */}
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
          {restartChat ? `Reset ${nameOf(restartChat)}?` : 'Reset chat?'}
        </h3>
        <p>
          Its messages and what was remembered from them are cleared, and it starts over from the opening message. This
          can&apos;t be undone.
        </p>
        <div className="al-btns">
          <button type="button" onClick={onCloseRestartChat}>
            Cancel
          </button>
          <button
            type="button"
            className="strong"
            onClick={() => restartChat && onConfirmRestartChat(restartChat.id)}
          >
            Reset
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
