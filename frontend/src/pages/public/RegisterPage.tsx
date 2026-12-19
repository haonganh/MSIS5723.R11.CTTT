import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AuthCourtPanel } from '@/components/Hero';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { InlineAlert } from '@/components/AsyncState';
import { registerApi } from '@/api/auth.api';
import { toApiError } from '@/api/http';
import { getHomePathForRole, useAuth } from '@/auth/useAuth';

export function RegisterPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  if (!loading && user) {
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = 'Full name is required.';
    if (!username.trim()) nextErrors.username = 'Username is required.';
    if (!email.trim()) nextErrors.email = 'Email address is required.';
    if (!phone.trim()) nextErrors.phone = 'Phone number is required.';
    if (!password) nextErrors.password = 'Password is required.';
    else if (password.length < 6) nextErrors.password = 'Password must be at least 6 characters.';

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setError('Please complete all required fields.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      await registerApi({
        name: name.trim(),
        username: username.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      });
      navigate('/login', {
        replace: true,
        state: {
          registeredMessage: 'Customer account created. Please sign in to continue.',
        },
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
    <div className="mx-auto max-w-[960px] py-4 sm:py-8">
      <div className="rc-card grid grid-cols-1 overflow-hidden md:grid-cols-2">
        <AuthCourtPanel />

        <div className="bg-white p-8 sm:p-11">
          <h2 className="text-[28px] font-bold text-[#142E29]">Create account</h2>
          <p className="mt-1 text-[14px] text-[#5C706A]">
            Create a customer account to reserve courts.
          </p>

          {error && (
            <div className="mt-4">
              <InlineAlert variant="error" message={error} />
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-3.5" noValidate>
            <div>
              <label htmlFor="reg-name" className="block text-[14px] text-[#5C706A]">
                Full name
              </label>
              <Input
                id="reg-name"
                placeholder="Your full name"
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
              <label htmlFor="reg-username" className="block text-[14px] text-[#5C706A]">
                Username
              </label>
              <Input
                id="reg-username"
                autoComplete="username"
                placeholder="Enter username"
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
              <label htmlFor="reg-email" className="block text-[14px] text-[#5C706A]">
                Email
              </label>
              <Input
                id="reg-email"
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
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
              <label htmlFor="reg-phone" className="block text-[14px] text-[#5C706A]">
                Phone number
              </label>
              <Input
                id="reg-phone"
                type="tel"
                autoComplete="tel"
                placeholder="0900000001"
                maxLength={15}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1"
              />
              {fieldErrors.phone && (
                <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.phone}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-[14px] text-[#5C706A]">
                Password
              </label>
              <Input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                placeholder="Enter password"
                maxLength={100}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1"
              />
              {fieldErrors.password && (
                <p className="mt-1 text-[13px] text-[#B91C1C]">{fieldErrors.password}</p>
              )}
            </div>

            <div className="space-y-2.5 pt-2">
              <Button type="submit" disabled={submitting} className="w-full h-[46px]">
                {submitting ? 'Creating account...' : 'Create account'}
              </Button>
              <Button asChild variant="outline" className="w-full h-[46px]">
                <Link to="/login">Already registered? Sign in</Link>
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
