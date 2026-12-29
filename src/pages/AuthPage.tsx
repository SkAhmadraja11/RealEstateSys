import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { apiFetch } from '../lib/api';

interface DemoAccountHint {
  role: string;
  fullName: string;
  email: string;
}

export function AuthPage({ mode }: { mode: 'login' | 'register' | 'forgot' }) {
  const { login, register, returnPath, setReturnPath } = useAuth();
  const { navigate } = useRouter();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'CUSTOMER' | 'OWNER' | 'AGENT'>('CUSTOMER');
  const [agencyName, setAgencyName] = useState('');
  const [reraId, setReraId] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccountHint[]>([]);

  useEffect(() => {
    if (mode !== 'login') return;
    apiFetch<{ accounts: DemoAccountHint[] }>('/api/v1/auth/demo-accounts')
      .then((res) => setDemoAccounts(res.accounts))
      .catch(() => {});
  }, [mode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      if (mode === 'forgot') {
        setMessage('If an account matches this email, a password reset link has been queued.');
        return;
      }
      const user =
        mode === 'login'
          ? await login(email, password)
          : await register({
              fullName,
              email,
              phone: phone || undefined,
              password,
              role,
              agencyName: agencyName || undefined,
              reraId: reraId || undefined,
            });
      const dest =
        returnPath ||
        (user.role === 'ADMIN' ? '/admin' : user.role === 'AGENT' || user.role === 'OWNER' ? '/dashboard' : '/account');
      setReturnPath(null);
      navigate(dest);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-140px)] items-center justify-center bg-[#F7F5F1] px-4 py-12 dark:bg-[#0E1116]">
      <div className="w-full max-w-md rounded-[24px] border border-[#E4E0D9] bg-[#FFFEFC] p-8 dark:border-[#242933] dark:bg-[#151921]">
        <p className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">PeacEstate Account</p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-[#0E1116] dark:text-[#F7F5F1]">
          {mode === 'login' ? 'Welcome back' : mode === 'register' ? 'Create account' : 'Reset password'}
        </h1>
        <p className="mt-2 text-sm text-[#6E6A60] dark:text-[#A39D91]">
          {mode === 'login'
            ? 'Sign in to manage visits, saved homes, or listings.'
            : mode === 'register'
            ? 'Join as a buyer, homeowner, or AP-RERA advisor.'
            : 'Enter your registered email address.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'register' && (
            <>
              <label className="block">
                <span className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Account role</span>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'CUSTOMER' | 'OWNER' | 'AGENT')}
                  className="mt-1 h-10 w-full rounded-xl border border-[#E4E0D9] bg-white px-3 text-sm text-[#0E1116] focus:border-[#C4622D] focus:outline-none dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                >
                  <option value="CUSTOMER">Buyer / Tenant</option>
                  <option value="OWNER">Homeowner</option>
                  <option value="AGENT">Real Estate Advisor</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Full name</span>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-[#E4E0D9] bg-white px-3 text-sm text-[#0E1116] focus:border-[#C4622D] focus:outline-none dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Phone number</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98480 00000"
                  className="mt-1 h-10 w-full rounded-xl border border-[#E4E0D9] bg-white px-3 text-sm text-[#0E1116] focus:border-[#C4622D] focus:outline-none dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                />
              </label>

              {role === 'AGENT' && (
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Agency name</span>
                    <input
                      type="text"
                      value={agencyName}
                      onChange={(e) => setAgencyName(e.target.value)}
                      className="mt-1 h-10 w-full rounded-xl border border-[#E4E0D9] bg-white px-3 text-sm text-[#0E1116] dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">RERA ID</span>
                    <input
                      type="text"
                      value={reraId}
                      onChange={(e) => setReraId(e.target.value)}
                      className="mt-1 h-10 w-full rounded-xl border border-[#E4E0D9] bg-white px-3 text-sm text-[#0E1116] dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
                    />
                  </label>
                </div>
              )}
            </>
          )}

          <label className="block">
            <span className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Email address</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@peacestate.in"
              className="mt-1 h-10 w-full rounded-xl border border-[#E4E0D9] bg-white px-3 text-sm text-[#0E1116] focus:border-[#C4622D] focus:outline-none dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
            />
          </label>

          {mode !== 'forgot' && (
            <label className="block">
              <span className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">Password</span>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="mt-1 h-10 w-full rounded-xl border border-[#E4E0D9] bg-white px-3 text-sm text-[#0E1116] focus:border-[#C4622D] focus:outline-none dark:border-[#2A303B] dark:bg-[#0E1116] dark:text-[#F7F5F1]"
              />
            </label>
          )}

          {error && <p className="text-xs font-medium text-[#A63A2B]">{error}</p>}
          {message && <p className="text-xs font-medium text-[#5A6C56] dark:text-[#9AB095]">{message}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="h-11 w-full rounded-full bg-[#C4622D] text-sm font-medium text-[#F7F5F1] transition-colors hover:bg-[#A85022] disabled:opacity-60"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign in'
              : mode === 'register'
              ? 'Create account'
              : 'Send reset link'}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between text-xs text-[#6E6A60] dark:text-[#A39D91]">
          {mode === 'login' ? (
            <>
              <button type="button" onClick={() => navigate('/auth/register')} className="hover:text-[#C4622D]">
                Create an account
              </button>
              <button type="button" onClick={() => navigate('/auth/forgot')} className="hover:text-[#C4622D]">
                Forgot password?
              </button>
            </>
          ) : (
            <button type="button" onClick={() => navigate('/auth/login')} className="hover:text-[#C4622D]">
              Back to sign in
            </button>
          )}
        </div>

        {mode === 'login' && demoAccounts.length > 0 && (
          <div className="mt-6 border-t border-[#E4E0D9] pt-5 dark:border-[#242933]">
            <p className="text-[11px] font-medium text-[#6E6A60] dark:text-[#A39D91]">
              Seeded preview accounts (click to fill email, enter your configured seed password):
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => setEmail(acc.email)}
                  className="rounded-xl border border-[#E4E0D9] px-3 py-2 text-left text-xs transition-colors hover:border-[#C4622D] dark:border-[#2A303B]"
                >
                  <div className="font-medium text-[#0E1116] dark:text-[#F7F5F1]">{acc.role}</div>
                  <div className="truncate text-[11px] text-[#6E6A60] dark:text-[#A39D91]">{acc.fullName}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
