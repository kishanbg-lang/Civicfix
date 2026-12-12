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
    step: 'Step 1',
    title: 'Report',
    description:
      'Citizens submit public complaints with descriptions, photos, and locations.',
    icon: FileText,
  },
  {
    step: 'Step 2',
    title: 'AI Analysis',
    description:
      'Gemini analyzes complaints and recommends categories, priorities, and departments.',
    icon: Sparkles,
  },
  {
    step: 'Step 3',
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-14">
      {/* Hero Section */}
      <section className="rounded-2xl bg-white border border-[#E5E5E3] p-7 sm:p-12">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <span className="inline-flex items-center rounded-md bg-[#EFEFED] px-2.5 py-1 text-xs font-medium text-[#5F5E5B]">
            CivicFix · Intelligent Public Complaint Management
          </span>

          <div className="inline-flex items-center gap-2 rounded-md border border-[#E5E5E3] bg-[#FBFBFA] px-2.5 py-1 text-xs font-medium text-[#5F5E5B]">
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

        <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.025em] text-[#191918] leading-[1.12] max-w-3xl">
          Make Your City Better, One Report at a Time.
        </h1>

        <p className="mt-4 max-w-2xl text-[15px] sm:text-base text-[#5F5E5B] leading-relaxed">
          Report public problems, track their progress and help create safer,
          cleaner communities.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            to="/report"
            className="inline-flex items-center gap-2 rounded-lg bg-[#2383E2] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1a73cc] transition-colors"
          >
            <span>Report a Complaint</span>
            <ArrowRight className="h-4 w-4" />
          </Link>

          <Link
            to={user && !isAdmin ? '/my-complaints' : '/track'}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E5E5E3] bg-white px-5 py-2.5 text-sm font-medium text-[#191918] hover:bg-[#F7F7F5] transition-colors"
          >
            Track Your Complaint
          </Link>

          {user && !isAdmin && (
            <Link
              to="/dashboard"
              className="px-3 py-2.5 text-sm font-medium text-[#2383E2] hover:underline"
            >
              Open Citizen Dashboard →
            </Link>
          )}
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
              className="rounded-xl border border-[#E5E5E3] bg-[#F7F7F5] p-6 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#2383E2] bg-white border border-[#E5E5E3] px-2.5 py-0.5 rounded">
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
            className="text-xs font-medium text-[#2383E2] hover:underline"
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
                <h3 className="text-[15px] font-semibold text-[#191918] group-hover:text-[#2383E2] transition-colors">
                  {category.title}
                </h3>
                <ArrowRight className="h-4 w-4 text-[#9B9A97] group-hover:text-[#2383E2] transition-colors" />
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
