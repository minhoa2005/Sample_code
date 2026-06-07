import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../services/api';

interface User {
  _id: string;
  email: string;
  role: string;
  name: string;
  avatar?: string;
  phone?: string;
  trust_level: string;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => Promise<void>;
  loadUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  isLoading: true,
  isAuthenticated: false,

  login: async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    const { user, access_token, refresh_token } = res.data;
    api.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
    await AsyncStorage.setItem('access_token', access_token);
    await AsyncStorage.setItem('refresh_token', refresh_token);
    set({ user, accessToken: access_token, refreshToken: refresh_token, isAuthenticated: true, isLoading: false });
  },

  register: async (data: any) => {
    const res = await api.post('/auth/register', data);
    const { user, access_token, refresh_token } = res.data;
    api.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
    await AsyncStorage.setItem('access_token', access_token);
    await AsyncStorage.setItem('refresh_token', refresh_token);
    set({ user, accessToken: access_token, refreshToken: refresh_token, isAuthenticated: true, isLoading: false });
  },

  logout: async () => {
    try { await api.post('/auth/logout'); } catch {}
    delete api.defaults.headers.common['Authorization'];
    await AsyncStorage.removeItem('access_token');
    await AsyncStorage.removeItem('refresh_token');
    set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false, isLoading: false });
  },

  loadUser: async () => {
    try {
      const token = await AsyncStorage.getItem('access_token');
      if (!token) {
        set({ isLoading: false });
        return;
      }
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      const res = await api.get('/auth/profile');
      set({ user: res.data, accessToken: token, isAuthenticated: true, isLoading: false });
    } catch {
      await AsyncStorage.removeItem('access_token');
      await AsyncStorage.removeItem('refresh_token');
      set({ isLoading: false });
    }
  },
}));
