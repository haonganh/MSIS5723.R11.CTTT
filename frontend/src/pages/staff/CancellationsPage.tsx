import { useCallback, useEffect, useState } from 'react';
import { StatusBadge } from '@/components/StatusBadge';
import { EmptyState, ErrorState, InlineAlert, LoadingState } from '@/components/AsyncState';
import { ConfirmActionDialog } from '@/components/ConfirmActionDialog';
import { Button } from '@/components/ui/button';
import {
  decideCancellationApi,
  getStaffCancellationApi,
  listStaffCancellationsApi,
} from '@/api/staff.api';
import { toApiError } from '@/api/http';
import { formatDateTimeCompact, formatSessionRange } from '@/lib/format';
import type { StaffCancellationItem } from '@/types/contracts';

type DecisionTarget = {
  decision: 'Approve' | 'Decline';
  item: StaffCancellationItem;
};

export function CancellationsPage() {
  const [requests, setRequests] = useState<StaffCancellationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [target, setTarget] = useState<DecisionTarget | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await listStaffCancellationsApi();
      setRequests(list);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQueue();
    const onFocus = () => void loadQueue();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadQueue]);

  async function openDecision(decision: 'Approve' | 'Decline', bookingId: string) {
    setActionError(null);
    setBannerError(null);
    try {
      const fresh = await getStaffCancellationApi(bookingId);
      if (fresh.requestStatus !== 'Awaiting Review') {
        setBannerError(
          `Cancellation request for ${bookingId} was already processed (${fresh.requestStatus ?? 'updated'}). Queue refreshed.`
        );
        await loadQueue();
        return;
      }
      if (decision === 'Approve' && !fresh.canApprove) {
        setBannerError(
          fresh.blockApproveReason ??
            `Cancellation request for ${bookingId} can no longer be approved. Queue refreshed.`
        );
        await loadQueue();
        return;
      }
      if (decision === 'Decline' && !fresh.canDecline) {
        setBannerError(
          `Cancellation request for ${bookingId} can no longer be declined. Queue refreshed.`
        );
        await loadQueue();
        return;
      }
      setTarget({ decision, item: fresh });
    } catch (err) {
      setBannerError(toApiError(err).message);
      await loadQueue();
    }
  }

  async function handleConfirmDecision(reason?: string) {
    if (!target || submitting) return;
    setSubmitting(true);
    setActionError(null);
    try {
      await decideCancellationApi(target.item.bookingId, {
        decision: target.decision,
        reason,
      });
      setNotice(
        target.decision === 'Approve'
          ? `Cancellation for ${target.item.bookingId} approved. Booking is now Cancelled and the court slot has been released.`
          : `Cancellation request for ${target.item.bookingId} declined. The booking remains active.`
      );
      setTarget(null);
      await loadQueue();
    } catch (err) {
      setActionError(toApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[32px] font-bold text-[#142E29]">Cancellation requests</h1>
        <p className="mt-1 text-[15px] text-[#5C706A]">
          Eligibility is based on the saved submission time.
        </p>
      </div>

      {notice && <InlineAlert variant="success" message={notice} />}
      {bannerError && <InlineAlert variant="error" message={bannerError} />}

      {loading ? (
        <LoadingState message="Loading cancellation requests..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadQueue()} />
      ) : (
        <div className="rc-card p-6">
          <h2 className="text-[20px] font-bold text-[#142E29]">
            Awaiting review · {requests.length}
          </h2>

          {requests.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="No pending cancellation requests"
                description="All customer cancellation requests across all dates have been processed."
              />
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[740px] border-collapse text-left text-[14px]">
                <thead>
                  <tr className="bg-[#F3F5F3] text-[#5C706A]">
                    <th className="rounded-l-[10px] px-4 py-3 font-bold">Booking</th>
                    <th className="px-4 py-3 font-bold">Customer</th>
                    <th className="px-4 py-3 font-bold">Start</th>
                    <th className="px-4 py-3 font-bold">Submitted</th>
                    <th className="px-4 py-3 font-bold">Category</th>
                    <th className="rounded-r-[10px] px-4 py-3 font-bold">Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7EDE9]">
                  {requests.map((req) => (
                    <tr key={req.bookingId} className="hover:bg-[#FAFBF9]">
                      <td className="px-4 py-4">
                        <div className="font-bold text-[#142E29]">{req.bookingId}</div>
                        <div className="text-[12px] text-[#5C706A]">{req.courtName}</div>
                      </td>
                      <td className="px-4 py-4 text-[#142E29]">{req.customerName}</td>
                      <td className="px-4 py-4 whitespace-nowrap tabular-nums">
                        {formatDateTimeCompact(req.startDateTime)}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap tabular-nums">
                        {formatDateTimeCompact(req.submittedAt)}
                      </td>
                      <td className="px-4 py-4">
                        {req.category ? <StatusBadge status={req.category} /> : '—'}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-col gap-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            {req.canApprove && (
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => void openDecision('Approve', req.bookingId)}
                              >
                                Approve
                              </Button>
                            )}
                            {req.canDecline && (
                              <Button
                                type="button"
                                variant="dangerOutline"
                                size="sm"
                                onClick={() => void openDecision('Decline', req.bookingId)}
                              >
                                Decline
                              </Button>
                            )}
                          </div>
                          {req.blockApproveReason && (
                            <p className="max-w-[260px] text-[12px] text-[#B91C1C]">
                              {req.blockApproveReason}
                            </p>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="mt-5 text-[13px] text-[#5C706A]">
            Eligible requests received at least four hours before play qualify for free
            cancellation.
          </p>
        </div>
      )}

      <ConfirmActionDialog
        open={target !== null}
        title={
          target?.decision === 'Approve'
            ? 'Approve cancellation request?'
            : 'Decline cancellation request?'
        }
        description={
          target?.decision === 'Approve'
            ? 'Approving sets the booking to Cancelled and immediately frees the court slot.'
            : 'Declining keeps the existing booking unchanged. Provide a clear reason for the customer.'
        }
        confirmLabel={target?.decision === 'Approve' ? 'Confirm approve' : 'Confirm decline'}
        confirmVariant={target?.decision === 'Decline' ? 'danger' : 'default'}
        requireReason={target?.decision === 'Decline'}
        reasonLabel="Reason for declining (required)"
        reasonPlaceholder="e.g. Late request within 4 hours of play or session already started"
        submitting={submitting}
        error={actionError}
        onCancel={() => setTarget(null)}
        onConfirm={(reason) => void handleConfirmDecision(reason)}
        details={
          target
            ? [
                { label: 'Booking', value: `${target.item.bookingId} · ${target.item.courtName}` },
                { label: 'Customer', value: target.item.customerName },
                {
                  label: 'Session',
                  value: `${formatDateTimeCompact(target.item.startDateTime)} (${formatSessionRange(
                    target.item.startDateTime,
                    target.item.endDateTime
                  )})`,
                },
                { label: 'Submitted at', value: formatDateTimeCompact(target.item.submittedAt) },
                {
                  label: 'Saved category',
                  value: target.item.category ? (
                    <StatusBadge status={target.item.category} />
                  ) : (
                    '—'
                  ),
                },
              ]
            : []
        }
      />
    </div>
  );
}
