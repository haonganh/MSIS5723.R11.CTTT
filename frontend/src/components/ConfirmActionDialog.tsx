import { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { InlineAlert } from '@/components/AsyncState';

export interface ConfirmDetailRow {
  label: string;
  value: React.ReactNode;
}

interface ConfirmActionDialogProps {
  open: boolean;
  title: string;
  description?: string;
  details: ConfirmDetailRow[];
  confirmLabel: string;
  cancelLabel?: string;
  confirmVariant?: 'default' | 'danger';
  requireReason?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  submitting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: (reason?: string) => void;
}

export function ConfirmActionDialog({
  open,
  title,
  description,
  details,
  confirmLabel,
  cancelLabel = 'Back',
  confirmVariant = 'default',
  requireReason = false,
  reasonLabel = 'Decline reason',
  reasonPlaceholder = 'Explain why this request is declined...',
  submitting,
  error,
  onCancel,
  onConfirm,
}: ConfirmActionDialogProps) {
  const [reason, setReason] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setReason('');
      setLocalError(null);
    }
  }, [open]);

  function handleConfirmClick() {
    if (requireReason && !reason.trim()) {
      setLocalError('Please enter a reason before continuing.');
      return;
    }
    setLocalError(null);
    onConfirm(requireReason ? reason.trim() : undefined);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !submitting && onCancel()}>
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        {description && <DialogDescription>{description}</DialogDescription>}

        {(error || localError) && (
          <div className="mt-4">
            <InlineAlert variant="error" message={error ?? localError!} />
          </div>
        )}

        <div className="mt-5 space-y-2.5 border-y border-[#DCE4DF] py-4 text-[14px]">
          {details.map((row) => (
            <div key={row.label} className="flex items-start justify-between gap-4">
              <span className="text-[#5C706A]">{row.label}</span>
              <span className="text-right font-bold text-[#142E29]">{row.value}</span>
            </div>
          ))}
        </div>

        {requireReason && (
          <div className="mt-4">
            <label
              htmlFor="confirm-action-reason"
              className="block text-[14px] font-bold text-[#142E29]"
            >
              {reasonLabel}
            </label>
            <textarea
              id="confirm-action-reason"
              rows={3}
              maxLength={255}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (localError) setLocalError(null);
              }}
              placeholder={reasonPlaceholder}
              className="mt-1.5 w-full rounded-[10px] border border-[#DCE4DF] bg-white px-3.5 py-2.5 text-[14px] text-[#142E29] placeholder:text-[#869691] focus:border-[#00694E] focus:outline-none focus:ring-2 focus:ring-[#00694E]/20"
            />
          </div>
        )}

        <div className="mt-6 flex items-center justify-between gap-3">
          <Button type="button" variant="outline" disabled={submitting} onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={confirmVariant}
            disabled={submitting}
            onClick={handleConfirmClick}
          >
            {submitting ? 'Processing...' : confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
