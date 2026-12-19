import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/StatusBadge';
import { InlineAlert } from '@/components/AsyncState';
import type { ManagerReviewResult } from '@/types/contracts';

interface AccountStatusDialogProps {
  review: ManagerReviewResult | null;
  open: boolean;
  submitting: boolean;
  error: string | null;
  staleVersion?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  onReloadLatest?: () => void;
}

export function AccountStatusDialog({
  review,
  open,
  submitting,
  error,
  staleVersion = false,
  onCancel,
  onConfirm,
  onReloadLatest,
}: AccountStatusDialogProps) {
  const accountChange = review?.changes.find((c) => c.field === 'account');
  const roleChange = review?.changes.find((c) => c.field === 'role');
  const statusChange = review?.changes.find((c) => c.field === 'status');
  const isDisabling = statusChange?.after === 'Inactive';

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !submitting && onCancel()}>
      <DialogContent>
        <DialogTitle>{review?.title ?? 'Update account status'}</DialogTitle>
        <DialogDescription>Check the selected account before you confirm.</DialogDescription>

        {error && (
          <div className="mt-4">
            <InlineAlert variant="error" message={error} />
          </div>
        )}

        {review && (
          <div className="mt-5 space-y-4">
            <div className="space-y-3 border-b border-[#DCE4DF] pb-4 text-[15px]">
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#5C706A]">Account</span>
                <span className="font-bold text-[#142E29]">{accountChange?.before}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#5C706A]">Role</span>
                <span className="font-bold text-[#142E29]">{roleChange?.before}</span>
              </div>
            </div>

            <div className="space-y-3 text-[15px]">
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#5C706A]">Current status</span>
                <StatusBadge status={statusChange?.before ?? 'Active'} />
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#5C706A]">New status</span>
                <StatusBadge status={statusChange?.after ?? 'Inactive'} />
              </div>
            </div>

            <p className="text-[14px] text-[#5C706A]">{review.description}</p>
          </div>
        )}

        <div className="mt-6 flex items-center justify-between gap-3">
          <Button type="button" variant="outline" disabled={submitting} onClick={onCancel}>
            Cancel
          </Button>
          {staleVersion && onReloadLatest ? (
            <Button type="button" disabled={submitting} onClick={onReloadLatest}>
              Reload latest
            </Button>
          ) : (
            <Button
              type="button"
              disabled={submitting || !review || staleVersion}
              onClick={onConfirm}
            >
              {submitting
                ? 'Updating...'
                : isDisabling
                  ? 'Confirm disable'
                  : 'Confirm enable'}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
