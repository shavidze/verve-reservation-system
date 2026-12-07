import { Download, Share, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTenant } from '~/components/tenant/TenantProvider';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'pwa-install-dismissed';
const DISMISS_DAYS = 7;

function isDismissed(): boolean {
  const raw = localStorage.getItem(DISMISS_KEY);
  if (!raw) return false;
  const dismissed = Number(raw);
  return Date.now() - dismissed < DISMISS_DAYS * 24 * 60 * 60 * 1000;
}

function isMobile(): boolean {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

function isIos(): boolean {
  return /iPhone|iPad|iPod/i.test(navigator.userAgent);
}

function isInStandaloneMode(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator && (navigator as { standalone: boolean }).standalone)
  );
}

export function InstallPrompt() {
  const { tenant } = useTenant();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    if (!isMobile() || isDismissed() || isInStandaloneMode()) return;

    if (isIos()) {
      setShowIosGuide(true);
      setVisible(true);
      return;
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setVisible(true);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setVisible(false);
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 z-50 md:hidden animate-slide-up">
      <div className="bg-white rounded-2xl shadow-lg border border-cream-200 p-4 flex items-center gap-3">
        <div className="shrink-0 w-11 h-11 rounded-xl bg-primary-50 flex items-center justify-center">
          {showIosGuide ? (
            <Share size={22} className="text-primary-600" />
          ) : (
            <Download size={22} className="text-primary-600" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-primary-900">დააინსტალირე {tenant.name}</p>
          {showIosGuide ? (
            <p className="text-xs text-gray-500 mt-0.5">
              Safari-ში დააჭირე <Share size={12} className="inline text-primary-500 -mt-0.5" /> და
              აირჩიე &ldquo;Add to Home Screen&rdquo;
            </p>
          ) : (
            <p className="text-xs text-gray-500 mt-0.5">სწრაფი წვდომა პირდაპირ ეკრანიდან</p>
          )}
        </div>
        {!showIosGuide && (
          <button
            type="button"
            onClick={handleInstall}
            className="shrink-0 px-3.5 py-2 bg-primary-500 text-white text-sm font-medium rounded-lg hover:bg-primary-600 active:bg-primary-700 transition-colors"
          >
            დაყენება
          </button>
        )}
        <button
          type="button"
          onClick={handleDismiss}
          className="shrink-0 p-1.5 text-gray-400 hover:text-gray-600 transition-colors"
          aria-label="დახურვა"
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
}
