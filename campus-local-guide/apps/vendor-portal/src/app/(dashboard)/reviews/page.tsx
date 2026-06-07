'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function VendorReviewsPage() {
  const [locations, setLocations] = useState<any[]>([]);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [reviews, setReviews] = useState<any[]>([]);
  const [replyText, setReplyText] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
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
      api.get(`/locations/${selectedLocation}/reviews`).then(res => {
        setReviews(res.data.data || []);
      });
    }
  }, [selectedLocation]);

  const handleReply = async (reviewId: string) => {
    if (!replyText.trim()) return;
    try {
      await api.post(`/reviews/${reviewId}/reply`, { content: replyText });
      setReplyText('');
      setReplyingTo(null);
      // Refresh reviews
      const res = await api.get(`/locations/${selectedLocation}/reviews`);
      setReviews(res.data.data || []);
    } catch {}
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Quản lý đánh giá</h1>

      {/* Location selector */}
      <div className="mb-6">
        <select className="input max-w-md" value={selectedLocation} onChange={e => setSelectedLocation(e.target.value)}>
          {locations.map(loc => (
            <option key={loc._id} value={loc._id}>{loc.name}</option>
          ))}
        </select>
      </div>

      {loading ? <div className="animate-pulse">Đang tải...</div> : reviews.length === 0 ? (
        <div className="card text-center text-gray-500">Chưa có đánh giá nào</div>
      ) : (
        <div className="space-y-4">
          {reviews.map(review => (
            <div key={review._id} className="card">
              <div className="flex items-center gap-2 mb-2">
                <div className="flex">
                  {[1,2,3,4,5].map(s => (
                    <span key={s} className={s <= review.rating ? 'text-yellow-400' : 'text-gray-300'}>★</span>
                  ))}
                </div>
                <span className="text-sm text-gray-500">User #{review.user_id?.slice(-4)}</span>
              </div>
              <p className="text-gray-700">{review.content}</p>

              {/* Reply */}
              {review.reply ? (
                <div className="mt-3 pl-4 border-l-2 border-emerald-500 bg-emerald-50 p-3 rounded">
                  <p className="text-sm font-medium text-emerald-700">Phản hồi của bạn:</p>
                  <p className="text-sm text-gray-700 mt-1">{review.reply.content}</p>
                </div>
              ) : (
                <div className="mt-3">
                  {replyingTo === review._id ? (
                    <div className="flex gap-2">
                      <input className="input flex-1" placeholder="Nhập phản hồi..." value={replyText} onChange={e => setReplyText(e.target.value)} />
                      <button onClick={() => handleReply(review._id)} className="btn-primary text-sm">Gửi</button>
                      <button onClick={() => setReplyingTo(null)} className="btn-secondary text-sm">Hủy</button>
                    </div>
                  ) : (
                    <button onClick={() => setReplyingTo(review._id)} className="text-emerald-600 text-sm hover:underline">Phản hồi</button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
