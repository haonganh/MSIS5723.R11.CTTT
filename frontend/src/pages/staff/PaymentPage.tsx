import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PaymentDialog } from '@/components/PaymentDialog';
import { ErrorState, InlineAlert, LoadingState } from '@/components/AsyncState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getPaymentDetailsApi, recordPaymentApi } from '@/api/staff.api';
import { toApiError } from '@/api/http';
import { formatSessionRange, formatVnd } from '@/lib/format';
import type { PaymentDetailsResponse, PaymentMethod } from '@/types/contracts';

export function PaymentPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [details, setDetails] = useState<PaymentDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [method, setMethod] = useState<PaymentMethod>('Cash');
  // Never pre-fill amount received — staff must enter actual collected amount
  const [amountInput, setAmountInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const loadDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setLoadError(null);
    try {
      const data = await getPaymentDetailsApi(id);
      setDetails(data);
    } catch (err) {
      setLoadError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  function handleValidateAndOpenConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!details) return;

    const nextFieldErrors: Record<string, string> = {};
    const parsedAmount = Number(amountInput);
    if (!amountInput.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      nextFieldErrors.amount = 'Enter the actual amount received in VND.';
    } else if (Math.abs(parsedAmount - details.amountDue) > 0.001) {
      nextFieldErrors.amount = `Amount received must match the exact amount due (${formatVnd(
        details.amountDue
      )}).`;
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setFormError('Verify the received amount before confirming full payment.');
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setSubmitError(null);
    setConfirmOpen(true);
  }

  async function handleConfirmPayment() {
    if (!details || submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await recordPaymentApi(details.bookingId, {
        method,
        amount: Number(amountInput),
      });
      setConfirmOpen(false);
      navigate('/staff/bookings', {
        replace: true,
        state: {
          paymentNotice: `Full payment (${formatVnd(details.amountDue)} via ${method}) recorded for ${details.bookingId}.`,
        },
      });
    } catch (err) {
      const apiErr = toApiError(err);
      setSubmitError(apiErr.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-[560px] space-y-5">
      <div>
        <h1 className="text-[32px] font-bold text-[#142E29]">Record payment</h1>
        <p className="mt-1 text-[15px] text-[#5C706A]">
          {details ? `${details.bookingId} · ${details.customerName}` : id}
        </p>
      </div>

      {loading ? (
        <LoadingState message="Loading booking payment info..." />
      ) : loadError || !details ? (
        <div className="space-y-4">
          <ErrorState
            message={loadError ?? 'Booking not found.'}
            onRetry={() => void loadDetails()}
          />
          <Button asChild variant="outline">
            <Link to="/staff/bookings">Back to bookings</Link>
          </Button>
        </div>
      ) : (
        <form
          onSubmit={handleValidateAndOpenConfirm}
          noValidate
          className="rc-card p-6 sm:p-8 space-y-5"
        >
          <div className="space-y-3 border-b border-[#DCE4DF] pb-4 text-[15px]">
            <div className="flex items-center justify-between">
              <span className="text-[#5C706A]">Court</span>
              <span className="font-bold text-[#142E29]">{details.courtName}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#5C706A]">Session</span>
              <span className="font-bold text-[#142E29] tabular-nums">
                {formatSessionRange(details.startDateTime, details.endDateTime)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#5C706A]">Arrival</span>
              <span className="font-bold text-[#142E29]">
                {details.arrivedAt ? 'Checked in' : 'Not checked in'}
              </span>
            </div>
          </div>

          <div className="flex items-baseline justify-between">
            <span className="text-[15px] text-[#5C706A]">Amount due</span>
            <span className="text-[22px] font-bold text-[#142E29] tabular-nums">
              {formatVnd(details.amountDue)}
            </span>
          </div>

          {!details.canRecordPayment ? (
            <div className="space-y-4">
              <InlineAlert
                variant="info"
                message={
                  details.eligibilityNote ??
                  'This booking is not currently eligible to record a new payment.'
                }
              />
              <div className="flex flex-col gap-2.5">
                {details.payment && (
                  <Button asChild className="w-full h-[46px]">
                    <Link
                      to={`/staff/bookings/${encodeURIComponent(details.bookingId)}/payment/details`}
                    >
                      Open payment details
                    </Link>
                  </Button>
                )}
                <Button asChild variant="outline" className="w-full h-[46px]">
                  <Link to="/staff/bookings">Back to bookings</Link>
                </Button>
              </div>
            </div>
          ) : (
            <>
              {formError && <InlineAlert variant="error" message={formError} />}

              <div>
                <label htmlFor="payment-method" className="block text-[14px] text-[#5C706A]">
                  Payment method
                </label>
                <select
                  id="payment-method"
                  value={method}
                  onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                  className="mt-1.5 h-[44px] w-full rounded-[10px] border border-[#DCE4DF] bg-white px-3.5 text-[15px] text-[#142E29]"
                >
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>

              <div>
                <label htmlFor="payment-amount" className="block text-[14px] text-[#5C706A]">
                  Amount received (VND)
                </label>
                <Input
                  id="payment-amount"
                  type="number"
                  min={1}
                  step="1"
                  placeholder="Enter exact amount received"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="mt-1.5"
                />
                {fieldErrors.amount && (
                  <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.amount}</p>
                )}
              </div>

              <p className="text-[13px] text-[#5C706A]">
                Confirm only after receiving the full amount.
              </p>

              <div className="space-y-2.5 pt-1">
                <Button type="submit" className="w-full h-[46px]" disabled={submitting}>
                  Confirm full payment
                </Button>
                <Button asChild variant="outline" className="w-full h-[46px]">
                  <Link to="/staff/bookings">Back to bookings</Link>
                </Button>
              </div>
            </>
          )}
        </form>
      )}

      {details && (
        <PaymentDialog
          open={confirmOpen}
          bookingId={details.bookingId}
          customerName={details.customerName}
          courtName={details.courtName}
          method={method}
          amount={Number(amountInput) || 0}
          submitting={submitting}
          error={submitError}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => void handleConfirmPayment()}
        />
      )}
    </div>
  );
}
