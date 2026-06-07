'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => { fetchUsers(); }, [search]);

  const fetchUsers = async () => {
    try {
      const params = search ? `?search=${encodeURIComponent(search)}` : '';
      const res = await api.get(`/admin/users${params}`);
      setUsers(res.data.data || []);
    } catch {} finally { setLoading(false); }
  };

  const handleWarn = async (id: string) => {
    const reason = prompt('Lý do cảnh cáo:');
    if (!reason) return;
    await api.patch(`/admin/users/${id}/warn`, { reason });
    fetchUsers();
  };

  const handleBan = async (id: string) => {
    if (!confirm('Chắc chắn muốn ban user này?')) return;
    const reason = prompt('Lý do ban:');
    if (!reason) return;
    await api.patch(`/admin/users/${id}/ban`, { reason });
    fetchUsers();
  };

  const handleUnban = async (id: string) => {
    await api.patch(`/admin/users/${id}/unban`);
    fetchUsers();
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Quản lý người dùng</h1>
      <div className="mb-4">
        <input
          type="text"
          placeholder="Tìm theo tên hoặc email..."
          className="input max-w-md"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {loading ? (
        <div className="animate-pulse">Đang tải...</div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Tên</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Email</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Vai trò</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Trust</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Trạng thái</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {users.map((user) => (
                <tr key={user._id}>
                  <td className="px-4 py-3 text-sm">{user.name}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{user.email}</td>
                  <td className="px-4 py-3"><span className="badge badge-blue">{user.role}</span></td>
                  <td className="px-4 py-3 text-sm">{user.trust_score} ({user.trust_level})</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${user.status === 'ACTIVE' ? 'badge-green' : user.status === 'WARNED' ? 'badge-yellow' : 'badge-red'}`}>
                      {user.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      {user.status === 'ACTIVE' && (
                        <>
                          <button onClick={() => handleWarn(user._id)} className="text-yellow-600 text-sm hover:underline">Cảnh cáo</button>
                          <button onClick={() => handleBan(user._id)} className="text-red-600 text-sm hover:underline">Ban</button>
                        </>
                      )}
                      {user.status === 'BANNED' && (
                        <button onClick={() => handleUnban(user._id)} className="text-green-600 text-sm hover:underline">Gỡ ban</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
