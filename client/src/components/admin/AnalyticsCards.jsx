import {
  FileText,
  Clock,
  Eye,
  Wrench,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Timer,
} from 'lucide-react';

export function computeComplaintStats(complaints = []) {
  const total = complaints.length;
  const submitted = complaints.filter((c) => c.status === 'Submitted').length;
  const inReview = complaints.filter((c) => c.status === 'In Review').length;
  const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
  const resolved = complaints.filter((c) => c.status === 'Resolved').length;
  const rejected = complaints.filter((c) => c.status === 'Rejected').length;
  const highPriority = complaints.filter(
    (c) => c.priority === 'High' || c.priority === 'Critical'
  ).length;

  const resolvedWithDates = complaints.filter(
    (c) => c.status === 'Resolved' && c.createdAt && c.updatedAt
  );

  let avgResolutionLabel = 'N/A';
  if (resolvedWithDates.length > 0) {
    const totalHours = resolvedWithDates.reduce((sum, item) => {
      const start = new Date(item.createdAt).getTime();
      const end = new Date(item.updatedAt).getTime();
      const diffHours = Math.max(0, (end - start) / (1000 * 60 * 60));
      return sum + diffHours;
    }, 0);
    const avgHours = totalHours / resolvedWithDates.length;
    avgResolutionLabel =
      avgHours < 24
        ? `${avgHours.toFixed(1)} hrs`
        : `${(avgHours / 24).toFixed(1)} days`;
  }

  return {
    total,
    submitted,
    inReview,
    inProgress,
    resolved,
    rejected,
    highPriority,
    avgResolutionLabel,
  };
}

export default function AnalyticsCards({
  complaints = [],
  darkMode = false,
  onCardClick,
}) {
  const stats = computeComplaintStats(complaints);

  const cards = [
    {
      id: 'total',
      label: 'Total Complaints',
      value: stats.total,
      description: 'All complaints recorded in Firestore',
      icon: FileText,
      accent: 'bg-emerald-50 text-[#176B45]',
      filter: { status: '' },
    },
    {
      id: 'submitted',
      label: 'Submitted / Pending',
      value: stats.submitted,
      description: 'Awaiting initial admin triage',
      icon: Clock,
      accent: 'bg-amber-50 text-amber-700',
      filter: { status: 'Submitted' },
    },
    {
      id: 'in-review',
      label: 'In Review',
      value: stats.inReview,
      description: 'Reviewed and assigned to department',
      icon: Eye,
      accent: 'bg-sky-50 text-sky-700',
      filter: { status: 'In Review' },
    },
    {
      id: 'in-progress',
      label: 'In Progress',
      value: stats.inProgress,
      description: 'Active municipal field resolution',
      icon: Wrench,
      accent: 'bg-indigo-50 text-indigo-700',
      filter: { status: 'In Progress' },
    },
    {
      id: 'resolved',
      label: 'Resolved',
      value: stats.resolved,
      description:
        stats.total > 0
          ? `${Math.round((stats.resolved / stats.total) * 100)}% resolution rate`
          : '0% resolution rate',
      icon: CheckCircle2,
      accent: 'bg-emerald-50 text-emerald-700',
      filter: { status: 'Resolved' },
    },
    {
      id: 'rejected',
      label: 'Rejected',
      value: stats.rejected,
      description: 'Closed with admin rejection note',
      icon: XCircle,
      accent: 'bg-rose-50 text-rose-700',
      filter: { status: 'Rejected' },
    },
    {
      id: 'high-priority',
      label: 'High / Critical Priority',
      value: stats.highPriority,
      description: 'Urgent public safety or infrastructure risks',
      icon: AlertTriangle,
      accent: 'bg-orange-50 text-orange-700',
      filter: { priority: 'Critical' },
    },
    {
      id: 'avg-time',
      label: 'Avg. Resolution Time',
      value: stats.avgResolutionLabel,
      description: 'Calculated from resolved timestamps',
      icon: Timer,
      accent: 'bg-slate-100 text-slate-700',
      filter: { status: 'Resolved' },
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <button
            key={card.id}
            type="button"
            onClick={() => onCardClick && onCardClick(card.filter)}
            className={`text-left rounded-xl border p-5 transition-all hover:shadow-md cursor-pointer ${
              darkMode
                ? 'border-slate-700 bg-slate-800 hover:border-emerald-500/50'
                : 'border-slate-200 bg-white hover:border-[#176B45]/40 shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <span
                className={`text-xs font-semibold uppercase tracking-wider ${
                  darkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {card.label}
              </span>
              <span
                className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${card.accent}`}
              >
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <div
              className={`mt-3 text-2xl font-bold ${
                darkMode ? 'text-white' : 'text-[#202B25]'
              }`}
            >
              {card.value}
            </div>
            <p
              className={`mt-1 text-xs ${
                darkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              {card.description}
            </p>
          </button>
        );
      })}
    </div>
  );
}
