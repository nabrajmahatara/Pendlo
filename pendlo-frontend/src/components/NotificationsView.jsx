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
      setStatusMsg('Test notification dispatched! Check your bell, browser push, and Gmail.');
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#1C1917]">Notifications & Gmail Alerts</h2>
          <p className="text-xs text-[#78716C]">
            Configure how Pendlo reminds you about upcoming work, overdue tasks, and teammates.
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={handleTestNotification}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#0F766E] hover:bg-[#115E59] text-white rounded-lg cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" /> Send Test Alert
        </button>
      </div>

      {statusMsg && (
        <div className="px-4 py-3 rounded-xl bg-[#F0FDFA] border border-[#99F6E4] text-xs font-medium text-[#0F766E]">
          {statusMsg}
        </div>
      )}

      {/* Channel controls */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E7E5E4] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[#0F766E]" />
              <span className="text-sm font-bold text-[#1C1917]">Gmail Message Notify</span>
            </div>
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                channels?.gmailConfigured
                  ? 'bg-[#ECFDF5] text-[#047857]'
                  : 'bg-[#FFFBEB] text-[#B45309]'
              }`}
            >
              {channels?.gmailConfigured ? 'SMTP Ready' : 'Env Setup Needed'}
            </span>
          </div>
          <p className="text-xs text-[#57534E]">
            Receive clean HTML email reminders in Gmail ({user.email}) when tasks are due or
            teammates assign you work.
          </p>
          <button
            type="button"
            onClick={() => togglePref('emailEnabled')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              user.notificationPrefs?.emailEnabled
                ? 'bg-[#F0FDFA] border-[#0F766E] text-[#0F766E]'
                : 'bg-[#FAF8F5] border-[#E7E5E4] text-[#57534E]'
            }`}
          >
            {user.notificationPrefs?.emailEnabled ? 'Gmail Alerts: ON' : 'Gmail Alerts: OFF'}
          </button>
        </div>

        <div className="bg-white border border-[#E7E5E4] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Smartphone className="w-4 h-4 text-[#0F766E]" />
              <span className="text-sm font-bold text-[#1C1917]">Browser Push Notifications</span>
            </div>
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                channels?.pushConfigured
                  ? 'bg-[#ECFDF5] text-[#047857]'
                  : 'bg-[#FFFBEB] text-[#B45309]'
              }`}
            >
              {channels?.pushConfigured ? 'VAPID Ready' : 'Keys Needed'}
            </span>
          </div>
          <p className="text-xs text-[#57534E]">
            Get native desktop/browser alerts via Service Worker even when Pendlo isn&apos;t open.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleEnablePush}
              disabled={busy}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#1C1917] text-white cursor-pointer"
            >
              Enable Browser Push
            </button>
            <button
              type="button"
              onClick={() => togglePref('pushEnabled')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                user.notificationPrefs?.pushEnabled
                  ? 'bg-[#F0FDFA] border-[#0F766E] text-[#0F766E]'
                  : 'bg-[#FAF8F5] border-[#E7E5E4] text-[#57534E]'
              }`}
            >
              {user.notificationPrefs?.pushEnabled ? 'Push: ON' : 'Push: OFF'}
            </button>
          </div>
        </div>
      </div>

      {/* Notification History */}
      <div className="bg-white border border-[#E7E5E4] rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 bg-[#FAF8F5] border-b border-[#E7E5E4] flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
            Recent Alerts
          </span>
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5" /> Mark all read
          </button>
        </div>

        <div className="divide-y divide-[#F0ECE6]">
          {notifications.length === 0 ? (
            <div className="p-8 text-center">
              <Bell className="w-6 h-6 text-[#A8A29E] mx-auto mb-2" />
              <p className="text-xs text-[#78716C]">No notifications yet.</p>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n._id}
                className={`px-5 py-3.5 flex items-start justify-between gap-4 ${
                  n.isRead ? 'bg-white' : 'bg-[#F0FDFA]/50'
                }`}
              >
                <div>
                  <p className="text-sm font-semibold text-[#1C1917]">{n.title}</p>
                  <p className="text-xs text-[#57534E] mt-0.5">{n.message}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    {(n.channelsSent || []).map((ch) => (
                      <span
                        key={ch}
                        className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-[#F7F5F2] border border-[#E7E5E4] text-[#78716C]"
                      >
                        {ch}
                      </span>
                    ))}
                  </div>
                </div>
                <span className="text-[11px] text-[#78716C] shrink-0">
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
