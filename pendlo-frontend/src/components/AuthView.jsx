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
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#FAF8F5] text-[#2B2D26]">
      {/* Left editorial panel */}
      <div className="lg:col-span-6 flex flex-col justify-between p-8 sm:p-12 lg:p-16 border-b lg:border-b-0 lg:border-r border-[#E5E1D8] bg-[#F4F1EA]">
        <div>
          <Logo size={32} />
          <div className="mt-10 max-w-md">
            <span className="inline-block px-3 py-1 rounded-full bg-[#FFF3C4] border border-[#F3D98B] text-[11px] font-bold uppercase tracking-wider text-[#2B2D26]">
              Work left · Days · Together
            </span>
            <h1 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-[#2B2D26] leading-[1.15]">
              Know what&apos;s left, and finish it together.
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-[#5C5E54]">
              A calm, fast to-do workspace that counts down every deadline, notifies you in-app,
              via browser push, and in Gmail, and syncs live with your team.
            </p>
          </div>
        </div>

        <div className="mt-10 grid sm:grid-cols-3 gap-4 pt-8 border-t border-[#E5E1D8]">
          <div className="space-y-1.5">
            <CalendarClock className="w-4 h-4 text-[#2B2D26]" />
            <p className="text-sm font-semibold">Day Countdowns</p>
            <p className="text-xs text-[#6B6D62]">Exact days & hours left at a glance.</p>
          </div>
          <div className="space-y-1.5">
            <Bell className="w-4 h-4 text-[#2B2D26]" />
            <p className="text-sm font-semibold">Push & Gmail</p>
            <p className="text-xs text-[#6B6D62]">Timely reminders before work slips.</p>
          </div>
          <div className="space-y-1.5">
            <Users className="w-4 h-4 text-[#2B2D26]" />
            <p className="text-sm font-semibold">Team Together</p>
            <p className="text-xs text-[#6B6D62]">Shared lists with instant live sync.</p>
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white border border-[#E5E1D8] rounded-2xl p-7 sm:p-9 shadow-[0_2px_16px_rgba(43,45,38,0.05)]">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold tracking-tight text-[#2B2D26]">
              {mode === 'login' ? 'Sign in to Pendlo' : 'Create your account'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError('');
              }}
              className="text-xs font-semibold text-[#2B2D26] underline decoration-[#F3D98B] decoration-2 underline-offset-4 cursor-pointer"
            >
              {mode === 'login' ? 'New here? Sign up' : 'Already have an account?'}
            </button>
          </div>

          {error && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-[#5C5E54] mb-1.5">
                  Full name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nabraj Mahatara"
                  className="w-full px-3.5 py-3 text-sm bg-[#FAF8F5] border border-[#E5E1D8] rounded-xl focus:outline-none focus:border-[#2B2D26] focus:bg-white transition"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#5C5E54] mb-1.5">
                Email address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
                className="w-full px-3.5 py-3 text-sm bg-[#FAF8F5] border border-[#E5E1D8] rounded-xl focus:outline-none focus:border-[#2B2D26] focus:bg-white transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5C5E54] mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full px-3.5 py-3 text-sm bg-[#FAF8F5] border border-[#E5E1D8] rounded-xl focus:outline-none focus:border-[#2B2D26] focus:bg-white transition"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 min-h-[46px] inline-flex items-center justify-center gap-2 bg-[#2B2D26] hover:bg-[#3B3E35] disabled:opacity-60 text-[#FAF8F5] text-sm font-semibold py-3 px-4 rounded-xl transition cursor-pointer"
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign in'
                : 'Create workspace'}
              <ArrowRight className="w-4 h-4 text-[#FFF3C4]" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
