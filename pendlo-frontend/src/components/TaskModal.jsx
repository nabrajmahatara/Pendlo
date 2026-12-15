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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto surface-popup border rounded-2xl shadow-2xl animate-pop-in">
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 surface-popup border-b border-line">
          <h3 className="text-base font-bold text-ink">
            {isEditing ? 'Task Details' : 'New Work Item'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-subtle hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5">
          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] dark:bg-[#3B1818] border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-muted mb-1.5">
              What is the work?
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Ship sprint release notes"
              className="w-full min-h-[44px] px-3.5 py-2.5 text-sm font-medium surface-input border rounded-xl focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted mb-1.5">
              Notes
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add context or links..."
              className="w-full px-3.5 py-2.5 text-sm surface-input border rounded-xl focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-muted mb-1.5">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm surface-input border rounded-xl focus:outline-none"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted mb-1.5">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm surface-input border rounded-xl focus:outline-none"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted mb-1.5">
                Tag
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="General"
                className="w-full min-h-[42px] px-3 py-2 text-sm surface-input border rounded-xl focus:outline-none"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 p-4 rounded-xl surface-card border">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-muted mb-1.5">
                <Calendar className="w-3.5 h-3.5 text-ink" />
                When is it due?
              </label>
              <input
                type="datetime-local"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm surface-input border rounded-xl focus:outline-none"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-muted mb-1.5">
                <Bell className="w-3.5 h-3.5 text-ink" />
                Remind me (Push + Gmail)
              </label>
              <input
                type="datetime-local"
                value={reminderAt}
                onChange={(e) => setReminderAt(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm surface-input border rounded-xl focus:outline-none"
              />
              {dueDate && (
                <div className="flex gap-3 mt-1.5">
                  <button
                    type="button"
                    onClick={() => setQuickReminder(1)}
                    className="text-[11px] font-semibold text-ink underline cursor-pointer"
                  >
                    1h before
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickReminder(24)}
                    className="text-[11px] font-semibold text-ink underline cursor-pointer"
                  >
                    1 day before
                  </button>
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted mb-2">
              Subtasks ({subtasks.filter((s) => s.completed).length}/{subtasks.length})
            </label>
            <div className="space-y-1.5 mb-2">
              {subtasks.map((s, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl surface-input border"
                >
                  <button
                    type="button"
                    onClick={() => toggleSubtask(idx)}
                    className="flex items-center gap-2.5 text-left flex-1 cursor-pointer"
                  >
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                        s.completed
                          ? 'btn-primary border-transparent'
                          : 'border-[#C7C2B6] dark:border-[#5C5E54]'
                      }`}
                    >
                      {s.completed && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <span
                      className={`text-sm ${
                        s.completed ? 'line-through text-subtle' : 'text-ink'
                      }`}
                    >
                      {s.title}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSubtask(idx)}
                    className="p-1 text-subtle hover:text-[#B91C1C] cursor-pointer"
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
                className="flex-1 min-h-[42px] px-3 py-2 text-sm surface-input border rounded-xl focus:outline-none"
              />
              <button
                type="button"
                onClick={addSubtask}
                className="min-h-[42px] px-3.5 py-2 text-xs font-semibold surface-card border rounded-xl inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-muted mb-2">
              <Users className="w-3.5 h-3.5 text-ink" />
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
                    className={`min-h-[38px] inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                      active ? 'badge-butter' : 'surface-input text-muted'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full btn-primary text-[10px] font-bold flex items-center justify-center">
                      {u.name?.[0]?.toUpperCase()}
                    </span>
                    {u.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-line">
            {isEditing ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={saving}
                className="min-h-[42px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] px-3 py-2 rounded-xl transition cursor-pointer"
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
                className="min-h-[42px] px-4 py-2 text-xs font-semibold text-muted rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[42px] px-5 py-2 text-xs font-semibold btn-primary rounded-xl transition cursor-pointer"
              >
                {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Task'}
              </button>
            </div>
          </div>
        </form>

        {isEditing && (
          <div className="px-6 pb-6 pt-4 border-t border-line surface-card">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted mb-3">
              <MessageSquare className="w-3.5 h-3.5 text-ink" />
              Team Comments ({comments.length})
            </div>

            <div className="space-y-2 max-h-44 overflow-y-auto mb-3">
              {comments.map((c, i) => (
                <div key={c._id || i} className="surface-popup border rounded-xl p-3">
                  <div className="flex items-center justify-between text-[11px] text-subtle mb-1">
                    <span className="font-semibold text-ink">
                      {c.userId?.name || 'Teammate'}
                    </span>
                    <span>{formatShortDateTime(c.createdAt)}</span>
                  </div>
                  <p className="text-sm text-ink">{c.text}</p>
                </div>
              ))}
              {comments.length === 0 && (
                <p className="text-xs text-subtle">No comments yet.</p>
              )}
            </div>

            <form onSubmit={handleAddComment} className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 min-h-[42px] px-3.5 py-2 text-sm surface-input border rounded-xl focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[42px] px-4 py-2 btn-primary text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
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
