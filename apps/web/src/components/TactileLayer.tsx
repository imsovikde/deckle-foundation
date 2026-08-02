"use client";

import { useEffect } from "react";
import { playSound } from "@/lib/sound";

/**
 * Site-wide mechanical-keyboard feedback.
 *
 * Rather than wiring a handler onto every control, this listens at the document
 * level: pointer-down plays the downstroke, pointer-up the upstroke, so a press
 * feels like an actual switch travelling and releasing. Typing plays per-keystroke.
 *
 * Elements can opt out with `data-no-tactile` (e.g. drag surfaces, where a click
 * per pixel of travel would be maddening).
 */

const INTERACTIVE = 'a,button,[role="button"],input,textarea,select,summary,[data-tactile]';

/** Committing actions get the deeper switch. */
const isCommit = (el: Element) =>
  el.matches('[type="submit"],[data-tactile="commit"]') ||
  (el as HTMLElement).dataset?.tactile === "commit";

export function TactileLayer() {
  useEffect(() => {
    let armed: EventTarget | null = null;

    const target = (e: Event) => {
      const el = e.target as Element | null;
      if (!el || typeof el.closest !== "function") return null;
      if (el.closest("[data-no-tactile]")) return null;
      return el.closest(INTERACTIVE);
    };

    const onPointerDown = (e: PointerEvent) => {
      const hit = target(e);
      if (!hit) return;
      armed = hit;
      playSound(isCommit(hit) ? "commit" : "keyDown");
    };

    const onPointerUp = () => {
      if (!armed) return;
      armed = null;
      playSound("keyUp");
    };

    // Typing: every character is a keystroke, but ignore held-down repeats.
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as Element | null;
      if (el?.closest?.("[data-no-tactile]")) return;

      const typing = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;
      if (typing) {
        if (e.key.length === 1 || e.key === "Backspace" || e.key === "Enter") playSound("keyDown");
        return;
      }
      if (e.key === "Enter" || e.key === " " || e.key === "Tab" || e.key.startsWith("Arrow")) {
        playSound("keyDown");
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as Element | null;
      if (el?.closest?.("[data-no-tactile]")) return;
      const typing = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;
      if (typing && !(e.key.length === 1 || e.key === "Backspace" || e.key === "Enter")) return;
      playSound("keyUp");
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("pointerup", onPointerUp, true);
    document.addEventListener("pointercancel", onPointerUp, true);
    document.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("keyup", onKeyUp, true);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("pointerup", onPointerUp, true);
      document.removeEventListener("pointercancel", onPointerUp, true);
      document.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("keyup", onKeyUp, true);
    };
  }, []);

  return null;
}
