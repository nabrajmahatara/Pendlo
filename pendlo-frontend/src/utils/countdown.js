export function getCountdownInfo(dueDate, status) {
  if (status === 'done') {
    return {
      label: 'Done',
      urgency: 'done',
      daysLeft: null,
      formattedDue: dueDate ? formatShortDateTime(dueDate) : 'Completed',
    };
  }

  if (!dueDate) {
    return {
      label: 'No deadline',
      urgency: 'none',
      daysLeft: null,
      formattedDue: 'Flexible',
    };
  }

  const now = new Date();
  const due = new Date(dueDate);
  const diffMs = due.getTime() - now.getTime();
  const diffHours = Math.round(diffMs / (1000 * 60 * 60));
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfDueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate());
  const calendarDayDiff = Math.round((startOfDueDay - startOfToday) / (1000 * 60 * 60 * 24));

  if (diffMs < 0) {
    const overdueDays = Math.abs(calendarDayDiff);
    const label =
      overdueDays >= 1
        ? `${overdueDays}d overdue`
        : `${Math.max(1, Math.abs(diffHours))}h overdue`;
    return {
      label,
      urgency: 'overdue',
      daysLeft: -overdueDays,
      formattedDue: formatShortDateTime(due),
    };
  }

  if (calendarDayDiff === 0) {
    const hrs = Math.max(1, Math.floor(diffMs / (1000 * 60 * 60)));
    const mins = Math.max(1, Math.floor(diffMs / (1000 * 60)));
    const label = diffMs < 3600000 ? `Due in ${mins}m` : `Today · ${hrs}h left`;
    return {
      label,
      urgency: 'today',
      daysLeft: 0,
      formattedDue: formatShortDateTime(due),
    };
  }

  if (calendarDayDiff === 1) {
    return {
      label: '1d left · Tomorrow',
      urgency: 'soon',
      daysLeft: 1,
      formattedDue: formatShortDateTime(due),
    };
  }

  return {
    label: `${calendarDayDiff}d left`,
    urgency: calendarDayDiff <= 3 ? 'soon' : 'later',
    daysLeft: calendarDayDiff,
    formattedDue: formatShortDateTime(due),
  };
}

export function formatShortDateTime(dateInput) {
  const d = new Date(dateInput);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function toDateTimeLocalValue(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}
