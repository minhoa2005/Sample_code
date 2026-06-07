import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme/colors';
import { api } from '../../src/services/api';

interface Location {
  _id: string;
  name: string;
  address: string;
  avg_rating: number;
  review_count: number;
  images: string[];
}

export default function ExploreScreen() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');

  useEffect(() => {
    fetchLocations();
  }, []);

  const fetchLocations = async () => {
    try {
      const res = await api.get('/locations?limit=20');
      setLocations(res.data.data || []);
    } catch (err) {
      console.error('Failed to fetch locations:', err);
    } finally {
      setLoading(false);
    }
  };

  const renderLocation = ({ item }: { item: Location }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/location/${item._id}`)}
    >
      <View style={styles.cardImage}>
        <Ionicons name="image" size={40} color={colors.textLight} />
      </View>
      <View style={styles.cardContent}>
        <Text style={styles.cardTitle} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.cardAddress} numberOfLines={1}>{item.address}</Text>
        <View style={styles.cardMeta}>
          <Ionicons name="star" size={14} color={colors.warning} />
          <Text style={styles.rating}>{item.avg_rating?.toFixed(1) || '0.0'}</Text>
          <Text style={styles.reviewCount}>({item.review_count || 0} đánh giá)</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Campus Local Guide</Text>
        <Text style={styles.headerSubtitle}>Khám phá quanh khu Hòa Lạc</Text>
      </View>

      {/* View Toggle */}
      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, viewMode === 'list' && styles.toggleActive]}
          onPress={() => setViewMode('list')}
        >
          <Ionicons name="list" size={18} color={viewMode === 'list' ? colors.white : colors.textSecondary} />
          <Text style={[styles.toggleText, viewMode === 'list' && styles.toggleTextActive]}>Danh sách</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, viewMode === 'map' && styles.toggleActive]}
          onPress={() => setViewMode('map')}
        >
          <Ionicons name="map" size={18} color={viewMode === 'map' ? colors.white : colors.textSecondary} />
          <Text style={[styles.toggleText, viewMode === 'map' && styles.toggleTextActive]}>Bản đồ</Text>
        </TouchableOpacity>
      </View>

      {/* Location List */}
      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={locations}
          renderItem={renderLocation}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="location-outline" size={48} color={colors.textLight} />
              <Text style={styles.emptyText}>Chưa có địa điểm nào</Text>
            </View>
          }
        />
      )}

      {/* FAB: Add Location */}
      <TouchableOpacity style={styles.fab} onPress={() => router.push('/location/create')}>
        <Ionicons name="add" size={28} color={colors.white} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: 20, paddingTop: 60, backgroundColor: colors.surface },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: colors.text },
  headerSubtitle: { fontSize: 14, color: colors.textSecondary, marginTop: 4 },
  toggleRow: { flexDirection: 'row', padding: 12, gap: 8 },
  toggleBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
  },
  toggleActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  toggleText: { fontSize: 14, color: colors.textSecondary },
  toggleTextActive: { color: colors.white },
  list: { padding: 12, gap: 12 },
  card: {
    backgroundColor: colors.surface, borderRadius: 12, overflow: 'hidden',
    flexDirection: 'row', elevation: 2, shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 3,
  },
  cardImage: {
    width: 100, height: 100, backgroundColor: colors.border,
    justifyContent: 'center', alignItems: 'center',
  },
  cardContent: { flex: 1, padding: 12, justifyContent: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  cardAddress: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  cardMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 4 },
  rating: { fontSize: 14, fontWeight: '600', color: colors.text },
  reviewCount: { fontSize: 12, color: colors.textSecondary },
  loader: { flex: 1, justifyContent: 'center' },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { fontSize: 16, color: colors.textSecondary, marginTop: 12 },
  fab: {
    position: 'absolute', bottom: 24, right: 24,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center',
    elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25, shadowRadius: 4,
  },
});
