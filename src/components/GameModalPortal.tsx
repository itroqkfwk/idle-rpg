import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

interface GameModalPortalProps {
  isOpen: boolean;
  onClose?: () => void;
  closeOnEsc?: boolean;
  closeOnBackdrop?: boolean;
  zIndex?: number;
  overlayClassName?: string;
  ariaLabel?: string;
  dataTestId?: string;
  children: React.ReactNode;
}

// Track open modal stack so Escape only closes the topmost modal
const openModalStack: symbol[] = [];

export const GameModalPortal: React.FC<GameModalPortalProps> = ({
  isOpen,
  onClose,
  closeOnEsc = true,
  closeOnBackdrop = true,
  zIndex = 1200,
  overlayClassName = '',
  ariaLabel,
  dataTestId,
  children,
}) => {
  const dialog = useRef<HTMLDivElement>(null);
  const modalIdRef = useRef<symbol>(Symbol('game-modal'));
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    const id = modalIdRef.current;
    openModalStack.push(id);
    const previous = document.activeElement;
    const root = dialog.current;
    const focusTarget = root?.querySelector<HTMLElement>("[data-initial-focus]") ?? root;
    focusTarget?.focus({ preventScroll: true });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (openModalStack[openModalStack.length - 1] !== id) return;
      if (e.key === 'Tab' && root) {
        const controls = Array.from(root.querySelectorAll<HTMLElement>(
          'button:enabled, input:enabled, select:enabled, summary, a[href], [tabindex="0"]'
        )).filter(el => el.getClientRects().length && el.tabIndex >= 0);
        const first = controls[0] ?? root, last = controls[controls.length - 1] ?? root;
        if (document.activeElement === root || !root.contains(document.activeElement) ||
            document.activeElement === (e.shiftKey ? first : last)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        }
      }
      if (e.key === 'Escape' && closeOnEsc && onCloseRef.current) {
        e.stopImmediatePropagation();
        e.preventDefault();
        onCloseRef.current();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      const idx = openModalStack.lastIndexOf(id);
      if (idx === openModalStack.length - 1 && previous instanceof HTMLElement && previous.isConnected) {
        previous.focus({ preventScroll: true });
      }
      if (idx !== -1) openModalStack.splice(idx, 1);
    };
  }, [isOpen, closeOnEsc]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={`game-portal-backdrop ${overlayClassName}`.trim()}
      style={{ zIndex }}
      ref={dialog}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      data-testid={dataTestId}
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget && onCloseRef.current) {
          onCloseRef.current();
        }
      }}
    >
      {children}
    </div>,
    document.body
  );
};
