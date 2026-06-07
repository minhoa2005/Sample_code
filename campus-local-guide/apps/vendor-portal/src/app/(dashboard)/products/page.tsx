'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function VendorProductsPage() {
  const [locations, setLocations] = useState<any[]>([]);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [products, setProducts] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', price: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/locations/my-locations?limit=50').then(res => {
      const owned = res.data.data || [];
      setLocations(owned);
      if (owned.length > 0) setSelectedLocation(owned[0]._id);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (selectedLocation) {
      api.get(`/locations/${selectedLocation}/products`).then(res => setProducts(res.data || []));
    }
  }, [selectedLocation]);

  const handleAdd = async () => {
    if (!form.name) return;
    try {
      await api.post(`/locations/${selectedLocation}/products`, {
        name: form.name,
        description: form.description || undefined,
        price: form.price ? Number(form.price) : undefined,
      });
      setForm({ name: '', description: '', price: '' });
      setShowForm(false);
      const res = await api.get(`/locations/${selectedLocation}/products`);
      setProducts(res.data || []);
    } catch {}
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Xóa sản phẩm này?')) return;
    await api.delete(`/products/${id}`);
    const res = await api.get(`/locations/${selectedLocation}/products`);
    setProducts(res.data || []);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Quản lý sản phẩm</h1>
      <div className="flex items-center gap-4 mb-6">
        <select className="input max-w-md" value={selectedLocation} onChange={e => setSelectedLocation(e.target.value)}>
          {locations.map(loc => <option key={loc._id} value={loc._id}>{loc.name}</option>)}
        </select>
        <button onClick={() => setShowForm(true)} className="btn-primary">+ Thêm sản phẩm</button>
      </div>

      <p className="text-sm text-gray-500 mb-4">💡 Giá chỉ mang tính tham khảo. Tối đa 50 sản phẩm/địa điểm.</p>

      {showForm && (
        <div className="card mb-4">
          <h3 className="font-semibold mb-3">Thêm sản phẩm mới</h3>
          <div className="space-y-3">
            <input className="input" placeholder="Tên sản phẩm" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
            <textarea className="input" rows={2} placeholder="Mô tả" value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
            <input className="input" placeholder="Giá (tùy chọn)" type="number" value={form.price} onChange={e => setForm({...form, price: e.target.value})} />
            <div className="flex gap-2">
              <button onClick={handleAdd} className="btn-primary">Thêm</button>
              <button onClick={() => setShowForm(false)} className="btn-secondary">Hủy</button>
            </div>
          </div>
        </div>
      )}

      {loading ? <div className="animate-pulse">Đang tải...</div> : products.length === 0 ? (
        <div className="card text-center text-gray-500">Chưa có sản phẩm nào</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {products.map(p => (
            <div key={p._id} className="card">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold">{p.name}</h3>
                  {p.description && <p className="text-sm text-gray-500 mt-1">{p.description}</p>}
                  {p.price != null && <p className="text-emerald-600 font-medium mt-2">{p.price.toLocaleString('vi-VN')}đ</p>}
                </div>
                <button onClick={() => handleDelete(p._id)} className="text-red-500 hover:text-red-700 text-sm">Xóa</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
