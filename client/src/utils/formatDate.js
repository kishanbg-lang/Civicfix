export function parseTimestamp(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value === 'object' && typeof value.toDate === 'function') {
    return value.toDate();
  }
  if (typeof value === 'object' && typeof value._seconds === 'number') {
    return new Date(value._seconds * 1000);
  }
  if (typeof value === 'object' && typeof value.seconds === 'number') {
    return new Date(value.seconds * 1000);
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDate(value) {
  const date = parseTimestamp(value);
  if (!date) return '—';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(value) {
  const date = parseTimestamp(value);
  if (!date) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function getPendingAlert(complaint) {
  if (complaint?.pendingAlert && typeof complaint.pendingAlert.isOverdue === 'boolean') {
    return complaint.pendingAlert;
  }

  const status = complaint?.status || 'Submitted';
  if (status === 'Resolved' || status === 'Rejected') {
    return { isOverdue: false, daysPending: 0, adminMessage: null, citizenMessage: null };
  }

  const refDate = parseTimestamp(complaint?.updatedAt) || parseTimestamp(complaint?.createdAt);
  if (!refDate) {
    return { isOverdue: false, daysPending: 0, adminMessage: null, citizenMessage: null };
  }

  const daysPending = Math.max(0, Math.floor((Date.now() - refDate.getTime()) / MS_PER_DAY));
  if (daysPending < 7) {
    return { isOverdue: false, daysPending, adminMessage: null, citizenMessage: null };
  }

  return {
    isOverdue: true,
    daysPending,
    adminMessage: `Alert: Complaint has not progressed in ${daysPending} days.`,
    citizenMessage: `Pending Work Alert: Your complaint has not progressed in ${daysPending} days. The administrator has been notified about this pending work.`,
  };
}
