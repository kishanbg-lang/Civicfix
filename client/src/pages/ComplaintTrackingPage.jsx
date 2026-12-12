import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Search,
  ArrowLeft,
  Clock,
  MapPin,
  Building2,
  Tag,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertCircle,
  Maximize2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getComplaintById, getMyComplaints } from '../services/complaintService.js';
import { extractApiError } from '../services/apiClient.js';
import {
  PRIORITY_BADGE_CLASSES,
  STATUS_BADGE_CLASSES,
} from '../utils/constants.js';
import AiAnalysisCard from '../components/AiAnalysisCard.jsx';
import { LocationMapPreview } from '../components/LocationPicker.jsx';

const PROGRESS_STEPS = ['Submitted', 'In Review', 'In Progress', 'Resolved'];

export default function ComplaintTrackingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [lookupId, setLookupId] = useState(id || '');
  const [complaint, setComplaint] = useState(null);
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState('');
  const [imageModalOpen, setImageModalOpen] = useState(false);

  useEffect(() => {
    setLookupId(id || '');
    if (!id) {
      setComplaint(null);
      setError('');
      setLoading(false);
      return;
    }

    if (!user) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError('');

    getComplaintById(id)
      .then((data) => {
        if (active) {
          setComplaint(data.complaint);
        }
      })
      .catch((err) => {
        if (active) {
          setError(extractApiError(err, 'Unable to load complaint details.'));
          setComplaint(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, user]);

  useEffect(() => {
    if (!user || id) return;
    let active = true;
    getMyComplaints()
      .then((data) => {
        if (active) {
          setRecentComplaints((data.complaints || []).slice(0, 5));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user, id]);

  const handleLookupSubmit = (e) => {
    e.preventDefault();
    const cleanId = lookupId.trim();
    if (!cleanId) return;
    navigate(`/complaints/${cleanId}`);
  };

  const currentStepIndex = PROGRESS_STEPS.indexOf(complaint?.status);
  const isRejected = complaint?.status === 'Rejected';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to={user ? '/my-complaints' : '/'}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#176B45] mb-2"
          >
            <ArrowLeft className="h-4 w-4" />
            {user ? 'Back to My Complaints' : 'Back to Home'}
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Complaint Tracking
          </h1>
        </div>

        <form onSubmit={handleLookupSubmit} className="flex gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={lookupId}
              onChange={(e) => setLookupId(e.target.value)}
              placeholder="Enter Complaint ID..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-[#176B45] focus:outline-none focus:ring-2 focus:ring-[#176B45]/20"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#125637] cursor-pointer"
          >
            Track
          </button>
        </form>
      </div>

      {!user && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
          <p className="font-semibold">Sign in required to view complaint records</p>
          <p className="mt-1 text-amber-800">
            Per CivicFix security rules, citizens can only inspect their own complaints
            and administrators can inspect all complaints.
          </p>
          <Link
            to="/login"
            className="mt-4 inline-flex rounded-lg bg-[#176B45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#125637]"
          >
            Sign In to Track Complaint
          </Link>
        </div>
      )}

      {user && !id && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 space-y-5 shadow-xs">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Enter a Complaint ID above to track status
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Or select one of your recent submissions below.
            </p>
          </div>

          {recentComplaints.length > 0 ? (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {recentComplaints.map((item) => (
                <Link
                  key={item.complaintId}
                  to={`/complaints/${item.complaintId}`}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-slate-50 transition-colors"
                >
                  <div>
                    <div className="font-mono text-xs text-slate-500">
                      #{item.complaintId}
                    </div>
                    <div className="text-sm font-semibold text-slate-900">
                      {item.title}
                    </div>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                      STATUS_BADGE_CLASSES[item.status] ||
                      STATUS_BADGE_CLASSES.Submitted
                    }`}
                  >
                    {item.status}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              No recent complaints found on your account.
            </p>
          )}
        </div>
      )}

      {user && loading && (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 flex flex-col items-center justify-center gap-3 text-slate-600">
          <Loader2 className="h-8 w-8 animate-spin text-[#176B45]" />
          <p className="text-sm">Loading complaint record from Firestore...</p>
        </div>
      )}

      {user && error && !loading && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700 flex items-start gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">Unable to load complaint</div>
            <div className="mt-0.5">{error}</div>
          </div>
        </div>
      )}

      {user && complaint && !loading && (
        <div className="space-y-6">
          {/* Header & Progress Stepper */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="font-mono text-xs text-slate-500">
                  Complaint ID: {complaint.complaintId}
                </div>
                <h2 className="mt-1 text-2xl font-bold text-slate-900">
                  {complaint.title}
                </h2>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Tag className="h-3.5 w-3.5 text-[#176B45]" />
                    {complaint.category}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5 text-[#176B45]" />
                    {complaint.department}
                  </span>
                  {complaint.createdAt && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      Submitted {new Date(complaint.createdAt).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                    STATUS_BADGE_CLASSES[complaint.status] ||
                    STATUS_BADGE_CLASSES.Submitted
                  }`}
                >
                  {complaint.status}
                </span>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                    PRIORITY_BADGE_CLASSES[complaint.priority] ||
                    PRIORITY_BADGE_CLASSES.Medium
                  }`}
                >
                  {complaint.priority} Priority
                </span>
              </div>
            </div>

            {/* Stepper */}
            {isRejected ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-center gap-3 text-sm text-rose-800">
                <XCircle className="h-5 w-5 text-rose-600 shrink-0" />
                <div>
                  <span className="font-semibold">Complaint Rejected.</span> Review
                  the status history below for the administrator&apos;s reason.
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {PROGRESS_STEPS.map((step, index) => {
                  const completed =
                    currentStepIndex >= 0 && index <= currentStepIndex;
                  return (
                    <div
                      key={step}
                      className={`rounded-xl border p-3 text-center transition-colors ${
                        completed
                          ? 'border-emerald-300 bg-[#E9F5ED] text-[#176B45]'
                          : 'border-slate-200 bg-slate-50 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-center gap-1.5 text-xs font-semibold">
                        <CheckCircle2
                          className={`h-4 w-4 ${
                            completed ? 'text-[#176B45]' : 'text-slate-300'
                          }`}
                        />
                        {step}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-2 border-t border-slate-100">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Citizen Description
              </h3>
              <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                {complaint.description}
              </p>
            </div>
          </div>

          {/* Gemini Analysis */}
          <AiAnalysisCard aiAnalysis={complaint.aiAnalysis} />

          {/* Evidence Photo & Location */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs">
              <h3 className="text-base font-semibold text-slate-900">
                Location Details
              </h3>
              <div className="flex items-start gap-2 text-sm text-slate-700">
                <MapPin className="h-4 w-4 text-[#176B45] shrink-0 mt-0.5" />
                <span>
                  {complaint.location?.address || 'No street address specified.'}
                </span>
              </div>
              <LocationMapPreview location={complaint.location} height="220px" />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs">
              <h3 className="text-base font-semibold text-slate-900">
                Evidence Photograph
              </h3>
              {complaint.photoUrl ? (
                <div className="relative group">
                  <img
                    src={complaint.photoUrl}
                    alt="Complaint evidence"
                    className="w-full h-56 object-cover rounded-xl border border-slate-200"
                  />
                  <button
                    type="button"
                    onClick={() => setImageModalOpen(true)}
                    className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-900 cursor-pointer"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    Enlarge
                  </button>
                </div>
              ) : (
                <div className="h-56 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-sm text-slate-500">
                  No photo was attached to this complaint.
                </div>
              )}
            </div>
          </div>

          {/* Status History Timeline */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="text-base font-semibold text-slate-900 mb-4">
              Status History Timeline
            </h3>
            {Array.isArray(complaint.statusHistory) &&
            complaint.statusHistory.length > 0 ? (
              <ol className="relative border-l border-slate-200 ml-3 space-y-5">
                {complaint.statusHistory.map((entry, idx) => (
                  <li key={`${entry.timestamp}-${idx}`} className="ml-6">
                    <span className="absolute -left-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#E9F5ED] ring-4 ring-white">
                      <span className="h-2 w-2 rounded-full bg-[#176B45]" />
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          STATUS_BADGE_CLASSES[entry.status] ||
                          STATUS_BADGE_CLASSES.Submitted
                        }`}
                      >
                        {entry.status}
                      </span>
                      <span className="text-xs font-medium uppercase text-slate-500">
                        by {entry.role || 'system'}
                      </span>
                      {entry.timestamp && (
                        <span className="text-xs text-slate-400">
                          {new Date(entry.timestamp).toLocaleString()}
                        </span>
                      )}
                    </div>
                    {entry.note && (
                      <p className="mt-1.5 text-sm text-slate-700">{entry.note}</p>
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-slate-500">
                No status transitions recorded yet.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Image Enlargement Modal */}
      {imageModalOpen && complaint?.photoUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
          onClick={() => setImageModalOpen(false)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setImageModalOpen(false)}
              className="absolute -top-3 -right-3 flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-800 shadow-lg hover:bg-slate-100 cursor-pointer"
              aria-label="Close enlarged photo"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={complaint.photoUrl}
              alt="Enlarged complaint evidence"
              className="max-h-[85vh] rounded-xl object-contain bg-black"
            />
          </div>
        </div>
      )}
    </div>
  );
}
