import { useCallback, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import {
  Bell,
  CalendarClock,
  Check,
  CheckCircle2,
  ListTodo,
  LogOut,
  MessageSquare,
  Plus,
  Search,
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

const PRIORITY_DOT = {
  urgent: 'bg-[#BE123C]',
  high: 'bg-[#D97706]',
  medium: 'bg-[#0F766E]',
  low: 'bg-[#A8A29E]',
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
  const [filterUrgency, setFilterUrgency] = useState('left'); // left | overdue | today | done | all
  const [onlyMine, setOnlyMine] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [taskModal, setTaskModal] = useState(null); // null | { task: null | obj }
  const [workspaceModal, setWorkspaceModal] = useState(null); // null | 'create' | 'join'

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
      // ignore on initial load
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

  // Boot auth session
  useEffect(() => {
    registerServiceWorker();
    const token = getToken();
    if (!token) {
      setBooting(false);
      return;
    }
    apiRequest('/api/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => setToken(null))
      .finally(() => setBooting(false));
  }, []);

  // Load workspaces & notifications when logged in
  useEffect(() => {
    if (!user) return;
    loadWorkspaces();
    loadNotifications();
  }, [user, loadWorkspaces, loadNotifications]);

  // Load tasks when active workspace changes
  useEffect(() => {
    if (user && activeWorkspace?._id) {
      loadTasks(activeWorkspace._id);
    }
  }, [user, activeWorkspace?._id, loadTasks]);

  // Socket.io real-time sync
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

  // Recompute stats & filtered tasks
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
      if (onlyMine) {
        const isMine = t.assignees?.some(
          (a) => (typeof a === 'string' ? a : a._id) === user?._id
        );
        if (!isMine) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          t.title.toLowerCase().includes(q) ||
          t.category?.toLowerCase().includes(q) ||
          t.description?.toLowerCase().includes(q);
        if (!match) return false;
      }

      const info = getCountdownInfo(t.dueDate, t.status);
      if (filterUrgency === 'left') return t.status !== 'done';
      if (filterUrgency === 'overdue') return t.status !== 'done' && info.urgency === 'overdue';
      if (filterUrgency === 'today') return t.status !== 'done' && info.urgency === 'today';
      if (filterUrgency === 'done') return t.status === 'done';
      return true;
    });
  }, [tasks, onlyMine, searchQuery, filterUrgency, user?._id]);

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

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F7F5F2] text-[#1C1917]">
      {/* Left Sidebar */}
      <aside className="lg:w-64 lg:shrink-0 bg-[#FAF8F5] border-b lg:border-b-0 lg:border-r border-[#E7E5E4] flex flex-col justify-between">
        <div className="p-5 space-y-6">
          <div className="flex items-center justify-between">
            <Logo size={28} />
          </div>

          {/* Primary Nav */}
          <nav className="space-y-1">
            {[
              { id: 'todo', label: 'Left To Do', icon: ListTodo, badge: stats.totalLeft },
              { id: 'timeline', label: 'Timeline', icon: CalendarClock },
              { id: 'team', label: 'Team & Invites', icon: Users },
              {
                id: 'notifications',
                label: 'Alerts & Gmail',
                icon: Bell,
                badge: unreadCount > 0 ? unreadCount : null,
              },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                    active
                      ? 'bg-white text-[#1C1917] border border-[#E7E5E4] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                      : 'text-[#57534E] hover:bg-[#F0ECE6]/60'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 ${active ? 'text-[#0F766E]' : 'text-[#78716C]'}`}
                    />
                    {item.label}
                  </span>
                  {item.badge !== undefined && item.badge !== null && (
                    <span className="font-mono-num text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[#F0FDFA] text-[#0F766E]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Workspaces */}
          <div className="pt-4 border-t border-[#E7E5E4]">
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
                Workspaces
              </span>
              <button
                type="button"
                onClick={() => setWorkspaceModal('create')}
                className="text-xs font-semibold text-[#0F766E] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> New
              </button>
            </div>

            <div className="space-y-1">
              {workspaces.map((ws) => {
                const selected = ws._id === activeWorkspace?._id;
                return (
                  <button
                    key={ws._id}
                    type="button"
                    onClick={() => setActiveWorkspaceId(ws._id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left text-xs font-medium transition cursor-pointer ${
                      selected
                        ? 'bg-[#0F766E] text-white'
                        : 'text-[#57534E] hover:bg-[#F0ECE6]/60'
                    }`}
                  >
                    <span className="truncate">{ws.name}</span>
                    <span
                      className={`text-[10px] font-mono-num ${
                        selected ? 'text-[#99F6E4]' : 'text-[#78716C]'
                      }`}
                    >
                      {ws.members?.length || 1}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* User Footer */}
        <div className="p-4 border-t border-[#E7E5E4] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-8 h-8 rounded-full text-xs font-bold text-white flex items-center justify-center shrink-0"
              style={{ backgroundColor: user.avatarColor || '#0F766E' }}
            >
              {user.name?.[0]?.toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1C1917] truncate">{user.name}</p>
              <p className="text-[11px] text-[#78716C] truncate">{user.email}</p>
            </div>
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
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-20 bg-[#F7F5F2]/90 backdrop-blur-md border-b border-[#E7E5E4] px-5 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-[#1C1917]">
              {activeWorkspace?.name || 'My Workspace'}
            </h1>
            {activeWorkspace && !activeWorkspace.isPersonal && (
              <span className="font-mono-num text-[11px] font-semibold px-2 py-0.5 rounded bg-white border border-[#E7E5E4] text-[#57534E]">
                {activeWorkspace.inviteCode}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative hidden sm:block">
              <Search className="w-3.5 h-3.5 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search work..."
                className="pl-8 pr-3 py-1.5 w-48 lg:w-60 text-xs bg-white border border-[#E7E5E4] rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              className="relative p-2 bg-white border border-[#E7E5E4] rounded-lg hover:border-[#D6D3D1] cursor-pointer"
              title="Notifications"
            >
              <Bell className="w-4 h-4 text-[#57534E]" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#BE123C] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setTaskModal({ task: null })}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold rounded-lg transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> New Work
            </button>
          </div>
        </header>

        {/* Body */}
        <main className="flex-1 p-5 sm:p-8 max-w-5xl w-full mx-auto">
          {activeTab === 'todo' && (
            <div className="space-y-6">
              {/* 4 Precision Stat Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                <div className="bg-white border border-[#E7E5E4] rounded-2xl p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                    Work Left
                  </p>
                  <p className="mt-1.5 text-2xl font-bold font-mono-num text-[#1C1917]">
                    {stats.totalLeft}
                  </p>
                </div>
                <div className="bg-white border border-[#E7E5E4] rounded-2xl p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#BE123C]">
                    Overdue
                  </p>
                  <p className="mt-1.5 text-2xl font-bold font-mono-num text-[#BE123C]">
                    {stats.overdue}
                  </p>
                </div>
                <div className="bg-white border border-[#E7E5E4] rounded-2xl p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B45309]">
                    Due Today
                  </p>
                  <p className="mt-1.5 text-2xl font-bold font-mono-num text-[#B45309]">
                    {stats.dueToday}
                  </p>
                </div>
                <div className="bg-white border border-[#E7E5E4] rounded-2xl p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#047857]">
                    Completed
                  </p>
                  <p className="mt-1.5 text-2xl font-bold font-mono-num text-[#047857]">
                    {stats.completed}
                  </p>
                </div>
              </div>

              {/* Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { key: 'left', label: 'Left To Do' },
                    { key: 'overdue', label: 'Overdue' },
                    { key: 'today', label: 'Today' },
                    { key: 'done', label: 'Completed' },
                    { key: 'all', label: 'All' },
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

                <button
                  type="button"
                  onClick={() => setOnlyMine((v) => !v)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                    onlyMine
                      ? 'bg-[#F0FDFA] border-[#0F766E] text-[#0F766E]'
                      : 'bg-white border-[#E7E5E4] text-[#57534E]'
                  }`}
                >
                  {onlyMine ? 'Assigned to Me' : 'Everyone'}
                </button>
              </div>

              {/* Task List */}
              {filteredTasks.length === 0 ? (
                <div className="bg-white border border-[#E7E5E4] rounded-2xl p-12 text-center">
                  <CheckCircle2 className="w-8 h-8 text-[#0F766E] mx-auto mb-2.5" />
                  <p className="text-sm font-semibold text-[#1C1917]">
                    No matching work items here
                  </p>
                  <p className="text-xs text-[#78716C] mt-1">
                    Click &ldquo;New Work&rdquo; to add a task with a deadline and reminder.
                  </p>
                </div>
              ) : (
                <div className="bg-white border border-[#E7E5E4] rounded-2xl divide-y divide-[#F0ECE6] overflow-hidden">
                  {filteredTasks.map((t) => {
                    const info = getCountdownInfo(t.dueDate, t.status);
                    const doneSubtasks = (t.subtasks || []).filter((s) => s.completed).length;
                    const totalSubtasks = (t.subtasks || []).length;

                    return (
                      <div
                        key={t._id}
                        className="px-5 py-4 flex items-start sm:items-center justify-between gap-4 hover:bg-[#FAF8F5]/70 transition"
                      >
                        <div className="flex items-start gap-3.5 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => toggleTaskDone(t)}
                            className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition cursor-pointer ${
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
                            <div className="flex items-center gap-2">
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${
                                  PRIORITY_DOT[t.priority] || PRIORITY_DOT.medium
                                }`}
                              />
                              <p
                                className={`text-sm font-semibold truncate ${
                                  t.status === 'done'
                                    ? 'line-through text-[#78716C]'
                                    : 'text-[#1C1917]'
                                }`}
                              >
                                {t.title}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-[#78716C]">
                              <span className="px-2 py-0.5 rounded bg-[#F7F5F2] text-[#57534E] font-medium text-[11px]">
                                {t.category || 'General'}
                              </span>
                              <span>{info.formattedDue}</span>
                              {totalSubtasks > 0 && (
                                <span className="font-mono-num text-[11px]">
                                  {doneSubtasks}/{totalSubtasks} steps
                                </span>
                              )}
                              {t.reminderAt && (
                                <span className="inline-flex items-center gap-1 text-[#0F766E]">
                                  <Bell className="w-3 h-3" /> Reminder
                                </span>
                              )}
                              {t.comments?.length > 0 && (
                                <span className="inline-flex items-center gap-1">
                                  <MessageSquare className="w-3 h-3" /> {t.comments.length}
                                </span>
                              )}
                            </div>
                          </button>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          {/* Assignee avatars */}
                          <div className="hidden sm:flex -space-x-1.5">
                            {(t.assignees || []).slice(0, 3).map((a) => (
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

                          {/* Countdown Pill */}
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
      </div>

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
