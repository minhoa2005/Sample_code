import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useState } from 'react';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme/colors';
import { api } from '../../src/services/api';

const REPORT_TYPES = [
  { value: 'WRONG_INFO', label: 'Sai thông tin', icon: 'alert-circle' },
  { value: 'SPAM', label: 'Spam', icon: 'warning' },
  { value: 'CLOSED', label: 'Đã đóng cửa', icon: 'close-circle' },
  { value: 'WRONG_OWNER', label: 'Chủ sở hữu sai', icon: 'person-remove' },
  { value: 'OTHER', label: 'Khác', icon: 'ellipsis-horizontal' },
];

export default function CreateReportScreen() {
  const { targetId, targetType } = useLocalSearchParams<{ targetId: string; targetType: string }>();
  const [reportType, setReportType] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!reportType) {
      Alert.alert('Lỗi', 'Vui lòng chọn loại báo cáo');
      return;
    }

    setLoading(true);
    try {
      await api.post('/reports', {
        target_type: targetType || 'location',
        target_id: targetId,
        report_type: reportType,
        description: description || undefined,
      });
      Alert.alert('Thành công', 'Báo cáo đã được gửi. Admin sẽ xem xét.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err: any) {
      Alert.alert('Lỗi', err.response?.data?.message || 'Gửi báo cáo thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Báo cáo</Text>
      <Text style={styles.subtitle}>Chọn lý do báo cáo</Text>

      <View style={styles.typeList}>
        {REPORT_TYPES.map(type => (
          <TouchableOpacity
            key={type.value}
            style={[styles.typeItem, reportType === type.value && styles.typeActive]}
            onPress={() => setReportType(type.value)}
          >
            <Ionicons name={type.icon as any} size={22} color={reportType === type.value ? colors.white : colors.textSecondary} />
            <Text style={[styles.typeLabel, reportType === type.value && styles.typeLabelActive]}>{type.label}</Text>
            {reportType === type.value && <Ionicons name="checkmark" size={20} color={colors.white} />}
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Mô tả (tùy chọn)</Text>
        <TextInput
          style={styles.textArea}
          placeholder="Thêm mô tả chi tiết..."
          placeholderTextColor={colors.textLight}
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />
      </View>

      <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={loading}>
        {loading ? <ActivityIndicator color={colors.white} /> : <Text style={styles.submitText}>Gửi báo cáo</Text>}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 16 },
  title: { fontSize: 22, fontWeight: 'bold', color: colors.text },
  subtitle: { fontSize: 14, color: colors.textSecondary, marginTop: 4, marginBottom: 16 },
  typeList: { gap: 8, marginBottom: 16 },
  typeBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14,
    backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.border,
  },
  typeBtnActive: { borderColor: colors.primary, backgroundColor: colors.primary + '08' },
  typeLabel: { fontSize: 15, color: colors.text },
  typeLabelActive: { color: colors.primary, fontWeight: '600' },
  inputGroup: { marginBottom: 16 },
  textArea: {
    backgroundColor: colors.surface, borderRadius: 12, padding: 14, fontSize: 15,
    color: colors.text, minHeight: 100, borderWidth: 1, borderColor: colors.border,
  },
  submitBtn: {
    backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 16,
    alignItems: 'center',
  },
  submitText: { color: colors.white, fontSize: 16, fontWeight: '700' },
});
