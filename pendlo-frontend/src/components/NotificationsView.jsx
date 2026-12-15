import { useState } from 'react';
import { Bell, Mail, CheckCheck, Send, Smartphone } from 'lucide-react';
import { apiRequest } from '../api/client';
import { subscribeToWebPush } from '../utils/push';
import { formatShortDateTime } from '../utils/countdown';

export default function NotificationsView({
  user,
  onUserUpdated,
  notifications,
  channels,
  onRefreshNotifications,
}) {
  const [statusMsg, setStatusMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function togglePref(key) {
    try {
      const nextVal = !user.notificationPrefs?.[key];
      const data = await apiRequest('/api/auth/preferences', {
        method: 'PATCH',
        body: JSON.stringify({ [key]: nextVal }),
      });
      onUserUpdated(data.user);
    } catch (err) {
      setStatusMsg(err.message);
    }
  }

  async function handleEnablePush() {
    setBusy(true);
    setStatusMsg('');
    try {
      await subscribeToWebPush(channels?.vapidPublicKey);
      setStatusMsg('Browser Web Push notifications enabled!');
    } catch (err) {
      setStatusMsg(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleTestNotification() {
    setBusy(true);
    setStatusMsg('');
    try {
      await apiRequest('/api/notifications/test', { method: 'POST' });
      await onRefreshNotifications();
      setStatusMsg('Test alert sent! Check your bell, browser push, and Gmail.');
    } catch (err) {
      setStatusMsg(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function markAllRead() {
    await apiRequest('/api/notifications/read-all', { method: 'PATCH' });
    await onRefreshNotifications();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink">Alerts & Gmail</h2>
          <p className="text-xs text-subtle">
            Control how Pendlo reminds you about deadlines and teammates.
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={handleTestNotification}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold btn-primary rounded-xl cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" /> Send Test Alert
        </button>
      </div>

      {statusMsg && (
        <div className="px-4 py-3 rounded-xl badge-butter border text-xs font-semibold">
          {statusMsg}
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="surface-card border rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-ink" />
              <span className="text-sm font-bold text-ink">Gmail Notify</span>
            </div>
            <span
              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                channels?.gmailConfigured
                  ? 'badge-butter border'
                  : 'surface-nav text-subtle'
              }`}
            >
              {channels?.gmailConfigured ? 'Ready' : 'Setup Needed'}
            </span>
          </div>
          <p className="text-xs text-muted">
            Email reminders to {user.email} for due work and team assignments.
          </p>
          <button
            type="button"
            onClick={() => togglePref('emailEnabled')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
              user.notificationPrefs?.emailEnabled
                ? 'btn-primary border-transparent'
                : 'surface-input text-muted'
            }`}
          >
            {user.notificationPrefs?.emailEnabled ? 'Gmail Alerts: ON' : 'Gmail Alerts: OFF'}
          </button>
        </div>

        <div className="surface-card border rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-ink" />
              <span className="text-sm font-bold text-ink">Browser Push</span>
            </div>
            <span
              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                channels?.pushConfigured
                  ? 'badge-butter border'
                  : 'surface-nav text-subtle'
              }`}
            >
              {channels?.pushConfigured ? 'Ready' : 'Keys Needed'}
            </span>
          </div>
          <p className="text-xs text-muted">
            Native device notifications even when Pendlo is closed.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleEnablePush}
              disabled={busy}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold badge-butter border cursor-pointer"
            >
              Enable Push
            </button>
            <button
              type="button"
              onClick={() => togglePref('pushEnabled')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                user.notificationPrefs?.pushEnabled
                  ? 'btn-primary border-transparent'
                  : 'surface-input text-muted'
              }`}
            >
              {user.notificationPrefs?.pushEnabled ? 'Push: ON' : 'Push: OFF'}
            </button>
          </div>
        </div>
      </div>

      <div className="surface-card border rounded-2xl overflow-hidden">
        <div className="px-4 py-3 surface-nav border-b flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-ink">
            Recent Alerts
          </span>
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1 text-xs font-semibold text-ink hover:underline cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5" /> Mark all read
          </button>
        </div>

        <div className="divide-y divide-subtle">
          {notifications.length === 0 ? (
            <div className="p-8 text-center">
              <Bell className="w-6 h-6 text-subtle mx-auto mb-2" />
              <p className="text-xs text-subtle">No alerts yet.</p>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n._id}
                className={`px-4 py-3.5 flex items-start justify-between gap-4 ${
                  n.isRead ? '' : 'bg-[#FFF3C4]/25 dark:bg-[#FFF3C4]/10'
                }`}
              >
                <div>
                  <p className="text-sm font-semibold text-ink">{n.title}</p>
                  <p className="text-xs text-muted mt-0.5">{n.message}</p>
                  <div className="flex items-center gap-1.5 mt-1.5">
                    {(n.channelsSent || []).map((ch) => (
                      <span
                        key={ch}
                        className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded surface-input border text-subtle"
                      >
                        {ch}
                      </span>
                    ))}
                  </div>
                </div>
                <span className="text-[11px] text-subtle shrink-0">
                  {formatShortDateTime(n.createdAt)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
