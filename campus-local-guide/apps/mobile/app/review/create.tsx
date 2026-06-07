import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useState } from 'react';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme/colors';
import { api } from '../../src/services/api';

export default function CreateReviewScreen() {
  const { locationId } = useLocalSearchParams();
  const [rating, setRating] = useState(0);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0) { Alert.alert('Lỗi', 'Vui lòng chọn số sao'); return; }
    if (content.length < 20) { Alert.alert('Lỗi', 'Nội dung phải ít nhất 20 ký tự'); return; }

    setLoading(true);
    try {
      await api.post(`/locations/${locationId}/reviews`, { rating, content });
      Alert.alert('Thành công', 'Đánh giá đã được gửi!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err: any) {
      Alert.alert('Lỗi', err.response?.data?.message || 'Gửi đánh giá thất bại');
    } finally { setLoading(false); }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Viết đánh giá</Text>

      {/* Star Rating */}
      <View style={styles.stars}>
        {[1, 2, 3, 4, 5].map((s) => (
          <TouchableOpacity key={s} onPress={() => setRating(s)}>
            <Ionicons
              name={s <= rating ? 'star' : 'star-outline'}
              size={40}
              color={s <= rating ? colors.warning : colors.textLight}
            />
          </TouchableOpacity>
        ))}
      </View>
      <Text style={styles.ratingLabel}>
        {rating === 0 ? 'Chọn số sao' : ['Rất tệ', 'Tệ', 'Bình thường', 'Tốt', 'Tuyệt vời'][rating - 1]}
      </Text>

      {/* Content */}
      <TextInput
        style={styles.textArea}
        placeholder="Chia sẻ trải nghiệm của bạn (ít nhất 20 ký tự)..."
        placeholderTextColor={colors.textLight}
        value={content}
        onChangeText={setContent}
        multiline
        numberOfLines={6}
        textAlignVertical="top"
      />
      <Text style={styles.charCount}>{content.length}/20 ký tự tối thiểu</Text>

      {/* Submit */}
      <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={loading}>
        {loading ? <ActivityIndicator color={colors.white} /> : <Text style={styles.submitText}>Gửi đánh giá</Text>}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 20 },
  title: { fontSize: 22, fontWeight: 'bold', color: colors.text, marginBottom: 20 },
  stars: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  ratingLabel: { textAlign: 'center', fontSize: 16, color: colors.textSecondary, marginTop: 8, marginBottom: 20 },
  textArea: {
    backgroundColor: colors.surface, borderRadius: 12, padding: 16, fontSize: 16,
    color: colors.text, minHeight: 150, borderWidth: 1, borderColor: colors.border,
  },
  charCount: { fontSize: 12, color: colors.textLight, textAlign: 'right', marginTop: 4 },
  submitBtn: {
    backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 16,
    alignItems: 'center', marginTop: 20,
  },
  submitText: { color: colors.white, fontSize: 16, fontWeight: '700' },
});
