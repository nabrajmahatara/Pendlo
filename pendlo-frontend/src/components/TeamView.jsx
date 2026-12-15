import { useState } from 'react';
import { Copy, Check, Mail, UserPlus } from 'lucide-react';
import { apiRequest } from '../api/client';

export default function TeamView({ workspace, tasks, onOpenWorkspaceModal }) {
  const [copied, setCopied] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteMsg, setInviteMsg] = useState('');
  const [sending, setSending] = useState(false);

  const members = workspace?.members || [];

  function copyCode() {
    if (!workspace?.inviteCode) return;
    navigator.clipboard.writeText(workspace.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleEmailInvite(e) {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setSending(true);
    setInviteMsg('');
    try {
      const res = await apiRequest(`/api/workspaces/${workspace._id}/invite-email`, {
        method: 'POST',
        body: JSON.stringify({ email: inviteEmail.trim() }),
      });
      if (res.sent) {
        setInviteMsg(`Gmail invite sent to ${inviteEmail.trim()}!`);
      } else {
        setInviteMsg(
          `Gmail SMTP is not configured yet — share code ${res.inviteCode} directly with your teammate.`
        );
      }
      setInviteEmail('');
    } catch (err) {
      setInviteMsg(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#1C1917]">
            Teammates Together — {workspace?.name}
          </h2>
          <p className="text-xs text-[#78716C]">
            Collaborate in real time. Tasks, countdowns, and comments sync live for everyone here.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenWorkspaceModal('create')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-[#E7E5E4] hover:border-[#D6D3D1] rounded-lg cursor-pointer"
        >
          <UserPlus className="w-3.5 h-3.5 text-[#0F766E]" /> New / Join Space
        </button>
      </div>

      {/* Invite card */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E7E5E4] rounded-2xl p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
            Workspace Invite Code
          </p>
          <p className="text-xs text-[#57534E] mt-1">
            Share this code with teammates so they can join via &ldquo;Join with Code&rdquo;.
          </p>
          <div className="mt-4 flex items-center gap-2">
            <code className="flex-1 px-3.5 py-2.5 bg-[#FAF8F5] border border-[#E7E5E4] rounded-lg font-mono-num text-sm font-bold tracking-wider text-[#1C1917]">
              {workspace?.inviteCode}
            </code>
            <button
              type="button"
              onClick={copyCode}
              className="px-3.5 py-2.5 bg-[#1C1917] text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        <div className="bg-white border border-[#E7E5E4] rounded-2xl p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
            Invite via Gmail
          </p>
          <p className="text-xs text-[#57534E] mt-1">
            Send an email invitation with your workspace code directly to a teammate&apos;s inbox.
          </p>
          <form onSubmit={handleEmailInvite} className="mt-4 flex gap-2">
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="teammate@gmail.com"
              className="flex-1 px-3.5 py-2 text-sm bg-[#FAF8F5] border border-[#E7E5E4] rounded-lg focus:outline-none focus:border-[#0F766E]"
            />
            <button
              type="submit"
              disabled={sending}
              className="px-4 py-2 bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              {sending ? 'Sending...' : 'Send'}
            </button>
          </form>
          {inviteMsg && <p className="mt-2 text-xs text-[#0F766E] font-medium">{inviteMsg}</p>}
        </div>
      </div>

      {/* Member workload list */}
      <div className="bg-white border border-[#E7E5E4] rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 bg-[#FAF8F5] border-b border-[#E7E5E4] flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
            Members ({members.length})
          </span>
        </div>

        <div className="divide-y divide-[#F0ECE6]">
          {members.map((m) => {
            const u = m.userId;
            if (!u) return null;
            const assignedTasks = tasks.filter(
              (t) =>
                t.status !== 'done' &&
                t.assignees?.some((a) => (typeof a === 'string' ? a : a._id) === u._id)
            );
            return (
              <div key={u._id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div
                    className="w-9 h-9 rounded-full text-xs font-bold text-white flex items-center justify-center"
                    style={{ backgroundColor: u.avatarColor || '#0F766E' }}
                  >
                    {u.name?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#1C1917]">{u.name}</p>
                    <p className="text-xs text-[#78716C]">{u.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-mono-num text-xs font-semibold text-[#57534E]">
                    {assignedTasks.length} left
                  </span>
                  <span className="text-[11px] font-semibold uppercase px-2.5 py-0.5 rounded-full bg-[#F7F5F2] border border-[#E7E5E4] text-[#57534E]">
                    {m.role}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
