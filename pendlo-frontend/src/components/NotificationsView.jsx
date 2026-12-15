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
          <h2 className="text-lg font-bold text-[#2B2D26]">Alerts & Gmail</h2>
          <p className="text-xs text-[#6B6D62]">
            Control how Pendlo reminds you about deadlines and teammates.
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={handleTestNotification}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#2B2D26] hover:bg-[#3B3E35] text-[#FAF8F5] rounded-xl cursor-pointer"
        >
          <Send className="w-3.5 h-3.5 text-[#FFF3C4]" /> Send Test Alert
        </button>
      </div>

      {statusMsg && (
        <div className="px-4 py-3 rounded-xl bg-[#FFF3C4] border border-[#F3D98B] text-xs font-semibold text-[#2B2D26]">
          {statusMsg}
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E5E1D8] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#2B2D26]" />
              <span className="text-sm font-bold text-[#2B2D26]">Gmail Notify</span>
            </div>
            <span
              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                channels?.gmailConfigured
                  ? 'bg-[#FFF3C4] text-[#2B2D26]'
                  : 'bg-[#F2EFE8] text-[#6B6D62]'
              }`}
            >
              {channels?.gmailConfigured ? 'Ready' : 'Setup Needed'}
            </span>
          </div>
          <p className="text-xs text-[#5C5E54]">
            Email reminders to {user.email} for due work and team assignments.
          </p>
          <button
            type="button"
            onClick={() => togglePref('emailEnabled')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
              user.notificationPrefs?.emailEnabled
                ? 'bg-[#2B2D26] border-[#2B2D26] text-[#FFF3C4]'
                : 'bg-[#FAF8F5] border-[#E5E1D8] text-[#5C5E54]'
            }`}
          >
            {user.notificationPrefs?.emailEnabled ? 'Gmail Alerts: ON' : 'Gmail Alerts: OFF'}
          </button>
        </div>

        <div className="bg-white border border-[#E5E1D8] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[#2B2D26]" />
              <span className="text-sm font-bold text-[#2B2D26]">Browser Push</span>
            </div>
            <span
              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                channels?.pushConfigured
                  ? 'bg-[#FFF3C4] text-[#2B2D26]'
                  : 'bg-[#F2EFE8] text-[#6B6D62]'
              }`}
            >
              {channels?.pushConfigured ? 'Ready' : 'Keys Needed'}
            </span>
          </div>
          <p className="text-xs text-[#5C5E54]">
            Native device notifications even when Pendlo is closed.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleEnablePush}
              disabled={busy}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#FFF3C4] border border-[#F3D98B] text-[#2B2D26] cursor-pointer"
            >
              Enable Push
            </button>
            <button
              type="button"
              onClick={() => togglePref('pushEnabled')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                user.notificationPrefs?.pushEnabled
                  ? 'bg-[#2B2D26] border-[#2B2D26] text-[#FFF3C4]'
                  : 'bg-[#FAF8F5] border-[#E5E1D8] text-[#5C5E54]'
              }`}
            >
              {user.notificationPrefs?.pushEnabled ? 'Push: ON' : 'Push: OFF'}
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E5E1D8] rounded-2xl overflow-hidden">
        <div className="px-4 py-3 bg-[#F4F1EA] border-b border-[#E5E1D8] flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-[#2B2D26]">
            Recent Alerts
          </span>
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2B2D26] hover:underline cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5" /> Mark all read
          </button>
        </div>

        <div className="divide-y divide-[#F0ECE4]">
          {notifications.length === 0 ? (
            <div className="p-8 text-center">
              <Bell className="w-6 h-6 text-[#A8A29E] mx-auto mb-2" />
              <p className="text-xs text-[#6B6D62]">No alerts yet.</p>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n._id}
                className={`px-4 py-3.5 flex items-start justify-between gap-4 ${
                  n.isRead ? 'bg-white' : 'bg-[#FFF3C4]/35'
                }`}
              >
                <div>
                  <p className="text-sm font-semibold text-[#2B2D26]">{n.title}</p>
                  <p className="text-xs text-[#5C5E54] mt-0.5">{n.message}</p>
                  <div className="flex items-center gap-1.5 mt-1.5">
                    {(n.channelsSent || []).map((ch) => (
                      <span
                        key={ch}
                        className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-[#FAF8F5] border border-[#E5E1D8] text-[#6B6D62]"
                      >
                        {ch}
                      </span>
                    ))}
                  </div>
                </div>
                <span className="text-[11px] text-[#6B6D62] shrink-0">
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
