import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useState, useEffect } from 'react';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme/colors';
import { api } from '../../src/services/api';
import { useAuthStore } from '../../src/stores/authStore';

export default function CreateLocationScreen() {
  const { isAuthenticated, user } = useAuthStore();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState('21.0381');
  const [longitude, setLongitude] = useState('105.5240');
  const [tags, setTags] = useState<string[]>([]);
  const [availableTags, setAvailableTags] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/(auth)/login');
      return;
    }
    api.get('/locations/tags').then(res => setAvailableTags(res.data || [])).catch(() => {});
  }, [isAuthenticated]);

  const toggleTag = (tagName: string) => {
    setTags(prev => prev.includes(tagName) ? prev.filter(t => t !== tagName) : [...prev, tagName]);
  };

  const handleSubmit = async () => {
    if (!name || !description || !address) {
      Alert.alert('Lỗi', 'Vui lòng nhập đầy đủ thông tin');
      return;
    }
    if (description.length < 10) {
      Alert.alert('Lỗi', 'Mô tả phải ít nhất 10 ký tự');
      return;
    }
    if (tags.length === 0) {
      Alert.alert('Lỗi', 'Vui lòng chọn ít nhất 1 tag');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/locations', {
        name,
        description,
        address,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        images: ['https://placehold.co/400x300?text=New+Location'],
        tags,
      });

      if (res.data.potentialDuplicate?.isDuplicate) {
        Alert.alert(
          'Nghi trùng lặp',
          `Có vẻ trùng với "${res.data.potentialDuplicate.similarLocation.name}". Bạn vẫn muốn gửi?`,
          [
            { text: 'Xem địa điểm', onPress: () => router.replace(`/location/${res.data.potentialDuplicate.similarLocation.id}`) },
            { text: 'Vẫn gửi', onPress: () => router.back() },
          ]
        );
      } else {
        Alert.alert('Thành công', 'Địa điểm đã được gửi! Đang chờ Admin duyệt.', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      }
    } catch (err: any) {
      Alert.alert('Lỗi', err.response?.data?.message || 'Gửi thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Đóng góp địa điểm mới</Text>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Tên địa điểm *</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="VD: Phở Thìn Hòa Lạc" placeholderTextColor={colors.textLight} />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Mô tả * (ít nhất 10 ký tự)</Text>
        <TextInput style={[styles.input, styles.textArea]} value={description} onChangeText={setDescription} multiline numberOfLines={4} textAlignVertical="top" placeholder="Mô tả chi tiết về địa điểm..." placeholderTextColor={colors.textLight} />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Địa chỉ *</Text>
        <TextInput style={styles.input} value={address} onChangeText={setAddress} placeholder="VD: 123 Đường ABC, Hòa Lạc" placeholderTextColor={colors.textLight} />
      </View>

      <View style={styles.row}>
        <View style={[styles.inputGroup, { flex: 1 }]}>
          <Text style={styles.label}>Vĩ độ</Text>
          <TextInput style={styles.input} value={latitude} onChangeText={setLatitude} keyboardType="numeric" />
        </View>
        <View style={[styles.inputGroup, { flex: 1 }]}>
          <Text style={styles.label}>Kinh độ</Text>
          <TextInput style={styles.input} value={longitude} onChangeText={setLongitude} keyboardType="numeric" />
        </View>
      </View>
      <Text style={styles.hint}>💡 Mặc định: Trung tâm Hòa Lạc. Kéo pin trên bản đồ để chọn chính xác.</Text>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Tags * (chọn ít nhất 1)</Text>
        <View style={styles.tagGrid}>
          {availableTags.map(tag => (
            <TouchableOpacity
              key={tag._id}
              style={[styles.tagChip, tags.includes(tag.name) && styles.tagChipActive]}
              onPress={() => toggleTag(tag.name)}
            >
              <Text style={[styles.tagText, tags.includes(tag.name) && styles.tagTextActive]}>{tag.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.infoBox}>
        <Ionicons name="information-circle" size={20} color={colors.info} />
        <Text style={styles.infoText}>
          {user?.trust_level === 'TRUSTED'
            ? 'Bạn là thành viên tin cậy. Địa điểm sẽ được tự động duyệt.'
            : 'Địa điểm sẽ được Admin duyệt trước khi hiển thị công khai.'}
        </Text>
      </View>

      <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={loading}>
        {loading ? <ActivityIndicator color={colors.white} /> : <Text style={styles.submitText}>Gửi đóng góp</Text>}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: 'bold', color: colors.text, marginBottom: 16 },
  inputGroup: { marginBottom: 14 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 6 },
  input: {
    backgroundColor: colors.surface, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 16, color: colors.text, borderWidth: 1, borderColor: colors.border,
  },
  textArea: { minHeight: 100 },
  row: { flexDirection: 'row', gap: 12 },
  hint: { fontSize: 12, color: colors.textSecondary, marginTop: -8, marginBottom: 12 },
  tagGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tagChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
  },
  tagChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tagText: { fontSize: 14, color: colors.textSecondary },
  tagTextActive: { color: colors.white, fontWeight: '600' },
  infoBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 12,
    backgroundColor: colors.info + '10', borderRadius: 12, marginBottom: 16,
  },
  infoText: { flex: 1, fontSize: 13, color: colors.textSecondary, lineHeight: 18 },
  submitBtn: {
    backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 16,
    alignItems: 'center',
  },
  submitText: { color: colors.white, fontSize: 16, fontWeight: '700' },
});
