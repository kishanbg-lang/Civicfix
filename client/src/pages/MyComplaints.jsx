import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, FilePlus2 } from 'lucide-react';
import { getMyComplaints } from '../services/complaintService.js';
import { extractApiError } from '../services/api.js';
import { parseTimestamp } from '../utils/formatDate.js';
import Sidebar from '../components/Sidebar.jsx';
import ComplaintCard from '../components/ComplaintCard.jsx';
import Loading from '../components/Loading.jsx';

const FILTER_TABS = [
  'All',
  'Submitted',
  'In Review',
  'In Progress',
  'Resolved',
  'Rejected',
];

export default function MyComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await getMyComplaints();
        if (active) {
          setComplaints(Array.isArray(data?.complaints) ? data.complaints : []);
        }
      } catch (err) {
        if (active) {
          setError(extractApiError(err, 'Failed to load your complaints.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  const filteredComplaints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = complaints.filter((c) => {
      const status = c.status || 'Submitted';
      const matchesStatus =
        statusFilter === 'All' ||
        status === statusFilter ||
        (statusFilter === 'In Review' &&
          (status === 'Under Review' || status === 'Assigned'));

      const id = String(c.complaintId || c.id || '').toLowerCase();
      const title = String(c.title || '').toLowerCase();
      const matchesSearch = !q || id.includes(q) || title.includes(q);

      return matchesStatus && matchesSearch;
    });

    return [...list].sort((a, b) => {
      const timeA = parseTimestamp(a.createdAt)?.getTime() || 0;
      const timeB = parseTimestamp(b.createdAt)?.getTime() || 0;
      return sortOrder === 'newest' ? timeB - timeA : timeA - timeB;
    });
  }, [complaints, statusFilter, searchQuery, sortOrder]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex gap-8">
      <Sidebar />

      <div className="flex-1 min-w-0 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#191918]">
              My Complaints
            </h1>
            <p className="text-sm text-[#5F5E5B]">
              View and filter all civic issues submitted from your account.
            </p>
          </div>

          <Link
            to="/report"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2383E2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a73cc] transition-colors shrink-0"
          >
            <FilePlus2 className="h-4 w-4" />
            <span>New Complaint</span>
          </Link>
        </div>

        {/* Search & Sort Controls */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[#9B9A97] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by complaint title or ID..."
              aria-label="Search complaints"
              className="w-full rounded-lg bg-white border border-[#E5E5E3] pl-9 pr-3.5 py-2 text-sm text-[#191918] placeholder:text-[#9B9A97] focus:outline-none focus:border-[#2383E2]"
            />
          </div>

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            aria-label="Sort complaints"
            className="rounded-lg bg-white border border-[#E5E5E3] px-3.5 py-2 text-sm text-[#191918] focus:outline-none focus:border-[#2383E2]"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-[#E5E5E3]">
          {FILTER_TABS.map((tab) => {
            const active = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#191918] text-white'
                    : 'text-[#5F5E5B] hover:bg-[#EFEFED] hover:text-[#191918]'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {loading && <Loading label="Fetching your complaints..." />}

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-[#FFE2DD] border border-[#F8C4BC] p-4 text-sm text-[#A5382B]"
          >
            {error}
          </div>
        )}

        {!loading && !error && filteredComplaints.length === 0 && (
          <div className="rounded-2xl bg-white border border-[#E5E5E3] p-10 text-center space-y-3">
            <p className="text-base font-semibold text-[#191918]">
              {complaints.length === 0
                ? 'No complaints submitted yet'
                : 'No matching complaints found'}
            </p>
            <p className="text-sm text-[#5F5E5B] max-w-md mx-auto">
              {complaints.length === 0
                ? 'Submit your first civic complaint with location and optional photo evidence.'
                : 'Try clearing your search query or selecting a different status filter.'}
            </p>
            {complaints.length === 0 && (
              <div className="pt-2">
                <Link
                  to="/report"
                  className="inline-flex items-center rounded-lg bg-[#2383E2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a73cc] transition-colors"
                >
                  Report a Complaint →
                </Link>
              </div>
            )}
          </div>
        )}

        {!loading && !error && filteredComplaints.length > 0 && (
          <div className="space-y-3">
            {filteredComplaints.map((c) => (
              <ComplaintCard key={c.complaintId || c.id} complaint={c} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
