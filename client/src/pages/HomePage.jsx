import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  MapPin,
  Sparkles,
  ClipboardCheck,
  ShieldCheck,
  Search,
  FileText,
} from 'lucide-react';
import { fetchHealthStatus } from '../services/apiClient.js';
import { COMPLAINT_CATEGORIES } from '../utils/constants.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function HomePage() {
  const [apiStatus, setApiStatus] = useState('checking');
  const { user, isAdmin } = useAuth();

  useEffect(() => {
    let active = true;

    fetchHealthStatus()
      .then((data) => {
        if (active && data?.status === 'ok') {
          setApiStatus('online');
        } else if (active) {
          setApiStatus('offline');
        }
      })
      .catch(() => {
        if (active) {
          setApiStatus('offline');
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-12">
      {/* Hero Section */}
      <section className="rounded-2xl bg-white border border-slate-200 p-8 sm:p-10 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <span className="inline-flex items-center rounded-full bg-[#E9F5ED] px-3.5 py-1 text-xs font-semibold text-[#176B45]">
            Intelligent Public Complaint Management System
          </span>

          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600">
            <span
              className={`h-2 w-2 rounded-full ${
                apiStatus === 'online'
                  ? 'bg-emerald-500'
                  : apiStatus === 'checking'
                    ? 'bg-amber-400'
                    : 'bg-rose-500'
              }`}
            />
            <span>
              Backend API:{' '}
              {apiStatus === 'online'
                ? 'Connected'
                : apiStatus === 'checking'
                  ? 'Checking...'
                  : 'Offline'}
            </span>
          </div>
        </div>

        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 max-w-3xl">
          Report Local Civic Issues. Faster Resolution with Google Gemini AI Triage.
        </h1>
        <p className="mt-4 max-w-2xl text-base text-slate-600 leading-relaxed">
          CivicFix enables citizens to report public infrastructure issues with
          photo evidence and OpenStreetMap coordinates. Google Gemini AI analyzes
          incoming complaints to recommend priority, route departments, and
          surface related issues for municipal administrators.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to={user ? '/submit' : '/login'}
            className="inline-flex items-center gap-2 rounded-lg bg-[#176B45] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#125637] transition-colors shadow-xs"
          >
            {user ? 'Report a Complaint' : 'Sign In to Report Issue'}
            <ArrowRight className="h-4 w-4" />
          </Link>

          {user ? (
            <Link
              to="/my-complaints"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <FileText className="h-4 w-4" />
              My Complaints
            </Link>
          ) : (
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Create Citizen Account
            </Link>
          )}

          <Link
            to="/track"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Search className="h-4 w-4" />
            Track Complaint
          </Link>

          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-300 bg-[#E9F5ED] px-5 py-2.5 text-sm font-semibold text-[#176B45] hover:bg-emerald-100 transition-colors"
            >
              <ShieldCheck className="h-4 w-4" />
              Open Admin Dashboard
            </Link>
          )}
        </div>
      </section>

      {/* Workflow Overview */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#E9F5ED] text-[#176B45]">
            <MapPin className="h-5 w-5" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">
            1. Report with Photo & Pin
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Describe the issue, upload photo evidence, and drop an exact pin on
            OpenStreetMap.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#E9F5ED] text-[#176B45]">
            <Sparkles className="h-5 w-5" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">
            2. Real Gemini AI Triage
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Our Express backend sends your report to Gemini (`gemini-2.5-flash`)
            to classify priority, department, and operational summary.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#E9F5ED] text-[#176B45]">
            <ClipboardCheck className="h-5 w-5" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">
            3. Track Every Status Update
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Municipal admins review, assign departments, and update progress
            with a transparent status history timeline.
          </p>
        </div>
      </section>

      {/* Supported Categories */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-slate-900">
            Supported Issue Categories
          </h2>
          <Link
            to="/submit"
            className="text-sm font-semibold text-[#176B45] hover:underline"
          >
            Submit an issue &rarr;
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {COMPLAINT_CATEGORIES.map((category) => (
            <Link
              key={category.id}
              to={`/submit?category=${encodeURIComponent(category.value)}`}
              className="group rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-[#176B45]/40 hover:shadow-sm transition-all"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-slate-900 group-hover:text-[#176B45] transition-colors">
                  {category.label}
                </h3>
                <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-[#176B45] transition-colors" />
              </div>
              <p className="mt-1.5 text-sm text-slate-600">
                {category.description}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
