import express from 'express';
import Task from '../models/Task.js';
import Workspace from '../models/Workspace.js';
import { requireAuth } from '../middleware/auth.js';
import { dispatchNotification } from '../services/notifyDispatcher.js';

const router = express.Router();

async function ensureMember(workspaceId, userId) {
  const ws = await Workspace.findById(workspaceId);
  if (!ws) return null;
  const ok = ws.members.some((m) => m.userId.toString() === userId.toString());
  return ok ? ws : null;
}

async function populateTask(query) {
  return query
    .populate('assignees', 'name email avatarColor')
    .populate('createdBy', 'name email avatarColor')
    .populate('comments.userId', 'name email avatarColor');
}

function computeStats(tasks) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(startOfToday.getTime() + 86400000 - 1);

  let totalLeft = 0;
  let overdue = 0;
  let dueToday = 0;
  let completed = 0;

  for (const t of tasks) {
    if (t.status === 'done') {
      completed += 1;
      continue;
    }
    totalLeft += 1;
    if (t.dueDate) {
      const due = new Date(t.dueDate);
      if (due < now) overdue += 1;
      else if (due >= startOfToday && due <= endOfToday) dueToday += 1;
    }
  }

  return { totalLeft, overdue, dueToday, completed };
}

router.get('/', requireAuth, async (req, res) => {
  try {
    const { workspaceId } = req.query;
    if (!workspaceId) {
      return res.status(400).json({ error: 'workspaceId is required' });
    }

    const ws = await ensureMember(workspaceId, req.user._id);
    if (!ws) return res.status(403).json({ error: 'Workspace access denied' });

    const tasks = await populateTask(
      Task.find({ workspaceId }).sort({ status: 1, dueDate: 1, createdAt: -1 })
    );

    res.json({ tasks, stats: computeStats(tasks) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', requireAuth, async (req, res) => {
  try {
    const {
      workspaceId,
      title,
      description,
      priority,
      category,
      startDate,
      dueDate,
      reminderAt,
      subtasks,
      assignees,
    } = req.body;

    if (!workspaceId || !title?.trim()) {
      return res.status(400).json({ error: 'workspaceId and title are required' });
    }

    const ws = await ensureMember(workspaceId, req.user._id);
    if (!ws) return res.status(403).json({ error: 'Workspace access denied' });

    const task = await Task.create({
      workspaceId,
      title: title.trim(),
      description: description?.trim() || '',
      priority: priority || 'medium',
      category: category?.trim() || 'General',
      startDate: startDate ? new Date(startDate) : null,
      dueDate: dueDate ? new Date(dueDate) : null,
      reminderAt: reminderAt ? new Date(reminderAt) : null,
      subtasks: Array.isArray(subtasks) ? subtasks : [],
      assignees: Array.isArray(assignees) && assignees.length ? assignees : [req.user._id],
      createdBy: req.user._id,
    });

    const populated = await populateTask(Task.findById(task._id));

    const io = req.app.get('io');
    if (io) {
      io.to(`workspace:${workspaceId}`).emit('task:created', populated);
    }

    // Notify teammates if assigned to others
    const otherAssignees = (populated.assignees || []).filter(
      (u) => u._id.toString() !== req.user._id.toString()
    );
    await Promise.all(
      otherAssignees.map((u) =>
        dispatchNotification({
          userId: u._id,
          workspaceId,
          taskId: populated._id,
          type: 'assigned',
          title: `Assigned: ${populated.title}`,
          message: `${req.user.name} assigned you "${populated.title}" in ${ws.name}.`,
          badgeText: 'New Assignment',
        })
      )
    );

    res.status(201).json({ task: populated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id', requireAuth, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const ws = await ensureMember(task.workspaceId, req.user._id);
    if (!ws) return res.status(403).json({ error: 'Workspace access denied' });

    const prevAssignees = new Set(task.assignees.map((id) => id.toString()));
    const fields = [
      'title',
      'description',
      'status',
      'priority',
      'category',
      'subtasks',
      'assignees',
    ];

    for (const f of fields) {
      if (req.body[f] !== undefined) {
        task[f] = req.body[f];
      }
    }

    if (req.body.startDate !== undefined) {
      task.startDate = req.body.startDate ? new Date(req.body.startDate) : null;
    }
    if (req.body.dueDate !== undefined) {
      task.dueDate = req.body.dueDate ? new Date(req.body.dueDate) : null;
      task.overdueAlertSent = false;
    }
    if (req.body.reminderAt !== undefined) {
      task.reminderAt = req.body.reminderAt ? new Date(req.body.reminderAt) : null;
      task.reminderSent = false;
    }
    if (req.body.status === 'done' && !task.completedAt) {
      task.completedAt = new Date();
    } else if (req.body.status && req.body.status !== 'done') {
      task.completedAt = null;
    }

    await task.save();
    const populated = await populateTask(Task.findById(task._id));

    const io = req.app.get('io');
    if (io) {
      io.to(`workspace:${task.workspaceId.toString()}`).emit('task:updated', populated);
    }

    // Notify newly added assignees
    const newAssignees = (populated.assignees || []).filter(
      (u) => !prevAssignees.has(u._id.toString()) && u._id.toString() !== req.user._id.toString()
    );
    await Promise.all(
      newAssignees.map((u) =>
        dispatchNotification({
          userId: u._id,
          workspaceId: task.workspaceId,
          taskId: task._id,
          type: 'assigned',
          title: `Assigned: ${populated.title}`,
          message: `${req.user.name} assigned you to "${populated.title}" in ${ws.name}.`,
          badgeText: 'New Assignment',
        })
      )
    );

    res.json({ task: populated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/comments', requireAuth, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text?.trim()) return res.status(400).json({ error: 'Comment text is required' });

    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const ws = await ensureMember(task.workspaceId, req.user._id);
    if (!ws) return res.status(403).json({ error: 'Workspace access denied' });

    task.comments.push({ userId: req.user._id, text: text.trim() });
    await task.save();

    const populated = await populateTask(Task.findById(task._id));
    const io = req.app.get('io');
    if (io) {
      io.to(`workspace:${task.workspaceId.toString()}`).emit('task:updated', populated);
    }

    const targets = new Set([
      ...task.assignees.map((id) => id.toString()),
      task.createdBy.toString(),
    ]);
    targets.delete(req.user._id.toString());

    await Promise.all(
      [...targets].map((uid) =>
        dispatchNotification({
          userId: uid,
          workspaceId: task.workspaceId,
          taskId: task._id,
          type: 'comment',
          title: `Comment on "${task.title}"`,
          message: `${req.user.name}: "${text.trim()}"`,
          badgeText: 'Team Comment',
        })
      )
    );

    res.status(201).json({ task: populated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const ws = await ensureMember(task.workspaceId, req.user._id);
    if (!ws) return res.status(403).json({ error: 'Workspace access denied' });

    const wsId = task.workspaceId.toString();
    await task.deleteOne();

    const io = req.app.get('io');
    if (io) {
      io.to(`workspace:${wsId}`).emit('task:deleted', { taskId: req.params.id });
    }

    res.json({ deleted: true, taskId: req.params.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
