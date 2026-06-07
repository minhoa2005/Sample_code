'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function VendorStatsPage() {
  const [locations, setLocations] = useState<any[]>([]);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [stats, setStats] = useState<any>(null);
  const [period, setPeriod] = useState('30');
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
      const loc = locations.find(l => l._id === selectedLocation);
      if (loc) {
        setStats({
          view_count: loc.view_count || 0,
          review_count: loc.review_count || 0,
          avg_rating: loc.avg_rating || 0,
        });
      }
    }
  }, [selectedLocation, locations]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Thống kê</h1>
      <div className="flex items-center gap-4 mb-6">
        <select className="input max-w-md" value={selectedLocation} onChange={e => setSelectedLocation(e.target.value)}>
          {locations.map(loc => <option key={loc._id} value={loc._id}>{loc.name}</option>)}
        </select>
        <div className="flex gap-2">
          {['7', '30'].map(d => (
            <button key={d} onClick={() => setPeriod(d)} className={`px-3 py-1.5 rounded-lg text-sm ${period === d ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-700'}`}>
              {d} ngày
            </button>
          ))}
        </div>
      </div>

      {loading ? <div className="animate-pulse">Đang tải...</div> : !stats ? (
        <div className="card text-center text-gray-500">Chọn địa điểm để xem thống kê</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="card text-center">
            <p className="text-sm text-gray-500">Lượt xem</p>
            <p className="text-4xl font-bold text-gray-900 mt-2">{stats.view_count}</p>
          </div>
          <div className="card text-center">
            <p className="text-sm text-gray-500">Số đánh giá</p>
            <p className="text-4xl font-bold text-gray-900 mt-2">{stats.review_count}</p>
          </div>
          <div className="card text-center">
            <p className="text-sm text-gray-500">Đánh giá trung bình</p>
            <p className="text-4xl font-bold text-yellow-500 mt-2">{stats.avg_rating?.toFixed(1) || '0.0'} ⭐</p>
          </div>
        </div>
      )}
    </div>
  );
}
