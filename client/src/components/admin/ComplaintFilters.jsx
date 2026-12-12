import { Search, Filter, RotateCcw, Bookmark } from 'lucide-react';
import {
  ALL_CATEGORY_OPTIONS,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  MUNICIPAL_DEPARTMENTS,
} from '../../utils/constants.js';

export default function ComplaintFilters({
  filters,
  onChange,
  onReset,
  departments = MUNICIPAL_DEPARTMENTS,
  categories = ALL_CATEGORY_OPTIONS,
  savedFilters = [],
  onApplySavedFilter,
  darkMode = false,
}) {
  const inputClass = `rounded-lg border px-3 py-2 text-xs focus:border-[#176B45] focus:outline-none focus:ring-2 focus:ring-[#176B45]/20 ${
    darkMode
      ? 'border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500'
      : 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400'
  }`;

  return (
    <div
      className={`rounded-xl border p-4 space-y-3 ${
        darkMode
          ? 'border-slate-700 bg-slate-800'
          : 'border-slate-200 bg-white shadow-xs'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <Filter className="h-3.5 w-3.5 text-[#176B45]" />
          Search, Filter & Sort
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {savedFilters.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => onApplySavedFilter && onApplySavedFilter(preset.filters)}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                darkMode
                  ? 'border-slate-600 bg-slate-700 text-slate-200 hover:bg-slate-600'
                  : 'border-emerald-200 bg-[#E9F5ED] text-[#176B45] hover:bg-emerald-100'
              }`}
            >
              <Bookmark className="h-3 w-3" />
              {preset.label}
            </button>
          ))}
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
        <div className="relative lg:col-span-2">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="Search ID, title, category, or location..."
            className={`${inputClass} w-full pl-8`}
          />
        </div>

        <select
          value={filters.status}
          onChange={(e) => onChange({ ...filters, status: e.target.value })}
          className={inputClass}
          aria-label="Filter by status"
        >
          <option value="">All Statuses</option>
          {COMPLAINT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={filters.priority}
          onChange={(e) => onChange({ ...filters, priority: e.target.value })}
          className={inputClass}
          aria-label="Filter by priority"
        >
          <option value="">All Priorities</option>
          {COMPLAINT_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <select
          value={filters.department}
          onChange={(e) => onChange({ ...filters, department: e.target.value })}
          className={inputClass}
          aria-label="Filter by department"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          value={filters.category}
          onChange={(e) => onChange({ ...filters, category: e.target.value })}
          className={inputClass}
          aria-label="Filter by category"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <select
          value={filters.dateRange}
          onChange={(e) => onChange({ ...filters, dateRange: e.target.value })}
          className={inputClass}
          aria-label="Filter by date range"
        >
          <option value="all">All Time</option>
          <option value="today">Today</option>
          <option value="7d">Last 7 Days</option>
          <option value="30d">Last 30 Days</option>
          <option value="90d">Last 90 Days</option>
          <option value="year">This Year</option>
          <option value="custom">Custom Range</option>
        </select>

        <select
          value={filters.sortBy}
          onChange={(e) => onChange({ ...filters, sortBy: e.target.value })}
          className={inputClass}
          aria-label="Sort complaints"
        >
          <option value="newest">Sort: Newest First</option>
          <option value="oldest">Sort: Oldest First</option>
          <option value="highest_priority">Sort: Highest Priority</option>
          <option value="lowest_priority">Sort: Lowest Priority</option>
          <option value="recently_updated">Sort: Recently Updated</option>
        </select>

        {filters.dateRange === 'custom' && (
          <>
            <input
              type="date"
              value={filters.startDate || ''}
              onChange={(e) => onChange({ ...filters, startDate: e.target.value })}
              className={inputClass}
              aria-label="Start date"
            />
            <input
              type="date"
              value={filters.endDate || ''}
              onChange={(e) => onChange({ ...filters, endDate: e.target.value })}
              className={inputClass}
              aria-label="End date"
            />
          </>
        )}
      </div>
    </div>
  );
}
