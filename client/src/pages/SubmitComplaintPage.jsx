import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Camera,
  Sparkles,
  Send,
  CheckCircle2,
  Loader2,
  X,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { COMPLAINT_CATEGORIES, PRIORITY_BADGE_CLASSES, STATUS_BADGE_CLASSES } from '../utils/constants.js';
import {
  analyzeComplaintWithAI,
  submitComplaint,
  uploadComplaintPhoto,
} from '../services/complaintService.js';
import { extractApiError } from '../services/apiClient.js';
import LocationPicker from '../components/LocationPicker.jsx';
import AiAnalysisCard from '../components/AiAnalysisCard.jsx';

export default function SubmitComplaintPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const initialCategory = searchParams.get('category') || 'Potholes';

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(initialCategory);
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState({
    address: '',
    lat: null,
    lng: null,
  });

  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('');

  const [previewAiLoading, setPreviewAiLoading] = useState(false);
  const [previewAiResult, setPreviewAiResult] = useState(null);
  const [previewAiError, setPreviewAiError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedComplaint, setSubmittedComplaint] = useState(null);

  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (paramCat) {
      setCategory(paramCat);
    }
  }, [searchParams]);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be 5 MB or smaller.');
      return;
    }

    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoFile(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
  };

  const clearPhoto = () => {
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoFile(null);
    setPhotoPreviewUrl('');
  };

  const handlePreviewAi = async () => {
    setPreviewAiError('');
    if (!title.trim() || !description.trim()) {
      toast.error('Please enter both title and description before running Gemini AI preview.');
      return;
    }

    setPreviewAiLoading(true);
    try {
      const data = await analyzeComplaintWithAI({
        title: title.trim(),
        description: description.trim(),
        category,
        location,
      });
      setPreviewAiResult(data.aiAnalysis);
      toast.success('Gemini AI triage analysis completed.');
    } catch (err) {
      const msg = extractApiError(err, 'Failed to run Gemini AI analysis.');
      setPreviewAiError(msg);
      toast.error(msg);
    } finally {
      setPreviewAiLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!title.trim() || !description.trim()) {
      setSubmitError('Complaint title and description are required.');
      return;
    }

    setSubmitting(true);
    try {
      let uploadedPhotoUrl = null;
      if (photoFile) {
        uploadedPhotoUrl = await uploadComplaintPhoto(photoFile, user?.uid);
      }

      const data = await submitComplaint({
        title: title.trim(),
        description: description.trim(),
        category,
        location,
        photoUrl: uploadedPhotoUrl,
      });

      setSubmittedComplaint(data.complaint);
      toast.success('Complaint submitted and analyzed by Gemini AI!');
    } catch (err) {
      const msg = extractApiError(err, 'Failed to submit complaint.');
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setTitle('');
    setDescription('');
    setCategory('Potholes');
    setLocation({ address: '', lat: null, lng: null });
    clearPhoto();
    setPreviewAiResult(null);
    setPreviewAiError('');
    setSubmitError('');
    setSubmittedComplaint(null);
  };

  if (submittedComplaint) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="rounded-2xl border border-emerald-200 bg-white p-8 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E9F5ED] text-[#176B45]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">
                  Complaint Submitted Successfully
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Your report has been saved to Firestore with ID{' '}
                  <span className="font-mono font-semibold text-slate-900">
                    {submittedComplaint.complaintId}
                  </span>
                  .
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <span
                className={`rounded-full border px-3 py-1 text-xs font-medium ${
                  STATUS_BADGE_CLASSES[submittedComplaint.status] ||
                  STATUS_BADGE_CLASSES.Submitted
                }`}
              >
                Status: {submittedComplaint.status}
              </span>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-medium ${
                  PRIORITY_BADGE_CLASSES[submittedComplaint.priority] ||
                  PRIORITY_BADGE_CLASSES.Medium
                }`}
              >
                Priority: {submittedComplaint.priority}
              </span>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <div>
              <div className="text-xs font-semibold uppercase text-slate-500">
                Title
              </div>
              <div className="mt-0.5 font-medium text-slate-900">
                {submittedComplaint.title}
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase text-slate-500">
                Assigned Department
              </div>
              <div className="mt-0.5 font-medium text-slate-900">
                {submittedComplaint.department}
              </div>
            </div>
            <div className="sm:col-span-2">
              <div className="text-xs font-semibold uppercase text-slate-500">
                Location
              </div>
              <div className="mt-0.5 text-slate-700">
                {submittedComplaint.location?.address || 'No address provided'}
                {typeof submittedComplaint.location?.lat === 'number' &&
                  ` (${submittedComplaint.location.lat}, ${submittedComplaint.location.lng})`}
              </div>
            </div>
          </div>

          <div className="mt-6">
            <AiAnalysisCard aiAnalysis={submittedComplaint.aiAnalysis} />
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to={`/complaints/${submittedComplaint.complaintId}`}
              className="inline-flex items-center gap-2 rounded-lg bg-[#176B45] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#125637] transition-colors"
            >
              Track Complaint Progress
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/my-complaints"
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Go to My Complaints
            </Link>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Submit Another Issue
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          Report a Civic Issue
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Provide clear details, optional photo evidence, and a location pin.
          Google Gemini AI will automatically triage your submission.
        </p>
      </div>

      {submitError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-start gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{submitError}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label
              htmlFor="complaint-title"
              className="block text-sm font-semibold text-slate-800 mb-1.5"
            >
              Issue Title <span className="text-rose-500">*</span>
            </label>
            <input
              id="complaint-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Large pothole near Main Street school crossing"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#176B45] focus:outline-none focus:ring-2 focus:ring-[#176B45]/20"
            />
          </div>

          <div>
            <label
              htmlFor="complaint-category"
              className="block text-sm font-semibold text-slate-800 mb-1.5"
            >
              Category
            </label>
            <select
              id="complaint-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#176B45] focus:outline-none focus:ring-2 focus:ring-[#176B45]/20"
            >
              {COMPLAINT_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="complaint-description"
            className="block text-sm font-semibold text-slate-800 mb-1.5"
          >
            Detailed Description <span className="text-rose-500">*</span>
          </label>
          <textarea
            id="complaint-description"
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the severity, how long it has persisted, and any safety risks..."
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#176B45] focus:outline-none focus:ring-2 focus:ring-[#176B45]/20"
          />
        </div>

        {/* Photo Upload */}
        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1.5">
            Evidence Photo (Optional, max 5 MB)
          </label>
          {photoPreviewUrl ? (
            <div className="relative inline-block">
              <img
                src={photoPreviewUrl}
                alt="Complaint preview"
                className="h-44 w-auto rounded-xl border border-slate-200 object-cover"
              />
              <button
                type="button"
                onClick={clearPhoto}
                className="absolute -top-2 -right-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-rose-600 text-white shadow hover:bg-rose-700 cursor-pointer"
                aria-label="Remove photo"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center hover:border-[#176B45]/60 hover:bg-emerald-50/30 transition-colors cursor-pointer">
              <Camera className="h-8 w-8 text-slate-400 mb-2" />
              <span className="text-sm font-medium text-slate-700">
                Click to upload a photograph
              </span>
              <span className="mt-1 text-xs text-slate-500">
                PNG, JPG, or WebP up to 5 MB (stored in Firebase Storage)
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </label>
          )}
        </div>

        {/* Location Picker */}
        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1.5">
            Location & Map Pin
          </label>
          <LocationPicker value={location} onChange={setLocation} />
        </div>

        {/* Gemini Preview Section */}
        <div className="pt-2 border-t border-slate-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                AI Triage Preview (Optional)
              </h2>
              <p className="text-xs text-slate-500">
                Test how Google Gemini classifies your complaint before final submission.
              </p>
            </div>
            <button
              type="button"
              onClick={handlePreviewAi}
              disabled={previewAiLoading || submitting}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-300 bg-[#E9F5ED] px-4 py-2 text-xs font-semibold text-[#176B45] hover:bg-emerald-100 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {previewAiLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {previewAiLoading ? 'Analyzing with Gemini...' : 'Preview Gemini AI Analysis'}
            </button>
          </div>

          {previewAiError && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              {previewAiError}
            </div>
          )}

          {previewAiResult && (
            <AiAnalysisCard
              aiAnalysis={previewAiResult}
              title="Live Gemini AI Triage Preview"
            />
          )}
        </div>

        {/* Submit Actions */}
        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-end gap-3">
          <Link
            to="/my-complaints"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-[#176B45] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#125637] disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer shadow-xs"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {submitting ? 'Submitting & Running Gemini AI...' : 'Submit Complaint'}
          </button>
        </div>
      </form>
    </div>
  );
}
