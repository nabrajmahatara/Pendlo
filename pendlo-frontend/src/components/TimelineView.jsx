import { CalendarClock, CheckCircle2, Clock } from 'lucide-react';
import { getCountdownInfo } from '../utils/countdown';

export default function TimelineView({ tasks, onSelectTask }) {
  const activeTasks = tasks.filter((t) => t.status !== 'done');

  const buckets = [
    { key: 'overdue', title: 'Overdue', dot: 'bg-[#B91C1C]', items: [] },
    { key: 'today', title: 'Due Today', dot: 'bg-[#F3D98B]', items: [] },
    { key: 'soon', title: 'Next 3 Days', dot: 'bg-[#2B2D26] dark:bg-[#FAF8F5]', items: [] },
    { key: 'later', title: 'Upcoming', dot: 'bg-[#6B6D62]', items: [] },
    { key: 'none', title: 'Anytime', dot: 'bg-[#C7C2B6]', items: [] },
  ];

  for (const t of activeTasks) {
    const info = getCountdownInfo(t.dueDate, t.status);
    const bucket = buckets.find((b) => b.key === info.urgency) || buckets[4];
    bucket.items.push({ task: t, info });
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-ink">When Is the Work</h2>
        <p className="text-xs text-subtle">
          Every pending task grouped by how many days remain.
        </p>
      </div>

      {activeTasks.length === 0 ? (
        <div className="badge-butter border rounded-2xl p-10 text-center">
          <CheckCircle2 className="w-8 h-8 mx-auto mb-2" />
          <p className="text-sm font-bold">Timeline is clear</p>
          <p className="text-xs opacity-80 mt-1">All scheduled tasks are done.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {buckets
            .filter((b) => b.items.length > 0)
            .map((bucket) => (
              <div
                key={bucket.key}
                className="surface-card border rounded-2xl overflow-hidden"
              >
                <div className="px-4 py-2.5 surface-nav border-b flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className={`w-2.5 h-2.5 rounded-full ${bucket.dot}`} />
                    <span className="text-xs font-bold uppercase tracking-wider text-ink">
                      {bucket.title}
                    </span>
                  </div>
                  <span className="font-mono-num text-xs font-semibold text-subtle">
                    {bucket.items.length} left
                  </span>
                </div>

                <div className="divide-y divide-subtle">
                  {bucket.items.map(({ task, info }) => (
                    <button
                      key={task._id}
                      type="button"
                      onClick={() => onSelectTask(task)}
                      className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-4 text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink truncate">
                          {task.title}
                        </p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-subtle">
                          <span className="inline-flex items-center gap-1">
                            <CalendarClock className="w-3.5 h-3.5" />
                            {info.formattedDue}
                          </span>
                          {task.reminderAt && (
                            <span className="inline-flex items-center gap-1 text-ink font-medium">
                              <Clock className="w-3 h-3" /> Alert set
                            </span>
                          )}
                        </div>
                      </div>

                      <span className="font-mono-num text-xs font-bold px-2.5 py-1 rounded-lg badge-butter border shrink-0">
                        {info.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
