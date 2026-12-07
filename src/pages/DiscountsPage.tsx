import { Check, Copy, Plus, Tag, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Button } from '~/components/ui/Button';
import { Input } from '~/components/ui/Input';
import { Modal } from '~/components/ui/Modal';
import { SegmentedControl } from '~/components/ui/SegmentedControl';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import type { DiscountCode } from '~/lib/types';
import { cn } from '~/lib/utils';

function formatExpiry(expiresAt: string | null): string {
  if (!expiresAt) return ka.discount.noExpiry;
  const d = new Date(expiresAt);
  return d.toLocaleDateString('ka-GE', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function DiscountsPage() {
  const [codes, setCodes] = useState<DiscountCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const [form, setForm] = useState({
    type: 'Percentage' as 'Percentage' | 'Fixed',
    value: '',
    code: '',
    maxUses: '',
    expiresAt: '',
  });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    api.discounts
      .list()
      .then(setCodes)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleCopy = (code: DiscountCode) => {
    navigator.clipboard.writeText(code.code).then(() => {
      setCopiedId(code.id);
      toast.success(ka.discount.copied);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const handleGenerate = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const code = Array.from(
      { length: 8 },
      () => chars[Math.floor(Math.random() * chars.length)],
    ).join('');
    setForm((f) => ({ ...f, code }));
  };

  const handleCreate = async () => {
    const value = Number(form.value);
    if (!value || value <= 0) {
      toast.error('მნიშვნელობა სავალდებულოა');
      return;
    }
    if (form.type === 'Percentage' && value > 100) {
      toast.error('პროცენტი არ შეიძლება 100-ზე მეტი იყოს');
      return;
    }
    setCreating(true);
    try {
      const created = await api.discounts.create({
        type: form.type,
        value,
        code: form.code || null,
        maxUses: form.maxUses ? Number(form.maxUses) : null,
        expiresAt: form.expiresAt || null,
      });
      setCodes((prev) => [created as unknown as DiscountCode, ...prev]);
      setShowCreate(false);
      setForm({ type: 'Percentage', value: '', code: '', maxUses: '', expiresAt: '' });
      toast.success('კოდი შეიქმნა');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : ka.common.error);
    } finally {
      setCreating(false);
    }
  };

  const handleDeactivate = async (id: number) => {
    try {
      await api.discounts.deactivate(id);
      setCodes((prev) => prev.map((c) => (c.id === id ? { ...c, isActive: false } : c)));
      toast.success('კოდი გამორთულია');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : ka.common.error);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Tag size={24} className="text-primary-500" />
          <h1 className="text-2xl font-bold text-gray-900">{ka.discount.title}</h1>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus size={16} className="mr-1.5" />
          {ka.discount.create}
        </Button>
      </div>

      {loading ? (
        <p className="text-sm text-gray-400 text-center py-8">{ka.common.loading}</p>
      ) : codes.length === 0 ? (
        <div className="bg-white rounded-xl border border-cream-200 p-12 text-center">
          <Tag size={40} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500">{ka.common.noData}</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-cream-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-cream-200 bg-cream-50 text-xs text-gray-500 uppercase tracking-wide">
                <th className="px-4 py-3 text-left">{ka.discount.code}</th>
                <th className="px-4 py-3 text-left">{ka.discount.type}</th>
                <th className="px-4 py-3 text-left">{ka.discount.value}</th>
                <th className="px-4 py-3 text-left">{ka.discount.maxUses}</th>
                <th className="px-4 py-3 text-left">{ka.discount.used}</th>
                <th className="px-4 py-3 text-left">{ka.discount.expires}</th>
                <th className="px-4 py-3 text-left">სტატუსი</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-100">
              {codes.map((c) => (
                <tr
                  key={c.id}
                  className={cn('hover:bg-cream-50 transition-colors', !c.isActive && 'opacity-50')}
                >
                  <td className="px-4 py-3 font-mono font-semibold text-gray-900 tracking-wider">
                    {c.code}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {c.type === 'Percentage' ? ka.discount.percentage : ka.discount.fixed}
                  </td>
                  <td className="px-4 py-3 font-medium text-primary-700">
                    {c.type === 'Percentage' ? `${c.value}%` : `${c.value}₾`}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {c.maxUses == null ? ka.discount.unlimited : c.maxUses}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{c.usedCount}</td>
                  <td className="px-4 py-3 text-gray-600">{formatExpiry(c.expiresAt)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full',
                        c.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500',
                      )}
                    >
                      {c.isActive ? ka.discount.active : ka.discount.inactive}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 justify-end">
                      <button
                        type="button"
                        onClick={() => handleCopy(c)}
                        title={ka.discount.copyCode}
                        className="p-1.5 rounded hover:bg-cream-200 text-gray-400 hover:text-gray-700 transition-colors"
                      >
                        {copiedId === c.id ? (
                          <Check size={14} className="text-green-600" />
                        ) : (
                          <Copy size={14} />
                        )}
                      </button>
                      {c.isActive && (
                        <button
                          type="button"
                          onClick={() => handleDeactivate(c.id)}
                          title={ka.discount.deactivate}
                          className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title={ka.discount.create}>
        <div className="space-y-4">
          <div>
            <p className="text-xs text-gray-500 mb-1.5">{ka.discount.type}</p>
            <SegmentedControl
              name="discount-type"
              ariaLabel={ka.discount.type}
              value={form.type}
              onChange={(v) => setForm((f) => ({ ...f, type: v as 'Percentage' | 'Fixed' }))}
              options={[
                { value: 'Percentage', label: `${ka.discount.percentage} (%)` },
                { value: 'Fixed', label: `${ka.discount.fixed} (₾)` },
              ]}
            />
          </div>

          <Input
            label={`${ka.discount.value} ${form.type === 'Percentage' ? '(%)' : '(₾)'}`}
            type="number"
            min="0"
            step={form.type === 'Percentage' ? '1' : '0.01'}
            value={form.value}
            onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))}
            placeholder={form.type === 'Percentage' ? '20' : '10'}
          />

          <div className="space-y-1">
            <p className="text-xs font-medium text-gray-700">
              {ka.discount.code} <span className="text-gray-400 font-normal">(სურვილისამებრ)</span>
            </p>
            <div className="flex gap-2">
              <Input
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                placeholder="YOUTUBE20"
                className="flex-1"
              />
              <Button variant="outline" onClick={handleGenerate} type="button">
                {ka.discount.generate}
              </Button>
            </div>
            <p className="text-xs text-gray-400">ცარიელი დატოვებისას ავტომატურად გენერირდება</p>
          </div>

          <div className="space-y-1">
            <Input
              label={`${ka.discount.maxUses} (სურვილისამებრ)`}
              type="number"
              min="1"
              value={form.maxUses}
              onChange={(e) => setForm((f) => ({ ...f, maxUses: e.target.value }))}
              placeholder={ka.discount.maxUsesPlaceholder}
            />
            <p className="text-xs text-gray-400">{ka.discount.maxUsesHint}</p>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-medium text-gray-700">
              {ka.discount.expires}{' '}
              <span className="text-gray-400 font-normal">(სურვილისამებრ)</span>
            </p>
            <input
              type="date"
              value={form.expiresAt}
              onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))}
              className="w-full border border-cream-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
            />
            <p className="text-xs text-gray-400">{ka.discount.expiresHint}</p>
          </div>

          <div className="flex gap-2 pt-2">
            <Button variant="outline" onClick={() => setShowCreate(false)} className="flex-1">
              {ka.common.cancel}
            </Button>
            <Button onClick={handleCreate} isLoading={creating} className="flex-1">
              {ka.discount.create}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
