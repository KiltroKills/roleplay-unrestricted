import { useEffect, useRef, useState, type FormEvent } from 'react';
import { cn } from '../lib/cn';

interface SignUpSheetProps {
  open: boolean;
  /** True when sign-up interrupted a new chat, which continues afterwards. */
  forChat: boolean;
  isDesktop: boolean;
  onClose: () => void;
  onSignUp: (email: string) => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function SignUpSheet({ open, forChat, isDesktop, onClose, onSignUp }: SignUpSheetProps) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const sheetRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Take focus on open and hand it back to the button that opened the sheet.
  // A phone gets the sheet itself, so the keyboard does not cover it unasked.
  useEffect(() => {
    if (!open) return;
    setError('');
    const opener = document.activeElement as HTMLElement | null;
    (isDesktop ? inputRef.current : sheetRef.current)?.focus({ preventScroll: true });
    return () => {
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const value = email.trim();
    if (!EMAIL_PATTERN.test(value)) {
      setError(value ? 'Enter a full email address, like name@example.com.' : 'Enter your email address.');
      inputRef.current?.focus();
      return;
    }
    onSignUp(value);
  };

  return (
    <>
      <div
        className={cn('scrim', open && 'on')}
        style={{ zIndex: 33 }}
        aria-hidden="true"
        onClick={onClose}
      />
      <section
        ref={sheetRef}
        className={cn('sheet', open && 'open')}
        style={{ zIndex: 34 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sign-up-title"
        aria-describedby="sign-up-lead"
        aria-hidden={!open}
        inert={!open}
        tabIndex={-1}
        data-slot="sign-up-sheet"
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-pad">
          <div className="sheet-nav">
            <button type="button" className="nav-btn" onClick={onClose}>
              Cancel
            </button>
            <h2 id="sign-up-title">Sign up</h2>
            <span />
          </div>

          <p id="sign-up-lead" className="su-lead">
            {forChat
              ? 'Sign up to create your chat. Your characters and scene are still here.'
              : 'Sign up to create chats with any character.'}
          </p>

          <form noValidate onSubmit={handleSubmit}>
            <label className="label" htmlFor="sign-up-email">
              Email
            </label>
            <input
              ref={inputRef}
              id="sign-up-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              className="field-input"
              placeholder="name@example.com"
              value={email}
              aria-invalid={!!error}
              aria-describedby={error ? 'sign-up-error' : undefined}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError('');
              }}
            />
            {error && (
              <p id="sign-up-error" className="su-error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="btn-primary su-submit">
              Sign up
            </button>
          </form>

          <p className="fine">By signing up you confirm you are 18 or older.</p>
        </div>
      </section>
    </>
  );
}
