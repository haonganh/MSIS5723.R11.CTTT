import { http } from './http';
import type {
  CourtItem,
  PaymentDetailsResponse,
  PaymentMethod,
  StaffBooking,
  StaffCancellationItem,
  StaffOverviewResponse,
} from '@/types/contracts';

export async function getStaffOverviewApi(): Promise<StaffOverviewResponse> {
  const { data } = await http.get<StaffOverviewResponse>('/staff/overview');
  return data;
}

export async function listStaffBookingsApi(params: {
  date?: string;
  courtCode?: string;
  status?: string;
  q?: string;
}): Promise<{ bookings: StaffBooking[]; courts: CourtItem[] }> {
  const cleanParams: Record<string, string> = {};
  if (params.date) cleanParams.date = params.date;
  if (params.courtCode && params.courtCode !== 'ALL') cleanParams.courtCode = params.courtCode;
  if (params.status && params.status !== 'All') cleanParams.status = params.status;
  if (params.q && params.q.trim()) cleanParams.q = params.q.trim();
  const { data } = await http.get<{ bookings: StaffBooking[]; courts: CourtItem[] }>(
    '/staff/bookings',
    { params: cleanParams }
  );
  return data;
}

export async function getStaffBookingApi(bookingId: string): Promise<StaffBooking> {
  const { data } = await http.get<StaffBooking>(`/staff/bookings/${encodeURIComponent(bookingId)}`);
  return data;
}

export async function confirmBookingApi(bookingId: string): Promise<void> {
  await http.post(`/staff/bookings/${encodeURIComponent(bookingId)}/confirm`);
}

export async function rejectBookingApi(bookingId: string): Promise<void> {
  await http.post(`/staff/bookings/${encodeURIComponent(bookingId)}/reject`);
}

export async function recordArrivalApi(bookingId: string): Promise<void> {
  await http.post(`/staff/bookings/${encodeURIComponent(bookingId)}/arrival`);
}

export async function completeBookingApi(bookingId: string): Promise<void> {
  await http.post(`/staff/bookings/${encodeURIComponent(bookingId)}/complete`);
}

export async function listStaffCancellationsApi(): Promise<StaffCancellationItem[]> {
  const { data } = await http.get<{ requests: StaffCancellationItem[] }>('/staff/cancellations');
  return data.requests;
}

export async function getStaffCancellationApi(bookingId: string): Promise<StaffCancellationItem> {
  const { data } = await http.get<StaffCancellationItem>(
    `/staff/cancellations/${encodeURIComponent(bookingId)}`
  );
  return data;
}

export async function decideCancellationApi(
  bookingId: string,
  payload: { decision: 'Approve' | 'Decline'; reason?: string }
): Promise<void> {
  await http.post(`/staff/cancellations/${encodeURIComponent(bookingId)}/decision`, payload);
}

export async function getPaymentDetailsApi(bookingId: string): Promise<PaymentDetailsResponse> {
  const { data } = await http.get<PaymentDetailsResponse>(
    `/staff/bookings/${encodeURIComponent(bookingId)}/payment`
  );
  return data;
}

export async function recordPaymentApi(
  bookingId: string,
  payload: { method: PaymentMethod; amount: number }
): Promise<void> {
  await http.post(`/staff/bookings/${encodeURIComponent(bookingId)}/payment`, payload);
}

export async function updatePaymentStatusApi(
  bookingId: string,
  payload: {
    paymentId: string;
    amount: number;
    method: PaymentMethod;
    paidAt: string;
    status: 'Paid';
  }
): Promise<void> {
  await http.patch(`/staff/bookings/${encodeURIComponent(bookingId)}/payment/status`, payload);
}
