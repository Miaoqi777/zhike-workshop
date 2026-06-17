/** 认证API */

import api from './api';

export async function login(email: string, password: string) {
  const { data } = await api.post('/auth/login', { email, password });
  localStorage.setItem('zhike_token', data.access_token);
  localStorage.setItem('zhike_user', JSON.stringify(data.user));
  return data;
}

export async function register(username: string, email: string, password: string, role: string) {
  const { data } = await api.post('/auth/register', { username, email, password, role });
  localStorage.setItem('zhike_token', data.access_token);
  localStorage.setItem('zhike_user', JSON.stringify(data.user));
  return data;
}

export async function getMe() {
  const { data } = await api.get('/auth/me');
  return data;
}

export async function updateMe(payload: { username?: string; avatar_url?: string }) {
  const { data } = await api.put('/auth/me', payload);
  return data;
}

export function logout() {
  localStorage.removeItem('zhike_token');
  localStorage.removeItem('zhike_user');
}
