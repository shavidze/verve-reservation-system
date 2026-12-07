import { GripHorizontal, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '~/lib/utils';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  className?: string;
}

export function Modal({ isOpen, onClose, title, children, className }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragState = useRef<{
    startX: number;
    startY: number;
    startOffX: number;
    startOffY: number;
  } | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      setOffset({ x: 0, y: 0 });
      dialog.showModal();
    } else {
      dialog.close();
    }
  }, [isOpen]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      dragState.current = {
        startX: e.clientX,
        startY: e.clientY,
        startOffX: offset.x,
        startOffY: offset.y,
      };
    },
    [offset],
  );

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragState.current) return;
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;
    setOffset({
      x: dragState.current.startOffX + dx,
      y: dragState.current.startOffY + dy,
    });
  }, []);

  const handlePointerUp = useCallback(() => {
    dragState.current = null;
  }, []);

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      className={cn(
        'rounded-xl bg-white shadow-xl backdrop:bg-black/50 p-0 max-w-lg w-[calc(100%-2rem)]',
        'm-auto max-h-[calc(100vh-2rem)] overflow-hidden',
        className,
      )}
      style={
        offset.x !== 0 || offset.y !== 0
          ? { transform: `translate(${offset.x}px, ${offset.y}px)` }
          : undefined
      }
      onClose={onClose}
    >
      <div ref={contentRef} className="flex flex-col max-h-[calc(100vh-2rem)]">
        <div
          className="flex items-center justify-between px-6 pt-6 pb-3 cursor-grab active:cursor-grabbing select-none shrink-0 border-b border-cream-100"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
        >
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <GripHorizontal size={16} className="text-gray-300 shrink-0" />
            {title && <h2 className="text-lg font-semibold text-gray-900 truncate">{title}</h2>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-cream-100 shrink-0 ml-2"
          >
            <X size={20} />
          </button>
        </div>
        <div className="px-6 py-4 overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </dialog>
  );
}
