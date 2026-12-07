import { Bell, BellRing, PhoneCall } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { Popover } from '~/components/ui/Popover';
import { api } from '~/lib/api';
import { enablePush, isPushSubscribed, isPushSupported } from '~/lib/push';
import { cn } from '~/lib/utils';

export const EPILATION_REMINDERS_CHANGED = 'epilation-reminders-changed';

const POLL_INTERVAL_MS = 5 * 60 * 1000;
const POPUP_SHOWN_KEY = 'epilation-reminders-popup-date';

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function NotificationBell() {
  const navigate = useNavigate();
  const [count, setCount] = useState(0);
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(true);
  const [enabling, setEnabling] = useState(false);

  const load = useCallback(() => {
    api.epilationReminders
      .listDue()
      .then((list) => setCount(list.length))
      .catch((err) => console.error(err));
  }, []);

  useEffect(() => {
    load();
    const timer = window.setInterval(load, POLL_INTERVAL_MS);
    window.addEventListener(EPILATION_REMINDERS_CHANGED, load);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener(EPILATION_REMINDERS_CHANGED, load);
    };
  }, [load]);

  // დღეში ერთხელ popup ზედა მარჯვენა კუთხეში, თუ დასარეკი კლიენტები არიან.
  useEffect(() => {
    if (count === 0) return;
    try {
      if (localStorage.getItem(POPUP_SHOWN_KEY) === todayKey()) return;
      localStorage.setItem(POPUP_SHOWN_KEY, todayKey());
    } catch {
      // storage მიუწვდომელია — popup მაინც ვაჩვენოთ
    }
    toast(`ეპილაციის ზარები: დღეს ${count} კლიენტს უნდა დაურეკოთ`, {
      icon: '📞',
      duration: 8000,
    });
  }, [count]);

  useEffect(() => {
    if (!isPushSupported()) return;
    isPushSubscribed()
      .then(setPushEnabled)
      .catch(() => setPushEnabled(false));
  }, []);

  const handleEnablePush = async () => {
    setEnabling(true);
    try {
      await enablePush();
      setPushEnabled(true);
      toast.success('ნოტიფიკაციები ჩართულია');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'ნოტიფიკაციები ვერ ჩაირთო');
    } finally {
      setEnabling(false);
    }
  };

  const goToList = () => {
    setOpen(false);
    navigate('/epilation-reminders');
  };

  const Icon = count > 0 ? BellRing : Bell;

  return (
    <>
      <button
        ref={setAnchor}
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative rounded-full p-2 text-gray-500 transition-colors hover:bg-cream-100 hover:text-gray-900"
        aria-label="ნოტიფიკაციები"
      >
        <Icon size={20} className={cn(count > 0 && 'text-primary-600')} />
        {count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-semibold text-white tabular-nums">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </button>

      <Popover
        anchor={anchor}
        open={open}
        onClose={() => setOpen(false)}
        placement="bottom-end"
        ariaLabel="ნოტიფიკაციები"
        className="w-[300px] max-w-[calc(100vw-1rem)]"
      >
        <div className="space-y-3 p-3">
          {count > 0 ? (
            <button
              type="button"
              onClick={goToList}
              className="flex w-full items-start gap-3 rounded-lg p-2 text-left hover:bg-cream-100"
            >
              <PhoneCall size={18} className="mt-0.5 shrink-0 text-primary-600" />
              <span className="text-sm text-gray-700">
                დღეს <span className="font-semibold">{count}</span> კლიენტს უნდა დაურეკოთ — ხვალ
                ეპილაციაზე მოსასვლელია
              </span>
            </button>
          ) : (
            <p className="p-2 text-sm text-gray-400">ახალი ნოტიფიკაცია არ არის</p>
          )}

          {isPushSupported() && !pushEnabled && (
            <button
              type="button"
              onClick={handleEnablePush}
              disabled={enabling}
              className="w-full rounded-lg bg-primary-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-700 disabled:opacity-50"
            >
              ნოტიფიკაციების ჩართვა ამ მოწყობილობაზე
            </button>
          )}
        </div>
      </Popover>
    </>
  );
}
