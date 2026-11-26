import { useEffect, type RefObject } from 'react';
import type { SimulationState } from '../../engine/types';

const FIRMWARE_KEYBOARD_STAGES = new Set<SimulationState>([
  'BIOS_POST',
  'DEVICE_DETECTION',
  'BIOS_SETUP',
  'BOOT_MENU',
  'POST_INSTALL_BOOT',
  'ERROR_RECOVERY',
]);

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex="0"]',
].join(', ');

function isElementVisible(el: HTMLElement): boolean {
  let curr: HTMLElement | null = el;
  while (curr) {
    if (curr.hasAttribute('hidden') || curr.getAttribute('aria-hidden') === 'true') {
      return false;
    }
    const style = window.getComputedStyle(curr);
    if (style.display === 'none' || style.visibility === 'hidden') {
      return false;
    }
    curr = curr.parentElement;
  }
  return true;
}

function getActiveScope(root: HTMLElement): HTMLElement {
  const modals = root.querySelectorAll<HTMLElement>('[data-kbd-modal="true"]');
  for (let i = modals.length - 1; i >= 0; i -= 1) {
    if (isElementVisible(modals[i])) {
      return modals[i];
    }
  }
  return root;
}

function getFocusables(scope: HTMLElement): HTMLElement[] {
  const candidates = Array.from(scope.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return candidates.filter((el) => el.tabIndex !== -1 && isElementVisible(el));
}

function focusInitialTarget(root: HTMLElement): boolean {
  const scope = getActiveScope(root);
  const autoTarget = scope.querySelector<HTMLElement>('[data-kbd-autofocus="true"]');
  if (autoTarget && !autoTarget.hasAttribute('disabled') && isElementVisible(autoTarget)) {
    autoTarget.focus();
    return document.activeElement === autoTarget;
  }
  const focusables = getFocusables(scope);
  if (focusables.length > 0) {
    focusables[0].focus();
    return document.activeElement === focusables[0];
  }
  return false;
}

function isTextInputElement(el: Element | null): boolean {
  if (!el || !(el instanceof HTMLElement)) return false;
  if (el.tagName === 'TEXTAREA') return true;
  if (el.tagName !== 'INPUT') return false;
  const type = (el as HTMLInputElement).type;
  return !['checkbox', 'radio', 'button', 'submit', 'reset'].includes(type);
}

export interface UsePcKeyboardNavOptions {
  rootRef: RefObject<HTMLDivElement | null>;
  enabled: boolean;
  simState: SimulationState;
  keyboardConnected: boolean;
}

/**
 * Provides full keyboard navigation (Tab/Shift+Tab, Arrow keys, PageUp/PageDown, auto-focus)
 * across all non-firmware PC monitor screens while keeping focus anchored inside the PC monitor.
 */
export function usePcKeyboardNav({
  rootRef,
  enabled,
  simState,
  keyboardConnected,
}: UsePcKeyboardNavOptions): void {
  const isFirmwareStage = FIRMWARE_KEYBOARD_STAGES.has(simState);

  // Auto-focus inside active PC screen (or blur outer HUD focus in firmware stages)
  useEffect(() => {
    const root = rootRef.current;
    if (!enabled || !root) return;

    const ensureFocus = () => {
      if (isFirmwareStage) {
        const active = document.activeElement;
        if (active instanceof HTMLElement && active !== document.body && !root.contains(active)) {
          active.blur();
        }
        return;
      }

      const scope = getActiveScope(root);
      const active = document.activeElement;
      const validInScope =
        active instanceof HTMLElement &&
        scope.contains(active) &&
        !active.hasAttribute('disabled') &&
        isElementVisible(active);

      if (!validInScope) {
        focusInitialTarget(root);
      }
    };

    const timerId = window.setTimeout(ensureFocus, 0);
    ensureFocus();

    const observer = new MutationObserver(() => {
      ensureFocus();
    });
    observer.observe(root, { childList: true, subtree: true });

    return () => {
      window.clearTimeout(timerId);
      observer.disconnect();
    };
  }, [enabled, isFirmwareStage, rootRef, simState]);

  // Universal keyboard traversal & scroll support
  useEffect(() => {
    if (!enabled) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const root = rootRef.current;
      if (!root || !keyboardConnected) return;

      if (isFirmwareStage) {
        const active = document.activeElement;
        if (active instanceof HTMLElement && active !== document.body && !root.contains(active)) {
          active.blur();
        }
        return;
      }

      if (e.defaultPrevented) return;

      const scope = getActiveScope(root);
      const active = document.activeElement as HTMLElement | null;
      const inScope = Boolean(active && scope.contains(active) && isElementVisible(active));

      // Never allow pressing Enter/Space/Tab/Arrows inside PC mode to trigger an outer HUD button
      if (active && active !== document.body && !root.contains(active)) {
        if (
          ['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', ' '].includes(e.key)
        ) {
          active.blur();
          focusInitialTarget(root);
        }
      }

      if (e.key === 'Tab') {
        const focusables = getFocusables(scope);
        if (focusables.length === 0) return;
        e.preventDefault();
        const idx = active ? focusables.indexOf(active) : -1;
        if (idx === -1) {
          focusInitialTarget(root);
          return;
        }
        const delta = e.shiftKey ? -1 : 1;
        const nextIdx = (idx + delta + focusables.length) % focusables.length;
        focusables[nextIdx].focus();
        return;
      }

      if (e.key === 'PageDown' || e.key === 'PageUp') {
        const scrollBox = scope.querySelector<HTMLElement>('.win-scroll');
        if (scrollBox) {
          e.preventDefault();
          scrollBox.scrollTop += e.key === 'PageDown' ? 180 : -180;
        }
        return;
      }

      if (
        e.key === 'ArrowDown' ||
        e.key === 'ArrowRight' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowLeft'
      ) {
        if (e.altKey || e.ctrlKey || e.metaKey) return;

        // Preserve native cursor/select movement inside selects, textareas, and text/number inputs
        if (active && (active.tagName === 'SELECT' || active.tagName === 'TEXTAREA')) {
          return;
        }
        if (isTextInputElement(active)) {
          const inputType = (active as HTMLInputElement).type;
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || inputType === 'number') {
            return;
          }
        }

        const focusables = getFocusables(scope);
        if (focusables.length === 0) return;
        e.preventDefault();

        if (!inScope || !active) {
          focusInitialTarget(root);
          return;
        }
        const idx = focusables.indexOf(active);
        if (idx === -1) {
          focusInitialTarget(root);
          return;
        }
        const delta = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
        const nextIdx = (idx + delta + focusables.length) % focusables.length;
        focusables[nextIdx].focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled, isFirmwareStage, keyboardConnected, rootRef]);
}
