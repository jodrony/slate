import { useCallback, useEffect, useState } from 'react';

const modalListeners = new Set<(open: boolean) => void>();
let activeModalCount = 0;

function notifyModalListeners() {
  const isOpen = activeModalCount > 0;
  for (const listener of modalListeners) {
    listener(isOpen);
  }
}

export function useRegisterModal(isOpen: boolean): void {
  useEffect(() => {
    if (!isOpen) return;
    activeModalCount += 1;
    notifyModalListeners();
    return () => {
      activeModalCount = Math.max(0, activeModalCount - 1);
      notifyModalListeners();
    };
  }, [isOpen]);
}

function isEditableFocused(): boolean {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const type = (el as HTMLInputElement).type;
    return !['checkbox', 'radio', 'button', 'submit', 'reset'].includes(type);
  }
  return (el as HTMLElement).isContentEditable === true;
}

export function useViewportState(): {
  modalOpen: boolean;
  keyboardOpen: boolean;
  dockHidden: boolean;
} {
  const [modalOpen, setModalOpen] = useState(() => activeModalCount > 0);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const listener = (open: boolean) => setModalOpen(open);
    modalListeners.add(listener);
    return () => {
      modalListeners.delete(listener);
    };
  }, []);

  const evaluateKeyboard = useCallback(() => {
    const vv = window.visualViewport;
    const editable = isEditableFocused();
    if (!editable) {
      setKeyboardOpen(false);
      return;
    }

    if (vv) {
      const diff = window.innerHeight - vv.height;
      if (diff > 120) {
        setKeyboardOpen(true);
        return;
      }
    }

    // Fallback for Android adjustResize / resizes-content where innerHeight itself shrinks
    const screenH = window.screen?.height ?? 0;
    if (screenH > 0 && window.innerHeight < screenH * 0.72) {
      setKeyboardOpen(true);
      return;
    }

    setKeyboardOpen(false);
  }, []);

  useEffect(() => {
    const vv = window.visualViewport;
    const handleFocusIn = () => {
      requestAnimationFrame(evaluateKeyboard);
      window.setTimeout(evaluateKeyboard, 120);
    };
    const handleFocusOut = () => {
      window.setTimeout(evaluateKeyboard, 80);
    };

    vv?.addEventListener('resize', evaluateKeyboard);
    window.addEventListener('resize', evaluateKeyboard);
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);

    return () => {
      vv?.removeEventListener('resize', evaluateKeyboard);
      window.removeEventListener('resize', evaluateKeyboard);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
    };
  }, [evaluateKeyboard]);

  return {
    modalOpen,
    keyboardOpen,
    dockHidden: modalOpen || keyboardOpen,
  };
}

export function useDockHidden(): boolean {
  return useViewportState().dockHidden;
}
