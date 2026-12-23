import { useEffect, useId, useRef, useState } from 'react';
import { CHARACTER_LIMITS } from '../data/seed';

interface MessageEditorProps {
  text: string;
  /** What stands above the text in the same bubble, for the first message of a chat. */
  scene?: string;
  onCancel: () => void;
  onSave: (text: string, scene?: string) => void;
}

/** Takes the place of a message's bubble while its text is changed. */
export function MessageEditor({ text: from, scene: sceneFrom, onCancel, onSave }: MessageEditorProps) {
  const [text, setText] = useState(from);
  const [scene, setScene] = useState(sceneFrom);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const canSave = text.trim().length > 0;

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    box.focus({ preventScroll: true });
    box.setSelectionRange(box.value.length, box.value.length);
    box.closest('.m')?.scrollIntoView({ block: 'nearest' });
  }, []);

  const save = () => canSave && onSave(text, scene);

  return (
    <form
      className="bubble m-edit"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onCancel();
        } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          save();
        }
      }}
    >
      {scene !== undefined && (
        <>
          <label htmlFor={`${id}-scene`}>Scene</label>
          <textarea id={`${id}-scene`} rows={3} value={scene} onChange={(e) => setScene(e.target.value)} />
        </>
      )}
      <label htmlFor={`${id}-text`} className={scene === undefined ? 'sr-only' : undefined}>
        Message
      </label>
      <textarea
        id={`${id}-text`}
        ref={boxRef}
        rows={3}
        maxLength={CHARACTER_LIMITS.greeting}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="m-edit-foot">
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="strong" disabled={!canSave}>
          Save
        </button>
      </div>
    </form>
  );
}
