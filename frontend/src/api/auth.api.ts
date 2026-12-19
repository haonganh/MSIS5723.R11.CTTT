import { http } from './http';
import type { SessionUser } from '@/types/contracts';

export async function loginApi(payload: {
  username: string;
  password: string;
}): Promise<SessionUser> {
  const { data } = await http.post<SessionUser>('/auth/login', payload);
  return data;
}

export async function registerApi(payload: {
  name: string;
  username: string;
  email: string;
  phone: string;
  password: string;
}): Promise<{ accountId: string; username: string; name: string; role: string }> {
  const { data } = await http.post('/auth/register', payload);
  return data;
}

export async function getMeApi(): Promise<SessionUser> {
  const { data } = await http.get<SessionUser>('/auth/me');
  return data;
}

export async function logoutApi(): Promise<void> {
  await http.post('/auth/logout');
}
