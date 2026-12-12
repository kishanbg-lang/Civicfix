import { Sparkles, Building2, AlertTriangle, CheckCircle2, Tag } from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';

export default function AIAnalysisCard({ aiAnalysis }) {
  if (!aiAnalysis) {
    return (
      <div className="rounded-2xl bg-white border border-[#E5E5E3] p-6 space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#191918]">
          <Sparkles className="h-4 w-4 text-[#9B9A97]" />
          <span>Gemini AI Analysis</span>
        </div>
        <p className="text-sm text-[#5F5E5B]">
          AI analysis is currently unavailable for this complaint. An
          administrator will review it manually.
        </p>
      </div>
    );
  }

  const {
    category,
    priority,
    department,
    summary,
    reason,
    keywords = [],
    suggestedAction,
    similarComplaints = [],
  } = aiAnalysis;

  return (
    <div className="rounded-2xl bg-white border border-[#E5E5E3] p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#EBF4FD] text-[#2383E2]">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-[#191918]">
              Gemini AI Triage Analysis
            </h2>
            <p className="text-[11px] text-[#9B9A97]">
              Automated classification returned by backend
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {priority && <StatusBadge value={priority} variant="priority" />}
          {category && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-[#EFEFED] text-[#191918] border border-[#E5E5E3]">
              {category}
            </span>
          )}
        </div>
      </div>

      {/* Department Recommendation */}
      {department && (
        <div className="rounded-xl bg-[#F7F7F5] border border-[#E5E5E3] p-4 flex items-center gap-3">
          <Building2 className="h-4 w-4 text-[#2383E2] shrink-0" />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9B9A97]">
              Suggested Department
            </p>
            <p className="text-sm font-semibold text-[#191918]">{department}</p>
          </div>
        </div>
      )}

      {/* Summary & Reason */}
      {(summary || reason) && (
        <div className="space-y-3">
          {summary && (
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9B9A97]">
                Complaint Summary
              </p>
              <p className="text-sm text-[#191918] leading-relaxed">{summary}</p>
            </div>
          )}

          {reason && (
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9B9A97]">
                Reason for Priority
              </p>
              <p className="text-sm text-[#5F5E5B] leading-relaxed">{reason}</p>
            </div>
          )}
        </div>
      )}

      {/* Keywords */}
      {Array.isArray(keywords) && keywords.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9B9A97] inline-flex items-center gap-1">
            <Tag className="h-3 w-3" />
            <span>Important Keywords</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {keywords.map((kw, idx) => (
              <span
                key={`${kw}-${idx}`}
                className="px-2 py-0.5 rounded-md bg-[#F7F7F5] border border-[#E5E5E3] text-xs text-[#5F5E5B]"
              >
                {kw}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Suggested Action */}
      {suggestedAction && (
        <div className="rounded-xl bg-[#EBF4FD] border border-[#C5DFF8] p-4 flex items-start gap-2.5">
          <CheckCircle2 className="h-4 w-4 text-[#2383E2] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#2383E2]">
              Suggested Action
            </p>
            <p className="text-sm text-[#191918] leading-relaxed">
              {suggestedAction}
            </p>
          </div>
        </div>
      )}

      {/* Similar Complaints */}
      {Array.isArray(similarComplaints) && similarComplaints.length > 0 && (
        <div className="rounded-xl bg-[#FDECC8]/60 border border-[#F6D799] p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#9A6700]">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Similar Existing Complaints Detected</span>
          </div>
          <ul className="space-y-1.5 text-xs text-[#5F5E5B]">
            {similarComplaints.map((item, idx) => (
              <li
                key={item.complaintId || idx}
                className="flex flex-wrap items-center justify-between gap-2 bg-white/80 rounded-lg px-3 py-2 border border-[#F6D799]"
              >
                <span className="font-medium text-[#191918]">
                  {item.title || item.complaintId}
                </span>
                {item.similarityReason && (
                  <span className="text-[#5F5E5B]">{item.similarityReason}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="pt-3 border-t border-[#EFEFED] text-[11px] text-[#9B9A97] leading-relaxed">
        AI-generated recommendations are preliminary. Final classification and
        action are subject to administrative review.
      </p>
    </div>
  );
}
