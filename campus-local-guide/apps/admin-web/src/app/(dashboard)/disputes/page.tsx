'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function DisputesPage() {
  const [disputes, setDisputes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => { fetchDisputes(); }, [filter]);

  const fetchDisputes = async () => {
    try {
      const params = filter ? `?status=${filter}` : '';
      const res = await api.get(`/disputes${params}`);
      setDisputes(res.data.data || []);
    } catch {} finally { setLoading(false); }
  };

  const handleResolve = async (id: string, resolution: string) => {
    const notes = prompt('Ghi chú:');
    await api.patch(`/disputes/${id}/resolve`, { resolution_type: resolution, notes });
    fetchDisputes();
  };

  const typeLabels: Record<string, string> = {
    OWNER_WRONG: 'Chủ sai',
    DUPLICATE_LOCATION: 'Trùng lặp',
    SAME_ADDRESS: 'Cùng địa chỉ',
    REQUEST_ACCESS: 'Yêu cầu truy cập',
    MERGE_REQUEST: 'Hợp nhất',
    APPEAL_DUPLICATE: 'Kháng nghị trùng',
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Tranh chấp & Trùng lặp</h1>
      <div className="flex gap-2 mb-4">
        {['', 'OPEN', 'PENDING_EVIDENCE', 'RESOLVED_KEEP', 'RESOLVED_TRANSFER', 'RESOLVED_REVOKE'].map(s => (
          <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 rounded-lg text-sm ${filter === s ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'}`}>
            {s || 'Tất cả'}
          </button>
        ))}
      </div>
      {loading ? (
        <div className="animate-pulse">Đang tải...</div>
      ) : disputes.length === 0 ? (
        <div className="card text-center text-gray-500">Không có tranh chấp nào</div>
      ) : (
        <div className="space-y-4">
          {disputes.map((d) => (
            <div key={d._id} className="card">
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="badge badge-blue">{typeLabels[d.dispute_type] || d.dispute_type}</span>
                    <span className={`badge ${d.status.startsWith('RESOLVED') ? 'badge-green' : 'badge-yellow'}`}>{d.status}</span>
                  </div>
                  <p className="text-gray-500 text-sm mt-2">Địa điểm: {d.location_id?.slice(-8)}</p>
                  <p className="text-gray-500 text-sm">Bên liên quan: {d.parties?.length || 0}</p>
                  <p className="text-gray-500 text-sm">Bằng chứng: {d.evidence?.length || 0}</p>
                  {d.request_access_deadline && (
                    <p className="text-orange-600 text-sm mt-1">Hạn phản hồi: {new Date(d.request_access_deadline).toLocaleDateString('vi-VN')}</p>
                  )}
                </div>
                {d.status === 'OPEN' && (
                  <div className="flex gap-2">
                    <button onClick={() => handleResolve(d._id, 'KEEP')} className="btn-secondary text-sm">Giữ chủ</button>
                    <button onClick={() => handleResolve(d._id, 'TRANSFER')} className="btn-primary text-sm">Chuyển quyền</button>
                    <button onClick={() => handleResolve(d._id, 'REVOKE')} className="btn-danger text-sm">Thu hồi</button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
