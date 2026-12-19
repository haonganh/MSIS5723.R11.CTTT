import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/StatusBadge';
import { InlineAlert } from '@/components/AsyncState';
import {
  previewCancellationApi,
  submitCancellationApi,
} from '@/api/bookings.api';
import { toApiError } from '@/api/http';
import {
  formatDateMedium,
  formatDateTimeFull,
  formatSessionRange,
} from '@/lib/format';
import type { CancellationCategory, CancellationPreview } from '@/types/contracts';

interface CancellationDialogProps {
  bookingId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmitted: (result: {
    bookingId: string;
    category: CancellationCategory;
    submittedAt: string;
  }) => void;
}

export function CancellationDialog({
  bookingId,
  open,
  onOpenChange,
  onSubmitted,
}: CancellationDialogProps) {
  const [preview, setPreview] = useState<CancellationPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{
    category: CancellationCategory;
    submittedAt: string;
  } | null>(null);

  useEffect(() => {
    if (!open || !bookingId) {
      setPreview(null);
      setError(null);
      setSubmittedResult(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setSubmittedResult(null);

    previewCancellationApi(bookingId)
      .then((data) => {
        if (!cancelled) setPreview(data);
      })
      .catch((err) => {
        if (!cancelled) setError(toApiError(err).message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, bookingId]);

  async function handleSubmit() {
    if (!bookingId || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await submitCancellationApi(bookingId);
      setSubmittedResult({ category: res.category, submittedAt: res.submittedAt });
      onSubmitted({
        bookingId: res.bookingId,
        category: res.category,
        submittedAt: res.submittedAt,
      });
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !submitting && onOpenChange(next)}>
      <DialogContent>
        <DialogTitle>Request Cancellation</DialogTitle>
        <DialogDescription>
          {preview
            ? `${preview.bookingId} · ${preview.courtName} · ${formatDateMedium(preview.startDateTime)}`
            : bookingId ?? ''}
        </DialogDescription>

        <div className="mt-5 border-t border-[#DCE4DF] pt-5">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-[14px] text-[#5C706A]">
              <Loader2 className="h-5 w-5 animate-spin text-[#00694E]" />
              Checking cancellation eligibility...
            </div>
          ) : submittedResult ? (
            <div className="space-y-4">
              <InlineAlert
                variant="success"
                message={`Cancellation request submitted as ${submittedResult.category} at ${formatDateTimeFull(submittedResult.submittedAt)}. Status is now Awaiting review.`}
              />
              <p className="text-[14px] text-[#5C706A]">
                Your court stays reserved until reception staff reviews and approves this request.
              </p>
              <div className="flex justify-end pt-2">
                <Button type="button" onClick={() => onOpenChange(false)}>
                  Done
                </Button>
              </div>
            </div>
          ) : (
            <>
              {error && (
                <div className="mb-4">
                  <InlineAlert variant="error" message={error} />
                </div>
              )}

              {preview && (
                <div className="space-y-3.5 text-[15px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[#5C706A]">Session</span>
                    <span className="font-bold text-[#142E29] tabular-nums">
                      {formatSessionRange(preview.startDateTime, preview.endDateTime)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[#5C706A]">Current estimate</span>
                    <StatusBadge status={preview.estimatedCategory} />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[#5C706A]">Free cancellation deadline</span>
                    <span className="font-bold text-[#142E29] tabular-nums">
                      {formatDateTimeFull(preview.freeDeadline)}
                    </span>
                  </div>

                  {!preview.eligible && preview.blockReason && (
                    <InlineAlert variant="error" message={preview.blockReason} />
                  )}

                  {preview.replacesRejectedRequest && preview.eligible && (
                    <InlineAlert
                      variant="info"
                      message="Submitting a new request will replace the previous declined cancellation outcome once confirmed."
                    />
                  )}

                  <div className="space-y-2 pt-2 text-[14px] text-[#5C706A]">
                    <p>
                      Your submission time determines the final category. Later requests need
                      staff approval.
                    </p>
                    <p>Your court stays reserved until reception approves the request.</p>
                  </div>
                </div>
              )}

              <div className="mt-6 flex items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="outline"
                  disabled={submitting}
                  onClick={() => onOpenChange(false)}
                >
                  Keep booking
                </Button>
                <Button
                  type="button"
                  disabled={submitting || !preview || !preview.eligible}
                  onClick={() => void handleSubmit()}
                >
                  {submitting ? 'Submitting...' : 'Submit request'}
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
