import { http } from './http';
import type {
  CourtItem,
  CourtStatus,
  DayType,
  ManagerReportResponse,
  ManagerReviewResult,
  PriceRuleItem,
  UserProfile,
  UserStatus,
} from '@/types/contracts';

export async function getManagerReportsApi(days: 1 | 3 | 7): Promise<ManagerReportResponse> {
  const { data } = await http.get<ManagerReportResponse>('/manager/reports', {
    params: { days },
  });
  return data;
}

export async function reviewManagerActionApi(payload: {
  type: 'courtEdit' | 'courtStatus' | 'priceRule' | 'accountEdit' | 'accountStatus';
  targetId?: string | null;
  payload: Record<string, unknown>;
}): Promise<ManagerReviewResult> {
  const { data } = await http.post<ManagerReviewResult>('/manager/review', payload);
  return data;
}

export async function listManagerCourtsApi(): Promise<CourtItem[]> {
  const { data } = await http.get<{ courts: CourtItem[] }>('/manager/courts');
  return data.courts;
}

export async function getManagerCourtApi(code: string): Promise<CourtItem> {
  const { data } = await http.get<CourtItem>(`/manager/courts/${encodeURIComponent(code)}`);
  return data;
}

export async function createCourtApi(payload: {
  courtCode: string;
  name: string;
  openingTime: string;
  closingTime: string;
}): Promise<CourtItem> {
  const { data } = await http.post<CourtItem>('/manager/courts', payload);
  return data;
}

export async function updateCourtApi(
  code: string,
  payload: { name: string; openingTime: string; closingTime: string; version: string }
): Promise<CourtItem> {
  const { data } = await http.patch<CourtItem>(`/manager/courts/${encodeURIComponent(code)}`, payload);
  return data;
}

export async function updateCourtStatusApi(
  code: string,
  payload: { status: CourtStatus; version: string }
): Promise<CourtItem> {
  const { data } = await http.patch<CourtItem>(
    `/manager/courts/${encodeURIComponent(code)}/status`,
    payload
  );
  return data;
}

export async function listManagerPricesApi(): Promise<PriceRuleItem[]> {
  const { data } = await http.get<{ rules: PriceRuleItem[] }>('/manager/prices');
  return data.rules;
}

export async function getManagerPriceRuleApi(id: string): Promise<PriceRuleItem> {
  const { data } = await http.get<PriceRuleItem>(`/manager/prices/${encodeURIComponent(id)}`);
  return data;
}

export async function createPriceRuleApi(payload: {
  dayType: DayType;
  startTime: string;
  endTime: string;
  hourlyRate: number;
  effectiveDate: string;
  version: string;
}): Promise<PriceRuleItem> {
  const { data } = await http.post<PriceRuleItem>('/manager/prices', payload);
  return data;
}

export async function updatePriceRuleApi(
  id: string,
  payload: {
    dayType: DayType;
    startTime: string;
    endTime: string;
    hourlyRate: number;
    effectiveDate: string;
    version: string;
  }
): Promise<PriceRuleItem> {
  const { data } = await http.patch<PriceRuleItem>(
    `/manager/prices/${encodeURIComponent(id)}`,
    payload
  );
  return data;
}

export async function listManagerAccountsApi(): Promise<UserProfile[]> {
  const { data } = await http.get<{ accounts: UserProfile[] }>('/manager/accounts');
  return data.accounts;
}

export async function getManagerAccountApi(id: string): Promise<UserProfile> {
  const { data } = await http.get<UserProfile>(`/manager/accounts/${encodeURIComponent(id)}`);
  return data;
}

export async function createStaffAccountApi(payload: {
  name: string;
  username: string;
  email: string;
  phone: string;
  password: string;
}): Promise<UserProfile> {
  const { data } = await http.post<UserProfile>('/manager/accounts/staff', payload);
  return data;
}

export async function updateManagerAccountApi(
  id: string,
  payload: { name: string; username: string; email: string; phone: string; version: string }
): Promise<UserProfile> {
  const { data } = await http.patch<UserProfile>(
    `/manager/accounts/${encodeURIComponent(id)}`,
    payload
  );
  return data;
}

export async function updateManagerAccountStatusApi(
  id: string,
  payload: { status: UserStatus; version: string }
): Promise<UserProfile> {
  const { data } = await http.patch<UserProfile>(
    `/manager/accounts/${encodeURIComponent(id)}/status`,
    payload
  );
  return data;
}
