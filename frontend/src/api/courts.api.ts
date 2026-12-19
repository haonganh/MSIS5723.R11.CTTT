import { http } from './http';
import type { AvailabilityResponse, HomeSummary } from '@/types/contracts';

export async function getHomeSummaryApi(): Promise<HomeSummary> {
  const { data } = await http.get<HomeSummary>('/home');
  return data;
}

export async function getCourtAvailabilityApi(date: string): Promise<AvailabilityResponse> {
  const { data } = await http.get<AvailabilityResponse>('/courts/availability', {
    params: { date },
  });
  return data;
}
