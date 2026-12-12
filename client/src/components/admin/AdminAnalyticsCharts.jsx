import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} from '../../utils/constants.js';

const STATUS_COLORS = {
  Submitted: '#F59E0B',
  'In Review': '#0EA5E9',
  'In Progress': '#6366F1',
  Resolved: '#176B45',
  Rejected: '#E11D48',
};

const PRIORITY_COLORS = {
  Low: '#64748B',
  Medium: '#3B82F6',
  High: '#F97316',
  Critical: '#E11D48',
};

export default function AdminAnalyticsCharts({
  complaints = [],
  onFilterSelect,
  darkMode = false,
}) {
  const cardClass = `rounded-xl border p-5 ${
    darkMode
      ? 'border-slate-700 bg-slate-800 text-slate-100'
      : 'border-slate-200 bg-white text-slate-900 shadow-xs'
  }`;

  const statusData = COMPLAINT_STATUSES.map((status) => ({
    name: status,
    value: complaints.filter((c) => c.status === status).length,
  })).filter((item) => item.value > 0);

  const categoryCounts = complaints.reduce((acc, item) => {
    const cat = item.category || 'Other';
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {});
  const categoryData = Object.entries(categoryCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const priorityData = COMPLAINT_PRIORITIES.map((priority) => ({
    name: priority,
    count: complaints.filter((c) => c.priority === priority).length,
  }));

  const departmentMap = complaints.reduce((acc, item) => {
    const dept = item.department || 'General Administration';
    if (!acc[dept]) {
      acc[dept] = { name: dept, total: 0, resolved: 0, open: 0 };
    }
    acc[dept].total += 1;
    if (item.status === 'Resolved') {
      acc[dept].resolved += 1;
    } else if (item.status !== 'Rejected') {
      acc[dept].open += 1;
    }
    return acc;
  }, {});
  const departmentData = Object.values(departmentMap).sort(
    (a, b) => b.total - a.total
  );

  // Monthly trend computed strictly from actual complaint timestamps
  const monthBuckets = {};
  complaints.forEach((item) => {
    if (!item.createdAt) return;
    const d = new Date(item.createdAt);
    if (Number.isNaN(d.getTime())) return;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (!monthBuckets[key]) {
      monthBuckets[key] = { month: key, received: 0, resolved: 0 };
    }
    monthBuckets[key].received += 1;
    if (item.status === 'Resolved') {
      monthBuckets[key].resolved += 1;
    }
  });
  const monthlyData = Object.values(monthBuckets).sort((a, b) =>
    a.month.localeCompare(b.month)
  );

  const mostReportedCategory = categoryData[0]?.name || 'N/A';
  const locationCounts = complaints.reduce((acc, item) => {
    const addr = item.location?.address?.trim();
    if (!addr) return acc;
    acc[addr] = (acc[addr] || 0) + 1;
    return acc;
  }, {});
  const topLocation =
    Object.entries(locationCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';

  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;
  const resolutionPct =
    complaints.length > 0
      ? ((resolvedCount / complaints.length) * 100).toFixed(1)
      : '0.0';

  if (complaints.length === 0) {
    return (
      <div className={cardClass}>
        <h3 className="text-base font-semibold">Live Firestore Analytics</h3>
        <p className="mt-2 text-sm text-slate-500">
          No complaints recorded yet for the selected filters. Charts will
          populate automatically from real Firestore records once complaints exist.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Real KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={cardClass}>
          <div className="text-xs font-semibold uppercase text-slate-500">
            Total Complaints
          </div>
          <div className="mt-2 text-2xl font-bold">{complaints.length}</div>
        </div>
        <div className={cardClass}>
          <div className="text-xs font-semibold uppercase text-slate-500">
            Resolution Rate
          </div>
          <div className="mt-2 text-2xl font-bold text-[#176B45]">
            {resolutionPct}%
          </div>
        </div>
        <div className={cardClass}>
          <div className="text-xs font-semibold uppercase text-slate-500">
            Most Reported Category
          </div>
          <div className="mt-2 text-lg font-bold truncate">
            {mostReportedCategory}
          </div>
        </div>
        <div className={cardClass}>
          <div className="text-xs font-semibold uppercase text-slate-500">
            Top Affected Location
          </div>
          <div className="mt-2 text-lg font-bold truncate" title={topLocation}>
            {topLocation}
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Complaints by Status (Donut) */}
        <div className={cardClass}>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Complaints by Status</h3>
            <span className="text-[11px] text-slate-500">
              Click slice to filter table
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={3}
                  onClick={(entry) =>
                    onFilterSelect && onFilterSelect({ status: entry.name })
                  }
                  className="cursor-pointer"
                >
                  {statusData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={STATUS_COLORS[entry.name] || '#64748B'}
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Priority Distribution */}
        <div className={cardClass}>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Priority Distribution</h3>
            <span className="text-[11px] text-slate-500">
              Click bar to filter table
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar
                  dataKey="count"
                  radius={[6, 6, 0, 0]}
                  className="cursor-pointer"
                  onClick={(data) =>
                    onFilterSelect && onFilterSelect({ priority: data.name })
                  }
                >
                  {priorityData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={PRIORITY_COLORS[entry.name] || '#176B45'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Complaints by Category */}
        <div className={cardClass}>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Complaints by Category</h3>
            <span className="text-[11px] text-slate-500">
              Click bar to filter table
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar
                  dataKey="count"
                  fill="#176B45"
                  radius={[6, 6, 0, 0]}
                  className="cursor-pointer"
                  onClick={(data) =>
                    onFilterSelect && onFilterSelect({ category: data.name })
                  }
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Department Performance */}
        <div className={cardClass}>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Department Workload & Resolution</h3>
            <span className="text-[11px] text-slate-500">Live Firestore totals</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="total" name="Total" fill="#0EA5E9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill="#176B45" radius={[4, 4, 0, 0]} />
                <Bar dataKey="open" name="Open" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 5. Monthly Complaint Trends */}
        <div className={`${cardClass} lg:col-span-2`}>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Monthly Complaint Trends</h3>
            <span className="text-[11px] text-slate-500">
              Received vs. Resolved by month
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="received"
                  name="Received"
                  stroke="#0EA5E9"
                  strokeWidth={2.5}
                />
                <Line
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke="#176B45"
                  strokeWidth={2.5}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
