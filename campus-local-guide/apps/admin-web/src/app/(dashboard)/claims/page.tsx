'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function ClaimsPage() {
  const [claims, setClaims] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchClaims(); }, []);

  const fetchClaims = async () => {
    try {
      const res = await api.get('/claims/queue?limit=50');
      setClaims(res.data.data || []);
    } catch {} finally { setLoading(false); }
  };

  const handleApprove = async (id: string) => {
    try {
      await api.patch(`/claims/${id}/approve`);
      fetchClaims();
    } catch {}
  };

  const handleReject = async (id: string) => {
    const reason = prompt('Lý do từ chối:');
    if (!reason) return;
    try {
      await api.patch(`/claims/${id}/reject`, { reason });
      fetchClaims();
    } catch {}
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Duyệt Claim</h1>
      {loading ? (
        <div className="animate-pulse">Đang tải...</div>
      ) : claims.length === 0 ? (
        <div className="card text-center text-gray-500">Không có claim nào chờ duyệt</div>
      ) : (
        <div className="space-y-4">
          {claims.map((claim) => (
            <div key={claim._id} className="card">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-semibold">Claim #{claim._id?.slice(-6)}</h3>
                  <p className="text-gray-500 text-sm mt-1">Đại diện: {claim.representative_name}</p>
                  <p className="text-gray-500 text-sm">SĐT: {claim.phone}</p>
                  <p className="text-gray-500 text-sm">OTP: {claim.otp_verified ? '✅ Đã xác minh' : '❌ Chưa'}</p>
                  <p className="text-gray-500 text-sm">Bằng chứng: {claim.on_site_proof?.length || 0} ảnh</p>
                  {claim.business_license && <span className="badge badge-green mt-2">Có giấy phép</span>}
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleApprove(claim._id)} className="btn-success">Duyệt</button>
                  <button onClick={() => handleReject(claim._id)} className="btn-danger">Từ chối</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
