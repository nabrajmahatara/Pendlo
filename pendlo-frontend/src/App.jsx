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
  Plus,
  Sparkles,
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
  overdue: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
  today: 'bg-[#FFF3C4] text-[#2B2D26] border-[#F3D98B]',
  soon: 'bg-[#F4F1EA] text-[#2B2D26] border-[#E5E1D8]',
  later: 'bg-[#FAF8F5] text-[#5C5E54] border-[#E5E1D8]',
  none: 'bg-[#FAF8F5] text-[#6B6D62] border-[#E5E1D8]',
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
  const [showCompleted, setShowCompleted] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [peakToast, setPeakToast] = useState('');

  // Quick-Add state (Doherty + Fitts)
  const [quickTitle, setQuickTitle] = useState('');
  const [quickDue, setQuickDue] = useState('');
  const [quickRemind, setQuickRemind] = useState(true);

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

  // Goal-Gradient & Miller's Law grouping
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
        { id: 'overdue', title: 'Overdue', items: overdue, highlight: 'text-[#B91C1C]' },
        { id: 'today', title: 'Due Today', items: today, highlight: 'text-[#2B2D26]' },
        { id: 'upcoming', title: 'Next Days', items: upcoming, highlight: 'text-[#5C5E54]' },
        { id: 'anytime', title: 'Anytime', items: anytime, highlight: 'text-[#6B6D62]' },
      ],
      completedTasks: done,
    };
  }, [tasks]);

  function showPeakFeedback(msg) {
    setPeakToast(msg);
    setTimeout(() => setPeakToast(''), 2400);
  }

  // Doherty Threshold: instant optimistic add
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

  // Doherty Threshold + Peak-End: instant toggle + reward toast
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
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F5] text-sm font-medium text-[#5C5E54]">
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
    <div className="min-h-screen bg-[#FAF8F5] text-[#2B2D26] flex flex-col">
      {/* Top Header (Jakob's Law: clean, predictable, spacious) */}
      <header className="sticky top-0 z-30 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#E5E1D8]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Logo size={28} />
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
              className="min-h-[38px] max-w-[145px] sm:max-w-[200px] truncate text-xs font-semibold bg-white border border-[#E5E1D8] rounded-xl px-3 py-1.5 text-[#2B2D26] focus:outline-none focus:border-[#2B2D26] cursor-pointer"
            >
              {workspaces.map((ws) => (
                <option key={ws._id} value={ws._id}>
                  {ws.name}
                </option>
              ))}
              <option value="__new__">+ New / Join Team</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallPwa}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFF3C4] border border-[#F3D98B] text-[#2B2D26] text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Install App</span>
              </button>
            )}

            <div
              title={`${user.name} (${user.email})`}
              className="w-8 h-8 rounded-full text-xs font-bold bg-[#2B2D26] text-[#FFF3C4] flex items-center justify-center shrink-0"
            >
              {user.name?.[0]?.toUpperCase()}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-[#6B6D62] hover:text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Desktop / Laptop Clear 4-Tab Bar (Fitts's + Hick's Law) */}
        <div className="hidden md:block border-t border-[#ECE8DF] bg-[#F4F1EA]/70">
          <div className="max-w-3xl mx-auto px-6 py-2 grid grid-cols-4 gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[42px] flex items-center justify-center gap-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#2B2D26] text-[#FAF8F5] shadow-sm'
                      : 'text-[#5C5E54] hover:bg-white hover:text-[#2B2D26]'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-[#FFF3C4]' : ''}`} />
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge !== null && (
                    <span
                      className={`font-mono-num text-[11px] px-1.5 py-0.5 rounded-full ${
                        active
                          ? 'bg-[#FFF3C4] text-[#2B2D26]'
                          : 'bg-[#E5E1D8] text-[#2B2D26]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 pt-5 pb-28 md:pb-12">
        {activeTab === 'todo' && (
          <div className="space-y-5">
            {/* Goal-Gradient Progress Card */}
            <div className="bg-white border border-[#E5E1D8] rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#6B6D62]">
                    {activeWorkspace?.name || 'Workspace'} Progress
                  </p>
                  <p className="text-sm font-semibold text-[#2B2D26] mt-0.5">
                    {leftCount === 0 && totalCount > 0
                      ? 'All work completed!'
                      : `${leftCount} ${leftCount === 1 ? 'task' : 'tasks'} left to do`}
                  </p>
                </div>
                <span className="font-mono-num text-sm font-bold px-3 py-1 rounded-full bg-[#FFF3C4] border border-[#F3D98B] text-[#2B2D26]">
                  {doneCount}/{totalCount} · {progressPct}%
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#F2EFE8] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#2B2D26] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Quick-Add Bar (Fitts's + Von Restorff) */}
            <form
              onSubmit={handleQuickAdd}
              className="bg-white border border-[#E5E1D8] rounded-2xl p-3.5 sm:p-4 shadow-[0_2px_10px_rgba(43,45,38,0.03)] space-y-3"
            >
              <div className="flex gap-2">
                <input
                  type="text"
                  value={quickTitle}
                  onChange={(e) => setQuickTitle(e.target.value)}
                  placeholder="What work do you need to finish?"
                  className="flex-1 min-w-0 min-h-[46px] px-4 py-2.5 text-sm bg-[#FAF8F5] border border-[#E5E1D8] rounded-xl focus:outline-none focus:border-[#2B2D26] focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={!quickTitle.trim()}
                  className="min-h-[46px] px-5 py-2.5 bg-[#2B2D26] hover:bg-[#3B3E35] disabled:opacity-45 text-[#FAF8F5] text-sm font-semibold rounded-xl inline-flex items-center gap-1.5 shrink-0 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#FFF3C4]" />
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
                    className="min-h-[38px] px-3 py-1.5 text-xs bg-[#FAF8F5] border border-[#E5E1D8] rounded-lg focus:outline-none focus:border-[#2B2D26]"
                  />
                  {quickDue && (
                    <button
                      type="button"
                      onClick={() => setQuickRemind((r) => !r)}
                      className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                        quickRemind
                          ? 'bg-[#FFF3C4] border-[#F3D98B] text-[#2B2D26]'
                          : 'bg-[#FAF8F5] border-[#E5E1D8] text-[#6B6D62]'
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
                  className="min-h-[38px] px-2.5 text-xs font-semibold text-[#5C5E54] hover:text-[#2B2D26] cursor-pointer"
                >
                  + Subtasks & Team
                </button>
              </div>
            </form>

            {/* Miller's Law Chunked Task Groups */}
            {leftCount === 0 ? (
              <div className="bg-[#FFF3C4]/60 border border-[#F3D98B] rounded-2xl p-8 text-center animate-pop-in">
                <Sparkles className="w-7 h-7 text-[#2B2D26] mx-auto mb-2" />
                <p className="text-base font-bold text-[#2B2D26]">
                  All caught up!
                </p>
                <p className="text-xs text-[#5C5E54] mt-1">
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
                      className="bg-white border border-[#E5E1D8] rounded-2xl overflow-hidden"
                    >
                      <div className="px-4 py-2.5 bg-[#F4F1EA] border-b border-[#E5E1D8] flex items-center justify-between">
                        <span className={`text-xs font-bold uppercase tracking-wider ${group.highlight}`}>
                          {group.title}
                        </span>
                        <span className="font-mono-num text-xs font-semibold text-[#6B6D62]">
                          {group.items.length}
                        </span>
                      </div>

                      <div className="divide-y divide-[#F0ECE4]">
                        {group.items.map((t) => {
                          const info = getCountdownInfo(t.dueDate, t.status);
                          const doneSub = (t.subtasks || []).filter((s) => s.completed).length;
                          const totalSub = (t.subtasks || []).length;

                          return (
                            <div
                              key={t._id}
                              className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#FAF8F5] transition min-h-[58px]"
                            >
                              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                                <button
                                  type="button"
                                  onClick={() => toggleTaskDone(t)}
                                  aria-label="Mark task done"
                                  className="w-6 h-6 rounded-lg border-2 border-[#C7C2B6] hover:border-[#2B2D26] bg-white flex items-center justify-center shrink-0 transition cursor-pointer"
                                />

                                <button
                                  type="button"
                                  onClick={() => setTaskModal({ task: t })}
                                  className="text-left min-w-0 flex-1 py-1 cursor-pointer"
                                >
                                  <p className="text-sm font-semibold text-[#2B2D26] truncate">
                                    {t.title}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-2.5 mt-0.5 text-[11px] text-[#6B6D62]">
                                    <span>{info.formattedDue}</span>
                                    {totalSub > 0 && (
                                      <span className="font-mono-num">
                                        {doneSub}/{totalSub} steps
                                      </span>
                                    )}
                                    {t.reminderAt && (
                                      <span className="inline-flex items-center gap-0.5 text-[#2B2D26] font-medium">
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
                                      className="w-6 h-6 rounded-full ring-2 ring-white bg-[#2B2D26] text-[#FFF3C4] text-[10px] font-bold flex items-center justify-center"
                                    >
                                      {a.name?.[0]?.toUpperCase()}
                                    </div>
                                  ))}
                                </div>

                                <span
                                  className={`font-mono-num text-[11px] font-bold px-2.5 py-1 rounded-lg border ${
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

            {/* Collapsible Completed Section (Hick's Law: out of the way until needed) */}
            {completedTasks.length > 0 && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowCompleted((v) => !v)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F2EFE8] hover:bg-[#E5E1D8] text-xs font-semibold text-[#5C5E54] cursor-pointer"
                >
                  {showCompleted
                    ? `Hide Completed (${completedTasks.length})`
                    : `Show Completed (${completedTasks.length})`}
                </button>

                {showCompleted && (
                  <div className="mt-2.5 bg-white border border-[#E5E1D8] rounded-2xl divide-y divide-[#F0ECE4] overflow-hidden">
                    {completedTasks.map((t) => (
                      <div
                        key={t._id}
                        className="px-4 py-3 flex items-center justify-between gap-3 min-h-[52px]"
                      >
                        <div className="flex items-center gap-3.5 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => toggleTaskDone(t)}
                            className="w-6 h-6 rounded-lg bg-[#2B2D26] border-2 border-[#2B2D26] text-[#FFF3C4] flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setTaskModal({ task: t })}
                            className="text-left min-w-0 flex-1 cursor-pointer"
                          >
                            <p className="text-sm font-medium line-through text-[#6B6D62] truncate">
                              {t.title}
                            </p>
                          </button>
                        </div>
                        <span className="font-mono-num text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]">
                          Done
                        </span>
                      </div>
                    ))}
                  </div>
                )}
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

      {/* Peak-End Celebratory Toast */}
      {peakToast && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-40 px-4 py-2.5 rounded-full bg-[#2B2D26] text-[#FFF3C4] text-xs font-semibold shadow-lg flex items-center gap-2 animate-pop-in">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{peakToast}</span>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar (Fitts's Law: thumb zone, 4 clear targets) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FAF8F5]/95 backdrop-blur-md border-t border-[#E5E1D8] pb-[env(safe-area-inset-bottom)]">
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
                  active
                    ? 'bg-[#2B2D26] text-[#FFF3C4]'
                    : 'text-[#6B6D62] hover:text-[#2B2D26]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
                {item.badge !== undefined && item.badge !== null && item.badge > 0 && (
                  <span
                    className={`absolute top-1 right-2.5 font-mono-num text-[9px] px-1.5 rounded-full font-bold ${
                      active ? 'bg-[#FFF3C4] text-[#2B2D26]' : 'bg-[#2B2D26] text-[#FFF3C4]'
                    }`}
                  >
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
