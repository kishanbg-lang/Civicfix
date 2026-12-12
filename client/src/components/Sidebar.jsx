import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FilePlus2,
  ClipboardList,
  SearchCheck,
  UserCircle,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/report', label: 'Report Complaint', icon: FilePlus2 },
  { to: '/my-complaints', label: 'My Complaints', icon: ClipboardList },
  { to: '/track', label: 'Track Complaint', icon: SearchCheck },
  { to: '/profile', label: 'Profile', icon: UserCircle },
];

export default function Sidebar() {
  return (
    <aside className="hidden lg:block w-60 shrink-0">
      <div className="sticky top-20 rounded-xl bg-white border border-[#E5E5E3] p-3 space-y-1">
        <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9B9A97]">
          Citizen Workspace
        </p>
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#EFEFED] text-[#191918]'
                  : 'text-[#5F5E5B] hover:bg-[#F7F7F5] hover:text-[#191918]'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </aside>
  );
}
