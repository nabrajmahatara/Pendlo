import { useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Calendar,
  Bell,
  Users,
  MessageSquare,
  Check,
  Send,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { toDateTimeLocalValue, formatShortDateTime } from '../utils/countdown';

export default function TaskModal({
  task,
  workspace,
  currentUser,
  onClose,
  onSaved,
  onDeleted,
}) {
  const isEditing = Boolean(task?._id);

  const [title, setTitle] = useState(task?.title || '');
  const [description, setDescription] = useState(task?.description || '');
  const [status, setStatus] = useState(task?.status || 'todo');
  const [priority, setPriority] = useState(task?.priority || 'medium');
  const [category, setCategory] = useState(task?.category || 'General');
  const [dueDate, setDueDate] = useState(toDateTimeLocalValue(task?.dueDate));
  const [reminderAt, setReminderAt] = useState(toDateTimeLocalValue(task?.reminderAt));
  const [subtasks, setSubtasks] = useState(task?.subtasks || []);
  const [newSubtask, setNewSubtask] = useState('');
  const [assignees, setAssignees] = useState(
    task?.assignees?.map((a) => (typeof a === 'string' ? a : a._id)) || [currentUser._id]
  );
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState(task?.comments || []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const members = workspace?.members || [];

  function toggleAssignee(userId) {
    setAssignees((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  }

  function addSubtask() {
    if (!newSubtask.trim()) return;
    setSubtasks((prev) => [...prev, { title: newSubtask.trim(), completed: false }]);
    setNewSubtask('');
  }

  function toggleSubtask(idx) {
    setSubtasks((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, completed: !s.completed } : s))
    );
  }

  function removeSubtask(idx) {
    setSubtasks((prev) => prev.filter((_, i) => i !== idx));
  }

  function setQuickReminder(hoursBefore) {
    if (!dueDate) return;
    const due = new Date(dueDate);
    const rem = new Date(due.getTime() - hoursBefore * 3600000);
    setReminderAt(toDateTimeLocalValue(rem));
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError('');
    try {
      const payload = {
        workspaceId: workspace._id,
        title: title.trim(),
        description: description.trim(),
        status,
        priority,
        category: category.trim() || 'General',
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
        reminderAt: reminderAt ? new Date(reminderAt).toISOString() : null,
        subtasks,
        assignees,
      };

      const data = isEditing
        ? await apiRequest(`/api/tasks/${task._id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await apiRequest('/api/tasks', {
            method: 'POST',
            body: JSON.stringify(payload),
          });

      onSaved(data.task);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!isEditing) return;
    setSaving(true);
    try {
      await apiRequest(`/api/tasks/${task._id}`, { method: 'DELETE' });
      onDeleted(task._id);
      onClose();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!isEditing || !commentText.trim()) return;
    try {
      const data = await apiRequest(`/api/tasks/${task._id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ text: commentText.trim() }),
      });
      setComments(data.task.comments || []);
      setCommentText('');
      onSaved(data.task);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white border border-[#E7E5E4] rounded-2xl shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white border-b border-[#E7E5E4]">
          <h3 className="text-base font-bold text-[#1C1917]">
            {isEditing ? 'Task Details' : 'New Work Item'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#78716C] hover:bg-[#F7F5F2] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5">
          {error && (
            <div className="px-3.5 py-2.5 rounded-lg bg-[#FFF1F2] border border-[#FECDD3] text-xs font-medium text-[#BE123C]">
              {error}
            </div>
          )}

          {/* What */}
          <div>
            <label className="block text-xs font-semibold text-[#57534E] mb-1.5">
              What is the work?
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Ship sprint release notes"
              className="w-full px-3.5 py-2.5 text-sm font-medium bg-[#FAF8F5] border border-[#E7E5E4] rounded-lg focus:outline-none focus:border-[#0F766E] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#57534E] mb-1.5">
              Notes / Details
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add context, links, or acceptance criteria..."
              className="w-full px-3.5 py-2 text-sm bg-[#FAF8F5] border border-[#E7E5E4] rounded-lg focus:outline-none focus:border-[#0F766E] focus:bg-white"
            />
          </div>

          {/* Status, Priority, Category */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1.5">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E7E5E4] rounded-lg focus:outline-none focus:border-[#0F766E]"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1.5">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E7E5E4] rounded-lg focus:outline-none focus:border-[#0F766E]"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1.5">
                Category
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="General"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E7E5E4] rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>
          </div>

          {/* When + Reminder */}
          <div className="grid sm:grid-cols-2 gap-4 p-4 rounded-xl bg-[#FAF8F5] border border-[#E7E5E4]">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[#57534E] mb-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#0F766E]" />
                When is it due?
              </label>
              <input
                type="datetime-local"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E7E5E4] rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[#57534E] mb-1.5">
                <Bell className="w-3.5 h-3.5 text-[#0F766E]" />
                Remind me (Push + Gmail)
              </label>
              <input
                type="datetime-local"
                value={reminderAt}
                onChange={(e) => setReminderAt(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E7E5E4] rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
              {dueDate && (
                <div className="flex gap-2 mt-1.5">
                  <button
                    type="button"
                    onClick={() => setQuickReminder(1)}
                    className="text-[11px] font-medium text-[#0F766E] hover:underline cursor-pointer"
                  >
                    1h before
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickReminder(24)}
                    className="text-[11px] font-medium text-[#0F766E] hover:underline cursor-pointer"
                  >
                    1 day before
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Subtasks */}
          <div>
            <label className="block text-xs font-semibold text-[#57534E] mb-2">
              Subtasks ({subtasks.filter((s) => s.completed).length}/{subtasks.length})
            </label>
            <div className="space-y-1.5 mb-2">
              {subtasks.map((s, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-[#FAF8F5] border border-[#E7E5E4]"
                >
                  <button
                    type="button"
                    onClick={() => toggleSubtask(idx)}
                    className="flex items-center gap-2.5 text-left flex-1 cursor-pointer"
                  >
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center border ${
                        s.completed
                          ? 'bg-[#0F766E] border-[#0F766E] text-white'
                          : 'border-[#D6D3D1] bg-white'
                      }`}
                    >
                      {s.completed && <Check className="w-3 h-3" />}
                    </span>
                    <span
                      className={`text-sm ${
                        s.completed ? 'line-through text-[#78716C]' : 'text-[#1C1917]'
                      }`}
                    >
                      {s.title}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSubtask(idx)}
                    className="text-[#78716C] hover:text-[#BE123C] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSubtask();
                  }
                }}
                placeholder="Add a step..."
                className="flex-1 px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E7E5E4] rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
              <button
                type="button"
                onClick={addSubtask}
                className="px-3 py-2 text-xs font-semibold bg-[#F7F5F2] hover:bg-[#E7E5E4] border border-[#E7E5E4] rounded-lg inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>

          {/* Teammates */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-[#57534E] mb-2">
              <Users className="w-3.5 h-3.5 text-[#0F766E]" />
              Assign Teammates
            </label>
            <div className="flex flex-wrap gap-2">
              {members.map((m) => {
                const u = m.userId;
                if (!u) return null;
                const active = assignees.includes(u._id);
                return (
                  <button
                    key={u._id}
                    type="button"
                    onClick={() => toggleAssignee(u._id)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                      active
                        ? 'bg-[#F0FDFA] border-[#0F766E] text-[#0F766E]'
                        : 'bg-[#FAF8F5] border-[#E7E5E4] text-[#57534E] hover:border-[#D6D3D1]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full text-[10px] font-bold text-white flex items-center justify-center"
                      style={{ backgroundColor: u.avatarColor || '#0F766E' }}
                    >
                      {u.name?.[0]?.toUpperCase()}
                    </span>
                    {u.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-3 border-t border-[#E7E5E4]">
            {isEditing ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={saving}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#BE123C] hover:bg-[#FFF1F2] px-3 py-2 rounded-lg transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-[#57534E] hover:bg-[#F7F5F2] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-xs font-semibold bg-[#0F766E] hover:bg-[#115E59] text-white rounded-lg transition cursor-pointer"
              >
                {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Task'}
              </button>
            </div>
          </div>
        </form>

        {/* Comments section when editing */}
        {isEditing && (
          <div className="px-6 pb-6 pt-4 border-t border-[#E7E5E4] bg-[#FAF8F5]">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#57534E] mb-3">
              <MessageSquare className="w-3.5 h-3.5 text-[#0F766E]" />
              Team Comments ({comments.length})
            </div>

            <div className="space-y-2.5 max-h-44 overflow-y-auto mb-3">
              {comments.map((c, i) => (
                <div key={c._id || i} className="bg-white border border-[#E7E5E4] rounded-lg p-3">
                  <div className="flex items-center justify-between text-[11px] text-[#78716C] mb-1">
                    <span className="font-semibold text-[#1C1917]">
                      {c.userId?.name || 'Teammate'}
                    </span>
                    <span>{formatShortDateTime(c.createdAt)}</span>
                  </div>
                  <p className="text-sm text-[#1C1917]">{c.text}</p>
                </div>
              ))}
              {comments.length === 0 && (
                <p className="text-xs text-[#78716C]">No comments yet. Start the thread.</p>
              )}
            </div>

            <form onSubmit={handleAddComment} className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment to teammates..."
                className="flex-1 px-3 py-2 text-sm bg-white border border-[#E7E5E4] rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
              <button
                type="submit"
                className="px-3.5 py-2 bg-[#1C1917] hover:bg-[#292524] text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" /> Send
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
