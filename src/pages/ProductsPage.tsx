import { AlertTriangle, Minus, Package, Pencil, Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '~/components/auth/AuthProvider';
import { Button } from '~/components/ui/Button';
import { Input } from '~/components/ui/Input';
import { Modal } from '~/components/ui/Modal';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import type { Product, Service } from '~/lib/types';
import { cn } from '~/lib/utils';

export function ProductsPage() {
  const { isSuperAdmin } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState({
    name: '',
    brand: '',
    price: '',
    stockQuantity: '',
    lowStockThreshold: '5',
    unit: 'ერთეული',
    serviceIds: [] as number[],
  });
  const [submitting, setSubmitting] = useState(false);

  // Stock adjustment modal
  const [stockModal, setStockModal] = useState<Product | null>(null);
  const [stockAdjust, setStockAdjust] = useState('');

  const loadProducts = useCallback(() => {
    api.products
      .list()
      .then((data) => {
        if (Array.isArray(data)) setProducts(data as Product[]);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadProducts();
    api.services
      .list()
      .then((data) => {
        if (Array.isArray(data)) setServices(data as Service[]);
      })
      .catch((err) => console.error(err));
  }, [loadProducts]);

  const openNew = () => {
    setEditing(null);
    setForm({
      name: '',
      brand: '',
      price: '',
      stockQuantity: '',
      lowStockThreshold: '5',
      unit: 'ერთეული',
      serviceIds: [],
    });
    setShowModal(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name,
      brand: p.brand || '',
      price: String(p.price),
      stockQuantity: String(p.stockQuantity),
      lowStockThreshold: String(p.lowStockThreshold),
      unit: p.unit,
      serviceIds: p.serviceIds || [],
    });
    setShowModal(true);
  };

  const toggleService = (id: number) => {
    setForm((prev) => ({
      ...prev,
      serviceIds: prev.serviceIds.includes(id)
        ? prev.serviceIds.filter((sid) => sid !== id)
        : [...prev.serviceIds, id],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const payload = {
        name: form.name,
        brand: form.brand || null,
        price: Number(form.price),
        stockQuantity: Number(form.stockQuantity),
        lowStockThreshold: Number(form.lowStockThreshold),
        unit: form.unit,
        serviceIds: form.serviceIds,
      };

      if (editing) {
        await api.products.update(editing.id, payload);
      } else {
        await api.products.create(payload);
      }

      toast.success(editing ? 'პროდუქტი განახლდა' : 'პროდუქტი შეიქმნა');
      setShowModal(false);
      loadProducts();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : ka.common.error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStockAdjust = async (adjustment: number) => {
    if (!stockModal) return;

    try {
      await api.products.updateStock(stockModal.id, adjustment);
      toast.success('მარაგი განახლდა');
      setStockModal(null);
      setStockAdjust('');
      loadProducts();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : ka.common.error);
    }
  };

  const handleDelete = async (p: Product) => {
    if (!confirm('წაიშალოს პროდუქტი?')) return;

    try {
      await api.products.delete(p.id);
      toast.success('პროდუქტი წაიშალა');
      loadProducts();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : ka.common.error);
    }
  };

  const getServiceById = (id: number) => services.find((s) => s.id === id);

  if (!isSuperAdmin) {
    return <div className="p-8 text-center text-gray-400">წვდომა აკრძალულია</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">{ka.product.list}</h1>
        <Button onClick={openNew}>
          <Plus size={16} />
          {ka.common.add}
        </Button>
      </div>

      {/* Low stock warning */}
      {products.some((p) => p.isLowStock && p.isActive) && (
        <div className="flex items-center gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
          <AlertTriangle size={16} className="text-yellow-600 shrink-0" />
          <p className="text-sm text-yellow-700">
            {products.filter((p) => p.isLowStock && p.isActive).length} პროდუქტს აქვს დაბალი მარაგი
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading
          ? Array.from({ length: 6 }, (_, i) => (
              <div key={`skeleton-${i}`} className="h-40 bg-cream-100 rounded-xl animate-pulse" />
            ))
          : products.map((p) => (
              <div
                key={p.id}
                className={cn(
                  'bg-white rounded-xl border border-cream-200 p-4 space-y-3',
                  !p.isActive && 'opacity-60',
                  p.isLowStock && p.isActive && 'border-yellow-300',
                )}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-900">{p.name}</h3>
                    {p.brand && <p className="text-xs text-gray-400">{p.brand}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="p-1.5 rounded-lg hover:bg-cream-100 text-gray-400 hover:text-gray-600"
                  >
                    <Pencil size={14} />
                  </button>
                </div>

                {/* Service badges */}
                {p.serviceIds && p.serviceIds.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {p.serviceIds.map((sid) => {
                      const svc = getServiceById(sid);
                      if (!svc) return null;
                      return (
                        <span
                          key={sid}
                          className="text-xs px-2 py-0.5 rounded-full bg-primary-50 text-primary-700"
                        >
                          {svc.name}
                        </span>
                      );
                    })}
                  </div>
                )}

                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">{ka.product.price}</span>
                  <span className="font-semibold text-primary-600">
                    {p.price} {ka.common.gel}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Package
                      size={14}
                      className={p.isLowStock ? 'text-yellow-500' : 'text-gray-400'}
                    />
                    <span
                      className={cn(
                        'text-sm font-medium',
                        p.isLowStock ? 'text-yellow-600' : 'text-gray-700',
                      )}
                    >
                      {p.stockQuantity} {p.unit}
                    </span>
                    {p.isLowStock && (
                      <span className="text-xs bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded-full">
                        {ka.product.lowStock}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setStockModal(p);
                      setStockAdjust('');
                    }}
                    className="text-xs text-primary-500 hover:text-primary-700 font-medium"
                  >
                    {ka.product.adjust}
                  </button>
                </div>
              </div>
            ))}
      </div>

      {!loading && products.length === 0 && (
        <div className="p-8 text-center text-gray-400">{ka.common.noData}</div>
      )}

      {/* Product Form Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={
          editing ? `${ka.common.edit}: ${editing.name}` : `${ka.common.add} ${ka.product.title}`
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label={ka.product.name}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <Input
            label={ka.product.brand}
            value={form.brand}
            onChange={(e) => setForm({ ...form, brand: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label={`${ka.product.price} (${ka.common.gel})`}
              type="number"
              step="0.01"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              required
            />
            <Input
              label={ka.product.unit}
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label={ka.product.stock}
              type="number"
              value={form.stockQuantity}
              onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
              required
            />
            <Input
              label={ka.product.threshold}
              type="number"
              value={form.lowStockThreshold}
              onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
              required
            />
          </div>

          {/* Service checkboxes */}
          {services.length > 0 && (
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">{ka.service.list}</p>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {services
                  .filter((s) => s.isActive)
                  .map((svc) => (
                    <label
                      key={svc.id}
                      className={cn(
                        'relative flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors',
                        form.serviceIds.includes(svc.id)
                          ? 'border-primary-400 bg-primary-50'
                          : 'border-cream-200 hover:border-primary-200',
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={form.serviceIds.includes(svc.id)}
                        onChange={() => toggleService(svc.id)}
                        className="sr-only"
                      />
                      <span className="text-sm text-gray-800">{svc.name}</span>
                      {form.serviceIds.includes(svc.id) && (
                        <span className="ml-auto text-primary-500 text-xs font-medium">
                          &#10003;
                        </span>
                      )}
                    </label>
                  ))}
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <Button
              variant="outline"
              type="button"
              onClick={() => setShowModal(false)}
              className="flex-1"
            >
              {ka.common.cancel}
            </Button>
            <Button type="submit" isLoading={submitting} className="flex-1">
              {ka.common.save}
            </Button>
          </div>
          {editing && (
            <button
              type="button"
              onClick={() => {
                setShowModal(false);
                handleDelete(editing);
              }}
              className="w-full text-center text-xs text-red-400 hover:text-red-600 pt-1"
            >
              {ka.common.delete}
            </button>
          )}
        </form>
      </Modal>

      {/* Stock Adjustment Modal */}
      <Modal
        isOpen={!!stockModal}
        onClose={() => setStockModal(null)}
        title={stockModal ? `${ka.product.adjust}: ${stockModal.name}` : ''}
      >
        {stockModal && (
          <div className="space-y-4">
            <p className="text-sm text-gray-500">
              მიმდინარე მარაგი:{' '}
              <span className="font-semibold text-gray-900">
                {stockModal.stockQuantity} {stockModal.unit}
              </span>
            </p>

            <Input
              label="კორექციის რაოდენობა"
              type="number"
              value={stockAdjust}
              onChange={(e) => setStockAdjust(e.target.value)}
              placeholder="მაგ: 10"
            />

            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  const val = Number(stockAdjust);
                  if (val > 0) handleStockAdjust(-val);
                }}
                disabled={!stockAdjust || Number(stockAdjust) <= 0}
                className="flex-1"
              >
                <Minus size={14} />
                შემცირება
              </Button>
              <Button
                onClick={() => {
                  const val = Number(stockAdjust);
                  if (val > 0) handleStockAdjust(val);
                }}
                disabled={!stockAdjust || Number(stockAdjust) <= 0}
                className="flex-1"
              >
                <Plus size={14} />
                დამატება
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
