import { useLayoutEffect, useRef, type FormEvent, type KeyboardEvent } from 'react';
import { ArrowUp, Mic, Square } from 'lucide-react';
import { useDictation } from '../../hooks/useDictation';
import { IdeasMenu } from './IdeasMenu';

interface Props {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  /** Send a prompt picked from the + menu. */
  onPick: (prompt: string) => void;
  busy: boolean;
  autoFocus?: boolean;
  /** Carries the light once the chat is the focus of the scene. */
  lit?: boolean;
}

const MAX_HEIGHT = 200;

/**
 * + for prompt ideas on the left, the message in the middle, and one action on
 * the right that follows what you're doing: the mic when the field is empty,
 * send once there's text, stop while Leafy replies.
 */
export function ChatComposer({ value, onChange, onSend, onStop, onPick, busy, autoFocus, lit }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const canSend = value.trim().length > 0 && !busy;

  // Dictated words appear live after whatever was already typed.
  const before = useRef('');
  const dictation = useDictation((heard) => onChange(before.current + heard.trimStart()));

  // Grow with the text, up to a limit, then scroll inside.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT)}px`;
  }, [value]);

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!canSend) return;
    dictation.stop();
    onSend();
  };

  const startDictation = () => {
    before.current = value.trim() ? `${value.trimEnd()} ` : '';
    dictation.start();
    ref.current?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    } else if (e.key === 'Escape') {
      if (dictation.listening) dictation.stop();
      else if (busy) onStop();
    }
  };

  let action;
  if (busy) {
    action = (
      <button type="button" onClick={onStop} className="press send-button composer-action" aria-label="Stop responding">
        <Square className="size-3.5 fill-current" aria-hidden="true" />
      </button>
    );
  } else if (dictation.listening) {
    action = (
      <button
        type="button"
        onClick={dictation.stop}
        className="press composer-action mic-live"
        aria-label="Stop dictation"
        aria-pressed="true"
      >
        <Mic className="size-[18px]" aria-hidden="true" />
      </button>
    );
  } else if (canSend || !dictation.supported) {
    action = (
      <button type="submit" disabled={!canSend} className="press send-button composer-action" aria-label="Send message">
        <ArrowUp className="size-5" strokeWidth={2.25} aria-hidden="true" />
      </button>
    );
  } else {
    action = (
      <button type="button" onClick={startDictation} className="press icon-button composer-action" aria-label="Dictate a message">
        <Mic className="size-[18px]" aria-hidden="true" />
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="mx-auto w-full max-w-[768px]">
      <div
        className="glass composer flex items-end gap-1 rounded-[10px] p-2"
        data-lit={lit || undefined}
      >
        <IdeasMenu onPick={onPick} disabled={busy} />
        <label htmlFor="prompt" className="sr-only">
          Message Leafy
        </label>
        <textarea
          id="prompt"
          ref={ref}
          rows={1}
          value={value}
          autoFocus={autoFocus}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={dictation.listening ? 'Listening…' : 'Ask me anything...'}
          aria-describedby="composer-hint"
          className="max-h-[200px] min-h-[40px] flex-1 resize-none bg-transparent px-1 py-2 text-[16px] leading-6 text-ivory-100 outline-none placeholder:text-ivory-300/70"
        />
        {action}
      </div>
      <p id="composer-hint" className="sr-only">
        Press Enter to send. Shift and Enter adds a new line. Escape stops a reply.
      </p>
      {dictation.error && (
        <p role="status" className="px-2 pt-2 text-center text-[12px] text-danger-300">
          {dictation.error}
        </p>
      )}
    </form>
  );
}
