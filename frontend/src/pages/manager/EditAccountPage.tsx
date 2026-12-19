import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ReviewChangesDialog } from '@/components/ReviewChangesDialog';
import { ErrorState, InlineAlert, LoadingState } from '@/components/AsyncState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  getManagerAccountApi,
  reviewManagerActionApi,
  updateManagerAccountApi,
} from '@/api/manager.api';
import { toApiError } from '@/api/http';
import type { ManagerReviewResult } from '@/types/contracts';

export function EditAccountPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [role, setRole] = useState('');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [submitting, setSubmitting] = useState(false);
  const [review, setReview] = useState<ManagerReviewResult | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [staleVersion, setStaleVersion] = useState(false);

  const loadAccount = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setLoadError(null);
    try {
      const acc = await getManagerAccountApi(id);
      setRole(acc.role);
      setName(acc.name);
      setUsername(acc.username);
      setEmail(acc.email);
      setPhone(acc.phone);
    } catch (err) {
      setLoadError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadAccount();
  }, [loadAccount]);

  async function handleReview(e: React.FormEvent) {
    e.preventDefault();
    if (!id || submitting) return;

    setError(null);
    setFieldErrors({});
    setSubmitting(true);
    try {
      const reviewRes = await reviewManagerActionApi({
        type: 'accountEdit',
        targetId: id,
        payload: {
          name: name.trim(),
          username: username.trim(),
          email: email.trim(),
          phone: phone.trim(),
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
    if (!id || !review || submitting) return;
    setSubmitting(true);
    setDialogError(null);
    try {
      const updated = await updateManagerAccountApi(id, {
        name: String(review.payload.name),
        username: String(review.payload.username),
        email: String(review.payload.email),
        phone: String(review.payload.phone),
        version: review.version,
      });
      setReview(null);
      navigate('/manager/accounts', {
        replace: true,
        state: {
          accountNotice: `Account ${updated.username} updated successfully.`,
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
        <h1 className="text-[32px] font-bold text-[#142E29]">Edit account</h1>
        <p className="mt-1 text-[15px] text-[#5C706A]">
          Check the summary before saving any changes.
        </p>
      </div>

      {loading ? (
        <LoadingState message="Loading account details..." />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={() => void loadAccount()} />
      ) : (
        <form
          onSubmit={(e) => void handleReview(e)}
          noValidate
          className="rc-card p-6 sm:p-8 space-y-4"
        >
          {error && <InlineAlert variant="error" message={error} />}

          <div className="flex items-center justify-between text-[15px] pb-1">
            <span className="text-[#5C706A]">Role</span>
            <span className="font-bold text-[#142E29]">{role}</span>
          </div>

          <div>
            <label htmlFor="edit-acc-name" className="block text-[14px] text-[#5C706A]">
              Full name
            </label>
            <Input
              id="edit-acc-name"
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1"
            />
            {fieldErrors.name && (
              <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.name}</p>
            )}
          </div>

          <div>
            <label htmlFor="edit-acc-username" className="block text-[14px] text-[#5C706A]">
              Username
            </label>
            <Input
              id="edit-acc-username"
              maxLength={50}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1"
            />
            {fieldErrors.username && (
              <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.username}</p>
            )}
          </div>

          <div>
            <label htmlFor="edit-acc-email" className="block text-[14px] text-[#5C706A]">
              Email
            </label>
            <Input
              id="edit-acc-email"
              type="email"
              maxLength={100}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label htmlFor="edit-acc-phone" className="block text-[14px] text-[#5C706A]">
              Phone number
            </label>
            <Input
              id="edit-acc-phone"
              type="tel"
              maxLength={15}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1"
            />
            {fieldErrors.phone && (
              <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.phone}</p>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <Button asChild variant="outline">
              <Link to="/manager/accounts">Cancel</Link>
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Checking...' : 'Review changes'}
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
        onConfirm={() => void handleConfirmSave()}
        onReloadLatest={() => {
          setReview(null);
          setDialogError(null);
          setStaleVersion(false);
          void loadAccount();
        }}
      />
    </div>
  );
}

