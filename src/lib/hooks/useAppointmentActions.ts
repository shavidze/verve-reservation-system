import { useState } from 'react';
import toast from 'react-hot-toast';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';

export type AppointmentActionKey = 'complete' | 'noShow' | 'cancel' | 'delete' | 'markPayment';

export type PaymentMethod = 'Cash' | 'Card';

interface UseAppointmentActionsOptions {
  onSuccess?: (key: AppointmentActionKey) => void;
  onGone?: () => void;
}

export function useAppointmentActions(
  id: number | string | null,
  { onSuccess, onGone }: UseAppointmentActionsOptions = {},
) {
  const [pending, setPending] = useState<AppointmentActionKey | null>(null);

  const run = async (
    key: AppointmentActionKey,
    fn: () => Promise<unknown>,
    successMessage?: string,
  ) => {
    if (!id || pending) return;
    setPending(key);
    try {
      await fn();
      toast.success(successMessage ?? ka.common.success);
      onSuccess?.(key);
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      if (/404|not.?found|აღარ/i.test(message)) {
        toast.error('ჯავშანი აღარ არსებობს');
        onGone?.();
      } else if (/409|conflict/i.test(message)) {
        toast.error('ჯავშანი სხვამ შეცვალა, განახლდა');
        onGone?.();
      } else {
        toast.error(message || ka.common.error);
      }
    } finally {
      setPending(null);
    }
  };

  const noop = async () => {};

  return {
    pending,
    complete:
      id != null
        ? () => run('complete', () => api.appointments.update(id, { status: 'COMPLETED' }))
        : noop,
    noShow:
      id != null
        ? () => run('noShow', () => api.appointments.update(id, { status: 'NO_SHOW' }))
        : noop,
    cancel:
      id != null
        ? () => run('cancel', () => api.appointments.update(id, { status: 'CANCELLED' }))
        : noop,
    delete: id != null ? () => run('delete', () => api.appointments.delete(id)) : noop,
    markPayment:
      id != null
        ? (method: PaymentMethod) =>
            run(
              'markPayment',
              () => api.payments.markPaid(Number(id), method),
              ka.quickInfo.paymentMarked,
            )
        : (_method: PaymentMethod) => Promise.resolve(),
  };
}
