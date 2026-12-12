import { Check, Clock, XCircle } from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import { formatDateTime } from '../utils/formatDate.js';

const CANONICAL_STAGES = ['Submitted', 'In Review', 'In Progress', 'Resolved'];

function normalizeStageIndex(status) {
  if (status === 'Under Review' || status === 'Assigned') return 1;
  return CANONICAL_STAGES.indexOf(status);
}

export default function ComplaintTimeline({
  currentStatus = 'Submitted',
  statusHistory = [],
}) {
  const isRejected = currentStatus === 'Rejected';
  const activeIdx = normalizeStageIndex(currentStatus);

  return (
    <div className="space-y-6">
      {/* Progress Indicator */}
      <div className="rounded-2xl bg-white border border-[#E5E5E3] p-6 space-y-4">
        <h2 className="text-sm font-semibold text-[#191918]">
          Resolution Progress
        </h2>

        {isRejected ? (
          <div className="rounded-xl bg-[#FFE2DD] border border-[#F8C4BC] p-4 flex items-start gap-3">
            <XCircle className="h-5 w-5 text-[#A5382B] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#A5382B]">
                Complaint Rejected
              </p>
              <p className="text-xs text-[#A5382B]">
                Review the status history below for the administrator&apos;s
                explanation.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {CANONICAL_STAGES.map((stage, idx) => {
              const isCompleted = activeIdx >= 0 && idx < activeIdx;
              const isCurrent = idx === activeIdx;

              return (
                <div
                  key={stage}
                  className={`rounded-xl border p-3.5 transition-colors ${
                    isCurrent
                      ? 'bg-[#EBF4FD] border-[#2383E2]'
                      : isCompleted
                        ? 'bg-[#DBEDDB]/60 border-[#BFE0BF]'
                        : 'bg-[#F7F7F5] border-[#E5E5E3]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold shrink-0 ${
                        isCurrent
                          ? 'bg-[#2383E2] text-white'
                          : isCompleted
                            ? 'bg-[#2B6E44] text-white'
                            : 'bg-[#E5E5E3] text-[#5F5E5B]'
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="h-3 w-3" />
                      ) : isCurrent ? (
                        <Clock className="h-3 w-3" />
                      ) : (
                        idx + 1
                      )}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-semibold truncate ${
                          isCurrent
                            ? 'text-[#2383E2]'
                            : isCompleted
                              ? 'text-[#2B6E44]'
                              : 'text-[#5F5E5B]'
                        }`}
                      >
                        {stage}
                      </p>
                      <p className="text-[10px] text-[#9B9A97]">
                        {isCompleted
                          ? 'Completed'
                          : isCurrent
                            ? 'Current stage'
                            : 'Pending'}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Actual Status History from Backend */}
      <div className="rounded-2xl bg-white border border-[#E5E5E3] p-6 space-y-4">
        <h2 className="text-sm font-semibold text-[#191918]">Status History</h2>

        {!Array.isArray(statusHistory) || statusHistory.length === 0 ? (
          <p className="text-xs text-[#9B9A97]">
            No status transitions recorded yet.
          </p>
        ) : (
          <div className="space-y-3">
            {statusHistory.map((entry, idx) => (
              <div
                key={`${entry.status}-${entry.timestamp || idx}`}
                className="rounded-xl bg-[#F7F7F5] border border-[#E5E5E3] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge value={entry.status} variant="status" />
                    {entry.role && (
                      <span className="text-[11px] uppercase tracking-wide font-medium text-[#9B9A97]">
                        {entry.role}
                      </span>
                    )}
                    {entry.timestamp && (
                      <span className="text-xs text-[#9B9A97]">
                        · {formatDateTime(entry.timestamp)}
                      </span>
                    )}
                  </div>
                  {entry.note && (
                    <p className="text-sm text-[#191918]">{entry.note}</p>
                  )}
                </div>
                {entry.changedBy && (
                  <span className="text-[11px] font-mono text-[#9B9A97] shrink-0">
                    UID: {entry.changedBy}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
