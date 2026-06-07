import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme/colors';
import { useAuthStore } from '../../src/stores/authStore';

export default function RegisterScreen() {
  const { register } = useAuthStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'CUSTOMER' | 'VENDOR'>('CUSTOMER');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!name || !email || !password || !confirmPassword) {
      Alert.alert('Lỗi', 'Vui lòng nhập đầy đủ thông tin');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Lỗi', 'Mật khẩu không khớp');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Lỗi', 'Mật khẩu phải ít nhất 8 ký tự');
      return;
    }
    if (role === 'VENDOR' && !phone) {
      Alert.alert('Lỗi', 'Số điện thoại là bắt buộc cho Vendor');
      return;
    }

    setLoading(true);
    try {
      await register({ name, email, password, role, phone: phone || undefined });
      router.back();
    } catch (err: any) {
      Alert.alert('Lỗi', err.response?.data?.message || 'Đăng ký thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Tạo tài khoản</Text>
      </View>

      <View style={styles.form}>
        {/* Role Selector */}
        <View style={styles.roleRow}>
          <TouchableOpacity
            style={[styles.roleBtn, role === 'CUSTOMER' && styles.roleActive]}
            onPress={() => setRole('CUSTOMER')}
          >
            <Ionicons name="person" size={20} color={role === 'CUSTOMER' ? colors.white : colors.textSecondary} />
            <Text style={[styles.roleText, role === 'CUSTOMER' && styles.roleTextActive]}>Khách</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.roleBtn, role === 'VENDOR' && styles.roleActive]}
            onPress={() => setRole('VENDOR')}
          >
            <Ionicons name="storefront" size={20} color={role === 'VENDOR' ? colors.white : colors.textSecondary} />
            <Text style={[styles.roleText, role === 'VENDOR' && styles.roleTextActive]}>Chủ quán</Text>
          </TouchableOpacity>
        </View>

        <InputField icon="person-outline" label="Họ tên" value={name} onChangeText={setName} placeholder="Nguyen Van A" />
        <InputField icon="mail-outline" label="Email" value={email} onChangeText={setEmail} placeholder="email@example.com" keyboardType="email-address" />
        {role === 'VENDOR' && (
          <InputField icon="call-outline" label="Số điện thoại" value={phone} onChangeText={setPhone} placeholder="0912345678" keyboardType="phone-pad" />
        )}
        <InputField icon="lock-closed-outline" label="Mật khẩu" value={password} onChangeText={setPassword} placeholder="Ít nhất 8 ký tự" secureTextEntry />
        <InputField icon="lock-closed-outline" label="Xác nhận mật khẩu" value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Nhập lại mật khẩu" secureTextEntry />

        <TouchableOpacity style={styles.registerBtn} onPress={handleRegister} disabled={loading}>
          {loading ? <ActivityIndicator color={colors.white} /> : <Text style={styles.registerText}>Đăng ký</Text>}
        </TouchableOpacity>

        <View style={styles.loginRow}>
          <Text style={styles.loginPrompt}>Đã có tài khoản? </Text>
          <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
            <Text style={styles.loginLink}>Đăng nhập</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

function InputField({ icon, label, ...props }: any) {
  return (
    <View style={inputStyles.group}>
      <Text style={inputStyles.label}>{label}</Text>
      <View style={inputStyles.row}>
        <Ionicons name={icon} size={20} color={colors.textLight} />
        <TextInput style={inputStyles.input} placeholderTextColor={colors.textLight} {...props} />
      </View>
    </View>
  );
}

const inputStyles = StyleSheet.create({
  group: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: colors.surface, borderRadius: 12, paddingHorizontal: 14,
    borderWidth: 1, borderColor: colors.border,
  },
  input: { flex: 1, paddingVertical: 14, fontSize: 16, color: colors.text },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 40 },
  header: { padding: 20, paddingTop: 60, backgroundColor: colors.surface },
  backBtn: { marginBottom: 12 },
  title: { fontSize: 28, fontWeight: 'bold', color: colors.text },
  form: { padding: 20, gap: 14 },
  roleRow: { flexDirection: 'row', gap: 12 },
  roleBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 14, borderRadius: 12, backgroundColor: colors.surface,
    borderWidth: 2, borderColor: colors.border,
  },
  roleActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  roleText: { fontSize: 15, fontWeight: '600', color: colors.textSecondary },
  roleTextActive: { color: colors.white },
  registerBtn: {
    backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 16,
    alignItems: 'center', marginTop: 8,
  },
  registerText: { color: colors.white, fontSize: 16, fontWeight: '700' },
  loginRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 16 },
  loginPrompt: { fontSize: 14, color: colors.textSecondary },
  loginLink: { fontSize: 14, color: colors.primary, fontWeight: '600' },
});
