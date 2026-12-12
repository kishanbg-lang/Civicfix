import { useEffect, useState } from 'react';
import {
  X,
  Save,
  Loader2,
  MapPin,
  Clock,
  Tag,
  Maximize2,
  AlertTriangle,
  Cpu,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  PRIORITY_BADGE_CLASSES,
  STATUS_BADGE_CLASSES,
} from '../../utils/constants.js';
import { classifyComplaintByRules } from '../../utils/classifyComplaint.js';
import { findPossibleDuplicates } from '../../utils/duplicateCheck.js';
import { updateComplaintStatus } from '../../services/complaintService.js';
import { extractApiError } from '../../services/api.js';
import AIAnalysisCard from '../AIAnalysisCard.jsx';
import { LocationMapPreview } from '../LocationPicker.jsx';
import DepartmentSelector from './DepartmentSelector.jsx';

export default function ComplaintDetailsModal({
  complaint,
  allComplaints = [],
  onClose,
  onUpdated,
  onSelectComplaint,
}) {
  const [status, setStatus] = useState(complaint?.status || 'Submitted');
  const [priority, setPriority] = useState(complaint?.priority || 'Medium');
  const [department, setDepartment] = useState(
    complaint?.department || 'General Administration'
  );
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [enlargedPhoto, setEnlargedPhoto] = useState(false);

  useEffect(() => {
    if (complaint) {
      setStatus(complaint.status || 'Submitted');
      setPriority(complaint.priority || 'Medium');
      setDepartment(complaint.department || 'General Administration');
      setNote('');
      setEnlargedPhoto(false);
    }
  }, [complaint]);

  if (!complaint) return null;

  const ruleAnalysis = classifyComplaintByRules({
    title: complaint.title,
    description: complaint.description,
    locationText: complaint.location?.address || '',
  });

  const possibleDuplicates = findPossibleDuplicates(complaint, allComplaints);

  const handleSaveUpdate = async (e) => {
    e.preventDefault();

    if (status === 'Rejected' && !note.trim()) {
      toast.error('Please enter a rejection reason in the note field.');
      return;
    }

    setSaving(true);
    try {
      const response = await updateComplaintStatus(complaint.complaintId, {
        status,
        priority,
        department,
        note: note.trim() || undefined,
      });
      toast.success('Complaint updated in Firestore.');
      if (onUpdated) {
        onUpdated(response.complaint);
      }
      setNote('');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update complaint.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <div className="font-mono text-xs text-slate-500">
              Complaint ID: {complaint.complaintId} &bull; Citizen UID:{' '}
              {complaint.userId}
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              {complaint.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
            aria-label="Close complaint details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Badges & Meta */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span
              className={`rounded-full border px-3 py-1 font-semibold ${
                STATUS_BADGE_CLASSES[complaint.status] ||
                STATUS_BADGE_CLASSES.Submitted
              }`}
            >
              Status: {complaint.status}
            </span>
            <span
              className={`rounded-full border px-3 py-1 font-semibold ${
                PRIORITY_BADGE_CLASSES[complaint.priority] ||
                PRIORITY_BADGE_CLASSES.Medium
              }`}
            >
              Priority: {complaint.priority}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-medium text-slate-700">
              <Tag className="h-3.5 w-3.5 text-[#176B45]" />
              {complaint.category}
            </span>
            {complaint.createdAt && (
              <span className="inline-flex items-center gap-1 text-slate-500">
                <Clock className="h-3.5 w-3.5" />
                Submitted {new Date(complaint.createdAt).toLocaleString()}
              </span>
            )}
          </div>

          {/* Description */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Citizen Description
            </h3>
            <p className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">
              {complaint.description}
            </p>
          </div>

          {/* Real Google Gemini AI Analysis */}
          <AIAnalysisCard aiAnalysis={complaint.aiAnalysis} />

          {/* Rule-based Intelligence & Duplicate Detection */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <Cpu className="h-4 w-4 text-[#176B45]" />
                Rule-Based Keyword Triage (Non-AI)
              </div>
              <div className="text-xs text-slate-700 space-y-1">
                <div>
                  <span className="font-semibold">Suggested Category:</span>{' '}
                  {ruleAnalysis.suggestedCategory}
                </div>
                <div>
                  <span className="font-semibold">Suggested Department:</span>{' '}
                  {ruleAnalysis.suggestedDepartment}
                </div>
                <div>
                  <span className="font-semibold">Rule-Based Priority:</span>{' '}
                  {ruleAnalysis.suggestedPriority}
                </div>
                <div className="text-slate-500">{ruleAnalysis.priorityReason}</div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Rule-Based Duplicate Check
              </div>
              {possibleDuplicates.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No strong duplicate candidates found among unresolved complaints.
                </p>
              ) : (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-amber-800">
                    Possible duplicate complaint detected:
                  </p>
                  {possibleDuplicates.map(({ complaint: dup, reason }) => (
                    <div
                      key={dup.complaintId}
                      className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-xs"
                    >
                      <div className="truncate">
                        <span className="font-semibold">{dup.title}</span>
                        <span className="text-amber-800"> — {reason}</span>
                      </div>
                      {onSelectComplaint && (
                        <button
                          type="button"
                          onClick={() => onSelectComplaint(dup)}
                          className="shrink-0 font-semibold text-[#176B45] hover:underline cursor-pointer"
                        >
                          Inspect
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Location & Evidence */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 p-4 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Location & Map
              </h3>
              <div className="flex items-start gap-2 text-xs text-slate-700">
                <MapPin className="h-4 w-4 text-[#176B45] shrink-0" />
                <span>
                  {complaint.location?.address || 'No street address provided'}
                  {typeof complaint.location?.lat === 'number' &&
                    ` (${complaint.location.lat}, ${complaint.location.lng})`}
                </span>
              </div>
              <LocationMapPreview
                lat={complaint.location?.lat}
                lng={complaint.location?.lng}
                address={complaint.location?.address}
              />
            </div>

            <div className="rounded-xl border border-slate-200 p-4 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Evidence Photograph
              </h3>
              {complaint.photoUrl ? (
                <div className="relative">
                  <img
                    src={complaint.photoUrl}
                    alt="Complaint evidence"
                    className="w-full h-52 object-cover rounded-xl border border-slate-200"
                  />
                  <button
                    type="button"
                    onClick={() => setEnlargedPhoto(true)}
                    className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg bg-slate-900/80 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-900 cursor-pointer"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    Enlarge
                  </button>
                </div>
              ) : (
                <div className="h-52 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-xs text-slate-500">
                  No photograph uploaded.
                </div>
              )}
            </div>
          </div>

          {/* Admin Triage Controls */}
          <form
            onSubmit={handleSaveUpdate}
            className="rounded-xl border border-emerald-200 bg-[#E9F5ED]/40 p-5 space-y-4"
          >
            <h3 className="text-base font-bold text-[#202B25]">
              Administrator Triage & Status Update
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#176B45] focus:outline-none"
                >
                  {COMPLAINT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Priority Override
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#176B45] focus:outline-none"
                >
                  {COMPLAINT_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                      {complaint.aiAnalysis?.priority === p
                        ? ' (Gemini Suggested)'
                        : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assigned Department
                </label>
                <DepartmentSelector
                  value={department}
                  onChange={setDepartment}
                  recommendedDepartment={complaint.aiAnalysis?.department}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Admin Note / Resolution Summary{' '}
                {status === 'Rejected' && (
                  <span className="text-rose-600">(Required for rejection)</span>
                )}
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  status === 'Rejected'
                    ? 'Provide a clear reason for rejecting this complaint...'
                    : 'Optional note recorded in statusHistory (visible to citizen)...'
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#176B45] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B45] px-5 py-2 text-xs font-semibold text-white hover:bg-[#125637] disabled:opacity-60 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {saving ? 'Saving to Firestore...' : 'Save Triage Update'}
              </button>
            </div>
          </form>

          {/* Status History */}
          <div className="rounded-xl border border-slate-200 p-4">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              Recorded Status Timeline
            </h3>
            {Array.isArray(complaint.statusHistory) &&
            complaint.statusHistory.length > 0 ? (
              <div className="space-y-3">
                {complaint.statusHistory.map((entry, idx) => (
                  <div
                    key={`${entry.timestamp}-${idx}`}
                    className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full border px-2 py-0.5 font-semibold ${
                            STATUS_BADGE_CLASSES[entry.status] ||
                            STATUS_BADGE_CLASSES.Submitted
                          }`}
                        >
                          {entry.status}
                        </span>
                        <span className="font-medium text-slate-600 uppercase">
                          {entry.role}
                        </span>
                        <span className="font-mono text-slate-400">
                          ({entry.changedBy})
                        </span>
                      </div>
                      {entry.note && (
                        <p className="text-slate-700">{entry.note}</p>
                      )}
                    </div>
                    <span className="text-slate-400">
                      {entry.timestamp
                        ? new Date(entry.timestamp).toLocaleString()
                        : ''}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No status history recorded.</p>
            )}
          </div>
        </div>
      </div>

      {enlargedPhoto && complaint.photoUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4"
          onClick={() => setEnlargedPhoto(false)}
        >
          <img
            src={complaint.photoUrl}
            alt="Full size complaint evidence"
            className="max-h-[90vh] max-w-[90vw] rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
