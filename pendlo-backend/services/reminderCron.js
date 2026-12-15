import cron from 'node-cron';
import Task from '../models/Task.js';
import { dispatchNotification } from './notifyDispatcher.js';

function formatDueText(dueDate) {
  if (!dueDate) return 'No due date set';
  const d = new Date(dueDate);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function startReminderCron() {
  // Run every minute to check upcoming reminders and newly overdue tasks
  cron.schedule('* * * * *', async () => {
    const now = new Date();
    try {
      // 1. Scheduled reminders
      const dueReminders = await Task.find({
        status: { $ne: 'done' },
        reminderAt: { $ne: null, $lte: now },
        reminderSent: false,
      }).select('_id workspaceId title dueDate assignees createdBy');

      for (const t of dueReminders) {
        const claimed = await Task.findOneAndUpdate(
          { _id: t._id, reminderSent: false },
          { $set: { reminderSent: true } },
          { new: true }
        );
        if (!claimed) continue;

        const targets = t.assignees?.length ? t.assignees : [t.createdBy];
        const uniqueIds = [...new Set(targets.map((id) => id.toString()))];

        await Promise.all(
          uniqueIds.map((uid) =>
            dispatchNotification({
              userId: uid,
              workspaceId: t.workspaceId,
              taskId: t._id,
              type: 'reminder',
              title: `Reminder: ${t.title}`,
              message: `Scheduled reminder for "${t.title}". Due: ${formatDueText(t.dueDate)}.`,
              badgeText: 'Task Reminder',
            })
          )
        );
      }

      // 2. Newly overdue tasks
      const overdueTasks = await Task.find({
        status: { $ne: 'done' },
        dueDate: { $ne: null, $lt: now },
        overdueAlertSent: false,
      }).select('_id workspaceId title dueDate assignees createdBy');

      for (const t of overdueTasks) {
        const claimed = await Task.findOneAndUpdate(
          { _id: t._id, overdueAlertSent: false },
          { $set: { overdueAlertSent: true } },
          { new: true }
        );
        if (!claimed) continue;

        const targets = t.assignees?.length ? t.assignees : [t.createdBy];
        const uniqueIds = [...new Set(targets.map((id) => id.toString()))];

        await Promise.all(
          uniqueIds.map((uid) =>
            dispatchNotification({
              userId: uid,
              workspaceId: t.workspaceId,
              taskId: t._id,
              type: 'overdue',
              title: `Overdue: ${t.title}`,
              message: `"${t.title}" passed its deadline (${formatDueText(t.dueDate)}) and is still left to do.`,
              badgeText: 'Overdue Alert',
            })
          )
        );
      }
    } catch (err) {
      console.error('Reminder cron error:', err.message);
    }
  });
}
