import { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { InlineAlert } from '@/components/AsyncState';
import { updatePaymentStatusApi } from '@/api/staff.api';
import { toApiError } from '@/api/http';
import { formatVnd } from '@/lib/format';
import type { PaymentDetailsResponse, PaymentMethod } from '@/types/contracts';

interface PaymentStatusDialogProps {
  details: PaymentDetailsResponse | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: () => void;
}

export function PaymentStatusDialog({
  details,
  open,
  onOpenChange,
  onUpdated,
}: PaymentStatusDialogProps) {
  const [paymentId, setPaymentId] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('Bank Transfer');
  const [amount, setAmount] = useState('');
  const [paidAtLocal, setPaidAtLocal] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) {
      setPaymentId('');
      setMethod(details?.payment?.method ?? 'Bank Transfer');
      setAmount('');
      setPaidAtLocal('');
      setError(null);
      setFieldErrors({});
    } else if (details?.payment) {
      setMethod(details.payment.method);
    }
  }, [open, details]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!details || submitting) return;

    const nextFieldErrors: Record<string, string> = {};
    if (!paymentId.trim()) {
      nextFieldErrors.paymentId = 'Enter the payment ID shown on the original receipt.';
    }
    const parsedAmount = Number(amount);
    if (!amount.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      nextFieldErrors.amount = 'Enter the exact verified amount received (VND).';
    }
    if (!paidAtLocal.trim()) {
      nextFieldErrors.paidAt = 'Enter the verified payment date and time from the receipt.';
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setError(
        'Enter all counter receipt details to verify payment. If evidence is missing, cancel and keep the payment Unpaid.'
      );
      return;
    }

    // datetime-local gives YYYY-MM-DDTHH:mm (or with seconds) — attach explicit +07:00 VN timezone
    const isoPaidAt =
      paidAtLocal.length === 16 ? `${paidAtLocal}:00+07:00` : `${paidAtLocal}+07:00`;

    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      await updatePaymentStatusApi(details.bookingId, {
        paymentId: paymentId.trim(),
        amount: parsedAmount,
        method,
        paidAt: isoPaidAt,
        status: 'Paid',
      });
      onUpdated();
      onOpenChange(false);
    } catch (err) {
      const apiErr = toApiError(err);
      setError(apiErr.message);
      if (apiErr.fieldErrors) setFieldErrors(apiErr.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !submitting && onOpenChange(next)}>
      <DialogContent className="max-w-[540px]">
        <DialogTitle>Update payment status to Paid</DialogTitle>
        <DialogDescription>
          Manual counter verification for {details?.bookingId}. No automatic bank check is
          performed. Verify the original receipt before submitting.
        </DialogDescription>

        {error && (
          <div className="mt-4">
            <InlineAlert variant="error" message={error} />
          </div>
        )}

        {details && (
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
            <div className="rounded-[12px] bg-[#F4F6F2] p-3.5 text-[13px] text-[#142E29] space-y-1">
              <div className="flex justify-between">
                <span className="text-[#5C706A]">Amount due</span>
                <span className="font-bold">{formatVnd(details.amountDue)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5C706A]">Target status</span>
                <span className="font-bold text-[#00694E]">Paid (irreversible)</span>
              </div>
            </div>

            <div>
              <label htmlFor="reconcile-payment-id" className="block text-[14px] font-bold">
                Payment ID (from existing record / receipt)
              </label>
              <Input
                id="reconcile-payment-id"
                value={paymentId}
                onChange={(e) => setPaymentId(e.target.value)}
                placeholder="e.g. P02"
                className="mt-1.5"
              />
              {fieldErrors.paymentId && (
                <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.paymentId}</p>
              )}
            </div>

            <div>
              <label htmlFor="reconcile-method" className="block text-[14px] font-bold">
                Payment method
              </label>
              <select
                id="reconcile-method"
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                className="mt-1.5 h-[44px] w-full rounded-[10px] border border-[#DCE4DF] bg-white px-3.5 text-[15px] text-[#142E29]"
              >
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
              {fieldErrors.method && (
                <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.method}</p>
              )}
            </div>

            <div>
              <label htmlFor="reconcile-amount" className="block text-[14px] font-bold">
                Verified amount received (VND)
              </label>
              <Input
                id="reconcile-amount"
                type="number"
                min={1}
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter exact amount verified on receipt"
                className="mt-1.5"
              />
              {fieldErrors.amount && (
                <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.amount}</p>
              )}
            </div>

            <div>
              <label htmlFor="reconcile-paid-at" className="block text-[14px] font-bold">
                Verified payment time (Vietnam time, GMT+7)
              </label>
              <Input
                id="reconcile-paid-at"
                type="datetime-local"
                value={paidAtLocal}
                onChange={(e) => setPaidAtLocal(e.target.value)}
                className="mt-1.5"
              />
              {fieldErrors.paidAt && (
                <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.paidAt}</p>
              )}
            </div>

            <p className="text-[13px] text-[#5C706A]">
              This updates the existing Unpaid record in place and preserves the original staff
              recorder. Do not mark Paid if counter evidence cannot be confirmed.
            </p>

            <div className="flex items-center justify-between gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => onOpenChange(false)}
              >
                Keep Unpaid
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Updating...' : 'Confirm Paid status'}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
