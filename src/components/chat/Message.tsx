import { motion } from 'motion/react';
import type { ChatMessage } from '../../types/chat';
import { RichText } from './RichText';

const enter = { type: 'spring', bounce: 0, duration: 0.45 } as const;

export function Message({ message }: { message: ChatMessage }) {
  if (message.role === 'user') {
    return (
      <motion.li
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={enter}
        className="flex justify-end"
      >
        <h2 className="sr-only">You said:</h2>
        <div className="user-bubble max-w-[85%] whitespace-pre-wrap break-words rounded-[22px] px-4 py-2.5 text-[15px] leading-relaxed text-ivory-100 sm:max-w-[75%]">
          {message.content}
        </div>
      </motion.li>
    );
  }

  return (
    <motion.li initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={enter} className="flex">
      <h2 className="sr-only">Leafy said:</h2>
      <div className="assistant-text min-w-0 max-w-full space-y-4 text-[16px] leading-[1.7] text-ivory-100/95">
        <RichText text={message.content} />
        {message.status === 'streaming' && <span className="stream-caret" aria-hidden="true" />}
        {message.status === 'stopped' && (
          <p className="text-[13px] text-ivory-300/80">Stopped</p>
        )}
      </div>
    </motion.li>
  );
}
