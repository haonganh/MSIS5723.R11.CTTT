import { http } from './http';
import type {
  BookingQuote,
  CancellationCategory,
  CancellationPreview,
  CustomerBooking,
} from '@/types/contracts';

export async function quoteBookingApi(payload: {
  courtCode: string;
  startDateTime: string;
  endDateTime: string;
}): Promise<BookingQuote> {
  const { data } = await http.post<BookingQuote>('/bookings/quote', payload);
  return data;
}

export async function createBookingApi(payload: {
  courtCode: string;
  startDateTime: string;
  endDateTime: string;
  expectedPrice: number;
}): Promise<{ bookingId: string; status: string; quotedPrice: number }> {
  const { data } = await http.post('/bookings', payload);
  return data;
}

export async function listMyBookingsApi(): Promise<CustomerBooking[]> {
  const { data } = await http.get<{ bookings: CustomerBooking[] }>('/bookings/mine');
  return data.bookings;
}

export async function getMyBookingDetailsApi(bookingId: string): Promise<CustomerBooking> {
  const { data } = await http.get<CustomerBooking>(`/bookings/${encodeURIComponent(bookingId)}`);
  return data;
}

export async function previewCancellationApi(bookingId: string): Promise<CancellationPreview> {
  const { data } = await http.get<CancellationPreview>(
    `/bookings/${encodeURIComponent(bookingId)}/cancellation/preview`
  );
  return data;
}

export async function submitCancellationApi(bookingId: string): Promise<{
  bookingId: string;
  bookingStatus: string;
  requestStatus: 'Awaiting Review';
  submittedAt: string;
  category: CancellationCategory;
}> {
  const { data } = await http.post(`/bookings/${encodeURIComponent(bookingId)}/cancellation`);
  return data;
}
