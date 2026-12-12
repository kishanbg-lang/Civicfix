import { useMemo, useState } from 'react';
import {
  Building2,
  Download,
  Printer,
  CheckCheck,
  Bell,
  Search,
  Save,
  Lock,
  Moon,
  Sun,
  AlertTriangle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  ALL_CATEGORY_OPTIONS,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  MUNICIPAL_DEPARTMENTS,
  STATUS_BADGE_CLASSES,
} from '../../utils/constants.js';
import {
  changeUserPassword,
  updateUserProfileInfo,
} from '../../services/authService.js';
import { getPendingAlert } from '../../utils/formatDate.js';

export function exportComplaintsToCsv(complaints = [], filename = 'civicfix-report.csv') {
  const headers = [
    'Complaint ID',
    'Title',
    'Category',
    'Priority',
    'Department',
    'Status',
    'Address',
    'Latitude',
    'Longitude',
    'Created At',
    'Updated At',
  ];

  const escapeCell = (val) => {
    const str = String(val ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = complaints.map((c) => [
    c.complaintId,
    c.title,
    c.category,
    c.priority,
    c.department,
    c.status,
    c.location?.address || '',
    c.location?.lat ?? '',
    c.location?.lng ?? '',
    c.createdAt || '',
    c.updatedAt || '',
  ]);

  const csv = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function DepartmentManagementView({
  complaints = [],
  onSelectDepartment,
  darkMode = false,
}) {
  const [search, setSearch] = useState('');

  const departments = useMemo(() => {
    const names = Array.from(
      new Set([
        ...MUNICIPAL_DEPARTMENTS,
        ...complaints.map((c) => c.department).filter(Boolean),
      ])
    );

    return names
      .filter((name) => name.toLowerCase().includes(search.toLowerCase()))
      .map((name) => {
        const items = complaints.filter((c) => c.department === name);
        const pending = items.filter(
          (c) => c.status === 'Submitted' || c.status === 'In Review'
        ).length;
        const inProgress = items.filter((c) => c.status === 'In Progress').length;
        const resolved = items.filter((c) => c.status === 'Resolved').length;
        const rate =
          items.length > 0 ? Math.round((resolved / items.length) * 100) : 0;
        const highWorkload = pending + inProgress >= 10;

        return {
          name,
          total: items.length,
          pending,
          inProgress,
          resolved,
          rate,
          highWorkload,
        };
      });
  }, [complaints, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Department Management</h2>
          <p className="text-xs text-slate-500">
            Live workload and resolution metrics grouped by municipal department.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search departments..."
            className={`w-full rounded-lg border pl-8 pr-3 py-2 text-xs ${
              darkMode
                ? 'border-slate-700 bg-slate-800 text-white'
                : 'border-slate-300 bg-white text-slate-900'
            }`}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {departments.map((dept) => (
          <div
            key={dept.name}
            className={`rounded-xl border p-5 space-y-4 ${
              darkMode
                ? 'border-slate-700 bg-slate-800'
                : 'border-slate-200 bg-white shadow-xs'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E9F5ED] text-[#176B45]">
                  <Building2 className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm">{dept.name}</h3>
                  <span className="text-xs text-slate-500">
                    {dept.total} assigned complaint(s)
                  </span>
                </div>
              </div>
              {dept.highWorkload && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                  <AlertTriangle className="h-3 w-3" />
                  High Load
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-lg bg-slate-50 dark:bg-slate-900/50 p-2">
                <div className="font-bold text-amber-600">{dept.pending}</div>
                <div className="text-[11px] text-slate-500">Pending</div>
              </div>
              <div className="rounded-lg bg-slate-50 dark:bg-slate-900/50 p-2">
                <div className="font-bold text-indigo-600">{dept.inProgress}</div>
                <div className="text-[11px] text-slate-500">In Progress</div>
              </div>
              <div className="rounded-lg bg-slate-50 dark:bg-slate-900/50 p-2">
                <div className="font-bold text-[#176B45]">{dept.resolved}</div>
                <div className="text-[11px] text-slate-500">Resolved</div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                <span>Resolution Rate</span>
                <span className="font-semibold">{dept.rate}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#176B45]"
                  style={{ width: `${dept.rate}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectDepartment && onSelectDepartment(dept.name)}
              className="w-full rounded-lg border border-emerald-300 bg-[#E9F5ED] py-2 text-xs font-semibold text-[#176B45] hover:bg-emerald-100 cursor-pointer"
            >
              View Department Complaints
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function deriveRealNotifications(complaints = []) {
  const items = [];
  complaints.forEach((c) => {
    const pendingAlert = getPendingAlert(c);
    if (pendingAlert.isOverdue) {
      items.push({
        id: `overdue-7d-${c.complaintId}`,
        complaint: c,
        type: 'Urgent',
        title: `7-Day Pending Work Alert: ${c.title}`,
        subtitle: `No progress in ${pendingAlert.daysPending} days • ${c.department || 'General'} • Citizen notified`,
        timestamp: c.updatedAt || c.createdAt,
      });
    }

    if (c.status === 'Submitted') {
      items.push({
        id: `new-${c.complaintId}`,
        complaint: c,
        type: c.priority === 'Critical' || c.priority === 'High' ? 'Urgent' : 'New',
        title:
          c.priority === 'Critical' || c.priority === 'High'
            ? `${c.priority} Priority Complaint: ${c.title}`
            : `New Complaint Submitted: ${c.title}`,
        subtitle: `${c.department} • ${c.location?.address || 'No address'}`,
        timestamp: c.createdAt,
      });
    } else if (Array.isArray(c.statusHistory) && c.statusHistory.length > 1) {
      const latest = c.statusHistory[c.statusHistory.length - 1];
      items.push({
        id: `upd-${c.complaintId}-${latest.timestamp}`,
        complaint: c,
        type: c.status === 'Resolved' ? 'Resolved' : 'Status',
        title: `Complaint ${c.status}: ${c.title}`,
        subtitle: latest.note || `Updated by ${latest.role}`,
        timestamp: latest.timestamp || c.updatedAt,
      });
    }
  });

  return items.sort((a, b) =>
    (b.timestamp || '').localeCompare(a.timestamp || '')
  );
}

export function NotificationsView({
  notifications = [],
  readIds = [],
  onMarkRead,
  onMarkAllRead,
  onOpenComplaint,
  darkMode = false,
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Notification Center</h2>
          <p className="text-xs text-slate-500">
            Real operational alerts derived from live Firestore complaints and status updates.
          </p>
        </div>

        {notifications.length > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <CheckCheck className="h-4 w-4 text-[#176B45]" />
            Mark All Read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div
          className={`rounded-xl border p-10 text-center text-sm text-slate-500 ${
            darkMode ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-white'
          }`}
        >
          <Bell className="mx-auto mb-2 h-8 w-8 text-slate-400" />
          No operational notifications yet.
        </div>
      ) : (
        <div
          className={`rounded-xl border divide-y ${
            darkMode
              ? 'border-slate-700 bg-slate-800 divide-slate-700'
              : 'border-slate-200 bg-white divide-slate-100 shadow-xs'
          }`}
        >
          {notifications.map((notif) => {
            const isRead = readIds.includes(notif.id);
            return (
              <div
                key={notif.id}
                className={`p-4 flex flex-wrap items-center justify-between gap-3 ${
                  !isRead ? 'bg-emerald-50/40 dark:bg-emerald-950/20' : ''
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {!isRead && (
                      <span className="h-2 w-2 rounded-full bg-[#176B45]" />
                    )}
                    <span className="text-xs font-semibold">{notif.title}</span>
                  </div>
                  <p className="text-xs text-slate-500">{notif.subtitle}</p>
                  {notif.timestamp && (
                    <div className="text-[11px] text-slate-400">
                      {new Date(notif.timestamp).toLocaleString()}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {!isRead && (
                    <button
                      type="button"
                      onClick={() => onMarkRead(notif.id)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 cursor-pointer"
                    >
                      Mark Read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onMarkRead(notif.id);
                      onOpenComplaint(notif.complaint);
                    }}
                    className="rounded-lg bg-[#176B45] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#125637] cursor-pointer"
                  >
                    Open Complaint
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ActivityLogsView({
  complaints = [],
  onOpenComplaint,
  darkMode = false,
}) {
  const [search, setSearch] = useState('');

  const logs = useMemo(() => {
    const entries = [];
    complaints.forEach((c) => {
      if (!Array.isArray(c.statusHistory)) return;
      c.statusHistory.forEach((entry, idx) => {
        entries.push({
          id: `${c.complaintId}-${idx}-${entry.timestamp}`,
          complaint: c,
          complaintId: c.complaintId,
          title: c.title,
          status: entry.status,
          role: entry.role,
          changedBy: entry.changedBy,
          note: entry.note,
          timestamp: entry.timestamp,
        });
      });
    });

    const q = search.trim().toLowerCase();
    return entries
      .filter(
        (e) =>
          !q ||
          e.complaintId.toLowerCase().includes(q) ||
          e.title.toLowerCase().includes(q) ||
          e.status.toLowerCase().includes(q) ||
          (e.note || '').toLowerCase().includes(q) ||
          (e.changedBy || '').toLowerCase().includes(q)
      )
      .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
  }, [complaints, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Activity & Audit Logs</h2>
          <p className="text-xs text-slate-500">
            Chronological history of real status transitions recorded in Firestore `statusHistory`.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search complaint ID, actor, note..."
            className={`w-full rounded-lg border pl-8 pr-3 py-2 text-xs ${
              darkMode
                ? 'border-slate-700 bg-slate-800 text-white'
                : 'border-slate-300 bg-white text-slate-900'
            }`}
          />
        </div>
      </div>

      <div
        className={`rounded-xl border overflow-x-auto ${
          darkMode
            ? 'border-slate-700 bg-slate-800'
            : 'border-slate-200 bg-white shadow-xs'
        }`}
      >
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Actor UID</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Complaint</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No activity logs found.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30">
                  <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                    {log.timestamp
                      ? new Date(log.timestamp).toLocaleString()
                      : '—'}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px]">
                    {log.changedBy}
                  </td>
                  <td className="px-4 py-3 uppercase font-semibold">
                    {log.role}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => onOpenComplaint(log.complaint)}
                      className="font-semibold text-[#176B45] hover:underline text-left cursor-pointer"
                    >
                      {log.title}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                        STATUS_BADGE_CLASSES[log.status] || ''
                      }`}
                    >
                      {log.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {log.note}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ReportsView({ complaints = [], darkMode = false }) {
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [department, setDepartment] = useState('');
  const [category, setCategory] = useState('');

  const filtered = useMemo(() => {
    return complaints.filter((c) => {
      if (status && c.status !== status) return false;
      if (priority && c.priority !== priority) return false;
      if (department && c.department !== department) return false;
      if (category && c.category !== category) return false;
      return true;
    });
  }, [complaints, status, priority, department, category]);

  const resolved = filtered.filter((c) => c.status === 'Resolved').length;
  const open = filtered.filter(
    (c) => c.status !== 'Resolved' && c.status !== 'Rejected'
  ).length;

  const selectClass = `rounded-lg border px-3 py-2 text-xs ${
    darkMode
      ? 'border-slate-700 bg-slate-900 text-white'
      : 'border-slate-300 bg-white text-slate-900'
  }`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Municipal Reports & Export</h2>
          <p className="text-xs text-slate-500">
            Generate filtered operational reports from authorized Firestore records.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              exportComplaintsToCsv(filtered);
              toast.success(`Exported ${filtered.length} complaint(s) to CSV.`);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#125637] cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </button>
        </div>
      </div>

      <div
        className={`rounded-xl border p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 ${
          darkMode ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-white'
        }`}
      >
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className={selectClass}
        >
          <option value="">All Statuses</option>
          {COMPLAINT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className={selectClass}
        >
          <option value="">All Priorities</option>
          {COMPLAINT_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <select
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          className={selectClass}
        >
          <option value="">All Departments</option>
          {MUNICIPAL_DEPARTMENTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className={selectClass}
        >
          <option value="">All Categories</option>
          {ALL_CATEGORY_OPTIONS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div
        className={`rounded-xl border p-6 space-y-4 ${
          darkMode ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-white'
        }`}
      >
        <div className="flex flex-wrap justify-between gap-2 border-b border-slate-200 dark:border-slate-700 pb-4">
          <div>
            <h3 className="text-base font-bold">CivicFix Operational Summary Report</h3>
            <p className="text-xs text-slate-500">
              Generated on {new Date().toLocaleString()}
            </p>
          </div>
          <div className="flex gap-4 text-xs">
            <div>
              <span className="text-slate-500">Total:</span>{' '}
              <span className="font-bold">{filtered.length}</span>
            </div>
            <div>
              <span className="text-slate-500">Open:</span>{' '}
              <span className="font-bold text-amber-600">{open}</span>
            </div>
            <div>
              <span className="text-slate-500">Resolved:</span>{' '}
              <span className="font-bold text-[#176B45]">{resolved}</span>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-700 text-slate-500 uppercase">
              <tr>
                <th className="py-2 pr-4">ID</th>
                <th className="py-2 pr-4">Title</th>
                <th className="py-2 pr-4">Category</th>
                <th className="py-2 pr-4">Department</th>
                <th className="py-2 pr-4">Priority</th>
                <th className="py-2 pr-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {filtered.map((item) => (
                <tr key={item.complaintId}>
                  <td className="py-2 pr-4 font-mono">{item.complaintId.slice(0, 10)}</td>
                  <td className="py-2 pr-4 font-medium">{item.title}</td>
                  <td className="py-2 pr-4">{item.category}</td>
                  <td className="py-2 pr-4">{item.department}</td>
                  <td className="py-2 pr-4">{item.priority}</td>
                  <td className="py-2 pr-4">{item.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminSettingsView({
  profile,
  onProfileRefreshed,
  darkMode,
  onToggleDarkMode,
  pageSize,
  onPageSizeChange,
}) {
  const [displayName, setDisplayName] = useState(profile?.name || '');
  const [savingName, setSavingName] = useState(false);

  const [confirmPassword, setConfirmPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);

  const cardClass = `rounded-xl border p-5 space-y-4 ${
    darkMode
      ? 'border-slate-700 bg-slate-800 text-slate-100'
      : 'border-slate-200 bg-white text-slate-900 shadow-xs'
  }`;

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingName(true);
    try {
      await updateUserProfileInfo({ name: displayName });
      await onProfileRefreshed();
      toast.success('Admin profile updated.');
    } catch (err) {
      toast.error(err.message || 'Failed to update profile.');
    } finally {
      setSavingName(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setUpdatingPassword(true);
    try {
      await changeUserPassword(newPassword);
      setConfirmPassword('');
      setNewPassword('');
      toast.success('Password updated successfully.');
    } catch (err) {
      toast.error(err.message || 'Failed to update password.');
    } finally {
      setUpdatingPassword(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-lg font-bold">Admin Settings & Preferences</h2>
        <p className="text-xs text-slate-500">
          Manage your profile, dashboard display preferences, and Firebase account security.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form onSubmit={handleSaveProfile} className={cardClass}>
          <h3 className="text-sm font-semibold">Profile Settings</h3>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className={`w-full rounded-lg border px-3 py-2 text-sm ${
                darkMode
                  ? 'border-slate-700 bg-slate-900 text-white'
                  : 'border-slate-300 bg-white text-slate-900'
              }`}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Admin Email
            </label>
            <input
              type="email"
              disabled
              value={profile?.email || ''}
              className="w-full rounded-lg border border-slate-200 bg-slate-100 dark:bg-slate-900/40 dark:border-slate-700 px-3 py-2 text-sm text-slate-500"
            />
          </div>
          <button
            type="submit"
            disabled={savingName}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#125637] cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            {savingName ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        <div className={cardClass}>
          <h3 className="text-sm font-semibold">Appearance & Table Preferences</h3>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-medium">Theme Mode</div>
              <div className="text-[11px] text-slate-500">
                Switch between light and dark dashboard surfaces
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              {darkMode ? 'Light Mode' : 'Dark Mode'}
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Default Complaints Table Page Size
            </label>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className={`w-full rounded-lg border px-3 py-2 text-sm ${
                darkMode
                  ? 'border-slate-700 bg-slate-900 text-white'
                  : 'border-slate-300 bg-white text-slate-900'
              }`}
            >
              <option value={10}>10 complaints per page</option>
              <option value={20}>20 complaints per page</option>
              <option value={50}>50 complaints per page</option>
            </select>
          </div>
        </div>
      </div>

      <form onSubmit={handlePasswordChange} className={cardClass}>
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-[#176B45]" />
          <h3 className="text-sm font-semibold">Security: Change Password</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (min 6 chars)"
            className={`rounded-lg border px-3 py-2 text-sm ${
              darkMode
                ? 'border-slate-700 bg-slate-900 text-white'
                : 'border-slate-300 bg-white text-slate-900'
            }`}
          />
          <input
            type="password"
            required
            minLength={6}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm new password"
            className={`rounded-lg border px-3 py-2 text-sm ${
              darkMode
                ? 'border-slate-700 bg-slate-900 text-white'
                : 'border-slate-300 bg-white text-slate-900'
            }`}
          />
        </div>
        <button
          type="submit"
          disabled={updatingPassword}
          className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
        >
          {updatingPassword ? 'Updating Password...' : 'Update Password'}
        </button>
      </form>
    </div>
  );
}
