'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function DashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/dashboard').then(res => { setStats(res.data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="animate-pulse">Đang tải...</div>;
  if (!stats) return <div>Không thể tải dữ liệu</div>;

  const statCards = [
    { label: 'Tổng người dùng', value: stats.total_users, icon: '👥', color: 'bg-blue-500' },
    { label: 'Địa điểm đã duyệt', value: stats.locations_by_status?.PUBLISHED || 0, icon: '📍', color: 'bg-green-500' },
    { label: 'Chờ duyệt', value: stats.locations_by_status?.SUBMITTED || 0, icon: '⏳', color: 'bg-yellow-500' },
    { label: 'Tổng đánh giá', value: stats.total_reviews, icon: '⭐', color: 'bg-purple-500' },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Tổng quan</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((card) => (
          <div key={card.label} className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{card.label}</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{card.value}</p>
              </div>
              <div className={`${card.color} w-12 h-12 rounded-xl flex items-center justify-center text-2xl`}>
                {card.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Users by role */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Người dùng theo vai trò</h2>
          <div className="space-y-3">
            {Object.entries(stats.users_by_role || {}).map(([role, count]) => (
              <div key={role} className="flex justify-between items-center">
                <span className="text-gray-700">{role}</span>
                <span className="font-semibold">{count as number}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Địa điểm theo trạng thái</h2>
          <div className="space-y-3">
            {Object.entries(stats.locations_by_status || {}).map(([status, count]) => (
              <div key={status} className="flex justify-between items-center">
                <span className={`badge ${status === 'PUBLISHED' ? 'badge-green' : status === 'SUBMITTED' ? 'badge-yellow' : 'badge-gray'}`}>
                  {status}
                </span>
                <span className="font-semibold">{count as number}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
