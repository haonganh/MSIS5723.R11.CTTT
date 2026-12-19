import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { InlineAlert } from '@/components/AsyncState';
import type { ManagerReviewResult } from '@/types/contracts';

interface ReviewChangesDialogProps {
  review: ManagerReviewResult | null;
  open: boolean;
  submitting: boolean;
  error: string | null;
  staleVersion?: boolean;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
  onReloadLatest?: () => void;
}

export function ReviewChangesDialog({
  review,
  open,
  submitting,
  error,
  staleVersion = false,
  confirmLabel = 'Confirm changes',
  onCancel,
  onConfirm,
  onReloadLatest,
}: ReviewChangesDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && !submitting && onCancel()}>
      <DialogContent className="max-w-[580px]">
        <DialogTitle>{review?.title ?? 'Review changes'}</DialogTitle>
        {review?.description && <DialogDescription>{review.description}</DialogDescription>}

        {error && (
          <div className="mt-4">
            <InlineAlert variant="error" message={error} />
          </div>
        )}

        {review && (
          <div className="mt-5 overflow-x-auto rounded-[12px] border border-[#DCE4DF]">
            <table className="w-full border-collapse text-left text-[14px]">
              <thead>
                <tr className="bg-[#F3F5F3] text-[#5C706A]">
                  <th className="px-4 py-2.5 font-bold">Field</th>
                  <th className="px-4 py-2.5 font-bold">Before</th>
                  <th className="px-4 py-2.5 font-bold">After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EDE9]">
                {review.changes.map((item) => {
                  const changed = item.before !== item.after;
                  return (
                    <tr key={item.field}>
                      <td className="px-4 py-3 font-bold text-[#142E29]">{item.label}</td>
                      <td className="px-4 py-3 text-[#5C706A]">{item.before}</td>
                      <td
                        className={`px-4 py-3 font-bold ${changed ? 'text-[#00694E]' : 'text-[#142E29]'}`}
                      >
                        {item.after}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-6 flex items-center justify-between gap-3">
          <Button type="button" variant="outline" disabled={submitting} onClick={onCancel}>
            Cancel
          </Button>
          {staleVersion && onReloadLatest ? (
            <Button type="button" disabled={submitting} onClick={onReloadLatest}>
              Reload latest &amp; review again
            </Button>
          ) : (
            <Button
              type="button"
              disabled={submitting || !review || staleVersion}
              onClick={onConfirm}
            >
              {submitting ? 'Saving...' : confirmLabel}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
