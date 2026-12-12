import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FilePlus2, ClipboardList, SearchCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getMyComplaints } from '../services/complaintService.js';
import { extractApiError } from '../services/api.js';
import { getPendingAlert } from '../utils/formatDate.js';
import Sidebar from '../components/Sidebar.jsx';
import ComplaintCard from '../components/ComplaintCard.jsx';
import Loading from '../components/Loading.jsx';

export default function CitizenDashboard() {
  const { user, userProfile } = useAuth();
  const location = useLocation();
  const accessDeniedMessage = location.state?.accessDenied || '';
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const citizenName =
    userProfile?.name || user?.displayName || user?.email?.split('@')[0] || 'Citizen';

  useEffect(() => {
    let active = true;

    async function loadComplaints() {
      setLoading(true);
      setError('');
      try {
        const data = await getMyComplaints();
        if (active) {
          setComplaints(Array.isArray(data?.complaints) ? data.complaints : []);
        }
      } catch (err) {
        if (active) setError(extractApiError(err, 'Failed to load dashboard data.'));
      } finally {
        if (active) setLoading(false);
      }
    }

    loadComplaints();
    return () => {
      active = false;
    };
  }, []);

  const totalCount = complaints.length;
  const submittedCount = complaints.filter((c) => c.status === 'Submitted').length;
  const inProgressCount = complaints.filter((c) =>
    ['In Review', 'Under Review', 'Assigned', 'In Progress'].includes(c.status)
  ).length;
  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;
  const overdueComplaints = complaints.filter((c) => getPendingAlert(c).isOverdue);
  const recentComplaints = complaints.slice(0, 5);

  const summaryCards = [
    { label: 'Total Complaints', value: totalCount, tone: 'text-[#191918]' },
    { label: 'Submitted', value: submittedCount, tone: 'text-[#5F5E5B]' },
    { label: 'In Progress', value: inProgressCount, tone: 'text-[#2383E2]' },
    { label: 'Resolved', value: resolvedCount, tone: 'text-[#2B6E44]' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex gap-8">
      <Sidebar />

      <div className="flex-1 min-w-0 space-y-8">
        {accessDeniedMessage && (
          <div
            role="alert"
            className="rounded-xl bg-[#FDECC8] border border-[#F6D799] px-4 py-3 text-xs font-medium text-[#9A6700]"
          >
            {accessDeniedMessage}
          </div>
        )}

        {!loading && overdueComplaints.length > 0 && (
          <div
            role="status"
            className="rounded-xl bg-[#FDECC8]/70 border border-[#F6D799] px-4 py-3 text-xs font-medium text-[#9A6700]"
          >
            Pending Work Notification: {overdueComplaints.length} of your
            complaint{overdueComplaints.length === 1 ? ' has' : 's have'} not
            progressed within 7 days. The administrator has been notified about
            the pending work.
          </div>
        )}

        {/* Welcome Banner */}
        <section className="rounded-2xl bg-white border border-[#E5E5E3] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center rounded-md bg-[#EFEFED] px-2.5 py-0.5 text-xs font-medium text-[#5F5E5B]">
              Citizen Dashboard
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#191918]">
              Welcome back, {citizenName}
            </h1>
            <p className="text-sm text-[#5F5E5B]">
              Monitor your submitted civic reports and Gemini AI triage updates.
            </p>
          </div>

          <Link
            to="/report"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2383E2] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a73cc] transition-colors shrink-0"
          >
            <FilePlus2 className="h-4 w-4" />
            <span>Report New Complaint</span>
          </Link>
        </section>

        {/* Summary Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {summaryCards.map((card) => (
            <div
              key={card.label}
              className="rounded-xl bg-white border border-[#E5E5E3] p-5 space-y-1"
            >
              <p className="text-xs font-medium text-[#5F5E5B]">{card.label}</p>
              <p className={`text-2xl font-bold tracking-tight ${card.tone}`}>
                {loading ? '—' : card.value}
              </p>
            </div>
          ))}
        </section>

        {/* Quick Actions */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            to="/report"
            className="rounded-xl bg-[#F7F7F5] border border-[#E5E5E3] p-4 flex items-center gap-3 hover:bg-white transition-colors"
          >
            <FilePlus2 className="h-5 w-5 text-[#2383E2] shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[#191918]">
                Report New Complaint
              </p>
              <p className="text-xs text-[#5F5E5B]">
                Submit issue &amp; run AI triage
              </p>
            </div>
          </Link>

          <Link
            to="/my-complaints"
            className="rounded-xl bg-[#F7F7F5] border border-[#E5E5E3] p-4 flex items-center gap-3 hover:bg-white transition-colors"
          >
            <ClipboardList className="h-5 w-5 text-[#191918] shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[#191918]">
                View My Complaints
              </p>
              <p className="text-xs text-[#5F5E5B]">
                Search &amp; filter all reports
              </p>
            </div>
          </Link>

          <Link
            to="/track"
            className="rounded-xl bg-[#F7F7F5] border border-[#E5E5E3] p-4 flex items-center gap-3 hover:bg-white transition-colors"
          >
            <SearchCheck className="h-5 w-5 text-[#2B6E44] shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[#191918]">
                Track Complaint
              </p>
              <p className="text-xs text-[#5F5E5B]">
                Inspect timeline by ID
              </p>
            </div>
          </Link>
        </section>

        {/* Recent Complaints */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#191918]">
              Recent Complaints
            </h2>
            {complaints.length > 0 && (
              <Link
                to="/my-complaints"
                className="text-xs font-medium text-[#2383E2] hover:underline"
              >
                View all ({complaints.length}) →
              </Link>
            )}
          </div>

          {loading && <Loading label="Loading your complaints..." />}

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-[#FFE2DD] border border-[#F8C4BC] p-4 text-sm text-[#A5382B]"
            >
              {error}
            </div>
          )}

          {!loading && !error && recentComplaints.length === 0 && (
            <div className="rounded-2xl bg-white border border-[#E5E5E3] p-10 text-center space-y-3">
              <p className="text-base font-semibold text-[#191918]">
                You haven&apos;t submitted any complaints yet
              </p>
              <p className="text-sm text-[#5F5E5B] max-w-md mx-auto">
                Report a pothole, waste issue, water leak, or streetlight outage
                to get started.
              </p>
              <div className="pt-2">
                <Link
                  to="/report"
                  className="inline-flex items-center rounded-lg bg-[#2383E2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a73cc] transition-colors"
                >
                  Report a Complaint →
                </Link>
              </div>
            </div>
          )}

          {!loading && !error && recentComplaints.length > 0 && (
            <div className="space-y-3">
              {recentComplaints.map((c) => (
                <ComplaintCard key={c.complaintId || c.id} complaint={c} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
