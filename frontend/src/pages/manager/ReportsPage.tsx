import { useCallback, useEffect, useState } from 'react';
import { StatCards } from '@/components/StatCards';
import { RevenueChart } from '@/components/RevenueChart';
import { EmptyState, ErrorState, LoadingState } from '@/components/AsyncState';
import { getManagerReportsApi } from '@/api/manager.api';
import { toApiError } from '@/api/http';
import { formatDateMedium, formatDateShort, formatVnd } from '@/lib/format';
import type { ManagerReportResponse } from '@/types/contracts';

const BAR_COLORS: Record<string, string> = {
  Completed: 'bg-[#00694E]',
  Confirmed: 'bg-[#0E8566]',
  Pending: 'bg-[#2B9A7B]',
  Cancelled: 'bg-[#D97706]',
  Rejected: 'bg-[#DC2626]',
};

export function ReportsPage() {
  const [days, setDays] = useState<1 | 3 | 7>(7);
  const [report, setReport] = useState<ManagerReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReport = useCallback(async (windowDays: 1 | 3 | 7) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getManagerReportsApi(windowDays);
      setReport(data);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReport(days);
  }, [days, loadReport]);

  useEffect(() => {
    const onFocus = () => void loadReport(days);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [days, loadReport]);

  const totalStatusCount = Math.max(
    1,
    report?.bookingStatus.reduce((acc, s) => acc + s.count, 0) ?? 0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold text-[#142E29]">Revenue &amp; bookings</h1>
          <p className="mt-1 text-[15px] text-[#5C706A]">
            {report
              ? `${formatDateShort(report.startDate)} – ${formatDateMedium(report.endDate)} · ${report.currency}`
              : 'Vietnam time (GMT+7) · VND'}
          </p>
        </div>

        <div>
          <label htmlFor="report-days" className="sr-only">
            Report period
          </label>
          <select
            id="report-days"
            value={days}
            onChange={(e) => setDays(Number(e.target.value) as 1 | 3 | 7)}
            className="h-[42px] rounded-[10px] border border-[#DCE4DF] bg-white px-4 text-[14px] font-medium text-[#142E29]"
          >
            <option value={1}>Today</option>
            <option value={3}>Last 3 days</option>
            <option value={7}>Last 7 days</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading financial and booking reports..." />
      ) : error || !report ? (
        <ErrorState
          message={error ?? 'Unable to load reports.'}
          onRetry={() => void loadReport(days)}
        />
      ) : (
        <>
          <StatCards
            items={[
              {
                label: 'Paid revenue',
                value: formatVnd(report.summary.paidRevenue),
                highlight: true,
              },
              { label: 'Bookings', value: report.summary.bookingsCount },
              { label: 'Completed', value: report.summary.completedCount },
              { label: 'Cancelled', value: report.summary.cancelledCount },
            ]}
          />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <section className="rc-card p-6">
              <h2 className="text-[20px] font-bold text-[#142E29]">Daily revenue</h2>
              <p className="mt-1 text-[13px] text-[#5C706A]">
                Verified payments · thousands of VND
              </p>
              <div className="mt-4">
                <RevenueChart data={report.dailyRevenue} />
              </div>
            </section>

            <section className="rc-card p-6">
              <h2 className="text-[20px] font-bold text-[#142E29]">Booking status</h2>
              <div className="mt-5 space-y-4">
                {report.bookingStatus.map((item) => {
                  const pct =
                    report.summary.bookingsCount > 0
                      ? Math.round((item.count / totalStatusCount) * 100)
                      : 0;
                  return (
                    <div key={item.status}>
                      <div className="flex items-center justify-between text-[14px]">
                        <span className="text-[#5C706A]">{item.status}</span>
                        <span className="font-bold text-[#142E29] tabular-nums">{item.count}</span>
                      </div>
                      <div className="mt-1.5 h-[8px] w-full overflow-hidden rounded-full bg-[#E9EFEA]">
                        <div
                          className={`h-full rounded-full ${BAR_COLORS[item.status] ?? 'bg-[#00694E]'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          <section className="rc-card p-6">
            <h2 className="text-[20px] font-bold text-[#142E29]">Recent receipts</h2>
            {report.recentReceipts.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No verified receipts in this period"
                  description="Only Paid receipts matching the booking quoted price contribute to reported revenue."
                />
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left text-[14px]">
                  <thead>
                    <tr className="bg-[#F3F5F3] text-[#5C706A]">
                      <th className="rounded-l-[10px] px-4 py-3 font-bold">Booking</th>
                      <th className="px-4 py-3 font-bold">Court</th>
                      <th className="px-4 py-3 font-bold">Paid on</th>
                      <th className="px-4 py-3 font-bold">Method</th>
                      <th className="rounded-r-[10px] px-4 py-3 font-bold">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7EDE9]">
                    {report.recentReceipts.map((r) => (
                      <tr key={r.paymentId}>
                        <td className="px-4 py-3.5 font-medium text-[#142E29]">{r.bookingId}</td>
                        <td className="px-4 py-3.5 text-[#142E29]">{r.courtName}</td>
                        <td className="px-4 py-3.5 text-[#142E29]">{formatDateShort(r.paidAt)}</td>
                        <td className="px-4 py-3.5 text-[#142E29]">{r.method}</td>
                        <td className="px-4 py-3.5 font-medium text-[#142E29] tabular-nums">
                          {formatVnd(r.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

