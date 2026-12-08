let supportsDisplayTransition: boolean | undefined;

function canTransitionDisplay(): boolean {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (typeof window === 'undefined' || !window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit(): boolean {
  return typeof window !== 'undefined' && Boolean(window.CSS?.supports?.('overlay', 'auto')) && canTransitionDisplay();
}

/**
 * Modern Web Guidance top-layer animated exit helper for <dialog>.
 * Uses native `overlay` + `transition-behavior: allow-discrete` when supported,
 * and falls back to `[data-closing]` + `getAnimations()` wait when unsupported.
 */
export async function closeDialogAnimated(dialog: HTMLDialogElement | null): Promise<void> {
  if (!dialog || !dialog.open) return;

  if (!supportsTopLayerExit()) {
    if (dialog.hasAttribute('data-closing')) return;
    dialog.setAttribute('data-closing', '');
    const animations = typeof dialog.getAnimations === 'function' ? dialog.getAnimations({ subtree: true }) : [];
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((r) => setTimeout(r, 450)),
      ]);
    }
    if (!dialog.hasAttribute('data-closing')) return;
    dialog.removeAttribute('data-closing');
  }

  if (dialog.open) {
    dialog.close();
  }
}

/**
 * Attaches Modern Web Guidance light-dismiss fallback (when closedBy is unsupported)
 * and routes `cancel` (Esc / closedby) through animated close.
 */
export function wireDialogDismiss(
  dialog: HTMLDialogElement,
  onClosed: () => void
): () => void {
  const handleClose = () => {
    dialog.returnValue = '';
    dialog.removeAttribute('data-closing');
    onClosed();
  };

  const handleCancel = (event: Event) => {
    event.preventDefault();
    void closeDialogAnimated(dialog);
  };

  const handleBackdropClick = (event: MouseEvent) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const isInside =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (!isInside) {
      void closeDialogAnimated(dialog);
    }
  };

  dialog.addEventListener('close', handleClose);
  dialog.addEventListener('cancel', handleCancel);
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    dialog.addEventListener('click', handleBackdropClick);
  }

  return () => {
    dialog.removeEventListener('close', handleClose);
    dialog.removeEventListener('cancel', handleCancel);
    dialog.removeEventListener('click', handleBackdropClick);
  };
}
