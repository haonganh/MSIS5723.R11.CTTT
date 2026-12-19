export type UserRole = 'Customer' | 'Reception Staff' | 'Manager';
export type UserStatus = 'Active' | 'Inactive';
export type CourtStatus = 'Active' | 'Under Maintenance';
export type DayType = 'Weekday' | 'Weekend';
export type BookingStatus = 'Pending' | 'Confirmed' | 'Rejected' | 'Cancelled' | 'Completed';
export type CancellationRequestStatus = 'Awaiting Review' | 'Approved' | 'Rejected';
export type CancellationCategory = 'Free' | 'Late';
export type PaymentMethod = 'Cash' | 'Bank Transfer';
export type PaymentStatus = 'Paid' | 'Unpaid';

export interface SessionUser {
  accountId: string;
  username: string;
  name: string;
  role: UserRole;
  status?: UserStatus;
}

export interface UserProfile {
  accountId: string;
  username: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
}

export interface HomeSummary {
  courtsOpen: number;
  totalCourts: number;
  weekdayMinRate: number | null;
  weekendMinRate: number | null;
  openingHoursLabel: string;
  paymentLabel: string;
}

export interface AvailabilitySlot {
  startHour: number;
  endHour: number;
  startDateTime: string;
  endDateTime: string;
  status: 'available' | 'busy' | 'maintenance' | 'past' | 'closed' | 'unavailable';
  hourlyRate: number | null;
  reason?: string;
}

export interface CourtAvailabilityRow {
  courtCode: string;
  name: string;
  openingTime: string;
  closingTime: string;
  status: CourtStatus;
  slots: AvailabilitySlot[];
}

export interface AvailabilityResponse {
  date: string;
  dayType: DayType;
  serverNow: string;
  minHour: number;
  maxHour: number;
  hours: number[];
  courts: CourtAvailabilityRow[];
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

export interface CustomerBooking {
  bookingId: string;
  courtCode: string;
  courtName: string;
  startDateTime: string;
  endDateTime: string;
  quotedPrice: number;
  status: BookingStatus;
  arrivedAt: string | null;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod | null;
  paymentPaidAt: string | null;
  requestStatus: CancellationRequestStatus | null;
  submittedAt: string | null;
  category: CancellationCategory | null;
  reason: string | null;
  canRequestCancellation: boolean;
  cancellationBlockReason: string | null;
}

export interface CancellationPreview {
  bookingId: string;
  courtCode: string;
  courtName: string;
  startDateTime: string;
  endDateTime: string;
  bookingStatus: BookingStatus;
  freeDeadline: string;
  serverNow: string;
  estimatedCategory: CancellationCategory;
  eligible: boolean;
  blockReason: string | null;
  replacesRejectedRequest: boolean;
}

export interface StaffBooking {
  bookingId: string;
  customerId: string;
  customerName: string;
  customerUsername: string;
  courtCode: string;
  courtName: string;
  startDateTime: string;
  endDateTime: string;
  quotedPrice: number;
  status: BookingStatus;
  arrivedAt: string | null;
  requestStatus: CancellationRequestStatus | null;
  submittedAt: string | null;
  category: CancellationCategory | null;
  reason: string | null;
  paymentId: string | null;
  paymentAmount: number | null;
  paymentMethod: PaymentMethod | null;
  paymentStatus: PaymentStatus;
  paymentPaidAt: string | null;
  paymentRecordedBy: string | null;
  paymentRecordedByName: string | null;
  canConfirm: boolean;
  canReject: boolean;
  canReviewCancellation: boolean;
  canCheckIn: boolean;
  canRecordPayment: boolean;
  canUpdatePaymentStatus: boolean;
  canComplete: boolean;
  statusHint: string | null;
}

export interface StaffOverviewResponse {
  todayDate: string;
  serverNow: string;
  stats: {
    bookingsToday: number;
    pendingCount: number;
    checkedInCount: number;
    awaitingReviewCount: number;
  };
  receptionQueue: StaffBooking[];
}

export interface StaffCancellationItem {
  bookingId: string;
  customerId: string;
  customerName: string;
  customerUsername: string;
  courtCode: string;
  courtName: string;
  startDateTime: string;
  endDateTime: string;
  quotedPrice: number;
  bookingStatus: BookingStatus;
  arrivedAt: string | null;
  requestStatus: CancellationRequestStatus | null;
  submittedAt: string | null;
  category: CancellationCategory | null;
  reason: string | null;
  canApprove: boolean;
  canDecline: boolean;
  blockApproveReason: string | null;
}

export interface PaymentDetailsResponse {
  bookingId: string;
  customerId: string;
  customerName: string;
  customerUsername: string;
  courtCode: string;
  courtName: string;
  startDateTime: string;
  endDateTime: string;
  bookingStatus: BookingStatus;
  arrivedAt: string | null;
  amountDue: number;
  paymentStatus: PaymentStatus;
  payment: {
    paymentId: string;
    bookingId: string;
    amount: number;
    method: PaymentMethod;
    status: PaymentStatus;
    paidAt: string | null;
    recordedBy: string;
    recordedByName: string;
  } | null;
  canRecordPayment: boolean;
  canUpdatePaymentStatus: boolean;
  eligibilityNote: string | null;
}

export interface CourtItem {
  courtCode: string;
  name: string;
  openingTime: string;
  closingTime: string;
  status: CourtStatus;
}

export interface PriceRuleItem {
  ruleId: string;
  dayType: DayType;
  startTime: string;
  endTime: string;
  hourlyRate: number;
  effectiveDate: string;
}

export interface ManagerReportResponse {
  days: number;
  startDate: string;
  endDate: string;
  currency: 'VND';
  summary: {
    paidRevenue: number;
    bookingsCount: number;
    completedCount: number;
    cancelledCount: number;
  };
  dailyRevenue: Array<{
    date: string;
    revenueVnd: number;
    revenueThousands: number;
    isToday: boolean;
  }>;
  bookingStatus: Array<{
    status: BookingStatus;
    count: number;
  }>;
  recentReceipts: Array<{
    paymentId: string;
    bookingId: string;
    courtCode: string;
    courtName: string;
    paidAt: string;
    method: PaymentMethod;
    amount: number;
    recordedByName: string;
  }>;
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
