import { useState } from 'react';
import { Bell, LogOut, Mail, User, X } from 'lucide-react';
import { apiRequest } from '../api/client';

export default function AccountModal({ user, onUserUpdated, onLogout, onClose }) {
  const [name, setName] = useState(user?.name || '');
  const [emailEnabled, setEmailEnabled] = useState(
    Boolean(user?.notificationPrefs?.emailEnabled)
  );
  const [pushEnabled, setPushEnabled] = useState(
    Boolean(user?.notificationPrefs?.pushEnabled)
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  async function handleSave(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError('');
    setSavedMsg('');
    try {
      const data = await apiRequest('/api/auth/preferences', {
        method: 'PATCH',
        body: JSON.stringify({
          name: name.trim(),
          emailEnabled,
          pushEnabled,
        }),
      });
      onUserUpdated(data.user);
      setSavedMsg('Account updated');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-md surface-popup border rounded-2xl shadow-2xl overflow-hidden animate-pop-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-line">
          <h3 className="text-base font-bold text-ink">Account Details</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-subtle hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5">
          {/* Profile Summary */}
          <div className="flex items-center gap-3.5 p-3.5 rounded-xl surface-card border">
            <div className="w-11 h-11 rounded-full btn-primary text-sm font-bold flex items-center justify-center shrink-0">
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-ink truncate">{user?.name}</p>
              <p className="text-xs text-subtle truncate">{user?.email}</p>
            </div>
          </div>

          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] dark:bg-[#3B1818] border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]">
              {error}
            </div>
          )}

          {savedMsg && (
            <div className="px-3.5 py-2.5 rounded-xl badge-butter border text-xs font-semibold">
              {savedMsg}
            </div>
          )}

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-muted mb-1.5">
              <User className="w-3.5 h-3.5" /> Display Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 text-sm surface-input border rounded-xl focus:outline-none"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-muted mb-1.5">
              <Mail className="w-3.5 h-3.5" /> Email Address
            </label>
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full min-h-[44px] px-3.5 py-2.5 text-sm surface-input border rounded-xl opacity-70 cursor-not-allowed"
            />
          </div>

          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-muted">
              <Bell className="w-3.5 h-3.5" /> Notification Channels
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setEmailEnabled((v) => !v)}
                className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                  emailEnabled ? 'badge-butter' : 'surface-input text-muted'
                }`}
              >
                Gmail: {emailEnabled ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => setPushEnabled((v) => !v)}
                className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                  pushEnabled ? 'badge-butter' : 'surface-input text-muted'
                }`}
              >
                Push: {pushEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-line">
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign out
            </button>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] px-5 py-2 text-xs font-semibold btn-primary rounded-xl cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
