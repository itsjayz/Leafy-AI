import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Plus } from 'lucide-react';
import { SUGGESTIONS } from '../../lib/suggestions';

interface Props {
  onPick: (prompt: string) => void;
  disabled?: boolean;
}

/**
 * The composer's + button: a small menu of starting points. It opens upward
 * and grows out of the button that triggered it.
 */
export function IdeasMenu({ onPick, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };

  // Focus the first idea on open; close on any press outside.
  useEffect(() => {
    if (!open) return;
    itemsRef.current[0]?.focus();
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close(false);
    };
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [open]);

  const onMenuKey = (e: KeyboardEvent) => {
    const items = itemsRef.current.filter(Boolean) as HTMLButtonElement[];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    const move = (to: number) => {
      e.preventDefault();
      items[(to + items.length) % items.length]?.focus();
    };
    if (e.key === 'ArrowDown') move(i + 1);
    else if (e.key === 'ArrowUp') move(i - 1);
    else if (e.key === 'Home') move(0);
    else if (e.key === 'End') move(items.length - 1);
    else if (e.key === 'Escape' || e.key === 'Tab') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label="Prompt ideas"
        className="press icon-button grid size-10 place-items-center rounded-full"
      >
        <Plus
          className="size-5 transition-transform duration-300"
          style={{ transform: open ? 'rotate(45deg)' : 'none' }}
          strokeWidth={2}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={menuId}
            role="menu"
            aria-label="Prompt ideas"
            onKeyDown={onMenuKey}
            initial={{ opacity: 0, scale: 0.94, y: 6, filter: 'blur(4px)' }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 0.96, y: 4, transition: { duration: 0.15 } }}
            transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
            style={{ transformOrigin: '12px 100%' }}
            className="glass menu-panel absolute bottom-[calc(100%+10px)] left-0 z-30 w-60 p-1.5"
          >
            <p className="px-3 pb-1 pt-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-ivory-300/80">
              Try asking
            </p>
            {SUGGESTIONS.map(({ icon: Icon, label, prompt }, i) => (
              <button
                key={label}
                ref={(el) => {
                  itemsRef.current[i] = el;
                }}
                type="button"
                role="menuitem"
                onClick={() => {
                  close();
                  onPick(prompt);
                }}
                className="menu-item flex w-full items-center gap-2.5 px-3 py-2 text-left text-[14px] text-ivory-100"
              >
                <Icon className="size-4 text-magic-300" aria-hidden="true" />
                {label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
