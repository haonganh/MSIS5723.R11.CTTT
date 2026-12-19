import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { StatusBadge } from '@/components/StatusBadge';
import { AccountStatusDialog } from '@/components/AccountStatusDialog';
import { EmptyState, ErrorState, InlineAlert, LoadingState } from '@/components/AsyncState';
import { Button } from '@/components/ui/button';
import {
  listManagerAccountsApi,
  reviewManagerActionApi,
  updateManagerAccountStatusApi,
} from '@/api/manager.api';
import { toApiError } from '@/api/http';
import type { ManagerReviewResult, UserProfile, UserStatus } from '@/types/contracts';

export function AccountsPage() {
  const location = useLocation();
  const initialNotice =
    (location.state as { accountNotice?: string } | null)?.accountNotice ?? null;

  const [accounts, setAccounts] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(initialNotice);
  const [statusError, setStatusError] = useState<string | null>(null);

  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [statusReview, setStatusReview] = useState<ManagerReviewResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [staleVersion, setStaleVersion] = useState(false);

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await listManagerAccountsApi();
      setAccounts(list);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  // AD26: Verify permission and valid transition on the server BEFORE opening confirmation dialog
  async function handleRequestStatusChange(account: UserProfile, targetStatus: UserStatus) {
    setStatusError(null);
    setNotice(null);
    setDialogError(null);
    setStaleVersion(false);
    setCheckingId(account.accountId);
    try {
      const reviewRes = await reviewManagerActionApi({
        type: 'accountStatus',
        targetId: account.accountId,
        payload: { status: targetStatus },
      });
      setStatusReview(reviewRes);
    } catch (err) {
      setStatusError(toApiError(err).message);
    } finally {
      setCheckingId(null);
    }
  }

  async function handleConfirmStatus() {
    if (!statusReview || !statusReview.targetId || submitting) return;
    setSubmitting(true);
    setDialogError(null);
    try {
      const nextStatus = statusReview.payload.status as UserStatus;
      const updated = await updateManagerAccountStatusApi(statusReview.targetId, {
        status: nextStatus,
        version: statusReview.version,
      });
      setNotice(
        nextStatus === 'Inactive'
          ? `Account ${updated.username} has been disabled.`
          : `Account ${updated.username} has been enabled.`
      );
      setStatusReview(null);
      await loadAccounts();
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
          <h1 className="text-[32px] font-bold text-[#142E29]">User accounts</h1>
          <p className="mt-1 text-[15px] text-[#5C706A]">
            Manage customer and reception staff accounts.
          </p>
        </div>
        <Button asChild>
          <Link to="/manager/accounts/new">Create staff account</Link>
        </Button>
      </div>

      {notice && <InlineAlert variant="success" message={notice} />}
      {statusError && <InlineAlert variant="error" message={statusError} />}

      {loading ? (
        <LoadingState message="Loading user accounts..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadAccounts()} />
      ) : accounts.length === 0 ? (
        <EmptyState
          title="No customer or reception staff accounts"
          description="Create a reception staff account to manage court check-ins and payments."
          action={
            <Button asChild>
              <Link to="/manager/accounts/new">Create staff account</Link>
            </Button>
          }
        />
      ) : (
        <div className="rc-card p-6">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-[14px]">
              <thead>
                <tr className="bg-[#F3F5F3] text-[#5C706A]">
                  <th className="rounded-l-[10px] px-4 py-3 font-bold">Username</th>
                  <th className="px-4 py-3 font-bold">Full name</th>
                  <th className="px-4 py-3 font-bold">Role</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="rounded-r-[10px] px-4 py-3 font-bold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EDE9]">
                {accounts.map((acc) => (
                  <tr key={acc.accountId} className="hover:bg-[#FAFBF9]">
                    <td className="px-4 py-4 font-medium text-[#142E29]">{acc.username}</td>
                    <td className="px-4 py-4 text-[#142E29]">{acc.name}</td>
                    <td className="px-4 py-4 text-[#142E29]">{acc.role}</td>
                    <td className="px-4 py-4">
                      <StatusBadge status={acc.status} />
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <Button asChild variant="outline" size="sm">
                          <Link
                            to={`/manager/accounts/${encodeURIComponent(acc.accountId)}/edit`}
                          >
                            Edit account
                          </Link>
                        </Button>
                        {acc.status === 'Active' ? (
                          <Button
                            type="button"
                            variant="dangerOutline"
                            size="sm"
                            disabled={checkingId === acc.accountId}
                            onClick={() => void handleRequestStatusChange(acc, 'Inactive')}
                          >
                            {checkingId === acc.accountId ? 'Checking...' : 'Disable'}
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={checkingId === acc.accountId}
                            onClick={() => void handleRequestStatusChange(acc, 'Active')}
                          >
                            {checkingId === acc.accountId ? 'Checking...' : 'Enable'}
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

      <AccountStatusDialog
        review={statusReview}
        open={statusReview !== null}
        submitting={submitting}
        error={dialogError}
        staleVersion={staleVersion}
        onCancel={() => {
          setStatusReview(null);
          setStaleVersion(false);
        }}
        onConfirm={() => void handleConfirmStatus()}
        onReloadLatest={() => {
          setStatusReview(null);
          setDialogError(null);
          setStaleVersion(false);
          void loadAccounts();
        }}
      />
    </div>
  );
}

