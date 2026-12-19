import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ReviewChangesDialog } from '@/components/ReviewChangesDialog';
import { ErrorState, InlineAlert, LoadingState } from '@/components/AsyncState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  createPriceRuleApi,
  getManagerPriceRuleApi,
  reviewManagerActionApi,
  updatePriceRuleApi,
} from '@/api/manager.api';
import { toApiError } from '@/api/http';
import { getTodayVnDateString } from '@/lib/format';
import type { DayType, ManagerReviewResult } from '@/types/contracts';

export function PriceRulePage() {
  const { id } = useParams<{ id?: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [dayType, setDayType] = useState<DayType>('Weekday');
  const [startTime, setStartTime] = useState('17:00');
  const [endTime, setEndTime] = useState('22:00');
  const [hourlyRate, setHourlyRate] = useState('');
  const [effectiveDate, setEffectiveDate] = useState(getTodayVnDateString());

  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [submitting, setSubmitting] = useState(false);
  const [review, setReview] = useState<ManagerReviewResult | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [staleVersion, setStaleVersion] = useState(false);

  const loadRule = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setLoadError(null);
    try {
      const rule = await getManagerPriceRuleApi(id);
      setDayType(rule.dayType);
      setStartTime(rule.startTime);
      setEndTime(rule.endTime);
      setHourlyRate(String(Math.round(rule.hourlyRate)));
      setEffectiveDate(rule.effectiveDate);
    } catch (err) {
      setLoadError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (isEdit) {
      void loadRule();
    }
  }, [isEdit, loadRule]);

  async function handleReview(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    setError(null);
    setFieldErrors({});
    setSubmitting(true);

    try {
      const reviewRes = await reviewManagerActionApi({
        type: 'priceRule',
        targetId: id ?? null,
        payload: {
          dayType,
          startTime: startTime.trim(),
          endTime: endTime.trim(),
          hourlyRate: Number(hourlyRate),
          effectiveDate: effectiveDate.trim(),
        },
      });
      setDialogError(null);
      setStaleVersion(false);
      setReview(reviewRes);
    } catch (err) {
      const apiErr = toApiError(err);
      setError(apiErr.message);
      if (apiErr.fieldErrors) setFieldErrors(apiErr.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmSave() {
    if (!review || submitting) return;
    setSubmitting(true);
    setDialogError(null);
    try {
      const payload = {
        dayType: review.payload.dayType as DayType,
        startTime: String(review.payload.startTime),
        endTime: String(review.payload.endTime),
        hourlyRate: Number(review.payload.hourlyRate),
        effectiveDate: String(review.payload.effectiveDate),
        version: review.version,
      };
      if (isEdit && id) {
        await updatePriceRuleApi(id, payload);
      } else {
        await createPriceRuleApi(payload);
      }
      setReview(null);
      navigate('/manager/prices', {
        replace: true,
        state: {
          priceNotice: isEdit ? 'Price rule updated successfully.' : 'New price rule added.',
        },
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
          {isEdit ? 'Edit price rule' : 'Add price rule'}
        </h1>
        <p className="mt-1 text-[15px] text-[#5C706A]">
          New quotes use the applicable rate on the date of play.
        </p>
      </div>

      {loading ? (
        <LoadingState message="Loading price rule..." />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={() => void loadRule()} />
      ) : (
        <form
          onSubmit={(e) => void handleReview(e)}
          noValidate
          className="rc-card p-6 sm:p-8 space-y-5"
        >
          {error && <InlineAlert variant="error" message={error} />}

          <div>
            <label htmlFor="price-day-type" className="block text-[14px] text-[#5C706A]">
              Day type
            </label>
            <select
              id="price-day-type"
              value={dayType}
              onChange={(e) => setDayType(e.target.value as DayType)}
              className="mt-1.5 h-[44px] w-full rounded-[10px] border border-[#DCE4DF] bg-white px-3.5 text-[15px] text-[#142E29]"
            >
              <option value="Weekday">Weekday</option>
              <option value="Weekend">Weekend</option>
            </select>
            {fieldErrors.dayType && (
              <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.dayType}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="price-start" className="block text-[14px] text-[#5C706A]">
                Start time
              </label>
              <Input
                id="price-start"
                placeholder="06:00"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="mt-1.5"
              />
              {fieldErrors.startTime && (
                <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.startTime}</p>
              )}
            </div>

            <div>
              <label htmlFor="price-end" className="block text-[14px] text-[#5C706A]">
                End time
              </label>
              <Input
                id="price-end"
                placeholder="17:00"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="mt-1.5"
              />
              {fieldErrors.endTime && (
                <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.endTime}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="price-rate" className="block text-[14px] text-[#5C706A]">
              Hourly rate (VND)
            </label>
            <Input
              id="price-rate"
              type="number"
              min={1}
              step="1000"
              placeholder="110000"
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              className="mt-1.5"
            />
            {fieldErrors.hourlyRate && (
              <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.hourlyRate}</p>
            )}
          </div>

          <div>
            <label htmlFor="price-effective" className="block text-[14px] text-[#5C706A]">
              Effective from
            </label>
            <Input
              id="price-effective"
              type="date"
              value={effectiveDate}
              onChange={(e) => setEffectiveDate(e.target.value)}
              className="mt-1.5"
            />
            {fieldErrors.effectiveDate && (
              <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.effectiveDate}</p>
            )}
          </div>

          <p className="text-[13px] text-[#5C706A]">
            Existing bookings keep their original quoted price.
          </p>

          <div className="flex items-center justify-between gap-3 pt-2">
            <Button asChild variant="outline">
              <Link to="/manager/prices">Cancel</Link>
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Checking...' : 'Review rule'}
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
        confirmLabel={isEdit ? 'Confirm changes' : 'Confirm rule'}
        onCancel={() => {
          setReview(null);
          setStaleVersion(false);
        }}
        onConfirm={() => void handleConfirmSave()}
        onReloadLatest={() => {
          setReview(null);
          setDialogError(null);
          setStaleVersion(false);
          if (isEdit) {
            void loadRule();
          }
        }}
      />
    </div>
  );
}

