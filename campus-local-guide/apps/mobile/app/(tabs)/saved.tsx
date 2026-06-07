import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme/colors';
import { api } from '../../src/services/api';
import { useAuthStore } from '../../src/stores/authStore';

export default function SavedScreen() {
  const { isAuthenticated } = useAuthStore();
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isAuthenticated) fetchBookmarks();
    else setLoading(false);
  }, [isAuthenticated]);

  const fetchBookmarks = async () => {
    try {
      const res = await api.get('/bookmarks');
      setBookmarks(res.data.data || []);
    } catch {} finally { setLoading(false); }
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.container}>
        <View style={styles.header}><Text style={styles.title}>Đã lưu</Text></View>
        <View style={styles.empty}>
          <Ionicons name="heart-outline" size={48} color={colors.textLight} />
          <Text style={styles.emptyText}>Đăng nhập để xem danh sách đã lưu</Text>
          <TouchableOpacity style={styles.loginBtn} onPress={() => router.push('/(auth)/login')}>
            <Text style={styles.loginText}>Đăng nhập</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}><Text style={styles.title}>Đã lưu</Text></View>
      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={bookmarks}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="heart-outline" size={48} color={colors.textLight} />
              <Text style={styles.emptyText}>Chưa có địa điểm nào được lưu</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card} onPress={() => router.push(`/location/${item.location_id}`)}>
              <Ionicons name="heart" size={20} color={colors.error} />
              <Text style={styles.cardText}>Địa điểm #{item.location_id?.slice(-6)}</Text>
              <Ionicons name="chevron-forward" size={16} color={colors.textLight} />
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: 20, paddingTop: 60, backgroundColor: colors.surface },
  title: { fontSize: 24, fontWeight: 'bold', color: colors.text },
  loader: { flex: 1, justifyContent: 'center' },
  list: { padding: 12, gap: 8 },
  card: {
    flexDirection: 'row', alignItems: 'center', padding: 16,
    backgroundColor: colors.surface, borderRadius: 12, gap: 12,
  },
  cardText: { flex: 1, fontSize: 15, color: colors.text },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { fontSize: 16, color: colors.textSecondary, marginTop: 12 },
  loginBtn: { marginTop: 16, paddingVertical: 10, paddingHorizontal: 24, backgroundColor: colors.primary, borderRadius: 8 },
  loginText: { color: colors.white, fontWeight: '600' },
});
