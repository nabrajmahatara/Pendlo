import { useCallback, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import {
  Bell,
  CalendarClock,
  Check,
  Download,
  ListTodo,
  LogOut,
  MessageSquare,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';
import { API_BASE, apiRequest, getToken, setToken } from './api/client';
import { getCountdownInfo } from './utils/countdown';
import { registerServiceWorker } from './utils/push';
import { applyTheme, getInitialTheme } from './utils/theme';
import Logo from './components/Logo';
import AuthView from './components/AuthView';
import TaskModal from './components/TaskModal';
import WorkspaceModal from './components/WorkspaceModal';
import TimelineView from './components/TimelineView';
import TeamView from './components/TeamView';
import NotificationsView from './components/NotificationsView';
import AccountModal from './components/AccountModal';

const URGENCY_STYLES = {
  overdue: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA] dark:bg-[#3B1818] dark:text-[#FCA5A5] dark:border-[#7F1D1D]',
  today: 'badge-butter border',
  soon: 'surface-nav text-ink border-line border',
  later: 'surface-input text-muted border-line border',
  none: 'surface-input text-subtle border-line border',
  done: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0] dark:bg-[#142D22] dark:text-[#6EE7B7] dark:border-[#065F46]',
};

export default function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [workspaces, setWorkspaces] = useState([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [channels, setChannels] = useState({});

  const [activeTab, setActiveTab] = useState('todo');
  const [showCompleted, setShowCompleted] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [peakToast, setPeakToast] = useState('');

  const [quickTitle, setQuickTitle] = useState('');
  const [quickDue, setQuickDue] = useState('');
  const [quickRemind, setQuickRemind] = useState(true);

  const [taskModal, setTaskModal] = useState(null);
  const [workspaceModal, setWorkspaceModal] = useState(null);
  const [accountModal, setAccountModal] = useState(false);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  function toggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }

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

  const { totalCount, doneCount, leftCount, progressPct, groups, completedTasks } = useMemo(() => {
    const overdue = [];
    const today = [];
    const upcoming = [];
    const anytime = [];
    const done = [];

    for (const t of tasks) {
      if (t.status === 'done') {
        done.push(t);
        continue;
      }
      const info = getCountdownInfo(t.dueDate, t.status);
      if (info.urgency === 'overdue') overdue.push(t);
      else if (info.urgency === 'today') today.push(t);
      else if (info.urgency === 'soon' || info.urgency === 'later') upcoming.push(t);
      else anytime.push(t);
    }

    const total = tasks.length;
    const completed = done.length;
    const left = total - completed;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

    return {
      totalCount: total,
      doneCount: completed,
      leftCount: left,
      progressPct: pct,
      groups: [
        { id: 'overdue', title: 'Overdue', items: overdue, highlight: 'text-[#B91C1C] dark:text-[#FCA5A5]' },
        { id: 'today', title: 'Due Today', items: today, highlight: 'text-ink' },
        { id: 'upcoming', title: 'Next Days', items: upcoming, highlight: 'text-muted' },
        { id: 'anytime', title: 'Anytime', items: anytime, highlight: 'text-subtle' },
      ],
      completedTasks: done,
    };
  }, [tasks]);

  function showPeakFeedback(msg) {
    setPeakToast(msg);
    setTimeout(() => setPeakToast(''), 2400);
  }

  async function handleQuickAdd(e) {
    e.preventDefault();
    if (!quickTitle.trim() || !activeWorkspace?._id) return;

    const tempId = `temp-${Date.now()}`;
    const dueIso = quickDue ? new Date(quickDue).toISOString() : null;
    const reminderIso =
      quickDue && quickRemind
        ? new Date(new Date(quickDue).getTime() - 3600000).toISOString()
        : null;

    const optimistic = {
      _id: tempId,
      workspaceId: activeWorkspace._id,
      title: quickTitle.trim(),
      status: 'todo',
      dueDate: dueIso,
      reminderAt: reminderIso,
      subtasks: [],
      assignees: [user],
      comments: [],
    };

    setTasks((prev) => [optimistic, ...prev]);
    setQuickTitle('');
    setQuickDue('');

    try {
      const data = await apiRequest('/api/tasks', {
        method: 'POST',
        body: JSON.stringify({
          workspaceId: activeWorkspace._id,
          title: optimistic.title,
          dueDate: dueIso,
          reminderAt: reminderIso,
        }),
      });
      setTasks((prev) => prev.map((t) => (t._id === tempId ? data.task : t)));
    } catch {
      setTasks((prev) => prev.filter((t) => t._id !== tempId));
    }
  }

  async function toggleTaskDone(task) {
    const nextStatus = task.status === 'done' ? 'todo' : 'done';
    setTasks((prev) =>
      prev.map((t) => (t._id === task._id ? { ...t, status: nextStatus } : t))
    );

    if (nextStatus === 'done') {
      const remainingAfter = Math.max(0, leftCount - 1);
      showPeakFeedback(
        remainingAfter === 0
          ? 'All caught up! Nothing left to do.'
          : `Completed "${task.title}" · ${remainingAfter} left`
      );
    }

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
      <div className="min-h-screen flex items-center justify-center surface-canvas text-sm font-medium text-muted">
        Loading Pendlo...
      </div>
    );
  }

  if (!user) {
    return <AuthView onAuthSuccess={(u) => setUser(u)} />;
  }

  const navItems = [
    { id: 'todo', label: 'Tasks', icon: ListTodo, badge: leftCount },
    { id: 'timeline', label: 'Timeline', icon: CalendarClock },
    { id: 'team', label: 'Team', icon: Users },
    {
      id: 'notifications',
      label: 'Alerts',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : null,
    },
  ];

  return (
    <div className="min-h-screen surface-canvas flex flex-col">
      {/* Level 1 Header */}
      <header className="sticky top-0 z-30 surface-nav border-b backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 md:flex-initial">
            <Logo size={28} compactOnMobile />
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
              className="min-h-[38px] min-w-0 w-full max-w-[165px] sm:max-w-[200px] truncate text-xs font-semibold surface-card border rounded-xl px-2.5 sm:px-3 py-1.5 text-ink focus:outline-none cursor-pointer"
            >
              {workspaces.map((ws) => (
                <option key={ws._id} value={ws._id}>
                  {ws.name}
                </option>
              ))}
              <option value="__new__">+ New / Join Team</option>
            </select>
          </div>

          {/* Desktop / Laptop Inline 4-Tab Bar */}
          <nav className="hidden md:flex items-center gap-1.5 surface-card border p-1 rounded-xl">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[36px] px-3.5 flex items-center justify-center gap-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'btn-primary shadow-sm'
                      : 'text-muted hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge !== null && (
                    <span className="font-mono-num text-[10px] px-1.5 py-0.2 rounded-full badge-butter border">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallPwa}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl badge-butter border text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Install</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle dark mode"
              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl surface-card border text-ink cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#FFF3C4]" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setAccountModal(true)}
              title="Account Details"
              className="min-h-[38px] inline-flex items-center gap-2 p-1 sm:pl-1.5 sm:pr-3 rounded-full surface-card border hover:opacity-90 transition cursor-pointer"
            >
              <span className="w-7 h-7 rounded-full text-xs font-bold btn-primary flex items-center justify-center shrink-0">
                {user.name?.[0]?.toUpperCase()}
              </span>
              <span className="hidden sm:inline text-xs font-semibold text-ink max-w-[110px] truncate">
                {user.name?.split(' ')[0]}
              </span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              className="hidden sm:inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl text-subtle hover:text-[#B91C1C] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content (Full-width responsive container for phones, laptops & PCs) */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 md:pb-12">
        {activeTab === 'todo' && (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Left / Primary Work Column */}
            <div className="lg:col-span-8 space-y-5">
              {/* Quick-Add Card */}
              <form
                onSubmit={handleQuickAdd}
                className="surface-card border rounded-2xl p-3.5 sm:p-4 space-y-3"
              >
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={quickTitle}
                    onChange={(e) => setQuickTitle(e.target.value)}
                    placeholder="What work do you need to finish?"
                    className="flex-1 min-w-0 min-h-[46px] px-4 py-2.5 text-sm surface-input border rounded-xl focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!quickTitle.trim()}
                    className="min-h-[46px] px-5 py-2.5 btn-primary disabled:opacity-45 text-sm font-semibold rounded-xl inline-flex items-center gap-1.5 shrink-0 transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="datetime-local"
                      value={quickDue}
                      onChange={(e) => setQuickDue(e.target.value)}
                      aria-label="Due date and time"
                      className="min-h-[38px] px-3 py-1.5 text-xs surface-input border rounded-lg focus:outline-none"
                    />
                    {quickDue && (
                      <button
                        type="button"
                        onClick={() => setQuickRemind((r) => !r)}
                        className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                          quickRemind ? 'badge-butter' : 'surface-input text-subtle'
                        }`}
                      >
                        <Bell className="w-3.5 h-3.5" />
                        {quickRemind ? 'Remind 1h before' : 'No reminder'}
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setTaskModal({ task: null })}
                    className="min-h-[38px] px-2.5 text-xs font-semibold text-muted hover:text-ink cursor-pointer"
                  >
                    + Subtasks & Team
                  </button>
                </div>
              </form>

              {/* Miller's Law Chunked Task Groups */}
              {leftCount === 0 ? (
                <div className="surface-card border rounded-2xl p-8 text-center animate-pop-in">
                  <div className="w-11 h-11 rounded-2xl badge-butter border flex items-center justify-center mx-auto mb-3">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <p className="text-base font-bold text-ink">All caught up!</p>
                  <p className="text-xs text-subtle mt-1">
                    You have zero pending work left here. Add a new task above whenever you&apos;re ready.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {groups
                    .filter((g) => g.items.length > 0)
                    .map((group) => (
                      <section
                        key={group.id}
                        className="surface-card border rounded-2xl overflow-hidden"
                      >
                        <div className="px-4 py-2.5 surface-nav border-b flex items-center justify-between">
                          <span className={`text-xs font-bold uppercase tracking-wider ${group.highlight}`}>
                            {group.title}
                          </span>
                          <span className="font-mono-num text-xs font-semibold text-subtle">
                            {group.items.length}
                          </span>
                        </div>

                        <div className="divide-y divide-subtle">
                          {group.items.map((t) => {
                            const info = getCountdownInfo(t.dueDate, t.status);
                            const doneSub = (t.subtasks || []).filter((s) => s.completed).length;
                            const totalSub = (t.subtasks || []).length;

                            return (
                              <div
                                key={t._id}
                                className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition min-h-[58px]"
                              >
                                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                                  <button
                                    type="button"
                                    onClick={() => toggleTaskDone(t)}
                                    aria-label="Mark task done"
                                    className="w-6 h-6 rounded-lg border-2 border-[#C7C2B6] dark:border-[#5C5E54] hover:border-[#2B2D26] dark:hover:border-[#FFF3C4] flex items-center justify-center shrink-0 transition cursor-pointer"
                                  />

                                  <button
                                    type="button"
                                    onClick={() => setTaskModal({ task: t })}
                                    className="text-left min-w-0 flex-1 py-1 cursor-pointer"
                                  >
                                    <p className="text-sm font-semibold text-ink truncate">
                                      {t.title}
                                    </p>
                                    <div className="flex flex-wrap items-center gap-2.5 mt-0.5 text-[11px] text-subtle">
                                      <span>{info.formattedDue}</span>
                                      {totalSub > 0 && (
                                        <span className="font-mono-num">
                                          {doneSub}/{totalSub} steps
                                        </span>
                                      )}
                                      {t.reminderAt && (
                                        <span className="inline-flex items-center gap-0.5 text-ink font-medium">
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
                                        className="w-6 h-6 rounded-full ring-2 ring-white dark:ring-[#23251F] btn-primary text-[10px] font-bold flex items-center justify-center"
                                      >
                                        {a.name?.[0]?.toUpperCase()}
                                      </div>
                                    ))}
                                  </div>

                                  <span
                                    className={`font-mono-num text-[11px] font-bold px-2.5 py-1 rounded-lg ${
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
                      </section>
                    ))}
                </div>
              )}

              {completedTasks.length > 0 && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowCompleted((v) => !v)}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl surface-nav border text-xs font-semibold text-muted cursor-pointer"
                  >
                    {showCompleted
                      ? `Hide Completed (${completedTasks.length})`
                      : `Show Completed (${completedTasks.length})`}
                  </button>

                  {showCompleted && (
                    <div className="mt-2.5 surface-card border rounded-2xl divide-y divide-subtle overflow-hidden">
                      {completedTasks.map((t) => (
                        <div
                          key={t._id}
                          className="px-4 py-3 flex items-center justify-between gap-3 min-h-[52px]"
                        >
                          <div className="flex items-center gap-3.5 min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => toggleTaskDone(t)}
                              className="w-6 h-6 rounded-lg btn-primary flex items-center justify-center shrink-0 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setTaskModal({ task: t })}
                              className="text-left min-w-0 flex-1 cursor-pointer"
                            >
                              <p className="text-sm font-medium line-through text-subtle truncate">
                                {t.title}
                              </p>
                            </button>
                          </div>
                          <span className={`font-mono-num text-[11px] font-semibold px-2.5 py-1 rounded-lg border ${URGENCY_STYLES.done}`}>
                            Done
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Summary & Team Column on Laptops/PCs */}
            <aside className="lg:col-span-4 space-y-4">
              {/* Goal-Gradient Progress Card */}
              <div className="surface-card border rounded-2xl p-5">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-subtle">
                    Progress
                  </p>
                  <span className="font-mono-num text-xs font-bold px-2.5 py-1 rounded-full badge-butter border">
                    {doneCount}/{totalCount} · {progressPct}%
                  </span>
                </div>
                <p className="text-sm font-semibold text-ink mb-3">
                  {leftCount === 0 && totalCount > 0
                    ? 'All work completed!'
                    : `${leftCount} ${leftCount === 1 ? 'task' : 'tasks'} left to do`}
                </p>
                <div className="h-2.5 w-full rounded-full surface-nav overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#2B2D26] dark:bg-[#FFF3C4] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              {/* At-a-Glance Breakdown */}
              <div className="surface-card border rounded-2xl p-5 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-subtle">
                  Breakdown
                </p>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="surface-nav border rounded-xl p-2.5">
                    <p className="font-mono-num text-base font-bold text-[#B91C1C] dark:text-[#FCA5A5]">
                      {groups[0].items.length}
                    </p>
                    <p className="text-[11px] text-subtle mt-0.5">Overdue</p>
                  </div>
                  <div className="surface-nav border rounded-xl p-2.5">
                    <p className="font-mono-num text-base font-bold text-ink">
                      {groups[1].items.length}
                    </p>
                    <p className="text-[11px] text-subtle mt-0.5">Today</p>
                  </div>
                  <div className="surface-nav border rounded-xl p-2.5">
                    <p className="font-mono-num text-base font-bold text-muted">
                      {groups[2].items.length + groups[3].items.length}
                    </p>
                    <p className="text-[11px] text-subtle mt-0.5">Later</p>
                  </div>
                </div>
              </div>

              {/* Team Snapshot */}
              <div className="surface-card border rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-subtle">
                    Teammates ({activeWorkspace?.members?.length || 1})
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('team')}
                    className="text-xs font-semibold text-ink hover:underline cursor-pointer"
                  >
                    Manage
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(activeWorkspace?.members || []).map((m) => {
                    const u = m.userId;
                    if (!u) return null;
                    return (
                      <div
                        key={u._id}
                        className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-full surface-nav border text-xs font-medium text-ink"
                      >
                        <span className="w-5 h-5 rounded-full btn-primary text-[10px] font-bold flex items-center justify-center">
                          {u.name?.[0]?.toUpperCase()}
                        </span>
                        <span>{u.name.split(' ')[0]}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </aside>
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

      {/* Level 3 Popup Toast */}
      {peakToast && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-40 px-4 py-2.5 rounded-full surface-popup border text-ink text-xs font-semibold shadow-xl flex items-center gap-2 animate-pop-in">
          <Sparkles className="w-3.5 h-3.5 text-[#D97706] dark:text-[#FFF3C4]" />
          <span>{peakToast}</span>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 surface-nav border-t backdrop-blur-md pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-4 h-16 px-2 gap-1 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition cursor-pointer ${
                  active ? 'btn-primary' : 'text-subtle'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
                {item.badge !== undefined && item.badge !== null && item.badge > 0 && (
                  <span className="absolute top-1 right-2.5 font-mono-num text-[9px] px-1.5 rounded-full font-bold badge-butter border">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Level 3 Popups / Modals */}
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

      {accountModal && (
        <AccountModal
          user={user}
          onUserUpdated={setUser}
          onLogout={() => {
            setAccountModal(false);
            handleLogout();
          }}
          onClose={() => setAccountModal(false)}
        />
      )}
    </div>
  );
}
