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
      <div className="w-full max-w-md bg-white border border-[#E7E5E4] rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E7E5E4]">
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => {
                setMode('create');
                setError('');
              }}
              className={`text-sm font-semibold pb-1 border-b-2 cursor-pointer ${
                mode === 'create'
                  ? 'border-[#0F766E] text-[#1C1917]'
                  : 'border-transparent text-[#78716C]'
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
                  ? 'border-[#0F766E] text-[#1C1917]'
                  : 'border-transparent text-[#78716C]'
              }`}
            >
              Join with Code
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#78716C] hover:bg-[#F7F5F2] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 rounded-lg bg-[#FFF1F2] border border-[#FECDD3] text-xs font-medium text-[#BE123C]">
              {error}
            </div>
          )}

          {mode === 'create' ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#57534E] mb-1.5">
                  Team / Project Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Launch Squad"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E7E5E4] rounded-lg focus:outline-none focus:border-[#0F766E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#57534E] mb-1.5">
                  Description (optional)
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Shared sprint deadlines & reminders"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E7E5E4] rounded-lg focus:outline-none focus:border-[#0F766E]"
                />
              </div>
            </>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1.5">
                Teammate Invite Code
              </label>
              <input
                type="text"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="PND-XXXXXX"
                className="w-full px-3.5 py-2.5 text-sm font-mono-num uppercase bg-[#FAF8F5] border border-[#E7E5E4] rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#57534E] hover:bg-[#F7F5F2] rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-xs font-semibold bg-[#0F766E] hover:bg-[#115E59] text-white rounded-lg cursor-pointer"
            >
              {loading ? 'Working...' : mode === 'create' ? 'Create Space' : 'Join Space'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
