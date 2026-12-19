import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { InlineAlert } from '@/components/AsyncState';
import { formatVnd } from '@/lib/format';
import type { PaymentMethod } from '@/types/contracts';

interface PaymentDialogProps {
  open: boolean;
  bookingId: string;
  customerName: string;
  courtName: string;
  method: PaymentMethod;
  amount: number;
  submitting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function PaymentDialog({
  open,
  bookingId,
  customerName,
  courtName,
  method,
  amount,
  submitting,
  error,
  onCancel,
  onConfirm,
}: PaymentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && !submitting && onCancel()}>
      <DialogContent>
        <DialogTitle>Confirm full payment</DialogTitle>
        <DialogDescription>
          Confirm that you have received the full amount at reception. Only one payment record
          can be created per booking.
        </DialogDescription>

        {error && (
          <div className="mt-4">
            <InlineAlert variant="error" message={error} />
          </div>
        )}

        <div className="mt-5 space-y-2.5 border-y border-[#DCE4DF] py-4 text-[14px]">
          <div className="flex justify-between">
            <span className="text-[#5C706A]">Booking</span>
            <span className="font-bold text-[#142E29]">{bookingId}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#5C706A]">Customer</span>
            <span className="font-bold text-[#142E29]">{customerName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#5C706A]">Court</span>
            <span className="font-bold text-[#142E29]">{courtName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#5C706A]">Method</span>
            <span className="font-bold text-[#142E29]">{method}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#5C706A]">Amount received</span>
            <span className="font-bold text-[#00694E]">{formatVnd(amount)}</span>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <Button type="button" variant="outline" disabled={submitting} onClick={onCancel}>
            Back
          </Button>
          <Button type="button" disabled={submitting} onClick={onConfirm}>
            {submitting ? 'Recording...' : 'Record payment'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
