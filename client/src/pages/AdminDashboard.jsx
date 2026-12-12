import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Building2,
  BarChart3,
  Map as MapIcon,
  Bell,
  FileSpreadsheet,
  History,
  Settings,
  LogOut,
  Menu,
  X,
  Search,
  Sun,
  Moon,
  RefreshCw,
  AlertCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Home,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { signOutUser } from '../services/authService.js';
import {
  getAdminComplaints,
  updateComplaintStatus,
} from '../services/complaintService.js';
import { extractApiError } from '../services/api.js';
import { getPendingAlert } from '../utils/formatDate.js';
import {
  ALL_CATEGORY_OPTIONS,
  MUNICIPAL_DEPARTMENTS,
  PRIORITY_BADGE_CLASSES,
  STATUS_BADGE_CLASSES,
} from '../utils/constants.js';
import AnalyticsCards from '../components/admin/AnalyticsCards.jsx';
import ComplaintFilters from '../components/admin/ComplaintFilters.jsx';
import ComplaintTable from '../components/admin/ComplaintTable.jsx';
import ComplaintDetailsModal from '../components/admin/ComplaintDetailsModal.jsx';
import AdminAnalyticsCharts from '../components/admin/AdminAnalyticsCharts.jsx';
import AdminMapView from '../components/admin/AdminMapView.jsx';
import {
  ActivityLogsView,
  AdminSettingsView,
  DepartmentManagementView,
  NotificationsView,
  ReportsView,
  deriveRealNotifications,
  exportComplaintsToCsv,
} from '../components/admin/AdminSubViews.jsx';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'complaints', label: 'Complaints', icon: FileText },
  { id: 'departments', label: 'Departments', icon: Building2 },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'map', label: 'Map View', icon: MapIcon },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
  { id: 'logs', label: 'Activity Logs', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const INITIAL_FILTERS = {
  search: '',
  status: '',
  priority: '',
  department: '',
  category: '',
  dateRange: 'all',
  startDate: '',
  endDate: '',
  sortBy: 'newest',
};

const PRIORITY_WEIGHT = { Critical: 4, High: 3, Medium: 2, Low: 1 };

const SAVED_FILTER_PRESETS = [
  {
    label: 'Critical Priority',
    filters: { ...INITIAL_FILTERS, priority: 'Critical' },
  },
  {
    label: 'New / Submitted',
    filters: { ...INITIAL_FILTERS, status: 'Submitted' },
  },
  {
    label: 'In Progress',
    filters: { ...INITIAL_FILTERS, status: 'In Progress' },
  },
];

function matchesDateRange(createdAt, dateRange, startDate, endDate) {
  if (!dateRange || dateRange === 'all') return true;
  if (!createdAt) return false;
  const created = new Date(createdAt);
  if (Number.isNaN(created.getTime())) return false;

  const now = new Date();
  if (dateRange === 'today') {
    return created.toDateString() === now.toDateString();
  }
  if (dateRange === '7d') {
    return now.getTime() - created.getTime() <= 7 * 24 * 60 * 60 * 1000;
  }
  if (dateRange === '30d') {
    return now.getTime() - created.getTime() <= 30 * 24 * 60 * 60 * 1000;
  }
  if (dateRange === '90d') {
    return now.getTime() - created.getTime() <= 90 * 24 * 60 * 60 * 1000;
  }
  if (dateRange === 'year') {
    return created.getFullYear() === now.getFullYear();
  }
  if (dateRange === 'custom') {
    if (startDate && created < new Date(startDate)) return false;
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      if (created > end) return false;
    }
  }
  return true;
}

export default function AdminDashboard() {
  const { userProfile: profile, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem('civicfix_admin_dark') === 'true'
  );
  const [pageSize, setPageSize] = useState(
    () => Number(localStorage.getItem('civicfix_admin_pagesize')) || 10
  );

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [overviewDateRange, setOverviewDateRange] = useState('all');
  const [globalSearch, setGlobalSearch] = useState('');
  const [selectedComplaint, setSelectedComplaint] = useState(null);

  const [readNotificationIds, setReadNotificationIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('civicfix_read_notifs') || '[]');
    } catch {
      return [];
    }
  });

  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      localStorage.setItem('civicfix_admin_dark', String(next));
      return next;
    });
  };

  const handlePageSizeChange = (nextSize) => {
    setPageSize(nextSize);
    localStorage.setItem('civicfix_admin_pagesize', String(nextSize));
  };

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAdminComplaints();
      setComplaints(data.complaints || []);
    } catch (err) {
      const msg = extractApiError(
        err,
        'Failed to fetch complaints from backend.'
      );
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const overviewComplaints = useMemo(
    () =>
      complaints.filter((c) =>
        matchesDateRange(c.createdAt, overviewDateRange)
      ),
    [complaints, overviewDateRange]
  );

  const filteredComplaints = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const list = complaints.filter((item) => {
      if (filters.status && item.status !== filters.status) return false;
      if (filters.priority && item.priority !== filters.priority) return false;
      if (filters.department && item.department !== filters.department)
        return false;
      if (filters.category && item.category !== filters.category) return false;
      if (
        !matchesDateRange(
          item.createdAt,
          filters.dateRange,
          filters.startDate,
          filters.endDate
        )
      ) {
        return false;
      }
      if (q) {
        const haystack = [
          item.complaintId,
          item.title,
          item.category,
          item.department,
          item.location?.address,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (filters.sortBy === 'oldest') {
        return (a.createdAt || '').localeCompare(b.createdAt || '');
      }
      if (filters.sortBy === 'highest_priority') {
        return (
          (PRIORITY_WEIGHT[b.priority] || 0) -
          (PRIORITY_WEIGHT[a.priority] || 0)
        );
      }
      if (filters.sortBy === 'lowest_priority') {
        return (
          (PRIORITY_WEIGHT[a.priority] || 0) -
          (PRIORITY_WEIGHT[b.priority] || 0)
        );
      }
      if (filters.sortBy === 'recently_updated') {
        return (b.updatedAt || '').localeCompare(a.updatedAt || '');
      }
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });

    return sorted;
  }, [complaints, filters]);

  const dynamicDepartments = useMemo(
    () =>
      Array.from(
        new Set([
          ...MUNICIPAL_DEPARTMENTS,
          ...complaints.map((c) => c.department).filter(Boolean),
        ])
      ),
    [complaints]
  );

  const dynamicCategories = useMemo(
    () =>
      Array.from(
        new Set([
          ...ALL_CATEGORY_OPTIONS,
          ...complaints.map((c) => c.category).filter(Boolean),
        ])
      ),
    [complaints]
  );

  const notifications = useMemo(
    () => deriveRealNotifications(complaints),
    [complaints]
  );

  const unreadCount = useMemo(
    () =>
      notifications.filter((n) => !readNotificationIds.includes(n.id)).length,
    [notifications, readNotificationIds]
  );

  const markNotificationRead = (id) => {
    setReadNotificationIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      localStorage.setItem('civicfix_read_notifs', JSON.stringify(next));
      return next;
    });
  };

  const markAllNotificationsRead = () => {
    const allIds = notifications.map((n) => n.id);
    setReadNotificationIds(allIds);
    localStorage.setItem('civicfix_read_notifs', JSON.stringify(allIds));
  };

  const handleComplaintUpdated = (updated) => {
    setComplaints((prev) =>
      prev.map((item) =>
        item.complaintId === updated.complaintId ? updated : item
      )
    );
    setSelectedComplaint(updated);
  };

  const handleBulkUpdate = async (ids, actionType, value) => {
    let successCount = 0;
    for (const id of ids) {
      const target = complaints.find((c) => c.complaintId === id);
      if (!target) continue;

      const payload = {
        status: actionType === 'status' ? value : target.status,
        priority: actionType === 'priority' ? value : target.priority,
        department: actionType === 'department' ? value : target.department,
        note: `Bulk admin update (${actionType}: ${value}).`,
      };

      const res = await updateComplaintStatus(id, payload);
      setComplaints((prev) =>
        prev.map((item) =>
          item.complaintId === id ? res.complaint : item
        )
      );
      successCount += 1;
    }
    toast.success(`Updated ${successCount} complaint(s) in Firestore.`);
  };

  const openFilteredComplaints = (partialFilters) => {
    setFilters({ ...INITIAL_FILTERS, ...partialFilters });
    setActiveSection('complaints');
  };

  const handleGlobalSearchSubmit = (e) => {
    e.preventDefault();
    openFilteredComplaints({ search: globalSearch });
  };

  const handleLogout = async () => {
    await signOutUser();
    toast.success('Signed out.');
    navigate('/');
  };

  const urgentQueue = useMemo(
    () =>
      complaints
        .filter(
          (c) =>
            (c.priority === 'Critical' || c.priority === 'High') &&
            c.status !== 'Resolved' &&
            c.status !== 'Rejected'
        )
        .slice(0, 5),
    [complaints]
  );

  const overdueComplaints = useMemo(
    () => complaints.filter((c) => getPendingAlert(c).isOverdue),
    [complaints]
  );

  const activeNavTitle =
    NAV_ITEMS.find((i) => i.id === activeSection)?.label || 'Overview';

  return (
    <div
      className={`min-h-screen flex ${
        darkMode
          ? 'bg-slate-950 text-slate-100'
          : 'bg-[#F7F9F8] text-[#202B25]'
      }`}
    >
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r transition-all duration-200 ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        } ${
          darkMode
            ? 'border-slate-800 bg-slate-900'
            : 'border-slate-200 bg-white'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
          <Link to="/" className="flex items-center gap-2.5 overflow-hidden">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#176B45] text-white font-bold text-sm">
              CF
            </span>
            {!sidebarCollapsed && (
              <div className="truncate">
                <div className="font-bold text-sm leading-none">CivicFix</div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Admin Console
                </div>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Toggle sidebar"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center justify-between rounded-lg px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#176B45] text-white'
                    : darkMode
                      ? 'text-slate-300 hover:bg-slate-800'
                      : 'text-slate-600 hover:bg-[#E9F5ED] hover:text-[#176B45]'
                }`}
                title={sidebarCollapsed ? item.label : undefined}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </span>
                {!sidebarCollapsed &&
                  item.id === 'notifications' &&
                  unreadCount > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        active
                          ? 'bg-white text-[#176B45]'
                          : 'bg-rose-500 text-white'
                      }`}
                    >
                      {unreadCount}
                    </span>
                  )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
          <Link
            to="/"
            className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-semibold ${
              darkMode
                ? 'text-slate-300 hover:bg-slate-800'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Home className="h-4 w-4 shrink-0" />
            {!sidebarCollapsed && <span>Public Portal</span>}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div className="fixed inset-0 bg-black/50" />
          <div
            className={`relative w-64 max-w-[80vw] h-full p-4 flex flex-col justify-between ${
              darkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
                <span className="font-bold text-base">CivicFix Admin</span>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="p-1.5 rounded-lg"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveSection(item.id);
                        setMobileDrawerOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold ${
                        active
                          ? 'bg-[#176B45] text-white'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-rose-600"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header
          className={`sticky top-0 z-30 h-16 px-4 sm:px-6 border-b flex items-center justify-between gap-4 ${
            darkMode
              ? 'border-slate-800 bg-slate-900/95'
              : 'border-slate-200 bg-white/95'
          } backdrop-blur`}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Open admin menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <div className="text-[11px] text-slate-500">
                Admin Dashboard / {activeNavTitle}
              </div>
              <h1 className="text-base sm:text-lg font-bold leading-tight">
                {activeNavTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <form onSubmit={handleGlobalSearchSubmit} className="hidden md:block relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Global search ID, title, location..."
                className={`w-64 rounded-lg border pl-8 pr-3 py-1.5 text-xs ${
                  darkMode
                    ? 'border-slate-700 bg-slate-800 text-white'
                    : 'border-slate-300 bg-slate-50 text-slate-900'
                }`}
              />
            </form>

            <button
              type="button"
              onClick={fetchComplaints}
              disabled={loading}
              className="rounded-lg border border-slate-300 dark:border-slate-700 p-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="Refresh Firestore data"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('notifications')}
              className="relative rounded-lg border border-slate-300 dark:border-slate-700 p-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={toggleDarkMode}
              className="rounded-lg border border-slate-300 dark:border-slate-700 p-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="Toggle light/dark mode"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <div className="hidden sm:flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 px-3 py-1">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#176B45] text-[11px] font-bold text-white">
                {(profile?.name || 'A').charAt(0).toUpperCase()}
              </span>
              <span className="text-xs font-semibold max-w-[110px] truncate">
                {profile?.name || 'Admin'}
              </span>
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 space-y-6">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={fetchComplaints}
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {activeSection === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">Municipal Operations Overview</h2>
                  <p className="text-xs text-slate-500">
                    Real-time metrics computed from Firestore `complaints` records.
                  </p>
                </div>

                <select
                  value={overviewDateRange}
                  onChange={(e) => setOverviewDateRange(e.target.value)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                    darkMode
                      ? 'border-slate-700 bg-slate-800 text-white'
                      : 'border-slate-300 bg-white text-slate-800'
                  }`}
                >
                  <option value="all">All Time</option>
                  <option value="today">Today</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="90d">Last 90 Days</option>
                  <option value="year">This Year</option>
                </select>
              </div>

              <AnalyticsCards
                complaints={overviewComplaints}
                darkMode={darkMode}
                onCardClick={openFilteredComplaints}
              />

              {overdueComplaints.length > 0 && (
                <div
                  role="alert"
                  className={`rounded-xl border p-4 space-y-2.5 ${
                    darkMode
                      ? 'border-amber-700/60 bg-amber-950/40 text-amber-100'
                      : 'border-amber-300 bg-amber-50 text-amber-950'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-bold">
                      <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                      <span>
                        7-Day Pending Work Alert ({overdueComplaints.length}{' '}
                        complaint{overdueComplaints.length === 1 ? '' : 's'} not
                        progressed within 7 days)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveSection('notifications')}
                      className="text-xs font-semibold underline cursor-pointer"
                    >
                      Open Notifications →
                    </button>
                  </div>
                  <p className="text-xs opacity-90">
                    The affected citizens have been notified that administrators received an alert regarding this pending work.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {overdueComplaints.slice(0, 5).map((c) => (
                      <button
                        key={c.complaintId}
                        type="button"
                        onClick={() => setSelectedComplaint(c)}
                        className="rounded-lg border border-amber-300 bg-white/90 px-2.5 py-1 text-xs font-medium text-amber-950 hover:bg-white cursor-pointer"
                      >
                        {c.title} ({getPendingAlert(c).daysPending}d)
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick Actions */}
              <div
                className={`rounded-xl border p-4 flex flex-wrap items-center gap-2.5 ${
                  darkMode
                    ? 'border-slate-700 bg-slate-800'
                    : 'border-slate-200 bg-white shadow-xs'
                }`}
              >
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 mr-2">
                  Quick Actions:
                </span>
                <button
                  type="button"
                  onClick={() => openFilteredComplaints({ status: 'Submitted' })}
                  className="rounded-lg bg-[#176B45] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#125637] cursor-pointer"
                >
                  View New Complaints
                </button>
                <button
                  type="button"
                  onClick={() => openFilteredComplaints({ priority: 'Critical' })}
                  className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                >
                  Review Critical Queue
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('departments')}
                  className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  Department Workload
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('analytics')}
                  className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  Open Analytics
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('reports')}
                  className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  Generate Report
                </button>
              </div>

              {/* Priority & Recent Complaints */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div
                  className={`rounded-xl border p-5 space-y-3 ${
                    darkMode
                      ? 'border-slate-700 bg-slate-800'
                      : 'border-slate-200 bg-white shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-orange-500" />
                      High & Critical Priority Queue
                    </h3>
                    <button
                      type="button"
                      onClick={() => openFilteredComplaints({ priority: 'Critical' })}
                      className="text-xs font-semibold text-[#176B45] hover:underline cursor-pointer"
                    >
                      View all &rarr;
                    </button>
                  </div>

                  {urgentQueue.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4">
                      No open high or critical priority complaints right now.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-700">
                      {urgentQueue.map((item) => (
                        <button
                          key={item.complaintId}
                          type="button"
                          onClick={() => setSelectedComplaint(item)}
                          className="w-full py-3 flex items-center justify-between gap-3 text-left hover:opacity-80 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {item.department} &bull;{' '}
                              {item.location?.address || 'No address'}
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                              PRIORITY_BADGE_CLASSES[item.priority] || ''
                            }`}
                          >
                            {item.priority}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div
                  className={`rounded-xl border p-5 space-y-3 ${
                    darkMode
                      ? 'border-slate-700 bg-slate-800'
                      : 'border-slate-200 bg-white shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-[#176B45]" />
                      Recent Submissions
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveSection('complaints')}
                      className="text-xs font-semibold text-[#176B45] hover:underline cursor-pointer"
                    >
                      Manage all &rarr;
                    </button>
                  </div>

                  {overviewComplaints.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4">
                      No complaints recorded in Firestore for this period.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-700">
                      {overviewComplaints.slice(0, 5).map((item) => (
                        <button
                          key={item.complaintId}
                          type="button"
                          onClick={() => setSelectedComplaint(item)}
                          className="w-full py-3 flex items-center justify-between gap-3 text-left hover:opacity-80 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {item.category} &bull;{' '}
                              {item.createdAt
                                ? new Date(item.createdAt).toLocaleDateString()
                                : ''}
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                              STATUS_BADGE_CLASSES[item.status] || ''
                            }`}
                          >
                            {item.status}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeSection === 'complaints' && (
            <div className="space-y-4">
              <ComplaintFilters
                filters={filters}
                onChange={setFilters}
                onReset={() => setFilters(INITIAL_FILTERS)}
                departments={dynamicDepartments}
                categories={dynamicCategories}
                savedFilters={SAVED_FILTER_PRESETS}
                onApplySavedFilter={(preset) => setFilters(preset)}
                darkMode={darkMode}
              />

              <ComplaintTable
                complaints={filteredComplaints}
                loading={loading}
                pageSize={pageSize}
                onPageSizeChange={handlePageSizeChange}
                onViewDetails={(item) => setSelectedComplaint(item)}
                onBulkUpdate={handleBulkUpdate}
                onExportCsv={(rows) => {
                  exportComplaintsToCsv(rows, 'civicfix-selected.csv');
                  toast.success(`Exported ${rows.length} complaint(s).`);
                }}
                darkMode={darkMode}
              />
            </div>
          )}

          {activeSection === 'departments' && (
            <DepartmentManagementView
              complaints={complaints}
              onSelectDepartment={(dept) =>
                openFilteredComplaints({ department: dept })
              }
              darkMode={darkMode}
            />
          )}

          {activeSection === 'analytics' && (
            <AdminAnalyticsCharts
              complaints={complaints}
              onFilterSelect={openFilteredComplaints}
              darkMode={darkMode}
            />
          )}

          {activeSection === 'map' && (
            <AdminMapView
              complaints={filteredComplaints}
              onViewDetails={(item) => setSelectedComplaint(item)}
              darkMode={darkMode}
            />
          )}

          {activeSection === 'notifications' && (
            <NotificationsView
              notifications={notifications}
              readIds={readNotificationIds}
              onMarkRead={markNotificationRead}
              onMarkAllRead={markAllNotificationsRead}
              onOpenComplaint={(item) => setSelectedComplaint(item)}
              darkMode={darkMode}
            />
          )}

          {activeSection === 'reports' && (
            <ReportsView complaints={complaints} darkMode={darkMode} />
          )}

          {activeSection === 'logs' && (
            <ActivityLogsView
              complaints={complaints}
              onOpenComplaint={(item) => setSelectedComplaint(item)}
              darkMode={darkMode}
            />
          )}

          {activeSection === 'settings' && (
            <AdminSettingsView
              profile={profile}
              onProfileRefreshed={refreshProfile}
              darkMode={darkMode}
              onToggleDarkMode={toggleDarkMode}
              pageSize={pageSize}
              onPageSizeChange={handlePageSizeChange}
            />
          )}
        </main>
      </div>

      {/* Complaint Details & Triage Modal */}
      {selectedComplaint && (
        <ComplaintDetailsModal
          complaint={selectedComplaint}
          allComplaints={complaints}
          onClose={() => setSelectedComplaint(null)}
          onUpdated={handleComplaintUpdated}
          onSelectComplaint={(item) => setSelectedComplaint(item)}
        />
      )}
    </div>
  );
}
