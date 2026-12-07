import {
  Banknote,
  Check,
  CreditCard,
  Loader2,
  Pencil,
  Trash2,
  UserX,
  X as XIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '~/components/auth/AuthProvider';
import { StatusBadge } from '~/components/ui/Badge';
import { ConfirmDialog } from '~/components/ui/ConfirmDialog';
import { Popover } from '~/components/ui/Popover';
import { ka } from '~/i18n/ka';
import { useAppointmentActions } from '~/lib/hooks/useAppointmentActions';
import { localize } from '~/lib/terminology';
import { cn } from '~/lib/utils';
import { formatTimeGe } from '~/lib/utils/date';
import { serviceLabel } from '~/lib/utils/serviceLabel';

interface QuickInfoAppointment {
  id: number;
  status: string;
  startTime: string;
  endTime: string;
  notes?: string | null;
  paymentMethod?: string | null;
  client: { firstName: string; lastName: string };
  service: { name: string; duration?: number; description?: string | null };
  specialist?: { id: number; name: string; color: string } | null;
  /** Gross price before any discount. */
  totalPrice?: number;
  /** Discount applied to this appointment; null/undefined when no discount. */
  discountAmount?: number | null;
}

// Format a number as a Lari amount: integer when whole, otherwise 2 decimals.
function formatLari(amount: number): string {
  const fixed = Number.isInteger(amount) ? amount.toString() : amount.toFixed(2);
  return `${fixed} ${ka.common.gel}`;
}

interface QuickInfoPopoverProps {
  appointment: QuickInfoAppointment | null;
  anchor: HTMLElement | null;
  open: boolean;
  onClose: () => void;
  onMutate: () => void;
}

export function QuickInfoPopover({
  appointment,
  anchor,
  open,
  onClose,
  onMutate,
}: QuickInfoPopoverProps) {
  const { isSuperAdmin } = useAuth();
  const location = useLocation();
  const fromHref = `${location.pathname}${location.search}`;
  const [confirming, setConfirming] = useState<'cancel' | 'delete' | null>(null);
  const [view, setView] = useState<'actions' | 'payment'>('actions');

  const actions = useAppointmentActions(appointment?.id ?? null, {
    onSuccess: (key) => {
      onMutate();
      if (key === 'complete') {
        // Transition to inline payment picker instead of closing
        setView('payment');
      } else {
        onClose();
      }
    },
    onGone: () => {
      onMutate();
      onClose();
    },
  });

  // Reset view whenever the popover targets a different appointment, and
  // auto-jump to payment view when reopening on a completed-but-unpaid appointment.
  // Depending on the discrete fields (not whole object) protects us if the parent
  // ever passes a freshly-spread appointment on every render.
  const apptStatus = appointment?.status;
  const apptPaymentMethod = appointment?.paymentMethod;
  useEffect(() => {
    if (!apptStatus) return;
    const completedUnpaid = apptStatus === 'COMPLETED' && !apptPaymentMethod;
    setView(completedUnpaid ? 'payment' : 'actions');
  }, [apptStatus, apptPaymentMethod]);

  if (!appointment) return null;

  const isCancelled = appointment.status === 'CANCELLED';
  const isCompleted = appointment.status === 'COMPLETED';
  const isNoShow = appointment.status === 'NO_SHOW';
  const isFinal = isCancelled || isCompleted || isNoShow;
  const disabled = actions.pending !== null;
  const showPaymentPicker =
    view === 'payment' && !appointment.paymentMethod && !isCancelled && !isNoShow;

  const fullName =
    `${appointment.client.firstName ?? ''} ${appointment.client.lastName ?? ''}`.trim() ||
    localize('უცნობი კლიენტი');

  return (
    <>
      <Popover
        anchor={anchor}
        open={open}
        onClose={() => {
          if (!confirming) onClose();
        }}
        placement="bottom-start"
        ariaLabel={ka.quickInfo.ariaLabel}
        className="w-[320px] max-w-[calc(100vw-1rem)]"
      >
        <div className="p-4 space-y-3">
          {/* Header */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-gray-900 truncate" title={fullName}>
                {fullName}
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                {formatTimeGe(appointment.startTime)} – {formatTimeGe(appointment.endTime)}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-cream-100 shrink-0"
              aria-label={ka.common.close}
            >
              <XIcon size={14} />
            </button>
          </div>

          {/* Status + specialist */}
          <div className="flex items-center gap-2 flex-wrap">
            <StatusBadge status={appointment.status} />
            {appointment.specialist && (
              <span className="inline-flex items-center gap-1.5 text-xs text-gray-600">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: appointment.specialist.color }}
                />
                {appointment.specialist.name}
              </span>
            )}
          </div>

          {/* Service */}
          <div className="text-sm">
            <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-0.5">
              {ka.quickInfo.service}
            </p>
            <p className="text-gray-800 truncate" title={serviceLabel(appointment.service)}>
              {serviceLabel(appointment.service)}
            </p>
          </div>

          {/* Price (with optional discount) */}
          {(() => {
            const gross = appointment.totalPrice ?? 0;
            const discount = appointment.discountAmount ?? 0;
            if (gross <= 0) return null;
            const hasDiscount = discount > 0;
            const net = hasDiscount ? Math.max(0, gross - discount) : gross;
            return (
              <div className="text-sm">
                <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-0.5">
                  {ka.quickInfo.price ?? 'თანხა'}
                </p>
                {hasDiscount ? (
                  <div className="flex items-baseline gap-2 tabular-nums">
                    <span className="text-primary-700 font-semibold">{formatLari(net)}</span>
                    <span className="text-gray-400 line-through text-xs">{formatLari(gross)}</span>
                    <span className="text-[11px] text-gray-500">(−{formatLari(discount)})</span>
                  </div>
                ) : (
                  <p className="text-gray-800 font-medium tabular-nums">{formatLari(gross)}</p>
                )}
              </div>
            );
          })()}

          {/* Notes preview */}
          {appointment.notes && (
            <div className="text-sm">
              <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-0.5">
                {ka.quickInfo.notes}
              </p>
              <p className="text-gray-700 text-xs line-clamp-2" title={appointment.notes}>
                {appointment.notes}
              </p>
            </div>
          )}

          {/* Payment */}
          {appointment.paymentMethod && (
            <div className="text-xs text-gray-500">
              {ka.quickInfo.paid}:{' '}
              <span className="text-gray-800 font-medium">
                {appointment.paymentMethod === 'CASH' || appointment.paymentMethod === 'Cash'
                  ? ka.payment.cash
                  : ka.payment.card}
              </span>
            </div>
          )}

          {/* Actions */}
          {!isFinal && view === 'actions' && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              <ActionButton
                onClick={actions.complete}
                disabled={disabled}
                isLoading={actions.pending === 'complete'}
                icon={<Check size={14} />}
                label={ka.quickInfo.complete}
                tone="success"
              />
              <ActionButton
                onClick={actions.noShow}
                disabled={disabled}
                isLoading={actions.pending === 'noShow'}
                icon={<UserX size={14} />}
                label={ka.quickInfo.noShow}
                tone="warning"
              />
              <ActionButton
                onClick={() => setConfirming('cancel')}
                disabled={disabled}
                icon={<XIcon size={14} />}
                label={ka.quickInfo.cancel}
                tone="neutral"
              />
            </div>
          )}

          {/* Inline payment picker — shown after Complete or when reopening on completed-unpaid */}
          {showPaymentPicker && (
            <section
              className="pt-1 space-y-2"
              aria-label={ka.quickInfo.payPrompt}
              aria-live="polite"
            >
              <p className="text-xs font-medium text-gray-700">{ka.quickInfo.payPrompt}</p>
              <div className="flex gap-1.5">
                <ActionButton
                  onClick={() => actions.markPayment('Cash')}
                  disabled={disabled}
                  isLoading={actions.pending === 'markPayment'}
                  icon={<Banknote size={14} />}
                  label={ka.quickInfo.payCash}
                  tone="success"
                  fullWidth
                />
                <ActionButton
                  onClick={() => actions.markPayment('Card')}
                  disabled={disabled}
                  isLoading={actions.pending === 'markPayment'}
                  icon={<CreditCard size={14} />}
                  label={ka.quickInfo.payCard}
                  tone="neutral"
                  fullWidth
                />
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={disabled}
                className="text-[11px] text-gray-500 hover:text-gray-700 hover:underline disabled:opacity-50"
              >
                {ka.quickInfo.payLater}
              </button>
            </section>
          )}

          {/* Footer links */}
          <div className="flex items-center justify-between pt-2 border-t border-cream-200">
            <Link
              to={`/appointments/${appointment.id}`}
              state={{ from: fromHref }}
              className="inline-flex items-center gap-1 text-xs text-primary-600 hover:text-primary-700 hover:underline"
              onClick={onClose}
            >
              <Pencil size={12} />
              {ka.quickInfo.edit}
            </Link>
            {isSuperAdmin && (
              <ActionButton
                onClick={() => setConfirming('delete')}
                disabled={disabled}
                icon={<Trash2 size={12} />}
                label={ka.quickInfo.delete}
                tone="danger"
                size="sm"
              />
            )}
          </div>
        </div>
      </Popover>

      <ConfirmDialog
        isOpen={confirming === 'cancel'}
        onClose={() => setConfirming(null)}
        onConfirm={() => {
          setConfirming(null);
          actions.cancel();
        }}
        title={ka.quickInfo.confirmCancelTitle}
        description={ka.quickInfo.confirmCancelBody}
        variant="warning"
        isLoading={actions.pending === 'cancel'}
      />
      <ConfirmDialog
        isOpen={confirming === 'delete'}
        onClose={() => setConfirming(null)}
        onConfirm={() => {
          setConfirming(null);
          actions.delete();
        }}
        title={ka.quickInfo.confirmDeleteTitle}
        description={ka.quickInfo.confirmDeleteBody}
        variant="danger"
        isLoading={actions.pending === 'delete'}
      />
    </>
  );
}

interface ActionButtonProps {
  onClick: () => void;
  disabled?: boolean;
  isLoading?: boolean;
  icon: React.ReactNode;
  label: string;
  tone: 'success' | 'warning' | 'neutral' | 'danger';
  size?: 'sm' | 'md';
  fullWidth?: boolean;
}

function ActionButton({
  onClick,
  disabled,
  isLoading,
  icon,
  label,
  tone,
  size = 'md',
  fullWidth,
}: ActionButtonProps) {
  const toneClass = {
    success: 'bg-green-50 text-green-700 hover:bg-green-100 border-green-200',
    warning: 'bg-amber-50 text-amber-700 hover:bg-amber-100 border-amber-200',
    neutral: 'bg-gray-50 text-gray-700 hover:bg-gray-100 border-gray-200',
    danger: 'text-red-600 hover:text-red-700 hover:bg-red-50',
  }[tone];

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'inline-flex items-center gap-1 rounded-md font-medium border transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-primary-500',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        size === 'sm' ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs',
        tone === 'danger' ? 'border-transparent' : '',
        fullWidth ? 'flex-1 justify-center' : '',
        toneClass,
      )}
    >
      {isLoading ? <Loader2 size={size === 'sm' ? 12 : 14} className="animate-spin" /> : icon}
      {label}
    </button>
  );
}
