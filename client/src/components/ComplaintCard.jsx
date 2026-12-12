import { Link } from 'react-router-dom';
import { MapPin, ArrowRight } from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import { formatDate } from '../utils/formatDate.js';

export default function ComplaintCard({ complaint }) {
  const id = complaint.complaintId || complaint.id;
  const address =
    complaint.location?.address ||
    (complaint.location?.lat != null && complaint.location?.lng != null
      ? `${Number(complaint.location.lat).toFixed(4)}, ${Number(
          complaint.location.lng
        ).toFixed(4)}`
      : 'Location provided');

  return (
    <div className="rounded-xl bg-white border border-[#E5E5E3] p-5 transition-all hover:border-[#CFCFC9]">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#9B9A97]">
            {id && (
              <>
                <span className="font-mono text-[11px] bg-[#F7F7F5] border border-[#E5E5E3] px-1.5 py-0.5 rounded text-[#5F5E5B]">
                  #{id}
                </span>
                <span>·</span>
              </>
            )}
            <span className="font-medium text-[#5F5E5B]">
              {complaint.category || 'Other'}
            </span>
            <span>·</span>
            <span>{formatDate(complaint.createdAt)}</span>
            {complaint.department && (
              <>
                <span>·</span>
                <span className="truncate">{complaint.department}</span>
              </>
            )}
          </div>

          <h3 className="text-[15px] font-semibold text-[#191918] truncate">
            {complaint.title}
          </h3>

          {complaint.description && (
            <p className="text-sm text-[#5F5E5B] line-clamp-2 leading-relaxed">
              {complaint.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          {complaint.priority && (
            <StatusBadge value={complaint.priority} variant="priority" />
          )}
          <StatusBadge value={complaint.status || 'Submitted'} variant="status" />
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-[#EFEFED] flex items-center justify-between gap-4 text-xs">
        <span className="inline-flex items-center gap-1.5 text-[#9B9A97] truncate">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{address}</span>
        </span>
        <Link
          to={`/complaints/${id}`}
          className="inline-flex items-center gap-1 font-medium text-[#2383E2] hover:underline shrink-0"
        >
          <span>View Details</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
