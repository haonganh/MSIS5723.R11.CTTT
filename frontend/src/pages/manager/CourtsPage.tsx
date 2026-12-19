import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { StatusBadge } from '@/components/StatusBadge';
import { ReviewChangesDialog } from '@/components/ReviewChangesDialog';
import { EmptyState, ErrorState, InlineAlert, LoadingState } from '@/components/AsyncState';
import { Button } from '@/components/ui/button';
import {
  listManagerCourtsApi,
  reviewManagerActionApi,
  updateCourtStatusApi,
} from '@/api/manager.api';
import { toApiError } from '@/api/http';
import type { CourtItem, CourtStatus, ManagerReviewResult } from '@/types/contracts';

export function CourtsPage() {
  const location = useLocation();
  const initialNotice =
    (location.state as { courtNotice?: string } | null)?.courtNotice ?? null;

  const [courts, setCourts] = useState<CourtItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(initialNotice);
  const [statusError, setStatusError] = useState<string | null>(null);

  const [review, setReview] = useState<ManagerReviewResult | null>(null);
  const [checkingCode, setCheckingCode] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [staleVersion, setStaleVersion] = useState(false);

  const loadCourts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await listManagerCourtsApi();
      setCourts(list);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCourts();
  }, [loadCourts]);

  async function handleRequestStatusChange(court: CourtItem, targetStatus: CourtStatus) {
    setStatusError(null);
    setNotice(null);
    setDialogError(null);
    setStaleVersion(false);
    setCheckingCode(court.courtCode);
    try {
      const reviewRes = await reviewManagerActionApi({
        type: 'courtStatus',
        targetId: court.courtCode,
        payload: { status: targetStatus },
      });
      setReview(reviewRes);
    } catch (err) {
      const apiErr = toApiError(err);
      const affected = apiErr.details?.affectedBookings as
        | Array<{ bookingId: string; status: string }>
        | undefined;
      if (affected && affected.length > 0) {
        const ids = affected.map((b) => `${b.bookingId} (${b.status})`).join(', ');
        setStatusError(`${apiErr.message} Affected bookings: ${ids}.`);
      } else {
        setStatusError(apiErr.message);
      }
    } finally {
      setCheckingCode(null);
    }
  }

  async function handleConfirmStatus() {
    if (!review || !review.targetId || submitting) return;
    setSubmitting(true);
    setDialogError(null);
    try {
      const nextStatus = review.payload.status as CourtStatus;
      await updateCourtStatusApi(review.targetId, {
        status: nextStatus,
        version: review.version,
      });
      setNotice(
        nextStatus === 'Under Maintenance'
          ? `Court ${review.targetId} is now set to Maintenance.`
          : `Court ${review.targetId} has been reopened as Active.`
      );
      setReview(null);
      await loadCourts();
    } catch (err) {
      const apiErr = toApiError(err);
      setDialogError(apiErr.message);
      if (apiErr.code === 'VERSION_CONFLICT') {
        setStaleVersion(true);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold text-[#142E29]">Court management</h1>
          <p className="mt-1 text-[15px] text-[#5C706A]">
            Set availability for new reservations.
          </p>
        </div>
        <Button asChild>
          <Link to="/manager/courts/new">Add court</Link>
        </Button>
      </div>

      {notice && <InlineAlert variant="success" message={notice} />}
      {statusError && <InlineAlert variant="error" message={statusError} />}

      {loading ? (
        <LoadingState message="Loading courts..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadCourts()} />
      ) : courts.length === 0 ? (
        <EmptyState
          title="No courts configured yet"
          description="Add your first badminton court to start accepting reservations."
          action={
            <Button asChild>
              <Link to="/manager/courts/new">Add court</Link>
            </Button>
          }
        />
      ) : (
        <div className="rc-card p-6">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-[14px]">
              <thead>
                <tr className="bg-[#F3F5F3] text-[#5C706A]">
                  <th className="rounded-l-[10px] px-4 py-3 font-bold">Court code</th>
                  <th className="px-4 py-3 font-bold">Court name</th>
                  <th className="px-4 py-3 font-bold">Opening hours</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="rounded-r-[10px] px-4 py-3 font-bold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EDE9]">
                {courts.map((c) => (
                  <tr key={c.courtCode} className="hover:bg-[#FAFBF9]">
                    <td className="px-4 py-4 font-medium text-[#142E29]">{c.courtCode}</td>
                    <td className="px-4 py-4 text-[#142E29]">{c.name}</td>
                    <td className="px-4 py-4 tabular-nums text-[#142E29]">
                      {c.openingTime} – {c.closingTime}
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <Button asChild variant="outline" size="sm">
                          <Link to={`/manager/courts/${encodeURIComponent(c.courtCode)}/edit`}>
                            Edit court
                          </Link>
                        </Button>
                        {c.status === 'Active' ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={checkingCode === c.courtCode}
                            onClick={() => void handleRequestStatusChange(c, 'Under Maintenance')}
                          >
                            {checkingCode === c.courtCode ? 'Checking...' : 'Set maintenance'}
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={checkingCode === c.courtCode}
                            onClick={() => void handleRequestStatusChange(c, 'Active')}
                          >
                            {checkingCode === c.courtCode ? 'Checking...' : 'Reopen'}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ReviewChangesDialog
        review={review}
        open={review !== null}
        submitting={submitting}
        error={dialogError}
        staleVersion={staleVersion}
        confirmLabel={
          review?.payload.status === 'Under Maintenance'
            ? 'Confirm maintenance'
            : 'Confirm reopen'
        }
        onCancel={() => {
          setReview(null);
          setStaleVersion(false);
        }}
        onConfirm={() => void handleConfirmStatus()}
        onReloadLatest={() => {
          setReview(null);
          setDialogError(null);
          setStaleVersion(false);
          void loadCourts();
        }}
      />
    </div>
  );
}

