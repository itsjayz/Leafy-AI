import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { SquarePen } from 'lucide-react';
import { ForestStage } from './components/forest/ForestStage';
import { CHARACTER, CLOSE_UP, VANISH_Y } from './components/forest/sceneRenderer';
import { SageHero } from './components/mascot/SageHero';
import { Conversation } from './components/chat/Conversation';
import { ChatComposer } from './components/chat/ChatComposer';
import { GreetingTitle, Suggestions } from './components/chat/Greeting';
import { useChat } from './hooks/useChat';
import { useSagePose } from './hooks/useSagePose';
import { useIntro } from './hooks/useIntro';
import { mockResponder } from './lib/responder';
import { heroMetrics } from './lib/stage';
import type { ChatStatus } from './types/chat';

function useViewport() {
  const read = () => ({ w: window.innerWidth, h: window.innerHeight });
  const [size, setSize] = useState(read);
  useEffect(() => {
    const onResize = () => setSize(read());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return size;
}

const ANNOUNCE: Record<ChatStatus, string> = {
  idle: '',
  thinking: 'Leafy is thinking.',
  responding: 'Leafy is answering.',
  error: '',
};

const finePointer = () => window.matchMedia('(pointer: fine)').matches;
const emerge = { type: 'spring', bounce: 0, duration: 0.8 } as const;

export default function App() {
  const chat = useChat(mockResponder);
  const intro = useIntro();
  const [draft, setDraft] = useState('');
  const viewport = useViewport();
  const homeRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);
  const { large } = heroMetrics(viewport);
  const { pose, wave } = useSagePose({
    status: chat.status,
    typing: draft.trim().length > 0,
    completed: chat.completed,
  });

  const inConversation = chat.messages.length > 0;
  const announcement = chat.status === 'idle' && chat.completed > 0 ? 'Leafy finished answering.' : ANNOUNCE[chat.status];
  const introRunning = !intro.uiVisible;
  // The first reveal is staged after Leafy's rise; later ones (New chat) are quick.
  const firstReveal = intro.phase === 'rise';

  // Leafy waves at the close-up (or straight away when the intro is skipped for reduced motion).
  useEffect(() => {
    if (intro.phase === 'hello') wave();
  }, [intro.phase, wave]);
  useEffect(() => {
    if (intro.phase === 'done' && !inConversation) {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) wave();
      if (finePointer()) document.getElementById('prompt')?.focus({ preventScroll: true });
    }
    // Only when the intro finishes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intro.phase]);

  // Escape skips the intro. Stray clicks don't: they cut the shot short.
  useEffect(() => {
    if (!introRunning) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && intro.skip();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [introRunning, intro]);

  const send = (text: string) => {
    if (chat.busy || !text.trim()) return;
    chat.send(text);
    setDraft('');
  };

  const newChat = () => {
    chat.reset();
    setDraft('');
    wave();
    document.getElementById('prompt')?.focus();
  };

  // The intro title sits on the floor just below Leafy's feet at the close-up.
  const titleTop = Math.min(
    viewport.h * VANISH_Y + large * CLOSE_UP * (CHARACTER.feet + 0.12),
    viewport.h - 130,
  );

  return (
    <MotionConfig reducedMotion="user">
      <ForestStage
        mood={chat.status}
        push={intro.push}
        rise={intro.rise}
        homeRef={homeRef}
        focusRef={composerRef}
        chatFocused={intro.uiVisible}
        baseVisible={large}
        pose={pose}
        veil={inConversation}
      />

      {/* Fade up from black as the scene opens. */}
      <div aria-hidden="true" className="opening-fade pointer-events-none fixed inset-0 bg-black" />

      <AnimatePresence>
        {intro.phase === 'hello' && (
          <motion.div
            key="intro-title"
            role="status"
            className="pointer-events-none fixed inset-x-0 px-6 text-center"
            style={{ top: titleTop }}
            initial={{ opacity: 0, y: 14, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -16, filter: 'blur(6px)', transition: { duration: 0.45 } }}
            transition={{ ...emerge, delay: 0.15 }}
          >
            <p className="font-display text-[clamp(1.8rem,4vw,2.9rem)] font-medium leading-tight tracking-[-0.025em] text-ivory-100">
              Hi, I'm{' '}
              <span className="glow-pill">
                <span className="font-serif font-normal italic">Leafy</span>
              </span>{' '}
              the sage.
            </p>
            <p className="mt-3 text-[clamp(1rem,1.6vw,1.2rem)] tracking-[0.005em] text-ivory-300">
              Your guide through this forest.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {introRunning && (
          <motion.button
            key="skip"
            type="button"
            onClick={intro.skip}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 1.2, duration: 0.6 } }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
            className="press icon-button fixed bottom-5 right-5 z-20 rounded-full px-4 py-2 text-[13px] font-medium"
          >
            Skip intro
          </motion.button>
        )}
      </AnimatePresence>

      <div className="relative flex h-dvh flex-col" inert={!intro.uiVisible}>
        <motion.header
          className="flex h-14 shrink-0 items-center justify-between px-4 sm:px-6"
          initial={false}
          animate={{ opacity: intro.uiVisible ? 1 : 0 }}
          transition={{ duration: 0.9, delay: intro.uiVisible ? 1.2 : 0 }}
        >
          <div className="flex items-center gap-2.5">
            <span className="brand-dot" aria-hidden="true" />
            <span className="text-[17px] font-semibold tracking-[-0.01em] text-ivory-100">Leafy</span>
          </div>
          <button
            type="button"
            onClick={newChat}
            disabled={!inConversation}
            className="press icon-button inline-flex items-center gap-2 rounded-full px-3 py-2 text-[14px] font-medium"
          >
            <SquarePen className="size-[18px]" aria-hidden="true" />
            <span className="max-sm:sr-only">New chat</span>
          </button>
        </motion.header>

        <main className="flex min-h-0 flex-1 flex-col">
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={{ height: inConversation ? 0 : Math.max(0, viewport.h * 0.05) }}
            transition={{ type: 'spring', bounce: 0, duration: 0.6 }}
            className="shrink-0"
          />
          <SageHero
            compact={inConversation}
            onWave={wave}
            homeRef={homeRef}
            viewport={viewport}
            interactive={intro.uiVisible}
          />

          {/*
            Landing: question, composer and suggestions sit together under Leafy.
            Conversation: messages fill the middle and the composer docks at the bottom.
            Every slot keeps its place in the tree, so the composer is never remounted
            (focus and draft survive) and it glides between the two positions.
          */}
          {inConversation && (
            <motion.div
              key="conversation"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="flex min-h-0 flex-1 flex-col"
            >
              <Conversation
                messages={chat.messages}
                error={chat.error}
                onRetry={chat.retry}
                thinking={chat.status === 'thinking'}
              />
            </motion.div>
          )}
          {!inConversation && <div aria-hidden="true" className="min-h-0 flex-[0.35]" />}
          {!inConversation && intro.uiVisible && <GreetingTitle delay={firstReveal ? 1.0 : 0.1} />}

          <motion.div
            layout="position"
            layoutDependency={inConversation}
            transition={{ type: 'spring', bounce: 0, duration: 0.6 }}
            className="shrink-0 px-3 sm:px-6"
          >
            {/* The chat emerges from below as Leafy rises. */}
            <motion.div
              ref={composerRef}
              initial={false}
              animate={intro.uiVisible ? { y: 0, opacity: 1 } : { y: 72, opacity: 0 }}
              transition={{ type: 'spring', bounce: 0, duration: 1.3, delay: intro.uiVisible ? 0.7 : 0 }}
            >
              <ChatComposer
                value={draft}
                onChange={setDraft}
                onSend={() => send(draft)}
                onStop={chat.stop}
                onPick={send}
                busy={chat.busy}
                lit={intro.uiVisible}
              />
            </motion.div>
          </motion.div>

          {!inConversation && intro.uiVisible && <Suggestions onPick={send} delay={firstReveal ? 1.3 : 0.15} />}
          {!inConversation && <div aria-hidden="true" className="min-h-0 flex-1" />}

          <div className="composer-dock shrink-0">
            <motion.p
              initial={false}
              animate={{ opacity: intro.uiVisible ? 1 : 0 }}
              transition={{ duration: 0.9, delay: intro.uiVisible ? 1.2 : 0 }}
              className="mx-auto max-w-[768px] px-4 pb-3 pt-2.5 text-center text-[12px] leading-snug text-ivory-300/75"
            >
              Prototype with sample replies. Leafy isn't connected to a model yet.
            </motion.p>
          </div>
        </main>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </MotionConfig>
  );
}
