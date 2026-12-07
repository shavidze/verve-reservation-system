import { Settings } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '~/components/auth/AuthProvider';
import { Button } from '~/components/ui/Button';
import { Input } from '~/components/ui/Input';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';

export function SettingsPage() {
  const { isSuperAdmin } = useAuth();
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [smsStatus, setSmsStatus] = useState({ pending: 0, queued: 0, sent: 0, failed: 0 });

  useEffect(() => {
    if (!isSuperAdmin) return;
    Promise.all([api.settings.getAll(), api.sms.getStatus()])
      .then(([settingsData, smsData]) => {
        setSettings(settingsData);
        setSmsStatus(smsData);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [isSuperAdmin]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.settings.update(settings);
      toast.success(ka.common.success);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : ka.common.error);
    } finally {
      setSaving(false);
    }
  };

  const processSmsQueue = async () => {
    try {
      await api.sms.process();
      const smsData = await api.sms.getStatus();
      setSmsStatus(smsData);
      toast.success('SMS რიგი დამუშავდა');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : ka.common.error);
    }
  };

  if (!isSuperAdmin) {
    return <div className="p-8 text-center text-gray-400">წვდომა აკრძალულია</div>;
  }

  if (loading) {
    return <div className="p-8 text-center text-gray-400">{ka.common.loading}</div>;
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
        <Settings size={24} />
        {ka.nav.settings}
      </h1>

      {/* General Settings */}
      <div className="bg-white rounded-xl border border-cream-200 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">ზოგადი</h2>

        <Input
          label="მისამართი"
          value={settings.address || ''}
          onChange={(e) => setSettings({ ...settings, address: e.target.value })}
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="სამუშაო საათები (დაწყება)"
            type="number"
            min="0"
            max="23"
            value={settings.workStartHour || '10'}
            onChange={(e) => setSettings({ ...settings, workStartHour: e.target.value })}
          />
          <Input
            label="სამუშაო საათები (დასრულება)"
            type="number"
            min="0"
            max="23"
            value={settings.workEndHour || '20'}
            onChange={(e) => setSettings({ ...settings, workEndHour: e.target.value })}
          />
        </div>

        <Input
          label="სლოტის ინტერვალი (წუთი)"
          type="number"
          value={settings.slotInterval || '30'}
          onChange={(e) => setSettings({ ...settings, slotInterval: e.target.value })}
        />

        <Button onClick={handleSave} isLoading={saving}>
          {ka.common.save}
        </Button>
      </div>

      {/* SMS Status */}
      <div className="bg-white rounded-xl border border-cream-200 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">SMS სტატუსი</h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 bg-yellow-50 rounded-lg text-center">
            <p className="text-2xl font-bold text-yellow-700">{smsStatus.pending}</p>
            <p className="text-xs text-yellow-600">{ka.sms.pending}</p>
          </div>
          <div className="p-3 bg-blue-50 rounded-lg text-center">
            <p className="text-2xl font-bold text-blue-700">{smsStatus.queued}</p>
            <p className="text-xs text-blue-600">{ka.sms.queued}</p>
          </div>
          <div className="p-3 bg-green-50 rounded-lg text-center">
            <p className="text-2xl font-bold text-green-700">{smsStatus.sent}</p>
            <p className="text-xs text-green-600">{ka.sms.sent}</p>
          </div>
          <div className="p-3 bg-red-50 rounded-lg text-center">
            <p className="text-2xl font-bold text-red-700">{smsStatus.failed}</p>
            <p className="text-xs text-red-600">{ka.sms.failed}</p>
          </div>
        </div>

        <Button variant="secondary" onClick={processSmsQueue}>
          SMS რიგის ხელით დამუშავება
        </Button>
      </div>
    </div>
  );
}
