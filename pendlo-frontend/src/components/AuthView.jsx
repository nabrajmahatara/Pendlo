import { useState } from 'react';
import { ArrowRight, Bell, CalendarClock, Users } from 'lucide-react';
import Logo from './Logo';
import { apiRequest, setToken } from '../api/client';

export default function AuthView({ onAuthSuccess }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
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
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#F7F5F2]">
      {/* Left editorial panel */}
      <div className="lg:col-span-6 flex flex-col justify-between p-8 sm:p-12 lg:p-16 border-b lg:border-b-0 lg:border-r border-[#E7E5E4] bg-[#FAF8F5]">
        <div>
          <Logo size={32} />
          <div className="mt-12 max-w-md">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">
              Work left · Days remaining · Together
            </p>
            <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#1C1917] leading-[1.15]">
              See what work is left, down to the day.
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-[#57534E]">
              Pendlo keeps your deadlines visible, reminds you in-app, via browser push, and in
              Gmail, and syncs live with your teammates.
            </p>
          </div>
        </div>

        <div className="mt-10 grid sm:grid-cols-3 gap-4 pt-8 border-t border-[#E7E5E4]">
          <div className="space-y-1.5">
            <CalendarClock className="w-4 h-4 text-[#0F766E]" />
            <p className="text-sm font-semibold text-[#1C1917]">Day Countdowns</p>
            <p className="text-xs text-[#78716C]">Exact days & hours left for every task.</p>
          </div>
          <div className="space-y-1.5">
            <Bell className="w-4 h-4 text-[#0F766E]" />
            <p className="text-sm font-semibold text-[#1C1917]">Push & Gmail</p>
            <p className="text-xs text-[#78716C]">Scheduled reminders before work slips.</p>
          </div>
          <div className="space-y-1.5">
            <Users className="w-4 h-4 text-[#0F766E]" />
            <p className="text-sm font-semibold text-[#1C1917]">Team Together</p>
            <p className="text-xs text-[#78716C]">Shared spaces with real-time updates.</p>
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white border border-[#E7E5E4] rounded-2xl p-7 sm:p-9 shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold tracking-tight text-[#1C1917]">
              {mode === 'login' ? 'Sign in to Pendlo' : 'Create your account'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError('');
              }}
              className="text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
            >
              {mode === 'login' ? 'Need an account?' : 'Have an account?'}
            </button>
          </div>

          {error && (
            <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-[#FFF1F2] border border-[#FECDD3] text-xs font-medium text-[#BE123C]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-[#57534E] mb-1.5">
                  Full name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nabraj Mahatara"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E7E5E4] rounded-lg focus:outline-none focus:border-[#0F766E] focus:bg-white transition"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1.5">
                Email address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E7E5E4] rounded-lg focus:outline-none focus:border-[#0F766E] focus:bg-white transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E7E5E4] rounded-lg focus:outline-none focus:border-[#0F766E] focus:bg-white transition"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white text-sm font-semibold py-2.5 px-4 rounded-lg transition cursor-pointer"
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign in'
                : 'Create workspace'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
