import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Image, Share, Linking } from 'react-native';
import { useEffect, useState } from 'react';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme/colors';
import { api } from '../../src/services/api';
import { useAuthStore } from '../../src/stores/authStore';

export default function LocationDetailScreen() {
  const { id } = useLocalSearchParams();
  const { isAuthenticated } = useAuthStore();
  const [location, setLocation] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [bookmarked, setBookmarked] = useState(false);

  useEffect(() => {
    fetchLocation();
    fetchReviews();
    fetchProducts();
  }, [id]);

  const fetchLocation = async () => {
    try {
      const res = await api.get(`/locations/${id}`);
      setLocation(res.data);
    } catch {} finally { setLoading(false); }
  };

  const fetchReviews = async () => {
    try {
      const res = await api.get(`/locations/${id}/reviews?limit=5`);
      setReviews(res.data.data || []);
    } catch {}
  };

  const fetchProducts = async () => {
    try {
      const res = await api.get(`/locations/${id}/products`);
      setProducts(res.data || []);
    } catch {}
  };

  const handleBookmark = async () => {
    if (!isAuthenticated) { router.push('/(auth)/login'); return; }
    try {
      const res = await api.post(`/bookmarks/${id}`);
      setBookmarked(res.data.bookmarked);
    } catch {}
  };

  const handleReview = () => {
    if (!isAuthenticated) { router.push('/(auth)/login'); return; }
    router.push(`/review/create?locationId=${id}`);
  };

  if (loading) {
    return <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />;
  }

  if (!location) {
    return (
      <View style={styles.loader}>
        <Ionicons name="alert-circle-outline" size={48} color={colors.textLight} />
        <Text style={{ color: colors.textSecondary, marginTop: 12 }}>Địa điểm không khả dụng</Text>
      </View>
    );
  }

  const handleShare = async () => {
    try {
      await Share.share({
        message: `${location.name}\n${location.address}\nXem tại Campus Local Guide!`,
      });
    } catch {}
  };

  const handleReport = () => {
    if (!isAuthenticated) { router.push('/(auth)/login'); return; }
    router.push(`/report/create?targetId=${id}&targetType=location`);
  };

  const openMaps = () => {
    const lat = location.coordinates?.coordinates?.[1];
    const lng = location.coordinates?.coordinates?.[0];
    if (lat && lng) {
      Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`);
    }
  };

  return (
    <ScrollView style={styles.container}>
      {/* Images */}
      {location.images?.length > 0 ? (
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={styles.imageScroll}>
          {location.images.map((img: string, i: number) => (
            <Image key={i} source={{ uri: img }} style={styles.locationImage} resizeMode="cover" />
          ))}
        </ScrollView>
      ) : (
        <View style={styles.imagePlaceholder}>
          <Ionicons name="image" size={60} color={colors.textLight} />
          <Text style={styles.imageText}>Chưa có ảnh</Text>
        </View>
      )}

      {/* Main Info */}
      <View style={styles.info}>
        <View style={styles.titleRow}>
          <Text style={styles.name}>{location.name}</Text>
          {location.owner_id && (
            <View style={styles.verifiedBadge}>
              <Ionicons name="checkmark-circle" size={16} color={colors.success} />
              <Text style={styles.verifiedText}>Đã xác minh</Text>
            </View>
          )}
        </View>

        <View style={styles.ratingRow}>
          <Ionicons name="star" size={18} color={colors.warning} />
          <Text style={styles.rating}>{location.avg_rating?.toFixed(1) || '0.0'}</Text>
          <Text style={styles.reviewCount}>({location.review_count || 0} đánh giá)</Text>
          <Text style={styles.dot}>•</Text>
          <Ionicons name="eye-outline" size={16} color={colors.textSecondary} />
          <Text style={styles.viewCount}>{location.view_count || 0}</Text>
        </View>

        <View style={styles.addressRow}>
          <Ionicons name="location-outline" size={18} color={colors.primary} />
          <Text style={styles.address}>{location.address}</Text>
        </View>

        <Text style={styles.description}>{location.description}</Text>

        {/* Tags */}
        {location.tags?.length > 0 && (
          <View style={styles.tags}>
            {location.tags.map((tag: string, i: number) => (
              <View key={i} style={styles.tag}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <ActionButton icon={bookmarked ? 'heart' : 'heart-outline'} label="Lưu" color={bookmarked ? colors.error : colors.textSecondary} onPress={handleBookmark} />
        <ActionButton icon="share-outline" label="Chia sẻ" onPress={handleShare} />
        <ActionButton icon="flag-outline" label="Báo cáo" onPress={handleReport} />
        <ActionButton icon="create-outline" label="Đánh giá" onPress={handleReview} />
        <ActionButton icon="navigate-outline" label="Chỉ đường" onPress={openMaps} />
      </View>

      {/* Products */}
      {products.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sản phẩm</Text>
          <Text style={styles.disclaimer}>💡 Giá chỉ mang tính tham khảo</Text>
          {products.map((p: any) => (
            <View key={p._id} style={styles.productCard}>
              <Text style={styles.productName}>{p.name}</Text>
              {p.price != null && <Text style={styles.productPrice}>{p.price.toLocaleString('vi-VN')}đ</Text>}
              {p.description && <Text style={styles.productDesc}>{p.description}</Text>}
            </View>
          ))}
        </View>
      )}

      {/* Reviews */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Đánh giá ({location.review_count || 0})</Text>
          <TouchableOpacity onPress={handleReview}>
            <Text style={styles.writeReview}>Viết đánh giá</Text>
          </TouchableOpacity>
        </View>
        {reviews.length === 0 ? (
          <Text style={styles.noReviews}>Chưa có đánh giá nào</Text>
        ) : (
          reviews.map((r: any) => (
            <View key={r._id} style={styles.reviewCard}>
              <View style={styles.reviewHeader}>
                <View style={styles.reviewAvatar}>
                  <Ionicons name="person" size={16} color={colors.white} />
                </View>
                <Text style={styles.reviewUser}>User #{r.user_id?.slice(-4)}</Text>
                <View style={styles.reviewStars}>
                  {[1,2,3,4,5].map(s => (
                    <Ionicons key={s} name={s <= r.rating ? 'star' : 'star-outline'} size={14} color={colors.warning} />
                  ))}
                </View>
              </View>
              <Text style={styles.reviewContent}>{r.content}</Text>
              {r.reply && (
                <View style={styles.replyCard}>
                  <Text style={styles.replyLabel}>Phản hồi từ chủ quán:</Text>
                  <Text style={styles.replyContent}>{r.reply.content}</Text>
                </View>
              )}
            </View>
          ))
        )}
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

function ActionButton({ icon, label, color, onPress }: { icon: string; label: string; color?: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.actionBtn} onPress={onPress}>
      <Ionicons name={icon as any} size={22} color={color || colors.primary} />
      <Text style={styles.actionLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  imageScroll: { height: 250 },
  locationImage: { width: 400, height: 250 },
  imagePlaceholder: {
    height: 200, backgroundColor: colors.border, justifyContent: 'center', alignItems: 'center',
  },
  imageText: { color: colors.textSecondary, marginTop: 4 },
  info: { padding: 16, backgroundColor: colors.surface },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  name: { fontSize: 22, fontWeight: 'bold', color: colors.text, flex: 1 },
  verifiedBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.success + '15', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  verifiedText: { fontSize: 12, color: colors.success, fontWeight: '600' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  rating: { fontSize: 16, fontWeight: '700', color: colors.text },
  reviewCount: { fontSize: 14, color: colors.textSecondary },
  dot: { color: colors.textLight },
  viewCount: { fontSize: 14, color: colors.textSecondary },
  addressRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 10 },
  address: { fontSize: 14, color: colors.textSecondary, flex: 1 },
  description: { fontSize: 15, color: colors.text, lineHeight: 22, marginTop: 12 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  tag: { backgroundColor: colors.primary + '10', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  tagText: { fontSize: 13, color: colors.primary, fontWeight: '500' },
  actions: {
    flexDirection: 'row', justifyContent: 'space-around', padding: 16,
    backgroundColor: colors.surface, marginTop: 8,
  },
  actionBtn: { alignItems: 'center', gap: 4 },
  actionLabel: { fontSize: 12, color: colors.textSecondary },
  section: { padding: 16, backgroundColor: colors.surface, marginTop: 8 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  writeReview: { fontSize: 14, color: colors.primary, fontWeight: '600' },
  disclaimer: { fontSize: 13, color: colors.textSecondary, marginTop: 4, marginBottom: 8 },
  productCard: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  productName: { fontSize: 15, fontWeight: '600', color: colors.text },
  productPrice: { fontSize: 14, color: colors.primary, marginTop: 2 },
  productDesc: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  noReviews: { fontSize: 14, color: colors.textSecondary, marginTop: 8 },
  reviewCard: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reviewAvatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  reviewUser: { fontSize: 14, fontWeight: '600', color: colors.text },
  reviewStars: { flexDirection: 'row', gap: 2 },
  reviewContent: { fontSize: 14, color: colors.text, lineHeight: 20, marginTop: 6 },
  replyCard: { marginTop: 8, padding: 10, backgroundColor: colors.background, borderRadius: 8, borderLeftWidth: 3, borderLeftColor: colors.primary },
  replyLabel: { fontSize: 12, fontWeight: '600', color: colors.primary },
  replyContent: { fontSize: 13, color: colors.text, marginTop: 4 },
});
