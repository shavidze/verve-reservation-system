import { api } from '~/lib/api';

export function isPushSupported(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

async function getRegistration(): Promise<ServiceWorkerRegistration | undefined> {
  return navigator.serviceWorker.getRegistration();
}

export async function isPushSubscribed(): Promise<boolean> {
  if (!isPushSupported() || Notification.permission !== 'granted') return false;
  const reg = await getRegistration();
  return !!(await reg?.pushManager.getSubscription());
}

/** ითხოვს ნებართვას და მოწყობილობას backend-ზე არეგისტრირებს. უნდა გამოიძახოს ღილაკზე დაჭერამ. */
export async function enablePush(): Promise<void> {
  if (!isPushSupported()) throw new Error('ეს ბრაუზერი ნოტიფიკაციებს არ უჭერს მხარს');

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('ნოტიფიკაციების ნებართვა არ არის მიცემული');

  const reg = await getRegistration();
  if (!reg) throw new Error('Service worker არ არის რეგისტრირებული');

  const publicKey = await api.push.getPublicKey();
  const subscription =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    }));

  const json = subscription.toJSON();
  await api.push.subscribe({
    endpoint: subscription.endpoint,
    p256dh: json.keys?.p256dh ?? '',
    auth: json.keys?.auth ?? '',
  });
}
