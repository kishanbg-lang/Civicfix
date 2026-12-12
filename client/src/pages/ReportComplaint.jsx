import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ImagePlus, X, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { isStorageConfigured } from '../firebase/firebase.js';
import { createComplaint, analyzeComplaint } from '../services/complaintService.js';
import {
  uploadComplaintPhoto,
  STORAGE_UNAVAILABLE_MESSAGE,
} from '../services/storageService.js';
import { extractApiError } from '../services/api.js';
import { validateComplaintForm, validateImageFile } from '../utils/validators.js';
import Sidebar from '../components/Sidebar.jsx';
import LocationPicker from '../components/LocationPicker.jsx';
import AIAnalysisCard from '../components/AIAnalysisCard.jsx';
import Loading from '../components/Loading.jsx';

const REPORT_CATEGORIES = [
  'Roads and potholes',
  'Garbage management',
  'Water supply',
  'Streetlights',
  'Drainage',
  'Public infrastructure',
  'Other',
];

export default function ReportComplaint() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialCat =
    REPORT_CATEGORIES.find(
      (c) => c.toLowerCase() === (searchParams.get('category') || '').toLowerCase()
    ) || REPORT_CATEGORIES[0];

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(initialCat);
  const [address, setAddress] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [storageUnavailable, setStorageUnavailable] = useState(!isStorageConfigured);
  const [photoSkippedNotice, setPhotoSkippedNotice] = useState('');

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [loadingStage, setLoadingStage] = useState(''); // '', 'uploading', 'submitting', 'analyzing'
  const [submittedComplaint, setSubmittedComplaint] = useState(null);
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const validationMsg = validateImageFile(file);
    if (validationMsg) {
      setPhotoError(validationMsg);
      return;
    }

    setPhotoError('');
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  function clearPhoto() {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(null);
    setPhotoPreview('');
    setPhotoError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError('');
    setAiError('');

    const errors = validateComplaintForm({
      title,
      description,
      category,
      address,
      lat,
      lng,
    });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    try {
      let photoUrl = null;
      setPhotoSkippedNotice('');
      if (photoFile && !storageUnavailable) {
        setLoadingStage('uploading');
        try {
          photoUrl = await uploadComplaintPhoto(photoFile, user.uid);
        } catch (uploadErr) {
          if (uploadErr?.isStorageUnavailable) {
            setStorageUnavailable(true);
            clearPhoto();
            setPhotoSkippedNotice(
              'Note: Your complaint was saved without the attached photo because Firebase Storage is currently unavailable on this plan.'
            );
            photoUrl = null;
          } else {
            throw uploadErr;
          }
        }
      }

      setLoadingStage('submitting');
      const payload = {
        title: title.trim(),
        description: description.trim(),
        category,
        location: {
          address: address.trim() || 'Pinpointed on map',
          lat: lat !== '' ? Number(lat) : null,
          lng: lng !== '' ? Number(lng) : null,
        },
        photoUrl,
      };

      // Backend POST /api/complaints saves to Firestore & triggers Gemini AI
      const res = await createComplaint(payload);
      const complaint = res?.complaint || res;
      setSubmittedComplaint(complaint);

      if (!complaint?.aiAnalysis) {
        setAiError(
          'Complaint saved, but Gemini AI analysis was unavailable at submission time.'
        );
      }
    } catch (err) {
      setSubmitError(extractApiError(err, 'Failed to submit complaint.'));
    } finally {
      setLoadingStage('');
    }
  }

  async function handleRetryAiAnalysis() {
    if (!submittedComplaint) return;
    setAiError('');
    setLoadingStage('analyzing');
    try {
      const res = await analyzeComplaint({
        title: submittedComplaint.title,
        description: submittedComplaint.description,
        category: submittedComplaint.category,
        location: submittedComplaint.location,
      });
      setSubmittedComplaint((prev) => ({
        ...prev,
        aiAnalysis: res?.aiAnalysis || null,
      }));
    } catch (err) {
      setAiError(extractApiError(err, 'Gemini AI analysis failed.'));
    } finally {
      setLoadingStage('');
    }
  }

  const isBusy = Boolean(loadingStage);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex gap-8">
      <Sidebar />

      <div className="flex-1 min-w-0 space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#191918]">
            Report a Complaint
          </h1>
          <p className="text-sm text-[#5F5E5B]">
            Provide clear details and location. Our backend will run Google
            Gemini AI to recommend priority and department routing.
          </p>
        </div>

        {submittedComplaint ? (
          <div className="space-y-6">
            <div className="rounded-2xl bg-[#DBEDDB]/60 border border-[#BFE0BF] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#2B6E44]">
                  Complaint submitted successfully
                </p>
                <p className="text-xs text-[#2B6E44]">
                  Complaint ID:{' '}
                  <span className="font-mono font-semibold">
                    {submittedComplaint.complaintId}
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/complaints/${submittedComplaint.complaintId}`)
                  }
                  className="rounded-lg bg-[#191918] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2f2f2d] transition-colors cursor-pointer"
                >
                  Open Complaint Details →
                </button>
                <Link
                  to="/my-complaints"
                  className="rounded-lg border border-[#E5E5E3] bg-white px-4 py-2 text-xs font-medium text-[#191918] hover:bg-[#F7F7F5] transition-colors"
                >
                  My Complaints
                </Link>
              </div>
            </div>

            {photoSkippedNotice && (
              <div className="rounded-xl bg-[#FDECC8]/60 border border-[#F6D799] px-4 py-3 text-xs font-medium text-[#9A6700]">
                {photoSkippedNotice}
              </div>
            )}

            {loadingStage === 'analyzing' ? (
              <div className="rounded-2xl bg-white border border-[#E5E5E3] p-6">
                <Loading label="Gemini is analyzing your complaint..." />
              </div>
            ) : (
              <>
                {aiError && (
                  <div className="rounded-xl bg-[#FFE2DD] border border-[#F8C4BC] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs font-medium text-[#A5382B]">
                      {aiError}
                    </p>
                    <button
                      type="button"
                      onClick={handleRetryAiAnalysis}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-[#F8C4BC] px-3 py-1.5 text-xs font-semibold text-[#A5382B] hover:bg-[#F7F7F5] shrink-0 cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Retry AI Analysis</span>
                    </button>
                  </div>
                )}

                <AIAnalysisCard aiAnalysis={submittedComplaint.aiAnalysis} />
              </>
            )}
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="rounded-2xl bg-white border border-[#E5E5E3] p-6 sm:p-8 space-y-6 max-w-3xl"
          >
            {submitError && (
              <div
                role="alert"
                className="rounded-lg bg-[#FFE2DD] border border-[#F8C4BC] px-4 py-3 text-xs font-medium text-[#A5382B]"
              >
                {submitError}
              </div>
            )}

            {isBusy && (
              <div className="rounded-xl bg-[#EBF4FD] border border-[#C5DFF8] p-4">
                <Loading
                  label={
                    loadingStage === 'uploading'
                      ? 'Uploading photo evidence...'
                      : 'Submitting complaint...'
                  }
                  sublabel="Your complaint is being saved and routed to the backend."
                />
              </div>
            )}

            {/* Title */}
            <div className="space-y-1.5">
              <label
                htmlFor="complaint-title"
                className="block text-xs font-semibold text-[#191918]"
              >
                Complaint Title
              </label>
              <input
                id="complaint-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Large pothole near Main Street school crossing"
                className="w-full rounded-lg bg-[#F7F7F5] border border-[#E5E5E3] px-3.5 py-2.5 text-sm text-[#191918] placeholder:text-[#9B9A97] focus:outline-none focus:bg-white focus:border-[#2383E2]"
              />
              {fieldErrors.title && (
                <p className="text-xs text-[#A5382B]">{fieldErrors.title}</p>
              )}
            </div>

            {/* Category */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#191918]">
                Category
              </span>
              <div className="flex flex-wrap gap-2">
                {REPORT_CATEGORIES.map((cat) => {
                  const selected = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#191918] text-white border-[#191918]'
                          : 'bg-[#F7F7F5] text-[#5F5E5B] border-[#E5E5E3] hover:bg-[#EFEFED] hover:text-[#191918]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
              {fieldErrors.category && (
                <p className="text-xs text-[#A5382B]">{fieldErrors.category}</p>
              )}
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label
                htmlFor="complaint-description"
                className="block text-xs font-semibold text-[#191918]"
              >
                Detailed Description
              </label>
              <textarea
                id="complaint-description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the issue, severity, nearby landmarks, and safety impact..."
                className="w-full rounded-lg bg-[#F7F7F5] border border-[#E5E5E3] px-3.5 py-2.5 text-sm text-[#191918] placeholder:text-[#9B9A97] focus:outline-none focus:bg-white focus:border-[#2383E2]"
              />
              {fieldErrors.description && (
                <p className="text-xs text-[#A5382B]">
                  {fieldErrors.description}
                </p>
              )}
            </div>

            {/* Location Picker */}
            <LocationPicker
              address={address}
              lat={lat}
              lng={lng}
              onAddressChange={setAddress}
              onCoordsChange={(nextLat, nextLng) => {
                setLat(nextLat);
                setLng(nextLng);
              }}
              error={fieldErrors.location}
            />

            {/* Optional Photo Upload */}
            <div className="space-y-2">
              <label
                htmlFor="complaint-photo"
                className="block text-xs font-semibold text-[#191918]"
              >
                Optional Photo Upload (JPG, JPEG, PNG, WebP · Max 5 MB)
              </label>

              {storageUnavailable ? (
                <div className="rounded-xl border border-[#F6D799] bg-[#FDECC8]/50 px-4 py-3 text-xs text-[#9A6700]">
                  {STORAGE_UNAVAILABLE_MESSAGE}
                </div>
              ) : !photoPreview ? (
                <label
                  htmlFor="complaint-photo"
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#CFCFC9] bg-[#FBFBFA] px-4 py-6 text-center cursor-pointer hover:bg-[#F7F7F5] transition-colors"
                >
                  <ImagePlus className="h-5 w-5 text-[#5F5E5B]" />
                  <span className="text-xs font-medium text-[#191918]">
                    Click to attach photo evidence
                  </span>
                  <span className="text-[11px] text-[#9B9A97]">
                    JPG, JPEG, PNG, or WebP up to 5 MB
                  </span>
                  <input
                    id="complaint-photo"
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              ) : (
                <div className="relative rounded-xl overflow-hidden border border-[#E5E5E3] bg-[#F7F7F5]">
                  <img
                    src={photoPreview}
                    alt="Selected complaint evidence"
                    className="max-h-56 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={clearPhoto}
                    className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-white/95 border border-[#E5E5E3] px-2.5 py-1 text-xs font-medium text-[#191918] hover:bg-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              )}

              {photoError && (
                <p className="text-xs text-[#A5382B]">{photoError}</p>
              )}

              {!storageUnavailable && (
                <p className="text-[11px] text-[#5F5E5B]">
                  Photo upload is optional. If Firebase Storage is unavailable on the current plan, you can still submit your complaint without a photo.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isBusy}
              className="w-full rounded-lg bg-[#2383E2] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1a73cc] disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {isBusy ? 'Submitting complaint...' : 'Submit Complaint'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
