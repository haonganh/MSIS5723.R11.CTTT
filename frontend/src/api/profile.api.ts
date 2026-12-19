import { http } from './http';
import type { UserProfile } from '@/types/contracts';

export async function getProfileApi(): Promise<UserProfile> {
  const { data } = await http.get<UserProfile>('/profile');
  return data;
}

export async function updateProfileApi(payload: {
  name: string;
  email: string;
  phone: string;
}): Promise<UserProfile> {
  const { data } = await http.patch<UserProfile>('/profile', payload);
  return data;
}
