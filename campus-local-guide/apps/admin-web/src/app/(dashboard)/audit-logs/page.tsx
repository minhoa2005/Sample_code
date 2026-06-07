'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => { fetchLogs(page); }, [page]);

  const fetchLogs = async (p: number) => {
    setLoading(true);
    try {
      const res = await api.get(`/admin/audit-logs?page=${p}&limit=20`);
      setLogs(res.data.data || []);
      setTotalPages(res.data.pagination?.total_pages || 1);
    } catch {} finally { setLoading(false); }
  };

  const actionLabels: Record<string, string> = {
    WARN_USER: 'Cảnh cáo',
    BAN_USER: 'Ban',
    UNBAN_USER: 'Gỡ ban',
    CHANGE_ROLE: 'Đổi vai trò',
    ADJUST_TRUST: 'Điều chỉnh trust',
    PUBLISH_LOCATION: 'Duyệt địa điểm',
    REJECT_LOCATION: 'Từ chối địa điểm',
    RESOLVE_REPORT: 'Xử lý báo cáo',
    DISMISS_REPORT: 'Bác bỏ báo cáo',
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Nhật ký hệ thống</h1>
      {loading ? (
        <div className="animate-pulse">Đang tải...</div>
      ) : (
        <>
          <div className="card overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Thời gian</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Hành động</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Đối tượng</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Lý do</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {logs.map((log) => (
                  <tr key={log._id}>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {new Date(log.created_at).toLocaleString('vi-VN')}
                    </td>
                    <td className="px-4 py-3">
                      <span className="badge badge-blue">{actionLabels[log.action] || log.action}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {log.target_type} #{log.target_id?.slice(-6)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{log.reason || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Pagination */}
          <div className="flex justify-center gap-2 mt-4">
            <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1} className="btn-secondary disabled:opacity-50">Trước</button>
            <span className="px-4 py-2 text-sm text-gray-600">Trang {page}/{totalPages}</span>
            <button onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page === totalPages} className="btn-secondary disabled:opacity-50">Sau</button>
          </div>
        </>
      )}
    </div>
  );
}
