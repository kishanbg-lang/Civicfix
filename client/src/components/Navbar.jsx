import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, ShieldCheck, UserCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { signOutUser } from '../services/authService.js';

export default function Navbar() {
  const { user, profile, isAdmin } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleSignOut = async () => {
    try {
      await signOutUser();
      toast.success('Signed out successfully.');
      setMobileOpen(false);
      navigate('/');
    } catch (err) {
      toast.error(err.message || 'Failed to sign out.');
    }
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-[#176B45] font-semibold' : 'text-slate-600 hover:text-[#176B45]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#176B45] text-white font-bold text-sm shadow-xs">
            CF
          </span>
          <div className="flex flex-col">
            <span className="font-bold text-lg leading-none tracking-tight text-slate-900">
              CivicFix
            </span>
            <span className="text-[11px] text-slate-500 leading-tight">
              Public Issue Portal
            </span>
          </div>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden md:flex items-center gap-6">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/submit" className={navLinkClass}>
            Report Issue
          </NavLink>
          {user && (
            <NavLink to="/my-complaints" className={navLinkClass}>
              My Complaints
            </NavLink>
          )}
          <NavLink to="/track" className={navLinkClass}>
            Track Complaint
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E9F5ED] px-3 py-1 text-[#176B45]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin Dashboard
              </span>
            </NavLink>
          )}
        </nav>

        {/* Desktop auth actions */}
        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">
                <UserCircle2 className="h-4 w-4 text-[#176B45]" />
                <span className="text-xs font-medium text-slate-700 max-w-[140px] truncate">
                  {profile?.name || user.email}
                </span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600 border border-slate-200">
                  {profile?.role || 'citizen'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-lg px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-[#176B45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#125637] transition-colors"
              >
                Register
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
          <div className="flex flex-col gap-2">
            <NavLink
              to="/"
              end
              onClick={() => setMobileOpen(false)}
              className={navLinkClass}
            >
              Home
            </NavLink>
            <NavLink
              to="/submit"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass}
            >
              Report Issue
            </NavLink>
            {user && (
              <NavLink
                to="/my-complaints"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass}
              >
                My Complaints
              </NavLink>
            )}
            <NavLink
              to="/track"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass}
            >
              Track Complaint
            </NavLink>
            {isAdmin && (
              <NavLink
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass}
              >
                Admin Dashboard
              </NavLink>
            )}
          </div>

          <div className="pt-3 border-t border-slate-200">
            {user ? (
              <div className="flex items-center justify-between">
                <div className="text-xs text-slate-700">
                  <div className="font-semibold">{profile?.name || user.email}</div>
                  <div className="text-slate-500 uppercase">{profile?.role || 'citizen'}</div>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center rounded-lg border border-slate-300 py-2 text-sm font-semibold text-slate-700"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center rounded-lg bg-[#176B45] py-2 text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
