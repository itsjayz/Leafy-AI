import { useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowDown, RotateCcw, TriangleAlert } from 'lucide-react';
import type { ChatError, ChatMessage } from '../../types/chat';
import { Message } from './Message';
import { CloverLoader } from './CloverLoader';

interface Props {
  messages: ChatMessage[];
  error: ChatError | null;
  onRetry: () => void;
  /** Leafy is working on a reply that hasn't started arriving yet. */
  thinking: boolean;
}

/** How close to the bottom still counts as "following along". */
const PIN_THRESHOLD = 96;

export function Conversation({ messages, error, onRetry, thinking }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const pinnedRef = useRef(true);
  const [pinned, setPinned] = useState(true);
  const lastUserId = useRef<string | null>(null);

  const onScroll = () => {
    const el = scrollRef.current!;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < PIN_THRESHOLD;
    pinnedRef.current = atBottom;
    setPinned(atBottom);
  };

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const latestUser = [...messages].reverse().find((m) => m.role === 'user');
    const userJustSent = latestUser && latestUser.id !== lastUserId.current;
    lastUserId.current = latestUser?.id ?? null;
    // Follow the stream only if the reader hasn't scrolled up to read history.
    if (userJustSent || pinnedRef.current) {
      el.scrollTop = el.scrollHeight;
      pinnedRef.current = true;
      setPinned(true);
    }
  }, [messages, error, thinking]);

  const jumpToLatest = () => {
    const el = scrollRef.current!;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={scrollRef}
        onScroll={onScroll}
        className="scroll-fade h-full overflow-y-auto overscroll-contain px-4 sm:px-6"
        role="region"
        aria-label="Conversation"
        tabIndex={0}
      >
        <ol className="mx-auto flex w-full max-w-[768px] flex-col gap-6 pb-8 pt-6">
          {messages.map((m) => (
            <Message key={m.id} message={m} />
          ))}
          {/* Where the answer will appear: clovers grow and twirl until it arrives. */}
          <AnimatePresence mode="popLayout">
            {thinking && (
              <motion.li
                key="thinking"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 0.85, filter: 'blur(4px)', transition: { duration: 0.3 } }}
                style={{ transformOrigin: '28px 100%' }}
                className="flex items-end gap-3"
              >
                <CloverLoader />
                <p className="shimmer-text pb-1 text-[14px] font-medium tracking-[0.01em]">Gathering a little magic…</p>
              </motion.li>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {error && (
              <motion.li
                key="error"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ type: 'spring', bounce: 0, duration: 0.4 }}
                className="error-card flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3"
                role="alert"
              >
                <TriangleAlert className="size-5 shrink-0 text-danger-300" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-medium text-ivory-100">{error.message}</p>
                  <p className="text-[13px] text-ivory-300">Your message is safe. Try again when you're ready.</p>
                </div>
                <button type="button" onClick={onRetry} className="press chip-button inline-flex items-center gap-2 rounded-full px-4 py-2 text-[14px] font-medium">
                  <RotateCcw className="size-4" aria-hidden="true" />
                  Retry
                </button>
              </motion.li>
            )}
          </AnimatePresence>
        </ol>
      </div>

      <AnimatePresence>
        {!pinned && (
          <motion.button
            type="button"
            onClick={jumpToLatest}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.3 }}
            className="press glass absolute bottom-3 left-1/2 -ml-5 grid size-10 place-items-center rounded-full text-ivory-100"
            aria-label="Jump to latest message"
          >
            <ArrowDown className="size-4" aria-hidden="true" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
