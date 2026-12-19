import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ErrorState, InlineAlert, LoadingState } from '@/components/AsyncState';
import { Button } from '@/components/ui/button';
import { getProfileApi } from '@/api/profile.api';
import { toApiError } from '@/api/http';
import type { UserProfile } from '@/types/contracts';

export function MyProfilePage() {
  const location = useLocation();
  const updatedMessage =
    (location.state as { updatedMessage?: string } | null)?.updatedMessage ?? null;

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getProfileApi();
      setProfile(data);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  return (
    <div className="mx-auto max-w-[600px] py-4 space-y-5">
      <div>
        <h1 className="text-[32px] font-bold text-[#142E29]">My profile</h1>
        <p className="mt-1 text-[15px] text-[#5C706A]">
          Your customer account and contact details.
        </p>
      </div>

      {updatedMessage && <InlineAlert variant="success" message={updatedMessage} />}

      {loading ? (
        <LoadingState message="Loading your profile..." />
      ) : error || !profile ? (
        <ErrorState
          message={error ?? 'Could not load profile.'}
          onRetry={() => void loadProfile()}
        />
      ) : (
        <div className="rc-card p-6 sm:p-8 space-y-6">
          <div className="space-y-4 text-[15px]">
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#5C706A]">Full name</span>
              <span className="font-bold text-[#142E29]">{profile.name}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#5C706A]">Username</span>
              <span className="font-bold text-[#142E29]">{profile.username}</span>
            </div>
          </div>

          <div className="border-t border-[#DCE4DF] pt-5 space-y-4 text-[15px]">
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#5C706A]">Email</span>
              <span className="font-bold text-[#142E29] break-all">{profile.email}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#5C706A]">Phone number</span>
              <span className="font-bold text-[#142E29] tabular-nums">{profile.phone}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Button asChild variant="outline">
              <Link to="/customer">Back to dashboard</Link>
            </Button>
            <Button asChild>
              <Link to="/my-profile/edit">Edit profile</Link>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

