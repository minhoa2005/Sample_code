import { View, Text, StyleSheet, TextInput, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useState, useCallback } from 'react';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme/colors';
import { api } from '../../src/services/api';

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleSearch = useCallback(async () => {
    if (!query.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const res = await api.get(`/locations?keyword=${encodeURIComponent(query)}`);
      setResults(res.data.data || []);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [query]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Tìm kiếm</Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchBar}>
        <Ionicons name="search" size={20} color={colors.textLight} />
        <TextInput
          style={styles.input}
          placeholder="Tìm địa điểm, quán ăn..."
          placeholderTextColor={colors.textLight}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => { setQuery(''); setResults([]); setSearched(false); }}>
            <Ionicons name="close-circle" size={20} color={colors.textLight} />
          </TouchableOpacity>
        )}
      </View>

      {/* Results */}
      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            searched ? (
              <View style={styles.empty}>
                <Ionicons name="search-outline" size={48} color={colors.textLight} />
                <Text style={styles.emptyText}>Không tìm thấy kết quả</Text>
                <TouchableOpacity style={styles.suggestBtn} onPress={() => router.push('/location/create')}>
                  <Text style={styles.suggestText}>Đóng góp địa điểm mới?</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.empty}>
                <Ionicons name="compass-outline" size={48} color={colors.textLight} />
                <Text style={styles.emptyText}>Nhập từ khóa để tìm kiếm</Text>
              </View>
            )
          }
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card} onPress={() => router.push(`/location/${item._id}`)}>
              <View style={styles.cardIcon}>
                <Ionicons name="location" size={24} color={colors.primary} />
              </View>
              <View style={styles.cardContent}>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <Text style={styles.cardAddress} numberOfLines={1}>{item.address}</Text>
                <View style={styles.cardMeta}>
                  <Ionicons name="star" size={12} color={colors.warning} />
                  <Text style={styles.rating}>{item.avg_rating?.toFixed(1) || '0.0'}</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textLight} />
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
  searchBar: {
    flexDirection: 'row', alignItems: 'center', margin: 12, padding: 12,
    backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.border, gap: 8,
  },
  input: { flex: 1, fontSize: 16, color: colors.text },
  loader: { flex: 1, justifyContent: 'center' },
  list: { padding: 12, gap: 8 },
  card: {
    flexDirection: 'row', alignItems: 'center', padding: 12,
    backgroundColor: colors.surface, borderRadius: 12, gap: 12,
  },
  cardIcon: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary + '15',
    justifyContent: 'center', alignItems: 'center',
  },
  cardContent: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  cardAddress: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  cardMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  rating: { fontSize: 13, fontWeight: '600', color: colors.text },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { fontSize: 16, color: colors.textSecondary, marginTop: 12 },
  suggestBtn: { marginTop: 16, paddingVertical: 10, paddingHorizontal: 20, backgroundColor: colors.primary, borderRadius: 8 },
  suggestText: { color: colors.white, fontWeight: '600' },
});
