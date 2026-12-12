import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Eye,
  Cpu,
  Route,
  ShieldCheck,
} from 'lucide-react';
import { fetchHealthStatus } from '../services/apiClient.js';
import { useAuth } from '../context/AuthContext.jsx';

const HOW_IT_WORKS = [
  {
    step: '1',
    title: 'Report',
    description:
      'Citizens submit public complaints with descriptions, photos, and locations.',
    icon: FileText,
  },
  {
    step: '2',
    title: 'AI Analysis',
    description:
      'Gemini analyzes complaints and recommends categories, priorities, and departments.',
    icon: Sparkles,
  },
  {
    step: '3',
    title: 'Resolution',
    description:
      'Administrators review reports, assign teams, and update status until resolved.',
    icon: CheckCircle2,
  },
];

const HOME_CATEGORIES = [
  {
    title: 'Roads and potholes',
    description: 'Damaged pavement, craters, and hazardous road surfaces.',
  },
  {
    title: 'Garbage management',
    description: 'Overflowing bins, illegal dumping, and missed pickups.',
  },
  {
    title: 'Water leakage',
    description: 'Burst pipelines, leaking valves, and street water wastage.',
  },
  {
    title: 'Streetlights',
    description: 'Non-functioning street lamps and poorly lit pedestrian areas.',
  },
  {
    title: 'Drainage',
    description: 'Clogged storm drains, waterlogging, and sewer overflows.',
  },
  {
    title: 'Public safety',
    description: 'Broken railings, fallen signage, and urgent neighborhood hazards.',
  },
];

const WHY_CIVICFIX = [
  {
    title: 'Transparent complaint tracking',
    description:
      'Follow every status change from submission to resolution with timestamped updates.',
    icon: Eye,
  },
  {
    title: 'AI-assisted classification',
    description:
      'Google Gemini summarizes issues and highlights urgency without manual bottlenecks.',
    icon: Cpu,
  },
  {
    title: 'Faster department routing',
    description:
      'Reports reach the right municipal team—roads, sanitation, water, or electrical—immediately.',
    icon: Route,
  },
  {
    title: 'Better public accountability',
    description:
      'Every complaint has a verifiable audit trail and administrative review history.',
    icon: ShieldCheck,
  },
];

export default function HomePage() {
  const [apiStatus, setApiStatus] = useState('checking');
  const { user, isAdmin } = useAuth();

  useEffect(() => {
    let active = true;

    fetchHealthStatus()
      .then((data) => {
        if (active && data?.status === 'ok') setApiStatus('online');
        else if (active) setApiStatus('offline');
      })
      .catch(() => {
        if (active) setApiStatus('offline');
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12">
      {/* Notion + Figma Inspired Hero Banner */}
      <section className="rounded-2xl bg-[#F5F2FB] border border-[#E6DFF2] p-7 sm:p-11">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-white/80 border border-[#E6DFF2] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#5B21B6]">
            <span>✦</span>
            <span>Community Reporting · CivicFix</span>
          </span>

          <div className="inline-flex items-center gap-2 rounded-md border border-[#E6DFF2] bg-white/85 px-2.5 py-1 text-xs font-medium text-[#5F5E5B]">
            <span
              className={`h-2 w-2 rounded-full ${
                apiStatus === 'online'
                  ? 'bg-[#2B6E44]'
                  : apiStatus === 'checking'
                    ? 'bg-[#9A6700] animate-pulse'
                    : 'bg-[#A5382B]'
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.025em] text-[#191918] leading-[1.12]">
              Make Your City Better,{' '}
              <span className="text-[#5B21B6]">One Report at a Time.</span>
            </h1>

            <p className="max-w-xl text-[15px] sm:text-base text-[#5F5E5B] leading-relaxed">
              Report public problems, track their progress and help create
              safer, cleaner communities. Small reports create big local impact.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                to="/report"
                className="inline-flex items-center gap-2 rounded-lg bg-[#191918] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2f2f2d] transition-colors"
              >
                <span>Report a Complaint</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                to={user && !isAdmin ? '/my-complaints' : '/track'}
                className="inline-flex items-center gap-2 rounded-lg border border-[#D9D2EB] bg-white px-5 py-2.5 text-sm font-medium text-[#191918] hover:bg-[#FBFBFA] transition-colors"
              >
                Track Your Complaint
              </Link>

              {user && !isAdmin && (
                <Link
                  to="/dashboard"
                  className="px-3 py-2.5 text-sm font-medium text-[#5B21B6] hover:underline"
                >
                  Open Citizen Dashboard →
                </Link>
              )}
            </div>
          </div>

          {/* Isometric Map & Pin Illustration */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-full max-w-sm rounded-xl bg-white/80 border border-[#E6DFF2] p-5 shadow-xs">
              <svg
                viewBox="0 0 320 200"
                className="w-full h-auto"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="pinGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#7C3AED" />
                    <stop offset="100%" stopColor="#5B21B6" />
                  </linearGradient>
                </defs>
                {/* Isometric Map Grid */}
                <polygon
                  points="40,145 160,95 280,145 160,185"
                  fill="#FBFBFA"
                  stroke="#D9D2EB"
                  strokeWidth="1.5"
                />
                <line
                  x1="100"
                  y1="120"
                  x2="220"
                  y2="165"
                  stroke="#E6DFF2"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
                <line
                  x1="220"
                  y1="120"
                  x2="100"
                  y2="165"
                  stroke="#E6DFF2"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
                {/* Isometric Building */}
                <polygon
                  points="75,125 100,115 100,88 75,98"
                  fill="#EDE9FE"
                  stroke="#C4B5FD"
                  strokeWidth="1.2"
                />
                <polygon
                  points="100,115 122,125 122,98 100,88"
                  fill="#DDD6FE"
                  stroke="#C4B5FD"
                  strokeWidth="1.2"
                />
                <polygon
                  points="75,98 100,88 122,98 97,108"
                  fill="#FFFFFF"
                  stroke="#C4B5FD"
                  strokeWidth="1.2"
                />
                {/* Location Pin */}
                <ellipse cx="165" cy="142" rx="14" ry="6" fill="#DDD6FE" />
                <path
                  d="M165 48 C147 48 134 62 134 79 C134 103 165 138 165 138 C165 138 196 103 196 79 C196 62 183 48 165 48 Z"
                  fill="url(#pinGrad)"
                />
                <circle cx="165" cy="79" r="11" fill="#FFFFFF" />
                {/* Status Check Badge */}
                <rect
                  x="210"
                  y="56"
                  width="64"
                  height="36"
                  rx="8"
                  fill="#FFFFFF"
                  stroke="#D9D2EB"
                  strokeWidth="1.5"
                />
                <circle cx="228" cy="74" r="7" fill="#DBEDDB" />
                <path
                  d="M225 74 L227.5 76.5 L232 71.5"
                  fill="none"
                  stroke="#2B6E44"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <rect x="240" y="69" width="24" height="4" rx="2" fill="#E5E5E3" />
                <rect x="240" y="76" width="16" height="4" rx="2" fill="#EFEFED" />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-semibold tracking-tight text-[#191918]">
            How It Works
          </h2>
          <span className="text-xs text-[#9B9A97]">Three simple steps</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {HOW_IT_WORKS.map(({ step, title, description, icon: Icon }) => (
            <div
              key={step}
              className="rounded-xl border border-[#E5E5E3] bg-white p-6 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#F5F2FB] border border-[#E6DFF2] text-xs font-bold text-[#5B21B6]">
                  {step}
                </span>
                <Icon className="h-4 w-4 text-[#5F5E5B]" />
              </div>
              <h3 className="text-base font-semibold text-[#191918]">
                {title}
              </h3>
              <p className="text-sm text-[#5F5E5B] leading-relaxed">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Complaint Categories */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-semibold tracking-tight text-[#191918]">
            Complaint Categories
          </h2>
          <Link
            to="/report"
            className="text-xs font-medium text-[#5B21B6] hover:underline"
          >
            Submit an issue →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {HOME_CATEGORIES.map((category) => (
            <Link
              key={category.title}
              to={`/report?category=${encodeURIComponent(category.title)}`}
              className="group rounded-xl border border-[#E5E5E3] bg-white p-5 transition-all hover:border-[#CFCFC9] hover:bg-[#FBFBFA]"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[15px] font-semibold text-[#191918] group-hover:text-[#5B21B6] transition-colors">
                  {category.title}
                </h3>
                <ArrowRight className="h-4 w-4 text-[#9B9A97] group-hover:text-[#5B21B6] transition-colors" />
              </div>
              <p className="mt-1.5 text-sm text-[#5F5E5B] leading-relaxed">
                {category.description}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Why CivicFix */}
      <section className="rounded-2xl bg-white border border-[#E5E5E3] p-7 sm:p-9 space-y-6">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold tracking-tight text-[#191918]">
            Why CivicFix
          </h2>
          <p className="text-sm text-[#5F5E5B]">
            Built for citizens and municipal teams to resolve public issues with
            clarity and accountability.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {WHY_CIVICFIX.map(({ title, description, icon: Icon }) => (
            <div
              key={title}
              className="rounded-xl bg-[#F7F7F5] border border-[#E5E5E3] p-5 flex items-start gap-3.5"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#DBEDDB] text-[#2B6E44] shrink-0">
                <Icon className="h-4 w-4" />
              </span>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-[#191918]">{title}</h3>
                <p className="text-sm text-[#5F5E5B] leading-relaxed">
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
