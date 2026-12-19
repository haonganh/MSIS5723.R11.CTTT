import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { StatusBadge } from '@/components/StatusBadge';
import { PaymentStatusDialog } from '@/components/PaymentStatusDialog';
import { ErrorState, InlineAlert, LoadingState } from '@/components/AsyncState';
import { Button } from '@/components/ui/button';
import { getPaymentDetailsApi } from '@/api/staff.api';
import { toApiError } from '@/api/http';
import { formatDateTimeFull, formatSessionRange, formatVnd } from '@/lib/format';
import type { PaymentDetailsResponse } from '@/types/contracts';

export function PaymentDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [details, setDetails] = useState<PaymentDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reconcileOpen, setReconcileOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getPaymentDetailsApi(id);
      setDetails(data);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  return (
    <div className="mx-auto max-w-[600px] space-y-5">
      <div>
        <h1 className="text-[32px] font-bold text-[#142E29]">Payment details</h1>
        <p className="mt-1 text-[15px] text-[#5C706A]">
          {details
            ? `${details.bookingId} · ${details.customerName} · ${details.courtName}`
            : id}
        </p>
      </div>

      {notice && <InlineAlert variant="success" message={notice} />}

      {loading ? (
        <LoadingState message="Loading payment details..." />
      ) : error || !details ? (
        <div className="space-y-4">
          <ErrorState
            message={error ?? 'Payment details could not be loaded.'}
            onRetry={() => void loadDetails()}
          />
          <Button asChild variant="outline">
            <Link to="/staff/bookings">Back to bookings</Link>
          </Button>
        </div>
      ) : (
        <div className="rc-card p-6 sm:p-8 space-y-6">
          <div className="space-y-3.5 text-[15px]">
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#5C706A]">Booking status</span>
              <StatusBadge status={details.bookingStatus} />
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#5C706A]">Session</span>
              <span className="font-bold text-[#142E29] tabular-nums">
                {formatSessionRange(details.startDateTime, details.endDateTime)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#5C706A]">Arrival</span>
              <span className="font-bold text-[#142E29]">
                {details.arrivedAt ? 'Checked in' : 'Not checked in'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#5C706A]">Amount due</span>
              <span className="font-bold text-[#142E29] tabular-nums">
                {formatVnd(details.amountDue)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#5C706A]">Payment status</span>
              <StatusBadge status={details.paymentStatus} />
            </div>
          </div>

          <div className="border-t border-[#DCE4DF] pt-5 space-y-3.5 text-[15px]">
            {details.payment ? (
              <>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[#5C706A]">Existing record</span>
                  <span className="font-bold text-[#142E29]">
                    {details.payment.paymentId} · {details.payment.method}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[#5C706A]">Recorded amount</span>
                  <span className="font-bold text-[#142E29] tabular-nums">
                    {formatVnd(details.payment.amount)}
                  </span>
                </div>
                {details.payment.status === 'Paid' && (
                  <>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-[#5C706A]">Paid at</span>
                      <span className="font-bold text-[#142E29] tabular-nums">
                        {formatDateTimeFull(details.payment.paidAt)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-[#5C706A]">Recorded by</span>
                      <span className="font-bold text-[#142E29]">
                        {details.payment.recordedByName}
                      </span>
                    </div>
                  </>
                )}
              </>
            ) : (
              <p className="text-[14px] text-[#5C706A]">
                No payment record exists yet for this booking.
              </p>
            )}

            {details.eligibilityNote && (
              <p className="text-[14px] text-[#5C706A]">{details.eligibilityNote}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Button asChild variant="outline">
              <Link to="/staff/bookings">Back to bookings</Link>
            </Button>

            {details.canRecordPayment && (
              <Button asChild>
                <Link to={`/staff/bookings/${encodeURIComponent(details.bookingId)}/payment`}>
                  Record payment
                </Link>
              </Button>
            )}

            {details.canUpdatePaymentStatus && (
              <Button type="button" onClick={() => setReconcileOpen(true)}>
                Update payment status
              </Button>
            )}
          </div>
        </div>
      )}

      <PaymentStatusDialog
        details={details}
        open={reconcileOpen}
        onOpenChange={setReconcileOpen}
        onUpdated={() => {
          setNotice('Payment status updated to Paid after manual counter verification.');
          void loadDetails();
        }}
      />
    </div>
  );
}
