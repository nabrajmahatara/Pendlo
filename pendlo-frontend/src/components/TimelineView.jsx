import { CalendarClock, CheckCircle2, Clock } from 'lucide-react';
import { getCountdownInfo } from '../utils/countdown';

export default function TimelineView({ tasks, onSelectTask }) {
  const activeTasks = tasks.filter((t) => t.status !== 'done');

  const buckets = [
    { key: 'overdue', title: 'Overdue', dot: 'bg-[#BE123C]', items: [] },
    { key: 'today', title: 'Due Today', dot: 'bg-[#B45309]', items: [] },
    { key: 'soon', title: 'Next 3 Days', dot: 'bg-[#0F766E]', items: [] },
    { key: 'later', title: 'Upcoming', dot: 'bg-[#57534E]', items: [] },
    { key: 'none', title: 'Flexible / No Deadline', dot: 'bg-[#A8A29E]', items: [] },
  ];

  for (const t of activeTasks) {
    const info = getCountdownInfo(t.dueDate, t.status);
    const bucket = buckets.find((b) => b.key === info.urgency) || buckets[4];
    bucket.items.push({ task: t, info });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#1C1917]">When Is the Work</h2>
          <p className="text-xs text-[#78716C]">
            Chronological view of all remaining work and how many days are left.
          </p>
        </div>
      </div>

      {activeTasks.length === 0 ? (
        <div className="bg-white border border-[#E7E5E4] rounded-2xl p-10 text-center">
          <CheckCircle2 className="w-8 h-8 text-[#0F766E] mx-auto mb-2" />
          <p className="text-sm font-semibold text-[#1C1917]">Nothing left on the timeline</p>
          <p className="text-xs text-[#78716C] mt-1">All scheduled tasks are completed.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {buckets
            .filter((b) => b.items.length > 0)
            .map((bucket) => (
              <div
                key={bucket.key}
                className="bg-white border border-[#E7E5E4] rounded-2xl overflow-hidden"
              >
                <div className="px-5 py-3 bg-[#FAF8F5] border-b border-[#E7E5E4] flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className={`w-2.5 h-2.5 rounded-full ${bucket.dot}`} />
                    <span className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
                      {bucket.title}
                    </span>
                  </div>
                  <span className="font-mono-num text-xs font-semibold text-[#78716C]">
                    {bucket.items.length} left
                  </span>
                </div>

                <div className="divide-y divide-[#F0ECE6]">
                  {bucket.items.map(({ task, info }) => (
                    <button
                      key={task._id}
                      type="button"
                      onClick={() => onSelectTask(task)}
                      className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#FAF8F5] transition cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1C1917] truncate">
                          {task.title}
                        </p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-[#78716C]">
                          <span className="inline-flex items-center gap-1">
                            <CalendarClock className="w-3.5 h-3.5" />
                            {info.formattedDue}
                          </span>
                          {task.reminderAt && (
                            <span className="inline-flex items-center gap-1 text-[#0F766E]">
                              <Clock className="w-3 h-3" /> Reminder set
                            </span>
                          )}
                        </div>
                      </div>

                      <span className="font-mono-num text-xs font-semibold px-2.5 py-1 rounded-md bg-[#F7F5F2] border border-[#E7E5E4] text-[#1C1917] shrink-0">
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
