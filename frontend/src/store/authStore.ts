/** 认证状态 */

import { create } from 'zustand';
import * as authService from '@/services/authService';

interface User {
  id: string;
  username: string;
  email: string;
  role: 'teacher' | 'student';
  avatar_url?: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string, role: string) => Promise<void>;
  logout: () => void;
  loadUser: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: !!localStorage.getItem('zhike_token'),
  loading: false,

  login: async (email: string, password: string) => {
    set({ loading: true });
    try {
      const data = await authService.login(email, password);
      set({ user: data.user, isAuthenticated: true, loading: false });
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  register: async (username: string, email: string, password: string, role: string) => {
    set({ loading: true });
    try {
      const data = await authService.register(username, email, password, role);
      set({ user: data.user, isAuthenticated: true, loading: false });
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  logout: () => {
    authService.logout();
    set({ user: null, isAuthenticated: false });
  },

  loadUser: () => {
    const stored = localStorage.getItem('zhike_user');
    if (stored) {
      try {
        set({ user: JSON.parse(stored), isAuthenticated: true });
      } catch {
        set({ user: null, isAuthenticated: false });
      }
    }
  },
}));
