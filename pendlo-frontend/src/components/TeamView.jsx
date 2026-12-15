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
        setInviteMsg(`Share code ${res.inviteCode} directly with your teammate.`);
      }
      setInviteEmail('');
    } catch (err) {
      setInviteMsg(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#2B2D26]">
            Team Together — {workspace?.name}
          </h2>
          <p className="text-xs text-[#6B6D62]">
            Tasks, countdowns, and comments sync live for everyone in this space.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenWorkspaceModal('create')}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#2B2D26] text-[#FAF8F5] rounded-xl cursor-pointer"
        >
          <UserPlus className="w-3.5 h-3.5 text-[#FFF3C4]" /> New / Join Space
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E5E1D8] rounded-2xl p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#6B6D62]">
            Invite Code
          </p>
          <p className="text-xs text-[#5C5E54] mt-1">
            Teammates can join using &ldquo;Join with Code&rdquo;.
          </p>
          <div className="mt-4 flex items-center gap-2">
            <code className="flex-1 px-3.5 py-2.5 bg-[#FAF8F5] border border-[#E5E1D8] rounded-xl font-mono-num text-sm font-bold tracking-wider text-[#2B2D26]">
              {workspace?.inviteCode}
            </code>
            <button
              type="button"
              onClick={copyCode}
              className="min-h-[42px] px-4 py-2 bg-[#2B2D26] text-[#FAF8F5] text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#FFF3C4]" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        <div className="bg-white border border-[#E5E1D8] rounded-2xl p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#6B6D62]">
            Invite via Gmail
          </p>
          <p className="text-xs text-[#5C5E54] mt-1">
            Send the invite code straight to a teammate&apos;s Gmail.
          </p>
          <form onSubmit={handleEmailInvite} className="mt-4 flex gap-2">
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="teammate@gmail.com"
              className="flex-1 min-h-[42px] px-3.5 py-2 text-sm bg-[#FAF8F5] border border-[#E5E1D8] rounded-xl focus:outline-none focus:border-[#2B2D26]"
            />
            <button
              type="submit"
              disabled={sending}
              className="min-h-[42px] px-4 py-2 bg-[#FFF3C4] border border-[#F3D98B] text-[#2B2D26] text-xs font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              {sending ? 'Sending...' : 'Send'}
            </button>
          </form>
          {inviteMsg && <p className="mt-2 text-xs text-[#2B2D26] font-medium">{inviteMsg}</p>}
        </div>
      </div>

      <div className="bg-white border border-[#E5E1D8] rounded-2xl overflow-hidden">
        <div className="px-4 py-3 bg-[#F4F1EA] border-b border-[#E5E1D8]">
          <span className="text-xs font-bold uppercase tracking-wider text-[#2B2D26]">
            Members ({members.length})
          </span>
        </div>

        <div className="divide-y divide-[#F0ECE4]">
          {members.map((m) => {
            const u = m.userId;
            if (!u) return null;
            const assignedTasks = tasks.filter(
              (t) =>
                t.status !== 'done' &&
                t.assignees?.some((a) => (typeof a === 'string' ? a : a._id) === u._id)
            );
            return (
              <div key={u._id} className="px-4 py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#2B2D26] text-[#FFF3C4] text-xs font-bold flex items-center justify-center">
                    {u.name?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#2B2D26]">{u.name}</p>
                    <p className="text-xs text-[#6B6D62]">{u.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="font-mono-num text-xs font-semibold text-[#5C5E54]">
                    {assignedTasks.length} left
                  </span>
                  <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#FFF3C4] border border-[#F3D98B] text-[#2B2D26]">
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
