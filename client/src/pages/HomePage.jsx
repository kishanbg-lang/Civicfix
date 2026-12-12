import { useEffect, useState } from 'react';
import { fetchHealthStatus } from '../services/apiClient.js';
import { COMPLAINT_CATEGORIES } from '../utils/constants.js';

export default function HomePage() {
  const [apiStatus, setApiStatus] = useState('checking');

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
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      {/* Hero Section */}
      <section className="rounded-2xl bg-white border border-slate-200 p-8 sm:p-10 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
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

        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
          Report Local Civic Issues. Faster Resolution with AI Triage.
        </h1>
        <p className="mt-4 max-w-2xl text-base text-slate-600 leading-relaxed">
          CivicFix enables citizens to report public infrastructure issues with
          photo evidence and map coordinates. Google Gemini AI assists municipal
          administrators by summarizing reports and recommending priority and
          department routing.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            disabled
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white opacity-60 cursor-not-allowed"
            title="Complaint submission form will be built in the next step"
          >
            Report a Complaint (Coming Soon)
          </button>
          <button
            type="button"
            disabled
            className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 opacity-60 cursor-not-allowed"
            title="Admin portal will be built in the next step"
          >
            Admin Dashboard (Coming Soon)
          </button>
        </div>
      </section>

      {/* Supported Categories */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900 mb-4">
          Supported Issue Categories
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {COMPLAINT_CATEGORIES.map((category) => (
            <div
              key={category.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <h3 className="font-semibold text-slate-900">{category.label}</h3>
              <p className="mt-1.5 text-sm text-slate-600">
                {category.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
