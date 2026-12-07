import { AlertTriangle } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { ka } from '~/i18n/ka';
import { cn } from '~/lib/utils';
import { Button } from './Button';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning';
  isLoading?: boolean;
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = ka.common.areYouSure,
  description,
  confirmLabel = ka.confirmDialog.yes,
  cancelLabel = ka.confirmDialog.no,
  variant = 'danger',
  isLoading = false,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      dialog.showModal();
    } else {
      dialog.close();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      className="rounded-xl bg-white shadow-xl backdrop:bg-black/50 p-0 max-w-sm w-[calc(100%-2rem)] m-auto"
      onClose={onClose}
    >
      <div className="p-6 text-center">
        <div
          className={cn(
            'w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4',
            variant === 'danger' ? 'bg-red-100' : 'bg-yellow-100',
          )}
        >
          <AlertTriangle
            size={24}
            className={variant === 'danger' ? 'text-red-500' : 'text-yellow-500'}
          />
        </div>

        <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>

        {description && <p className="text-sm text-gray-500 mb-6">{description}</p>}

        <div className="flex gap-3">
          <Button variant="outline" onClick={onClose} className="flex-1" disabled={isLoading}>
            {cancelLabel}
          </Button>
          <Button
            variant={variant === 'danger' ? 'danger' : 'primary'}
            onClick={onConfirm}
            isLoading={isLoading}
            className="flex-1"
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
