import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { InlineAlert } from '@/components/AsyncState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { createStaffAccountApi } from '@/api/manager.api';
import { toApiError } from '@/api/http';

export function CreateStaffPage() {
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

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
      const created = await createStaffAccountApi({
        name: name.trim(),
        username: username.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      });
      navigate('/manager/accounts', {
        replace: true,
        state: {
          accountNotice: `Reception Staff account ${created.username} created.`,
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
    <div className="mx-auto max-w-[600px] space-y-5">
      <div>
        <h1 className="text-[32px] font-bold text-[#142E29]">Create staff account</h1>
        <p className="mt-1 text-[15px] text-[#5C706A]">
          The new account can sign in at reception.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        noValidate
        className="rc-card p-6 sm:p-8 space-y-4"
      >
        {error && <InlineAlert variant="error" message={error} />}

        <div className="flex items-center justify-between text-[15px] pb-1">
          <span className="text-[#5C706A]">Role</span>
          <span className="font-bold text-[#142E29]">Reception Staff</span>
        </div>

        <div>
          <label htmlFor="staff-name" className="block text-[14px] text-[#5C706A]">
            Full name
          </label>
          <Input
            id="staff-name"
            placeholder="Lan Le"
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
          <label htmlFor="staff-username" className="block text-[14px] text-[#5C706A]">
            Username
          </label>
          <Input
            id="staff-username"
            placeholder="staff02"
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
          <label htmlFor="staff-email" className="block text-[14px] text-[#5C706A]">
            Email
          </label>
          <Input
            id="staff-email"
            type="email"
            placeholder="staff02@example.test"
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
          <label htmlFor="staff-phone" className="block text-[14px] text-[#5C706A]">
            Phone number
          </label>
          <Input
            id="staff-phone"
            type="tel"
            placeholder="0900000005"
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
          <label htmlFor="staff-password" className="block text-[14px] text-[#5C706A]">
            Password
          </label>
          <Input
            id="staff-password"
            type="password"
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

        <div className="flex items-center justify-between gap-3 pt-2">
          <Button asChild variant="outline">
            <Link to="/manager/accounts">Cancel</Link>
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Creating...' : 'Create account'}
          </Button>
        </div>
      </form>
    </div>
  );
}

