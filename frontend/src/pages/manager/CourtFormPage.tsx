import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { StatusBadge } from '@/components/StatusBadge';
import { ReviewChangesDialog } from '@/components/ReviewChangesDialog';
import { ErrorState, InlineAlert, LoadingState } from '@/components/AsyncState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  createCourtApi,
  getManagerCourtApi,
  reviewManagerActionApi,
  updateCourtApi,
} from '@/api/manager.api';
import { toApiError } from '@/api/http';
import type { CourtStatus, ManagerReviewResult } from '@/types/contracts';

export function CourtFormPage() {
  const { code } = useParams<{ code?: string }>();
  const isEdit = Boolean(code);
  const navigate = useNavigate();

  const [courtCode, setCourtCode] = useState(code ?? '');
  const [name, setName] = useState('');
  const [openingTime, setOpeningTime] = useState('06:00');
  const [closingTime, setClosingTime] = useState('22:00');
  const [status, setStatus] = useState<CourtStatus>('Active');

  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [submitting, setSubmitting] = useState(false);
  const [review, setReview] = useState<ManagerReviewResult | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [staleVersion, setStaleVersion] = useState(false);

  const loadCourt = useCallback(async () => {
    if (!code) return;
    setLoading(true);
    setLoadError(null);
    try {
      const c = await getManagerCourtApi(code);
      setCourtCode(c.courtCode);
      setName(c.name);
      setOpeningTime(c.openingTime);
      setClosingTime(c.closingTime);
      setStatus(c.status);
    } catch (err) {
      setLoadError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    if (isEdit) {
      void loadCourt();
    }
  }, [isEdit, loadCourt]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    setError(null);
    setFieldErrors({});
    setSubmitting(true);

    try {
      if (!isEdit) {
        const created = await createCourtApi({
          courtCode: courtCode.trim().toUpperCase(),
          name: name.trim(),
          openingTime: openingTime.trim(),
          closingTime: closingTime.trim(),
        });
        navigate('/manager/courts', {
          replace: true,
          state: { courtNotice: `Court ${created.courtCode} (${created.name}) added.` },
        });
      } else {
        const reviewRes = await reviewManagerActionApi({
          type: 'courtEdit',
          targetId: code!,
          payload: {
            name: name.trim(),
            openingTime: openingTime.trim(),
            closingTime: closingTime.trim(),
          },
        });
        setDialogError(null);
        setStaleVersion(false);
        setReview(reviewRes);
      }
    } catch (err) {
      const apiErr = toApiError(err);
      const affected = apiErr.details?.affectedBookings as
        | Array<{ bookingId: string; status: string }>
        | undefined;
      if (affected && affected.length > 0) {
        const ids = affected.map((b) => `${b.bookingId} (${b.status})`).join(', ');
        setError(`${apiErr.message} Affected bookings: ${ids}.`);
      } else {
        setError(apiErr.message);
      }
      if (apiErr.fieldErrors) setFieldErrors(apiErr.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmEdit() {
    if (!code || !review || submitting) return;
    setSubmitting(true);
    setDialogError(null);
    try {
      await updateCourtApi(code, {
        name: String(review.payload.name),
        openingTime: String(review.payload.openingTime),
        closingTime: String(review.payload.closingTime),
        version: review.version,
      });
      setReview(null);
      navigate('/manager/courts', {
        replace: true,
        state: { courtNotice: `Court ${code} updated.` },
      });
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
    <div className="mx-auto max-w-[600px] space-y-5">
      <div>
        <h1 className="text-[32px] font-bold text-[#142E29]">
          {isEdit ? 'Edit court' : 'Add court'}
        </h1>
        <p className="mt-1 text-[15px] text-[#5C706A]">
          {isEdit
            ? 'Review the changes before saving.'
            : 'Create a court and set its operating hours.'}
        </p>
      </div>

      {loading ? (
        <LoadingState message="Loading court details..." />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={() => void loadCourt()} />
      ) : (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          noValidate
          className="rc-card p-6 sm:p-8 space-y-5"
        >
          {error && <InlineAlert variant="error" message={error} />}

          {isEdit ? (
            <div className="flex items-center justify-between text-[15px]">
              <span className="text-[#5C706A]">Court code</span>
              <span className="font-bold text-[#142E29]">{courtCode}</span>
            </div>
          ) : (
            <div>
              <label htmlFor="court-code" className="block text-[14px] text-[#5C706A]">
                Court code
              </label>
              <Input
                id="court-code"
                placeholder="C06"
                maxLength={20}
                value={courtCode}
                onChange={(e) => setCourtCode(e.target.value)}
                className="mt-1.5"
              />
              {fieldErrors.courtCode && (
                <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.courtCode}</p>
              )}
            </div>
          )}

          <div>
            <label htmlFor="court-name" className="block text-[14px] text-[#5C706A]">
              Court name
            </label>
            <Input
              id="court-name"
              placeholder="Court 06"
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5"
            />
            {fieldErrors.name && (
              <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.name}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="court-open" className="block text-[14px] text-[#5C706A]">
                Opening time
              </label>
              <Input
                id="court-open"
                placeholder="06:00"
                value={openingTime}
                onChange={(e) => setOpeningTime(e.target.value)}
                className="mt-1.5"
              />
              {fieldErrors.openingTime && (
                <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.openingTime}</p>
              )}
            </div>

            <div>
              <label htmlFor="court-close" className="block text-[14px] text-[#5C706A]">
                Closing time
              </label>
              <Input
                id="court-close"
                placeholder="22:00"
                value={closingTime}
                onChange={(e) => setClosingTime(e.target.value)}
                className="mt-1.5"
              />
              {fieldErrors.closingTime && (
                <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.closingTime}</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between text-[15px]">
            <span className="text-[#5C706A]">Status</span>
            <StatusBadge status={status} />
          </div>

          {isEdit && (
            <p className="text-[13px] text-[#5C706A]">
              Changes cannot conflict with pending or confirmed bookings.
            </p>
          )}

          <div className="flex items-center justify-between gap-3 pt-2">
            <Button asChild variant="outline">
              <Link to="/manager/courts">Cancel</Link>
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting
                ? isEdit
                  ? 'Checking...'
                  : 'Adding...'
                : isEdit
                  ? 'Review changes'
                  : 'Add court'}
            </Button>
          </div>
        </form>
      )}

      <ReviewChangesDialog
        review={review}
        open={review !== null}
        submitting={submitting}
        error={dialogError}
        staleVersion={staleVersion}
        confirmLabel="Confirm changes"
        onCancel={() => {
          setReview(null);
          setStaleVersion(false);
        }}
        onConfirm={() => void handleConfirmEdit()}
        onReloadLatest={() => {
          setReview(null);
          setDialogError(null);
          setStaleVersion(false);
          void loadCourt();
        }}
      />
    </div>
  );
}

