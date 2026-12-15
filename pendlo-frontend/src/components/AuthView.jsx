import { useState } from 'react';
import { ArrowLeft, ArrowRight, Bell, CalendarClock, Users } from 'lucide-react';
import Logo from './Logo';
import { apiRequest, setToken } from '../api/client';

export default function AuthView({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // login | register | forgot | reset
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setLoading(true);
    try {
      if (mode === 'forgot') {
        const data = await apiRequest('/api/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email }),
        });
        setInfoMsg(data.message);
        setMode('reset');
        return;
      }

      if (mode === 'reset') {
        const data = await apiRequest('/api/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({ email, code, newPassword: password }),
        });
        setToken(data.token);
        onAuthSuccess(data.user);
        return;
      }

      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload = mode === 'login' ? { email, password } : { name, email, password };
      const data = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setToken(data.token);
      onAuthSuccess(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-12 surface-canvas">
      {/* Left editorial panel */}
      <div className="lg:col-span-6 flex flex-col justify-between p-8 sm:p-12 lg:p-16 border-b lg:border-b-0 lg:border-r border-line surface-nav">
        <div>
          <Logo size={32} />
          <div className="mt-10 max-w-md">
            <span className="inline-block px-3 py-1 rounded-full badge-butter border text-[11px] font-bold uppercase tracking-wider">
              Work left · Days · Together
            </span>
            <h1 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-ink leading-[1.15]">
              Know what&apos;s left, and finish it together.
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">
              A calm, fast to-do workspace that counts down every deadline, notifies you in-app,
              via browser push, and in Gmail, and syncs live with your team.
            </p>
          </div>
        </div>

        <div className="mt-10 grid sm:grid-cols-3 gap-4 pt-8 border-t border-line">
          <div className="space-y-1.5">
            <CalendarClock className="w-4 h-4 text-ink" />
            <p className="text-sm font-semibold text-ink">Day Countdowns</p>
            <p className="text-xs text-subtle">Exact days & hours left at a glance.</p>
          </div>
          <div className="space-y-1.5">
            <Bell className="w-4 h-4 text-ink" />
            <p className="text-sm font-semibold text-ink">Push & Gmail</p>
            <p className="text-xs text-subtle">Timely reminders before work slips.</p>
          </div>
          <div className="space-y-1.5">
            <Users className="w-4 h-4 text-ink" />
            <p className="text-sm font-semibold text-ink">Team Together</p>
            <p className="text-xs text-subtle">Shared lists with instant live sync.</p>
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md surface-card border rounded-2xl p-7 sm:p-9 shadow-[0_2px_16px_rgba(43,45,38,0.05)]">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold tracking-tight text-ink">
              {mode === 'login' && 'Sign in to Pendlo'}
              {mode === 'register' && 'Create your account'}
              {mode === 'forgot' && 'Reset password'}
              {mode === 'reset' && 'Enter reset code'}
            </h2>

            {mode === 'login' || mode === 'register' ? (
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  setError('');
                  setInfoMsg('');
                }}
                className="text-xs font-semibold text-ink underline decoration-[#F3D98B] decoration-2 underline-offset-4 cursor-pointer"
              >
                {mode === 'login' ? 'New here? Sign up' : 'Already have an account?'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setInfoMsg('');
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-ink cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to login
              </button>
            )}
          </div>

          {error && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] dark:bg-[#3B1818] border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]">
              {error}
            </div>
          )}

          {infoMsg && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl badge-butter border text-xs font-semibold">
              {infoMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-muted mb-1.5">
                  Full name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nabraj Mahatara"
                  className="w-full min-h-[44px] px-3.5 py-3 text-sm surface-input border rounded-xl focus:outline-none transition"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-muted mb-1.5">
                Email address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
                className="w-full min-h-[44px] px-3.5 py-3 text-sm surface-input border rounded-xl focus:outline-none transition"
              />
            </div>

            {mode === 'reset' && (
              <div>
                <label className="block text-xs font-semibold text-muted mb-1.5">
                  6-digit Gmail code
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="w-full min-h-[44px] px-3.5 py-3 text-sm font-mono-num tracking-widest surface-input border rounded-xl focus:outline-none transition"
                />
              </div>
            )}

            {mode !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-muted">
                    {mode === 'reset' ? 'New password' : 'Password'}
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setError('');
                        setInfoMsg('');
                      }}
                      className="text-xs font-semibold text-subtle hover:text-ink cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full min-h-[44px] px-3.5 py-3 text-sm surface-input border rounded-xl focus:outline-none transition"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 min-h-[46px] inline-flex items-center justify-center gap-2 btn-primary disabled:opacity-60 text-sm font-semibold py-3 px-4 rounded-xl transition cursor-pointer"
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign in'
                : mode === 'register'
                ? 'Create workspace'
                : mode === 'forgot'
                ? 'Send 6-digit code'
                : 'Reset & sign in'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
