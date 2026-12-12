import { useEffect, useState } from 'react';
import {
  Eye,
  ChevronLeft,
  ChevronRight,
  Download,
  CheckSquare,
  Inbox,
  Sparkles,
} from 'lucide-react';
import {
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  MUNICIPAL_DEPARTMENTS,
  PRIORITY_BADGE_CLASSES,
  STATUS_BADGE_CLASSES,
} from '../../utils/constants.js';

export default function ComplaintTable({
  complaints = [],
  loading = false,
  pageSize = 10,
  onPageSizeChange,
  onViewDetails,
  onBulkUpdate,
  onExportCsv,
  darkMode = false,
}) {
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkActionType, setBulkActionType] = useState('status');
  const [bulkValue, setBulkValue] = useState('In Review');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [bulkSubmitting, setBulkSubmitting] = useState(false);

  const totalPages = Math.max(1, Math.ceil(complaints.length / pageSize));

  useEffect(() => {
    setPage(1);
    setSelectedIds([]);
  }, [complaints.length, pageSize]);

  const startIndex = (page - 1) * pageSize;
  const pageItems = complaints.slice(startIndex, startIndex + pageSize);

  const allPageSelected =
    pageItems.length > 0 &&
    pageItems.every((item) => selectedIds.includes(item.complaintId));

  const toggleSelectAllPage = () => {
    if (allPageSelected) {
      const pageIds = new Set(pageItems.map((i) => i.complaintId));
      setSelectedIds((prev) => prev.filter((id) => !pageIds.has(id)));
    } else {
      const merged = new Set([
        ...selectedIds,
        ...pageItems.map((i) => i.complaintId),
      ]);
      setSelectedIds(Array.from(merged));
    }
  };

  const toggleRow = (complaintId) => {
    setSelectedIds((prev) =>
      prev.includes(complaintId)
        ? prev.filter((id) => id !== complaintId)
        : [...prev, complaintId]
    );
  };

  const handleBulkActionChange = (nextType) => {
    setBulkActionType(nextType);
    if (nextType === 'status') setBulkValue('In Review');
    if (nextType === 'priority') setBulkValue('High');
    if (nextType === 'department') setBulkValue('Public Works');
  };

  const handleConfirmBulk = async () => {
    if (!onBulkUpdate || selectedIds.length === 0) return;
    setBulkSubmitting(true);
    try {
      await onBulkUpdate(selectedIds, bulkActionType, bulkValue);
      setSelectedIds([]);
      setConfirmOpen(false);
    } finally {
      setBulkSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div
        className={`rounded-xl border p-6 space-y-3 ${
          darkMode ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-white'
        }`}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <div key={n} className="h-12 rounded-lg bg-slate-200/60 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border overflow-hidden ${
        darkMode
          ? 'border-slate-700 bg-slate-800'
          : 'border-slate-200 bg-white shadow-xs'
      }`}
    >
      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-200 bg-[#E9F5ED] px-4 py-3 text-xs text-[#202B25]">
          <div className="flex items-center gap-2 font-semibold text-[#176B45]">
            <CheckSquare className="h-4 w-4" />
            <span>{selectedIds.length} complaint(s) selected</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={bulkActionType}
              onChange={(e) => handleBulkActionChange(e.target.value)}
              className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
            >
              <option value="status">Update Status</option>
              <option value="department">Assign Department</option>
              <option value="priority">Change Priority</option>
            </select>

            <select
              value={bulkValue}
              onChange={(e) => setBulkValue(e.target.value)}
              className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
            >
              {bulkActionType === 'status' &&
                COMPLAINT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              {bulkActionType === 'priority' &&
                COMPLAINT_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              {bulkActionType === 'department' &&
                MUNICIPAL_DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
            </select>

            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="rounded-lg bg-[#176B45] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#125637] cursor-pointer"
            >
              Apply Bulk Update
            </button>

            {onExportCsv && (
              <button
                type="button"
                onClick={() =>
                  onExportCsv(
                    complaints.filter((c) => selectedIds.includes(c.complaintId))
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#176B45] hover:bg-emerald-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Export Selected
              </button>
            )}
          </div>
        </div>
      )}

      {complaints.length === 0 ? (
        <div className="p-12 text-center">
          <Inbox className="mx-auto h-10 w-10 text-slate-400 mb-3" />
          <h3 className="text-base font-semibold">No complaints found</h3>
          <p className="mt-1 text-xs text-slate-500">
            No Firestore complaint records match your current search or filters.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead
              className={`border-b uppercase tracking-wider ${
                darkMode
                  ? 'border-slate-700 bg-slate-900/60 text-slate-400'
                  : 'border-slate-200 bg-slate-50 text-slate-500'
              }`}
            >
              <tr>
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={allPageSelected}
                    onChange={toggleSelectAllPage}
                    aria-label="Select all complaints on page"
                    className="rounded border-slate-300 accent-[#176B45]"
                  />
                </th>
                <th className="px-4 py-3">Complaint ID</th>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Citizen UID</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody
              className={`divide-y ${
                darkMode ? 'divide-slate-700' : 'divide-slate-100'
              }`}
            >
              {pageItems.map((item) => {
                const isSelected = selectedIds.includes(item.complaintId);
                return (
                  <tr
                    key={item.complaintId}
                    className={`transition-colors ${
                      darkMode
                        ? 'hover:bg-slate-700/40'
                        : 'hover:bg-slate-50/90'
                    }`}
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleRow(item.complaintId)}
                        aria-label={`Select complaint ${item.complaintId}`}
                        className="rounded border-slate-300 accent-[#176B45]"
                      />
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {item.complaintId.slice(0, 10)}
                      {item.complaintId.length > 10 ? '…' : ''}
                    </td>
                    <td className="px-4 py-3 max-w-[220px]">
                      <div className="font-semibold truncate">{item.title}</div>
                      {item.aiAnalysis && (
                        <div className="inline-flex items-center gap-1 text-[10px] text-[#176B45] mt-0.5">
                          <Sparkles className="h-2.5 w-2.5" />
                          Gemini Analyzed
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{item.category}</td>
                    <td className="px-4 py-3 max-w-[160px] truncate">
                      {item.location?.address || 'Not specified'}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {item.userId ? `${item.userId.slice(0, 8)}…` : '—'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                      {item.createdAt
                        ? new Date(item.createdAt).toLocaleDateString()
                        : '—'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          PRIORITY_BADGE_CLASSES[item.priority] ||
                          PRIORITY_BADGE_CLASSES.Medium
                        }`}
                      >
                        {item.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-medium">
                      {item.department}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          STATUS_BADGE_CLASSES[item.status] ||
                          STATUS_BADGE_CLASSES.Submitted
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onViewDetails(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#176B45] hover:text-[#176B45] cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View Details
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {complaints.length > 0 && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-xs ${
            darkMode
              ? 'border-slate-700 text-slate-300'
              : 'border-slate-200 text-slate-600'
          }`}
        >
          <div className="flex items-center gap-2">
            <span>
              Showing {startIndex + 1}–
              {Math.min(startIndex + pageSize, complaints.length)} of{' '}
              {complaints.length}
            </span>
            <select
              value={pageSize}
              onChange={(e) =>
                onPageSizeChange && onPageSizeChange(Number(e.target.value))
              }
              className={`rounded border px-2 py-1 text-xs ${
                darkMode
                  ? 'border-slate-600 bg-slate-900 text-slate-200'
                  : 'border-slate-300 bg-white text-slate-700'
              }`}
              aria-label="Rows per page"
            >
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
              <option value={50}>50 / page</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <span className="px-2 font-medium">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium disabled:opacity-40 cursor-pointer"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Bulk Confirmation Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 text-slate-900 shadow-xl space-y-4">
            <h3 className="text-lg font-bold">Confirm Bulk Update</h3>
            <p className="text-sm text-slate-600">
              Are you sure you want to update{' '}
              <span className="font-semibold text-slate-900">
                {selectedIds.length}
              </span>{' '}
              selected complaint(s) to{' '}
              <span className="font-semibold text-[#176B45]">
                {bulkActionType}: {bulkValue}
              </span>
              ? Every change will be recorded in Firestore `statusHistory`.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={bulkSubmitting}
                onClick={() => setConfirmOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={bulkSubmitting}
                onClick={handleConfirmBulk}
                className="rounded-lg bg-[#176B45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#125637] disabled:opacity-60 cursor-pointer"
              >
                {bulkSubmitting ? 'Updating...' : 'Confirm & Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
