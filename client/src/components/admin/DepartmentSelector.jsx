import { MUNICIPAL_DEPARTMENTS } from '../../utils/constants.js';

export default function DepartmentSelector({
  value,
  onChange,
  extraOptions = [],
  recommendedDepartment = '',
  disabled = false,
  className = '',
  id,
}) {
  const options = Array.from(
    new Set([
      ...MUNICIPAL_DEPARTMENTS,
      ...(recommendedDepartment ? [recommendedDepartment] : []),
      ...(value ? [value] : []),
      ...extraOptions,
    ])
  ).filter(Boolean);

  return (
    <select
      id={id}
      value={value || ''}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#176B45] focus:outline-none focus:ring-2 focus:ring-[#176B45]/20 disabled:opacity-60 ${className}`}
    >
      {options.map((dept) => (
        <option key={dept} value={dept}>
          {dept}
          {recommendedDepartment && dept === recommendedDepartment
            ? ' (Gemini Recommended)'
            : ''}
        </option>
      ))}
    </select>
  );
}
