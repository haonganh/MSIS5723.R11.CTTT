import { getPool } from '../config/db.js';
import { AppError } from '../lib/AppError.js';
import {
  addDaysVN,
  formatIsoVN,
  getDateStringVN,
  getDayRangeVN,
  nowVN,
} from '../lib/time.js';
import { countBookingStatusInRange } from '../repositories/bookings.repository.js';
import {
  getDailyVerifiedRevenue,
  listRecentVerifiedReceipts,
} from '../repositories/payments.repository.js';
import type { BookingStatus } from '../types/domain.js';

const ALLOWED_DAY_WINDOWS = [1, 3, 7] as const;

export async function getManagerReports(daysParam?: unknown) {
  let days = 7;
  if (daysParam !== undefined && daysParam !== '') {
    const parsed = Number.parseInt(String(daysParam), 10);
    if (!ALLOWED_DAY_WINDOWS.includes(parsed as (typeof ALLOWED_DAY_WINDOWS)[number])) {
      throw new AppError(400, 'INVALID_DAYS', 'Report range must be 1, 3, or 7 days.');
    }
    days = parsed;
  }

  const now = nowVN();
  const todayDate = getDateStringVN(now);
  const startDate = addDaysVN(todayDate, -(days - 1));
  const { startInstant } = getDayRangeVN(startDate);
  const { endExclusiveInstant } = getDayRangeVN(todayDate);

  const pool = getPool();
  const [statusCounts, dailyRows, recentReceipts] = await Promise.all([
    countBookingStatusInRange(pool, startInstant, endExclusiveInstant),
    getDailyVerifiedRevenue(pool, startInstant, endExclusiveInstant),
    listRecentVerifiedReceipts(pool, startInstant, endExclusiveInstant, 10),
  ]);

  const countsMap: Record<BookingStatus, number> = {
    Completed: 0,
    Confirmed: 0,
    Pending: 0,
    Cancelled: 0,
    Rejected: 0,
  };
  let totalBookings = 0;
  for (const row of statusCounts) {
    countsMap[row.status] = row.count;
    totalBookings += row.count;
  }

  const revenueByDate = new Map<string, number>();
  let totalPaidRevenue = 0;
  for (const row of dailyRows) {
    revenueByDate.set(row.receiptDate, row.revenueVnd);
    totalPaidRevenue += row.revenueVnd;
  }

  const dailyRevenue = [];
  for (let i = 0; i < days; i++) {
    const d = addDaysVN(startDate, i);
    const rev = revenueByDate.get(d) ?? 0;
    dailyRevenue.push({
      date: d,
      revenueVnd: rev,
      revenueThousands: Math.round((rev / 1000) * 100) / 100,
      isToday: d === todayDate,
    });
  }

  return {
    days,
    startDate,
    endDate: todayDate,
    currency: 'VND' as const,
    summary: {
      paidRevenue: totalPaidRevenue,
      bookingsCount: totalBookings,
      completedCount: countsMap.Completed,
      cancelledCount: countsMap.Cancelled,
    },
    dailyRevenue,
    bookingStatus: [
      { status: 'Completed' as const, count: countsMap.Completed },
      { status: 'Confirmed' as const, count: countsMap.Confirmed },
      { status: 'Pending' as const, count: countsMap.Pending },
      { status: 'Cancelled' as const, count: countsMap.Cancelled },
      { status: 'Rejected' as const, count: countsMap.Rejected },
    ],
    recentReceipts: recentReceipts.map((r) => ({
      paymentId: r.paymentId,
      bookingId: r.bookingId,
      courtCode: r.courtCode,
      courtName: r.courtName,
      paidAt: formatIsoVN(r.paidAt),
      method: r.method,
      amount: r.amount,
      recordedByName: r.recordedByName,
    })),
  };
}
