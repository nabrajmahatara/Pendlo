import { useState } from 'react';
import { X } from 'lucide-react';
import { apiRequest } from '../api/client';

export default function WorkspaceModal({ initialMode = 'create', onClose, onWorkspaceAdded }) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data =
        mode === 'create'
          ? await apiRequest('/api/workspaces', {
              method: 'POST',
              body: JSON.stringify({ name, description }),
            })
          : await apiRequest('/api/workspaces/join', {
              method: 'POST',
              body: JSON.stringify({ inviteCode }),
            });
      onWorkspaceAdded(data.workspace);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-md bg-white border border-[#E5E1D8] rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E1D8] bg-[#FAF8F5]">
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => {
                setMode('create');
                setError('');
              }}
              className={`text-sm font-semibold pb-1 border-b-2 cursor-pointer ${
                mode === 'create'
                  ? 'border-[#2B2D26] text-[#2B2D26]'
                  : 'border-transparent text-[#6B6D62]'
              }`}
            >
              Create Team
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('join');
                setError('');
              }}
              className={`text-sm font-semibold pb-1 border-b-2 cursor-pointer ${
                mode === 'join'
                  ? 'border-[#2B2D26] text-[#2B2D26]'
                  : 'border-transparent text-[#6B6D62]'
              }`}
            >
              Join with Code
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#6B6D62] hover:bg-[#F2EFE8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]">
              {error}
            </div>
          )}

          {mode === 'create' ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#5C5E54] mb-1.5">
                  Team / Project Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Launch Squad"
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E5E1D8] rounded-xl focus:outline-none focus:border-[#2B2D26]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C5E54] mb-1.5">
                  Description (optional)
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Shared sprint deadlines & reminders"
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E5E1D8] rounded-xl focus:outline-none focus:border-[#2B2D26]"
                />
              </div>
            </>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-[#5C5E54] mb-1.5">
                Teammate Invite Code
              </label>
              <input
                type="text"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="PND-XXXXXX"
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm font-mono-num uppercase bg-[#FAF8F5] border border-[#E5E1D8] rounded-xl focus:outline-none focus:border-[#2B2D26]"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 text-xs font-semibold text-[#5C5E54] hover:bg-[#FAF8F5] rounded-xl cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="min-h-[42px] px-5 py-2 text-xs font-semibold bg-[#2B2D26] hover:bg-[#3B3E35] text-[#FAF8F5] rounded-xl cursor-pointer"
            >
              {loading ? 'Working...' : mode === 'create' ? 'Create Space' : 'Join Space'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
