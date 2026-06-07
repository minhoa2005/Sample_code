'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function ReportsPage() {
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchReports(); }, []);

  const fetchReports = async () => {
    try {
      const res = await api.get('/reports/queue?limit=50');
      setReports(res.data.data || []);
    } catch {} finally { setLoading(false); }
  };

  const handleResolve = async (id: string) => {
    const resolution = prompt('Kết quả xử lý:');
    if (!resolution) return;
    await api.patch(`/reports/${id}/resolve`, { resolution });
    fetchReports();
  };

  const handleDismiss = async (id: string) => {
    await api.patch(`/reports/${id}/dismiss`);
    fetchReports();
  };

  const typeLabels: Record<string, string> = {
    WRONG_INFO: 'Sai thông tin',
    SPAM: 'Spam',
    CLOSED: 'Đã đóng cửa',
    WRONG_OWNER: 'Chủ sai',
    OTHER: 'Khác',
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Xử lý báo cáo</h1>
      {loading ? (
        <div className="animate-pulse">Đang tải...</div>
      ) : reports.length === 0 ? (
        <div className="card text-center text-gray-500">Không có báo cáo nào chờ xử lý</div>
      ) : (
        <div className="space-y-4">
          {reports.map((r) => (
            <div key={r._id} className="card">
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="badge badge-red">{typeLabels[r.report_type] || r.report_type}</span>
                    <span className="badge badge-gray">{r.target_type}</span>
                  </div>
                  <p className="text-gray-500 text-sm mt-2">Đối tượng: {r.target_id?.slice(-8)}</p>
                  {r.description && <p className="text-gray-600 mt-1">{r.description}</p>}
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleResolve(r._id)} className="btn-success text-sm">Xử lý</button>
                  <button onClick={() => handleDismiss(r._id)} className="btn-secondary text-sm">Bỏ qua</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
