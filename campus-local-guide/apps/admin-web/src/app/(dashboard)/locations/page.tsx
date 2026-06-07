'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function LocationsPage() {
  const [locations, setLocations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchLocations(); }, []);

  const fetchLocations = async () => {
    try {
      const res = await api.get('/locations/queue?limit=50');
      setLocations(res.data.data || []);
    } catch {} finally { setLoading(false); }
  };

  const handleApprove = async (id: string) => {
    try {
      await api.patch(`/locations/${id}/status`, { status: 'PUBLISHED' });
      fetchLocations();
    } catch {}
  };

  const handleReject = async (id: string) => {
    const reason = prompt('Lý do từ chối:');
    if (!reason) return;
    try {
      await api.patch(`/locations/${id}/status`, { status: 'REJECTED', reason });
      fetchLocations();
    } catch {}
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Duyệt địa điểm</h1>
      {loading ? (
        <div className="animate-pulse">Đang tải...</div>
      ) : locations.length === 0 ? (
        <div className="card text-center text-gray-500">Không có địa điểm nào chờ duyệt</div>
      ) : (
        <div className="space-y-4">
          {locations.map((loc) => (
            <div key={loc._id} className="card">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-semibold">{loc.name}</h3>
                  <p className="text-gray-500 text-sm mt-1">{loc.address}</p>
                  <p className="text-gray-600 mt-2">{loc.description?.substring(0, 150)}...</p>
                  <div className="flex gap-2 mt-3">
                    {loc.tags?.map((tag: string, i: number) => (
                      <span key={i} className="badge badge-blue">{tag}</span>
                    ))}
                  </div>
                  {loc.potential_duplicate && (
                    <span className="badge badge-yellow mt-2">⚠️ Nghi trùng lặp</span>
                  )}
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleApprove(loc._id)} className="btn-success">Duyệt</button>
                  <button onClick={() => handleReject(loc._id)} className="btn-danger">Từ chối</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
