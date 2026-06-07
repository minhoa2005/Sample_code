import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme/colors';
import { useAuthStore } from '../../src/stores/authStore';

export default function ProfileScreen() {
  const { user, isAuthenticated, logout } = useAuthStore();

  const handleLogout = () => {
    Alert.alert('Đăng xuất', 'Bạn có chắc muốn đăng xuất?', [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Đăng xuất', style: 'destructive', onPress: () => logout() },
    ]);
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.container}>
        <View style={styles.header}><Text style={styles.title}>Cá nhân</Text></View>
        <View style={styles.empty}>
          <Ionicons name="person-circle-outline" size={80} color={colors.textLight} />
          <Text style={styles.emptyText}>Đăng nhập để quản lý tài khoản</Text>
          <TouchableOpacity style={styles.loginBtn} onPress={() => router.push('/(auth)/login')}>
            <Text style={styles.loginText}>Đăng nhập</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.registerBtn} onPress={() => router.push('/(auth)/register')}>
            <Text style={styles.registerText}>Tạo tài khoản mới</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}><Text style={styles.title}>Cá nhân</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        {/* User Info */}
        <View style={styles.userCard}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={32} color={colors.white} />
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.name}</Text>
            <Text style={styles.userEmail}>{user?.email}</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{user?.role}</Text>
            </View>
          </View>
        </View>

        {/* Menu Items */}
        <View style={styles.menu}>
          <MenuItem icon="person-outline" label="Chỉnh sửa hồ sơ" onPress={() => {}} />
          <MenuItem icon="notifications-outline" label="Thông báo" onPress={() => {}} />
          <MenuItem icon="location-outline" label="Địa điểm của tôi" onPress={() => {}} />
          <MenuItem icon="star-outline" label="Đánh giá của tôi" onPress={() => {}} />
          <MenuItem icon="shield-checkmark-outline" label="Bảo mật" onPress={() => {}} />
          <MenuItem icon="help-circle-outline" label="Trợ giúp" onPress={() => {}} />
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={colors.error} />
          <Text style={styles.logoutText}>Đăng xuất</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

function MenuItem({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.menuItem} onPress={onPress}>
      <Ionicons name={icon as any} size={22} color={colors.text} />
      <Text style={styles.menuLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: 20, paddingTop: 60, backgroundColor: colors.surface },
  title: { fontSize: 24, fontWeight: 'bold', color: colors.text },
  content: { padding: 16, gap: 16 },
  userCard: {
    flexDirection: 'row', alignItems: 'center', padding: 16,
    backgroundColor: colors.surface, borderRadius: 12, gap: 16,
  },
  avatar: {
    width: 60, height: 60, borderRadius: 30, backgroundColor: colors.primary,
    justifyContent: 'center', alignItems: 'center',
  },
  userInfo: { flex: 1 },
  userName: { fontSize: 18, fontWeight: '600', color: colors.text },
  userEmail: { fontSize: 14, color: colors.textSecondary, marginTop: 2 },
  badge: {
    alignSelf: 'flex-start', marginTop: 6, paddingHorizontal: 10, paddingVertical: 3,
    backgroundColor: colors.primary + '15', borderRadius: 12,
  },
  badgeText: { fontSize: 12, fontWeight: '600', color: colors.primary, textTransform: 'uppercase' },
  menu: { backgroundColor: colors.surface, borderRadius: 12, overflow: 'hidden' },
  menuItem: {
    flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  menuLabel: { flex: 1, fontSize: 15, color: colors.text },
  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    padding: 16, backgroundColor: colors.surface, borderRadius: 12, gap: 8,
    borderWidth: 1, borderColor: colors.error + '30',
  },
  logoutText: { fontSize: 15, fontWeight: '600', color: colors.error },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  emptyText: { fontSize: 16, color: colors.textSecondary },
  loginBtn: { paddingVertical: 12, paddingHorizontal: 32, backgroundColor: colors.primary, borderRadius: 8 },
  loginText: { color: colors.white, fontWeight: '600', fontSize: 16 },
  registerBtn: { paddingVertical: 12, paddingHorizontal: 32 },
  registerText: { color: colors.primary, fontWeight: '600', fontSize: 16 },
});
