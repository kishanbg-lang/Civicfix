import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle,
  Search,
  MapPin,
  Clock,
  ArrowRight,
  Sparkles,
  RefreshCw,
  AlertCircle,
  Inbox,
} from 'lucide-react';
import { getMyComplaints } from '../services/complaintService.js';
import { extractApiError } from '../services/apiClient.js';
import {
  COMPLAINT_STATUSES,
  PRIORITY_BADGE_CLASSES,
  STATUS_BADGE_CLASSES,
} from '../utils/constants.js';

export default function MyComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const loadComplaints = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getMyComplaints();
      setComplaints(data.complaints || []);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load your complaints.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComplaints();
  }, []);

  const filteredComplaints = useMemo(() => {
    return complaints.filter((item) => {
      const matchesStatus =
        statusFilter === 'All' || item.status === statusFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.complaintId?.toLowerCase().includes(q) ||
        item.title?.toLowerCase().includes(q) ||
        item.category?.toLowerCase().includes(q) ||
        item.location?.address?.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [complaints, statusFilter, searchQuery]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            My Complaints
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            View all civic issues you have submitted and track their live municipal status.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadComplaints}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            to="/submit"
            className="inline-flex items-center gap-2 rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#125637] transition-colors"
          >
            <PlusCircle className="h-4 w-4" />
            New Complaint
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by complaint ID, title, category, or address..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3.5 py-2 text-sm text-slate-900 focus:border-[#176B45] focus:outline-none focus:ring-2 focus:ring-[#176B45]/20"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['All', ...COMPLAINT_STATUSES].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === status
                  ? 'bg-[#176B45] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center gap-2">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-44 rounded-xl border border-slate-200 bg-white p-5 animate-pulse space-y-3"
            >
              <div className="h-4 w-2/3 bg-slate-200 rounded" />
              <div className="h-3 w-full bg-slate-100 rounded" />
              <div className="h-3 w-1/2 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : filteredComplaints.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Inbox className="mx-auto h-10 w-10 text-slate-400 mb-3" />
          <h2 className="text-lg font-semibold text-slate-900">
            {complaints.length === 0
              ? 'No complaints submitted yet'
              : 'No matching complaints found'}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {complaints.length === 0
              ? 'Submit your first civic complaint and track its progress in real time.'
              : 'Try adjusting your status filter or search query.'}
          </p>
          {complaints.length === 0 && (
            <Link
              to="/submit"
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#125637]"
            >
              <PlusCircle className="h-4 w-4" />
              Report an Issue
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredComplaints.map((complaint) => (
            <div
              key={complaint.complaintId}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-[#176B45]/40 hover:shadow-sm transition-all flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[11px] text-slate-500">
                      #{complaint.complaintId}
                    </span>
                    <h2 className="text-base font-semibold text-slate-900 line-clamp-1">
                      {complaint.title}
                    </h2>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        STATUS_BADGE_CLASSES[complaint.status] ||
                        STATUS_BADGE_CLASSES.Submitted
                      }`}
                    >
                      {complaint.status}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        PRIORITY_BADGE_CLASSES[complaint.priority] ||
                        PRIORITY_BADGE_CLASSES.Medium
                      }`}
                    >
                      {complaint.priority}
                    </span>
                  </div>
                </div>

                <p className="text-sm text-slate-600 line-clamp-2">
                  {complaint.description}
                </p>

                {complaint.aiAnalysis?.summary && (
                  <div className="rounded-lg border border-emerald-100 bg-emerald-50/60 px-3 py-2 text-xs text-slate-700 flex items-start gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-[#176B45] shrink-0 mt-0.5" />
                    <span className="line-clamp-2">
                      {complaint.aiAnalysis.summary}
                    </span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-medium text-slate-700">
                    {complaint.department}
                  </span>
                  {complaint.location?.address && (
                    <span className="inline-flex items-center gap-1 max-w-[180px] truncate">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      {complaint.location.address}
                    </span>
                  )}
                  {complaint.createdAt && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      {new Date(complaint.createdAt).toLocaleDateString()}
                    </span>
                  )}
                </div>

                <Link
                  to={`/complaints/${complaint.complaintId}`}
                  className="inline-flex items-center gap-1 font-semibold text-[#176B45] hover:underline"
                >
                  Track
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
