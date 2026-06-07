'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function VendorDashboard() {
  const [locations, setLocations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/locations/my-locations?limit=50').then(res => {
      setLocations(res.data.data || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="card">
          <p className="text-sm text-gray-500">Địa điểm sở hữu</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{locations.length}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Tổng lượt xem</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{locations.reduce((s, l) => s + (l.view_count || 0), 0)}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Đánh giá trung bình</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">
            {locations.length > 0 ? (locations.reduce((s, l) => s + (l.avg_rating || 0), 0) / locations.length).toFixed(1) : '0.0'}
          </p>
        </div>
      </div>
      <div className="card">
        <h2 className="text-lg font-semibold mb-4">Địa điểm của tôi</h2>
        {loading ? <div className="animate-pulse">Đang tải...</div> : locations.length === 0 ? (
          <p className="text-gray-500">Bạn chưa sở hữu địa điểm nào</p>
        ) : (
          <div className="space-y-3">
            {locations.map(loc => (
              <div key={loc._id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium">{loc.name}</p>
                  <p className="text-sm text-gray-500">{loc.address}</p>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span>⭐ {loc.avg_rating?.toFixed(1) || '0.0'}</span>
                  <span>👁 {loc.view_count || 0}</span>
                  <span className={`badge ${loc.status === 'PUBLISHED' ? 'badge-green' : 'badge-yellow'}`}>{loc.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
