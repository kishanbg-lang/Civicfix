const STATUS_STYLES = {
  Submitted: 'bg-[#EFEFED] text-[#5F5E5B] border-[#E5E5E3]',
  'In Review': 'bg-[#FDECC8] text-[#9A6700] border-[#F6D799]',
  'Under Review': 'bg-[#FDECC8] text-[#9A6700] border-[#F6D799]',
  Assigned: 'bg-[#EBF4FD] text-[#2383E2] border-[#C5DFF8]',
  'In Progress': 'bg-[#D3E5EF] text-[#1E6091] border-[#B6D4E6]',
  Resolved: 'bg-[#DBEDDB] text-[#2B6E44] border-[#BFE0BF]',
  Rejected: 'bg-[#FFE2DD] text-[#A5382B] border-[#F8C4BC]',
};

const PRIORITY_STYLES = {
  Low: 'bg-[#EFEFED] text-[#5F5E5B] border-[#E5E5E3]',
  Medium: 'bg-[#FDECC8] text-[#9A6700] border-[#F6D799]',
  High: 'bg-[#FFE2DD] text-[#A5382B] border-[#F8C4BC]',
  Critical: 'bg-[#A5382B] text-white border-[#A5382B]',
};

export default function StatusBadge({ value, variant = 'status' }) {
  if (!value) return null;

  const map = variant === 'priority' ? PRIORITY_STYLES : STATUS_STYLES;
  const styleClass =
    map[value] || 'bg-[#EFEFED] text-[#5F5E5B] border-[#E5E5E3]';

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border ${styleClass}`}
    >
      {variant === 'priority' ? `Priority: ${value}` : value}
    </span>
  );
}
