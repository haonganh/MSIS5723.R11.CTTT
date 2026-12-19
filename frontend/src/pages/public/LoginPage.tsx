import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthCourtPanel } from '@/components/Hero';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { InlineAlert } from '@/components/AsyncState';
import { getHomePathForRole, useAuth } from '@/auth/useAuth';
import { toApiError } from '@/api/http';
import { loadBookingDraft } from '@/lib/bookingDraft';

export function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as { registeredMessage?: string; from?: string } | null) ?? null;

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  if (!loading && user) {
    if (user.role === 'Customer' && loadBookingDraft()) {
      return <Navigate to="/booking/review" replace />;
    }
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    const nextFieldErrors: Record<string, string> = {};
    if (!username.trim()) nextFieldErrors.username = 'Username is required.';
    if (!password) nextFieldErrors.password = 'Password is required.';
    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setError('Enter your username and password.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      const signedIn = await login(username.trim(), password);
      if (signedIn.role === 'Customer' && loadBookingDraft()) {
        navigate('/booking/review', { replace: true });
      } else {
        navigate(getHomePathForRole(signedIn.role), { replace: true });
      }
    } catch (err) {
      const apiErr = toApiError(err);
      setError(apiErr.message);
      if (apiErr.fieldErrors) setFieldErrors(apiErr.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-[960px] py-6 sm:py-10">
      <div className="rc-card grid grid-cols-1 overflow-hidden md:grid-cols-2">
        <AuthCourtPanel />

        <div className="bg-white p-8 sm:p-11">
          <h2 className="text-[28px] font-bold text-[#142E29]">Welcome back</h2>
          <p className="mt-1 text-[14px] text-[#5C706A]">
            Sign in to your Rally Court account.
          </p>

          {state?.registeredMessage && (
            <div className="mt-4">
              <InlineAlert variant="success" message={state.registeredMessage} />
            </div>
          )}

          {error && (
            <div className="mt-4">
              <InlineAlert variant="error" message={error} />
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="login-username" className="block text-[14px] text-[#5C706A]">
                Username
              </label>
              <Input
                id="login-username"
                name="username"
                autoComplete="username"
                placeholder="Enter username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1.5"
              />
              {fieldErrors.username && (
                <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.username}</p>
              )}
            </div>

            <div>
              <label htmlFor="login-password" className="block text-[14px] text-[#5C706A]">
                Password
              </label>
              <Input
                id="login-password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5"
              />
              {fieldErrors.password && (
                <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.password}</p>
              )}
            </div>

            <div className="space-y-3 pt-2">
              <Button type="submit" disabled={submitting} className="w-full h-[46px]">
                {submitting ? 'Signing in...' : 'Sign in →'}
              </Button>
              <Button asChild variant="outline" className="w-full h-[46px]">
                <Link to="/register">Create a customer account</Link>
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
