'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function CategoriesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [tags, setTags] = useState<any[]>([]);
  const [newCat, setNewCat] = useState('');
  const [newTag, setNewTag] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [catRes, tagRes] = await Promise.all([
        api.get('/locations/categories'),
        api.get('/locations/tags'),
      ]);
      setCategories(catRes.data || []);
      setTags(tagRes.data || []);
    } catch {} finally { setLoading(false); }
  };

  const addCategory = async () => {
    if (!newCat.trim()) return;
    await api.post('/admin/categories', { name: newCat });
    setNewCat('');
    fetchData();
  };

  const addTag = async () => {
    if (!newTag.trim()) return;
    await api.post('/admin/tags', { name: newTag });
    setNewTag('');
    fetchData();
  };

  const deleteTag = async (id: string) => {
    if (!confirm('Xóa tag này?')) return;
    try {
      await api.delete(`/admin/tags/${id}`);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Không thể xóa');
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Quản lý Danh mục & Tag</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Categories */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Danh mục</h2>
          <div className="flex gap-2 mb-4">
            <input type="text" className="input flex-1" placeholder="Tên danh mục mới" value={newCat} onChange={e => setNewCat(e.target.value)} />
            <button onClick={addCategory} className="btn-primary">Thêm</button>
          </div>
          {loading ? <div className="animate-pulse">Đang tải...</div> : (
            <div className="space-y-2">
              {categories.map((cat) => (
                <div key={cat._id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <div>
                    <span className="font-medium">{cat.name}</span>
                    {cat.description && <span className="text-gray-500 text-sm ml-2">— {cat.description}</span>}
                  </div>
                  <span className={`badge ${cat.visible ? 'badge-green' : 'badge-gray'}`}>
                    {cat.visible ? 'Hiện' : 'Ẩn'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Tags */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Tag</h2>
          <div className="flex gap-2 mb-4">
            <input type="text" className="input flex-1" placeholder="Tên tag mới" value={newTag} onChange={e => setNewTag(e.target.value)} />
            <button onClick={addTag} className="btn-primary">Thêm</button>
          </div>
          {loading ? <div className="animate-pulse">Đang tải...</div> : (
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <div key={tag._id} className="flex items-center gap-1 bg-gray-100 rounded-full px-3 py-1.5">
                  <span className="text-sm">{tag.name}</span>
                  <button onClick={() => deleteTag(tag._id)} className="text-red-500 hover:text-red-700 text-xs ml-1">✕</button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
