export type UserRole = 'Customer' | 'Reception Staff' | 'Manager';
export type UserStatus = 'Active' | 'Inactive';
export type CourtStatus = 'Active' | 'Under Maintenance';
export type DayType = 'Weekday' | 'Weekend';
export type BookingStatus = 'Pending' | 'Confirmed' | 'Rejected' | 'Cancelled' | 'Completed';
export type CancellationRequestStatus = 'Awaiting Review' | 'Approved' | 'Rejected';
export type CancellationCategory = 'Free' | 'Late';
export type PaymentMethod = 'Cash' | 'Bank Transfer';
export type PaymentStatus = 'Paid' | 'Unpaid';

export interface UserAccountRow {
  accountId: string;
  username: string;
  passwordHash: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
}

export interface SafeUserAccount {
  accountId: string;
  username: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
}

export interface SessionUser {
  accountId: string;
  username: string;
  name: string;
  role: UserRole;
  status: UserStatus;
}

export interface CourtRow {
  courtCode: string;
  name: string;
  openingTime: string; // HH:mm
  closingTime: string; // HH:mm
  status: CourtStatus;
}

export interface RentalPriceRow {
  ruleId: string;
  dayType: DayType;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  hourlyRate: number;
  effectiveDate: string; // YYYY-MM-DD
}

export interface BookingRow {
  bookingId: string;
  customerId: string;
  courtCode: string;
  startDateTime: Date; // real JS Date instant
  endDateTime: Date; // real JS Date instant
  quotedPrice: number;
  status: BookingStatus;
  arrivedAt: Date | null;
  requestStatus: CancellationRequestStatus | null;
  submittedAt: Date | null;
  category: CancellationCategory | null;
  reason: string | null;
}

export interface PaymentRow {
  paymentId: string;
  bookingId: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  paidAt: Date | null;
  recordedBy: string;
}

export interface QuoteItem {
  startTime: string;
  endTime: string;
  dayType: DayType;
  ruleId: string;
  hourlyRate: number;
}

export interface BookingQuote {
  courtCode: string;
  courtName: string;
  date: string;
  startDateTime: string;
  endDateTime: string;
  durationHours: number;
  items: QuoteItem[];
  quotedPrice: number;
  currency: 'VND';
}

export interface ReviewDiffItem {
  field: string;
  label: string;
  before: string;
  after: string;
}

export interface ManagerReviewResult {
  type: 'courtEdit' | 'courtStatus' | 'priceRule' | 'accountEdit' | 'accountStatus';
  targetId: string | null;
  title: string;
  description: string;
  changes: ReviewDiffItem[];
  version: string;
  payload: Record<string, unknown>;
}
