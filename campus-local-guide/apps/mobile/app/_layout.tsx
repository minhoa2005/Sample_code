import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useAuthStore } from '../src/stores/authStore';

export default function RootLayout() {
  const { loadUser, isLoading } = useAuthStore();

  useEffect(() => {
    loadUser();
  }, []);

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="location/[id]" options={{ headerShown: true, title: 'Chi tiết' }} />
        <Stack.Screen name="location/create" options={{ headerShown: true, title: 'Đóng góp địa điểm' }} />
        <Stack.Screen name="review/create" options={{ headerShown: true, title: 'Viết đánh giá' }} />
        <Stack.Screen name="report/create" options={{ headerShown: true, title: 'Báo cáo' }} />
      </Stack>
    </>
  );
}
