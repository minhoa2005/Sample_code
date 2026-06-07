'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function VendorLocationsPage() {
  const [locations, setLocations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState({ description: '', address: '' });

  useEffect(() => { fetchLocations(); }, []);

  const fetchLocations = async () => {
    try {
      const res = await api.get('/locations/my-locations?limit=50');
      setLocations(res.data.data || []);
    } catch {} finally { setLoading(false); }
  };

  const handleEdit = (loc: any) => {
    setEditing(loc._id);
    setForm({ description: loc.description, address: loc.address });
  };

  const handleSave = async (id: string) => {
    try {
      await api.put(`/locations/${id}`, form);
      setEditing(null);
      fetchLocations();
    } catch {}
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Địa điểm của tôi</h1>
      {loading ? <div className="animate-pulse">Đang tải...</div> : locations.length === 0 ? (
        <div className="card text-center text-gray-500">Bạn chưa sở hữu địa điểm nào. Hãy claim một địa điểm!</div>
      ) : (
        <div className="space-y-4">
          {locations.map(loc => (
            <div key={loc._id} className="card">
              {editing === loc._id ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
                    <textarea className="input" rows={3} value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Địa chỉ</label>
                    <input className="input" value={form.address} onChange={e => setForm({...form, address: e.target.value})} />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleSave(loc._id)} className="btn-primary">Lưu</button>
                    <button onClick={() => setEditing(null)} className="btn-secondary">Hủy</button>
                  </div>
                </div>
              ) : (
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-semibold">{loc.name}</h3>
                    <p className="text-gray-500 text-sm mt-1">{loc.address}</p>
                    <p className="text-gray-600 mt-2">{loc.description?.substring(0, 200)}...</p>
                    <div className="flex items-center gap-4 mt-3 text-sm text-gray-500">
                      <span>⭐ {loc.avg_rating?.toFixed(1) || '0.0'}</span>
                      <span>👁 {loc.view_count || 0}</span>
                      <span>💬 {loc.review_count || 0} đánh giá</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleEdit(loc)} className="btn-secondary text-sm">Chỉnh sửa</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
