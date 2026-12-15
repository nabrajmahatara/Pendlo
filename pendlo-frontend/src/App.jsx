import { useCallback, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import {
  Bell,
  CalendarClock,
  Check,
  CheckCircle2,
  Download,
  ListTodo,
  LogOut,
  MessageSquare,
  Plus,
  Users,
} from 'lucide-react';
import { API_BASE, apiRequest, getToken, setToken } from './api/client';
import { getCountdownInfo } from './utils/countdown';
import { registerServiceWorker } from './utils/push';
import Logo from './components/Logo';
import AuthView from './components/AuthView';
import TaskModal from './components/TaskModal';
import WorkspaceModal from './components/WorkspaceModal';
import TimelineView from './components/TimelineView';
import TeamView from './components/TeamView';
import NotificationsView from './components/NotificationsView';

const URGENCY_STYLES = {
  overdue: 'bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]',
  today: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
  soon: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
  later: 'bg-[#F7F5F2] text-[#57534E] border-[#E7E5E4]',
  none: 'bg-[#FAF8F5] text-[#78716C] border-[#E7E5E4]',
  done: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
};

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [workspaces, setWorkspaces] = useState([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [channels, setChannels] = useState({});

  const [activeTab, setActiveTab] = useState('todo'); // todo | timeline | team | notifications
  const [filterUrgency, setFilterUrgency] = useState('left'); // left | overdue | today | done
  const [installPrompt, setInstallPrompt] = useState(null);

  // Simple Quick-Add state
  const [quickTitle, setQuickTitle] = useState('');
  const [quickDue, setQuickDue] = useState('');
  const [quickRemind, setQuickRemind] = useState(true);
  const [addingQuick, setAddingQuick] = useState(false);

  const [taskModal, setTaskModal] = useState(null);
  const [workspaceModal, setWorkspaceModal] = useState(null);

  const activeWorkspace = useMemo(
    () => workspaces.find((w) => w._id === activeWorkspaceId) || workspaces[0] || null,
    [workspaces, activeWorkspaceId]
  );

  const loadNotifications = useCallback(async () => {
    try {
      const data = await apiRequest('/api/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
      setChannels(data.channels || {});
    } catch {
      // ignore
    }
  }, []);

  const loadWorkspaces = useCallback(async () => {
    const data = await apiRequest('/api/workspaces');
    const list = data.workspaces || [];
    setWorkspaces(list);
    if (list.length && !activeWorkspaceId) {
      setActiveWorkspaceId(list[0]._id);
    }
  }, [activeWorkspaceId]);

  const loadTasks = useCallback(async (wsId) => {
    if (!wsId) return;
    const data = await apiRequest(`/api/tasks?workspaceId=${wsId}`);
    setTasks(data.tasks || []);
  }, []);

  useEffect(() => {
    registerServiceWorker();

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    const token = getToken();
    if (!token) {
      setBooting(false);
    } else {
      apiRequest('/api/auth/me')
        .then((data) => setUser(data.user))
        .catch(() => setToken(null))
        .finally(() => setBooting(false));
    }

    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  useEffect(() => {
    if (!user) return;
    loadWorkspaces();
    loadNotifications();
  }, [user, loadWorkspaces, loadNotifications]);

  useEffect(() => {
    if (user && activeWorkspace?._id) {
      loadTasks(activeWorkspace._id);
    }
  }, [user, activeWorkspace?._id, loadTasks]);

  useEffect(() => {
    if (!user) return;
    const token = getToken();
    const socket = io(API_BASE, { auth: { token } });

    socket.on('task:created', (newTask) => {
      if (newTask.workspaceId === activeWorkspace?._id) {
        setTasks((prev) =>
          prev.some((t) => t._id === newTask._id) ? prev : [newTask, ...prev]
        );
      }
    });

    socket.on('task:updated', (updated) => {
      if (updated.workspaceId === activeWorkspace?._id) {
        setTasks((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
      }
    });

    socket.on('task:deleted', ({ taskId }) => {
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
    });

    socket.on('notification:new', (notif) => {
      setNotifications((prev) => [notif, ...prev]);
      setUnreadCount((c) => c + 1);
    });

    return () => socket.disconnect();
  }, [user, activeWorkspace?._id]);

  const stats = useMemo(() => {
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
      const info = getCountdownInfo(t.dueDate, t.status);
      if (info.urgency === 'overdue') overdue += 1;
      if (info.urgency === 'today') dueToday += 1;
    }
    return { totalLeft, overdue, dueToday, completed };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const info = getCountdownInfo(t.dueDate, t.status);
      if (filterUrgency === 'left') return t.status !== 'done';
      if (filterUrgency === 'overdue') return t.status !== 'done' && info.urgency === 'overdue';
      if (filterUrgency === 'today') return t.status !== 'done' && info.urgency === 'today';
      if (filterUrgency === 'done') return t.status === 'done';
      return true;
    });
  }, [tasks, filterUrgency]);

  async function handleQuickAdd(e) {
    e.preventDefault();
    if (!quickTitle.trim() || !activeWorkspace?._id) return;
    setAddingQuick(true);
    try {
      const dueIso = quickDue ? new Date(quickDue).toISOString() : null;
      const reminderIso =
        quickDue && quickRemind
          ? new Date(new Date(quickDue).getTime() - 3600000).toISOString()
          : null;

      const data = await apiRequest('/api/tasks', {
        method: 'POST',
        body: JSON.stringify({
          workspaceId: activeWorkspace._id,
          title: quickTitle.trim(),
          dueDate: dueIso,
          reminderAt: reminderIso,
        }),
      });
      setTasks((prev) =>
        prev.some((t) => t._id === data.task._id) ? prev : [data.task, ...prev]
      );
      setQuickTitle('');
      setQuickDue('');
    } finally {
      setAddingQuick(false);
    }
  }

  async function toggleTaskDone(task) {
    const nextStatus = task.status === 'done' ? 'todo' : 'done';
    setTasks((prev) =>
      prev.map((t) => (t._id === task._id ? { ...t, status: nextStatus } : t))
    );
    try {
      const data = await apiRequest(`/api/tasks/${task._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setTasks((prev) => prev.map((t) => (t._id === task._id ? data.task : t)));
    } catch {
      loadTasks(activeWorkspace?._id);
    }
  }

  async function handleInstallPwa() {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  }

  function handleLogout() {
    setToken(null);
    setUser(null);
    setWorkspaces([]);
    setTasks([]);
  }

  if (booting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F5F2] text-sm font-medium text-[#57534E]">
        Loading Pendlo...
      </div>
    );
  }

  if (!user) {
    return <AuthView onAuthSuccess={(u) => setUser(u)} />;
  }

  const navItems = [
    { id: 'todo', label: 'Work Left', shortLabel: 'Left', icon: ListTodo, badge: stats.totalLeft },
    { id: 'timeline', label: 'Timeline', shortLabel: 'When', icon: CalendarClock },
    { id: 'team', label: 'Together', shortLabel: 'Team', icon: Users },
    {
      id: 'notifications',
      label: 'Alerts',
      shortLabel: 'Alerts',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : null,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7F5F2] text-[#1C1917] flex flex-col">
      {/* Clean Top Bar (All devices) */}
      <header className="sticky top-0 z-30 bg-[#F7F5F2]/90 backdrop-blur-md border-b border-[#E7E5E4]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Logo size={26} />

            {/* Workspace Selector */}
            <select
              value={activeWorkspace?._id || ''}
              onChange={(e) => {
                if (e.target.value === '__new__') {
                  setWorkspaceModal('create');
                } else {
                  setActiveWorkspaceId(e.target.value);
                }
              }}
              aria-label="Select workspace"
              className="max-w-[150px] sm:max-w-[200px] truncate text-xs font-semibold bg-white border border-[#E7E5E4] rounded-lg px-2.5 py-1.5 text-[#1C1917] focus:outline-none focus:border-[#0F766E] cursor-pointer"
            >
              {workspaces.map((ws) => (
                <option key={ws._id} value={ws._id}>
                  {ws.name}
                </option>
              ))}
              <option value="__new__">+ New / Join Team</option>
            </select>
          </div>

          {/* Desktop / Laptop Nav Tabs */}
          <nav className="hidden md:flex items-center gap-1 bg-[#EDEAE4] p-1 rounded-xl">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-white text-[#1C1917] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#0F766E]' : ''}`} />
                  {item.label}
                  {item.badge !== undefined && item.badge !== null && (
                    <span className="font-mono-num text-[10px] px-1.5 py-0.2 rounded-full bg-[#F0FDFA] text-[#0F766E]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallPwa}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-semibold cursor-pointer"
                title="Install Pendlo App"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Install</span>
              </button>
            )}

            <div
              title={`${user.name} (${user.email})`}
              className="w-7 h-7 rounded-full text-[11px] font-bold text-white flex items-center justify-center shrink-0"
              style={{ backgroundColor: user.avatarColor || '#0F766E' }}
            >
              {user.name?.[0]?.toUpperCase()}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              className="p-1.5 rounded-lg text-[#78716C] hover:text-[#BE123C] hover:bg-[#FFF1F2] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Centered Studio Container */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-12">
        {activeTab === 'todo' && (
          <div className="space-y-5">
            {/* Simple Quick-Add Card */}
            <form
              onSubmit={handleQuickAdd}
              className="bg-white border border-[#E7E5E4] rounded-2xl p-3.5 sm:p-4 shadow-[0_1px_4px_rgba(28,25,23,0.04)] space-y-3"
            >
              <div className="flex gap-2">
                <input
                  type="text"
                  value={quickTitle}
                  onChange={(e) => setQuickTitle(e.target.value)}
                  placeholder="What work is left to do?"
                  className="flex-1 min-w-0 px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E7E5E4] rounded-xl focus:outline-none focus:border-[#0F766E] focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={addingQuick || !quickTitle.trim()}
                  className="px-4 py-2.5 bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold rounded-xl inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="datetime-local"
                    value={quickDue}
                    onChange={(e) => setQuickDue(e.target.value)}
                    aria-label="Due date and time"
                    className="px-2.5 py-1.5 text-xs bg-[#FAF8F5] border border-[#E7E5E4] rounded-lg focus:outline-none focus:border-[#0F766E]"
                  />
                  {quickDue && (
                    <button
                      type="button"
                      onClick={() => setQuickRemind((r) => !r)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer ${
                        quickRemind
                          ? 'bg-[#F0FDFA] border-[#99F6E4] text-[#0F766E]'
                          : 'bg-[#FAF8F5] border-[#E7E5E4] text-[#78716C]'
                      }`}
                    >
                      <Bell className="w-3 h-3" />
                      {quickRemind ? 'Remind 1h before' : 'No reminder'}
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setTaskModal({ task: null })}
                  className="text-xs font-semibold text-[#57534E] hover:text-[#0F766E] cursor-pointer"
                >
                  + More options
                </button>
              </div>
            </form>

            {/* Compact Filter + Inline Stats */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { key: 'left', label: `Left (${stats.totalLeft})` },
                  { key: 'overdue', label: `Overdue (${stats.overdue})` },
                  { key: 'today', label: `Today (${stats.dueToday})` },
                  { key: 'done', label: `Done (${stats.completed})` },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setFilterUrgency(f.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      filterUrgency === f.key
                        ? 'bg-[#1C1917] text-white'
                        : 'bg-white border border-[#E7E5E4] text-[#57534E] hover:border-[#D6D3D1]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Clean Task List */}
            {filteredTasks.length === 0 ? (
              <div className="bg-white border border-[#E7E5E4] rounded-2xl p-10 text-center">
                <CheckCircle2 className="w-7 h-7 text-[#0F766E] mx-auto mb-2" />
                <p className="text-sm font-semibold text-[#1C1917]">Nothing here</p>
                <p className="text-xs text-[#78716C] mt-1">
                  Add a task above to track how many days are left.
                </p>
              </div>
            ) : (
              <div className="bg-white border border-[#E7E5E4] rounded-2xl divide-y divide-[#F0ECE6] overflow-hidden">
                {filteredTasks.map((t) => {
                  const info = getCountdownInfo(t.dueDate, t.status);
                  const doneSub = (t.subtasks || []).filter((s) => s.completed).length;
                  const totalSub = (t.subtasks || []).length;

                  return (
                    <div
                      key={t._id}
                      className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAF8F5]/70 transition min-h-[56px]"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => toggleTaskDone(t)}
                          aria-label="Toggle task complete"
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition cursor-pointer ${
                            t.status === 'done'
                              ? 'bg-[#0F766E] border-[#0F766E] text-white'
                              : 'border-[#D6D3D1] bg-white hover:border-[#0F766E]'
                          }`}
                        >
                          {t.status === 'done' && <Check className="w-3.5 h-3.5" />}
                        </button>

                        <button
                          type="button"
                          onClick={() => setTaskModal({ task: t })}
                          className="text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <p
                            className={`text-sm font-semibold truncate ${
                              t.status === 'done'
                                ? 'line-through text-[#78716C]'
                                : 'text-[#1C1917]'
                            }`}
                          >
                            {t.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-2.5 mt-0.5 text-[11px] text-[#78716C]">
                            <span>{info.formattedDue}</span>
                            {totalSub > 0 && (
                              <span className="font-mono-num">
                                {doneSub}/{totalSub} steps
                              </span>
                            )}
                            {t.reminderAt && (
                              <span className="inline-flex items-center gap-0.5 text-[#0F766E]">
                                <Bell className="w-3 h-3" /> Alert
                              </span>
                            )}
                            {t.comments?.length > 0 && (
                              <span className="inline-flex items-center gap-0.5">
                                <MessageSquare className="w-3 h-3" /> {t.comments.length}
                              </span>
                            )}
                          </div>
                        </button>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="hidden sm:flex -space-x-1.5">
                          {(t.assignees || []).slice(0, 2).map((a) => (
                            <div
                              key={a._id}
                              title={a.name}
                              className="w-6 h-6 rounded-full ring-2 ring-white text-[10px] font-bold text-white flex items-center justify-center"
                              style={{ backgroundColor: a.avatarColor || '#0F766E' }}
                            >
                              {a.name?.[0]?.toUpperCase()}
                            </div>
                          ))}
                        </div>

                        <span
                          className={`font-mono-num text-[11px] font-semibold px-2.5 py-1 rounded-md border ${
                            URGENCY_STYLES[info.urgency]
                          }`}
                        >
                          {info.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'timeline' && (
          <TimelineView tasks={tasks} onSelectTask={(t) => setTaskModal({ task: t })} />
        )}

        {activeTab === 'team' && (
          <TeamView
            workspace={activeWorkspace}
            tasks={tasks}
            onOpenWorkspaceModal={(m) => setWorkspaceModal(m)}
          />
        )}

        {activeTab === 'notifications' && (
          <NotificationsView
            user={user}
            onUserUpdated={setUser}
            notifications={notifications}
            channels={channels}
            onRefreshNotifications={loadNotifications}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E7E5E4] pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-4 h-14">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
                  active ? 'text-[#0F766E]' : 'text-[#78716C]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.shortLabel}</span>
                {item.badge !== undefined && item.badge !== null && item.badge > 0 && (
                  <span className="absolute top-1.5 right-1/4 font-mono-num text-[9px] px-1 rounded-full bg-[#0F766E] text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      {taskModal && activeWorkspace && (
        <TaskModal
          task={taskModal.task}
          workspace={activeWorkspace}
          currentUser={user}
          onClose={() => setTaskModal(null)}
          onSaved={(saved) => {
            setTasks((prev) => {
              const exists = prev.some((t) => t._id === saved._id);
              return exists
                ? prev.map((t) => (t._id === saved._id ? saved : t))
                : [saved, ...prev];
            });
          }}
          onDeleted={(id) => {
            setTasks((prev) => prev.filter((t) => t._id !== id));
          }}
        />
      )}

      {workspaceModal && (
        <WorkspaceModal
          initialMode={workspaceModal}
          onClose={() => setWorkspaceModal(null)}
          onWorkspaceAdded={(ws) => {
            setWorkspaces((prev) =>
              prev.some((w) => w._id === ws._id) ? prev : [...prev, ws]
            );
            setActiveWorkspaceId(ws._id);
          }}
        />
      )}
    </div>
  );
}
