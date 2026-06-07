'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const menuItems = [
  { href: '/', label: 'Tổng quan', icon: '📊' },
  { href: '/locations', label: 'Địa điểm', icon: '📍' },
  { href: '/claims', label: 'Claim', icon: '📋' },
  { href: '/reports', label: 'Báo cáo', icon: '🚩' },
  { href: '/disputes', label: 'Tranh chấp', icon: '⚖️' },
  { href: '/users', label: 'Người dùng', icon: '👥' },
  { href: '/categories', label: 'Danh mục & Tag', icon: '🏷️' },
  { href: '/audit-logs', label: 'Nhật ký hệ thống', icon: '📝' },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-white border-r border-gray-200 min-h-screen p-4">
      <div className="mb-8">
        <h1 className="text-xl font-bold text-blue-600">Campus Guide</h1>
        <p className="text-xs text-gray-500">Admin Dashboard</p>
      </div>
      <nav className="space-y-1">
        {menuItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto pt-8">
        <button
          onClick={() => { localStorage.removeItem('admin_token'); window.location.href = '/login'; }}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 w-full"
        >
          <span>🚪</span>
          Đăng xuất
        </button>
      </div>
    </aside>
  );
}
