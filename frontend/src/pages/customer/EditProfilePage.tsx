import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ErrorState, InlineAlert, LoadingState } from '@/components/AsyncState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getProfileApi, updateProfileApi } from '@/api/profile.api';
import { toApiError } from '@/api/http';
import { useAuth } from '@/auth/useAuth';

export function EditProfilePage() {
  const { updateUserName } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await getProfileApi();
      setUsername(data.username);
      setName(data.name);
      setEmail(data.email);
      setPhone(data.phone);
    } catch (err) {
      setLoadError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = 'Full name is required.';
    if (!email.trim()) nextErrors.email = 'Email address is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!phone.trim()) nextErrors.phone = 'Phone number is required.';
    else if (!/^[0-9]{9,15}$/.test(phone.trim())) {
      nextErrors.phone = 'Phone number must contain 9 to 15 digits.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setError('Please fix the highlighted fields.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      const updated = await updateProfileApi({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
      });
      updateUserName(updated.name);
      navigate('/my-profile', {
        replace: true,
        state: { updatedMessage: 'Profile updated successfully.' },
      });
    } catch (err) {
      const apiErr = toApiError(err);
      setError(apiErr.message);
      if (apiErr.fieldErrors) setFieldErrors(apiErr.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-[600px] py-4 space-y-5">
      <div>
        <h1 className="text-[32px] font-bold text-[#142E29]">Edit profile</h1>
        <p className="mt-1 text-[15px] text-[#5C706A]">Keep your contact details up to date.</p>
      </div>

      {loading ? (
        <LoadingState message="Loading profile details..." />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={() => void loadProfile()} />
      ) : (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          noValidate
          className="rc-card p-6 sm:p-8 space-y-5"
        >
          {error && <InlineAlert variant="error" message={error} />}

          <div className="flex items-center justify-between border-b border-[#DCE4DF] pb-4 text-[15px]">
            <span className="text-[#5C706A]">Username</span>
            <span className="font-bold text-[#142E29]">{username}</span>
          </div>

          <div>
            <label htmlFor="profile-name" className="block text-[14px] text-[#5C706A]">
              Full name
            </label>
            <Input
              id="profile-name"
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5"
            />
            {fieldErrors.name && (
              <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.name}</p>
            )}
          </div>

          <div>
            <label htmlFor="profile-email" className="block text-[14px] text-[#5C706A]">
              Email
            </label>
            <Input
              id="profile-email"
              type="email"
              maxLength={100}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label htmlFor="profile-phone" className="block text-[14px] text-[#5C706A]">
              Phone number
            </label>
            <Input
              id="profile-phone"
              type="tel"
              maxLength={15}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1.5"
            />
            {fieldErrors.phone && (
              <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.phone}</p>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <Button asChild variant="outline">
              <Link to="/my-profile">Cancel</Link>
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save changes'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

