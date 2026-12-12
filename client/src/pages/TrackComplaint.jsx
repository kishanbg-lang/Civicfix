import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MapPin, ArrowLeft, Search, AlertTriangle } from 'lucide-react';
import { getComplaintById } from '../services/complaintService.js';
import { extractApiError } from '../services/api.js';
import { formatDate, getPendingAlert } from '../utils/formatDate.js';
import Sidebar from '../components/Sidebar.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ComplaintTimeline from '../components/ComplaintTimeline.jsx';
import AIAnalysisCard from '../components/AIAnalysisCard.jsx';
import Loading from '../components/Loading.jsx';

export default function TrackComplaint() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [lookupId, setLookupId] = useState(id || '');
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState('');

  useEffect(() => {
    setLookupId(id || '');
  }, [id]);

  useEffect(() => {
    if (!id) {
      setComplaint(null);
      setLoading(false);
      return;
    }

    let active = true;

    async function loadComplaint() {
      setLoading(true);
      setError('');
      try {
        const data = await getComplaintById(id);
        if (active) {
          setComplaint(data?.complaint || data);
        }
      } catch (err) {
        if (active) {
          setError(extractApiError(err, 'Unable to load complaint details.'));
          setComplaint(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadComplaint();
    return () => {
      active = false;
    };
  }, [id]);

  function handleLookup(e) {
    e.preventDefault();
    const trimmed = lookupId.trim();
    if (!trimmed) return;
    navigate(`/complaints/${encodeURIComponent(trimmed)}`);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex gap-8">
      <Sidebar />

      <div className="flex-1 min-w-0 space-y-6">
        {!id ? (
          <div className="max-w-xl rounded-2xl bg-white border border-[#E5E5E3] p-7 space-y-4">
            <div className="space-y-1">
              <h1 className="text-2xl font-bold tracking-tight text-[#191918]">
                Track Complaint
              </h1>
              <p className="text-sm text-[#5F5E5B]">
                Enter your complaint ID to view status progress, department
                routing, and Gemini AI analysis.
              </p>
            </div>

            <form onSubmit={handleLookup} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-[#9B9A97] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={lookupId}
                  onChange={(e) => setLookupId(e.target.value)}
                  placeholder="Enter complaint ID..."
                  className="w-full rounded-lg bg-[#F7F7F5] border border-[#E5E5E3] pl-9 pr-3.5 py-2.5 text-sm text-[#191918] placeholder:text-[#9B9A97] focus:outline-none focus:bg-white focus:border-[#2383E2]"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-[#2383E2] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1a73cc] transition-colors cursor-pointer"
              >
                Track
              </button>
            </form>

            <div className="pt-2 border-t border-[#EFEFED]">
              <Link
                to="/my-complaints"
                className="text-xs font-medium text-[#2383E2] hover:underline"
              >
                Or view all your complaints →
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                to="/my-complaints"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5F5E5B] hover:text-[#191918]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to My Complaints</span>
              </Link>
              <span className="font-mono text-xs text-[#9B9A97]">
                ID: {id}
              </span>
            </div>

            {loading && <Loading label="Loading complaint details..." />}

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-[#FFE2DD] border border-[#F8C4BC] p-4 text-sm text-[#A5382B]"
              >
                {error}
              </div>
            )}

            {!loading && !error && complaint && (
              <div className="space-y-6">
                {/* Complaint Overview */}
                <section className="rounded-2xl bg-white border border-[#E5E5E3] p-6 sm:p-7 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#9B9A97]">
                        <span className="font-medium text-[#5F5E5B]">
                          {complaint.category}
                        </span>
                        <span>·</span>
                        <span>Submitted {formatDate(complaint.createdAt)}</span>
                        {complaint.department && (
                          <>
                            <span>·</span>
                            <span>{complaint.department}</span>
                          </>
                        )}
                      </div>
                      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#191918]">
                        {complaint.title}
                      </h1>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {complaint.priority && (
                        <StatusBadge
                          value={complaint.priority}
                          variant="priority"
                        />
                      )}
                      <StatusBadge
                        value={complaint.status || 'Submitted'}
                        variant="status"
                      />
                    </div>
                  </div>

                  {complaint.description && (
                    <p className="text-sm text-[#5F5E5B] leading-relaxed">
                      {complaint.description}
                    </p>
                  )}

                  <div className="pt-3 border-t border-[#EFEFED] flex flex-wrap items-center gap-4 text-xs text-[#5F5E5B]">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#2383E2]" />
                      <span>
                        {complaint.location?.address || 'Address not provided'}
                      </span>
                    </span>
                    {complaint.location?.lat != null &&
                      complaint.location?.lng != null && (
                        <span className="font-mono text-[#9B9A97]">
                          ({complaint.location.lat}, {complaint.location.lng})
                        </span>
                      )}
                  </div>

                  {complaint.photoUrl && (
                    <div className="pt-2">
                      <img
                        src={complaint.photoUrl}
                        alt={complaint.title}
                        className="rounded-xl border border-[#E5E5E3] max-h-72 w-full object-cover"
                      />
                    </div>
                  )}
                </section>

                {getPendingAlert(complaint).isOverdue && (
                  <div
                    role="status"
                    className="rounded-xl bg-[#FDECC8]/80 border border-[#F6D799] px-4 py-3.5 flex items-start gap-2.5 text-xs font-medium text-[#9A6700]"
                  >
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{getPendingAlert(complaint).citizenMessage}</span>
                  </div>
                )}

                {/* Status Timeline & Progress */}
                <ComplaintTimeline
                  currentStatus={complaint.status}
                  statusHistory={complaint.statusHistory}
                />

                {/* Gemini AI Analysis */}
                <AIAnalysisCard aiAnalysis={complaint.aiAnalysis} />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
