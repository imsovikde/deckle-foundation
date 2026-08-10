"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { durations, springs } from "@anneal/design";
import { CloseIcon } from "./icons";

/**
 * The bottom sheet. One implementation, every caller.
 *
 * Extracted from the node picker rather than authored: the study destination now
 * needs four of these (nodes, boards, exams, session detail) and a fifth for the
 * card library, and five hand-rolled copies would drift on the parts that are
 * easy to get subtly wrong — the safe-area padding, the escape key, where focus
 * lands, and the `80dvh` ceiling that keeps the sheet off the dock.
 *
 * MOBILE FIRST, LITERALLY (rule 2). It rises from the bottom edge under 640 px,
 * where a thumb is, and centres above it. `pb-[max(1rem,env(safe-area-inset-
 * bottom))]` is what keeps the last row of controls off a gesture bar; `dvh`
 * rather than `vh` is what keeps the sheet from growing under the keyboard on
 * iOS. Both are conditions the 320px-with-keyboard layout is measured against.
 *
 * NO TRANSFORMED ANCESTOR ESCAPES THIS FILE. The sheet is `position: fixed` and
 * animates its own `y`, which is safe; what is not safe is a transformed WRAPPER
 * around fixed chrome, because a transform makes an element the containing block
 * for its fixed descendants and drags the dock off the viewport. That has shipped
 * once already (see `PageTransition.tsx`) and it is why this component owns its
 * own overlay rather than being nested inside somebody's animated container.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
  /** Rendered in the header row, before the close button. */
  action,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  const reduce = useReducedMotion() ?? false;
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={reduce ? { duration: durations.none } : { duration: durations.fast }}
          className="z-overlay fixed inset-0 flex items-end justify-center sm:items-center"
        >
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="bg-background/60 absolute inset-0 backdrop-blur-sm"
          />
          <motion.div
            role="dialog"
            aria-label={title}
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={reduce ? { duration: durations.none } : springs.overlay}
            className="border-border bg-surface relative max-h-[85dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-2xl border p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl sm:pb-4"
          >
            <div className="mb-3 flex items-center gap-2">
              <h2 className="min-w-0 flex-1 truncate font-serif text-xl">{title}</h2>
              {action}
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="text-foreground-faint hover:text-foreground flex size-11 shrink-0 items-center justify-center rounded-full"
              >
                <CloseIcon size={18} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * A section title inside a sheet. The same letterspaced-caps move the rest of the
 * product makes, in one place so the tracking cannot drift between sheets.
 */
export function SheetLabel({ children }: { children: ReactNode }) {
  return (
    <p className="text-foreground-faint mb-1.5 text-[10px] tracking-[0.18em] uppercase">
      {children}
    </p>
  );
}
