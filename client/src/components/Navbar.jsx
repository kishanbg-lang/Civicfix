import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, ShieldCheck, LogOut, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, userProfile, isAdmin, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const displayName =
    userProfile?.name || user?.displayName || user?.email?.split('@')[0] || '';

  async function handleLogout() {
    await logout();
    setMenuOpen(false);
    navigate('/');
  }

  const linkClass = ({ isActive }) =>
    `px-2.5 py-1.5 rounded-md text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#EFEFED] text-[#191918]'
        : 'text-[#5F5E5B] hover:bg-[#F7F7F5] hover:text-[#191918]'
    }`;

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E5E5E3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#191918] text-white font-bold text-xs tracking-tight">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <span className="font-semibold text-[15px] tracking-tight text-[#191918]">
            CivicFix
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/report" className={linkClass}>
            Report an Issue
          </NavLink>
          <NavLink to="/track" className={linkClass}>
            Track Complaint
          </NavLink>
          {user && !isAdmin && (
            <>
              <NavLink to="/dashboard" className={linkClass}>
                Dashboard
              </NavLink>
              <NavLink to="/my-complaints" className={linkClass}>
                My Complaints
              </NavLink>
            </>
          )}
          {user && isAdmin && (
            <NavLink to="/admin" className={linkClass}>
              Admin Portal
            </NavLink>
          )}
        </nav>

        {/* Desktop Auth Actions */}
        <div className="hidden md:flex items-center gap-2.5">
          {user ? (
            <>
              <Link
                to={isAdmin ? '/admin' : '/profile'}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5F5E5B] bg-[#F7F7F5] border border-[#E5E5E3] px-2.5 py-1.5 rounded-md hover:text-[#191918] transition-colors max-w-[180px] truncate"
                title={user.email || displayName}
              >
                <LayoutDashboard className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{displayName}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium text-[#5F5E5B] hover:bg-[#EFEFED] hover:text-[#191918] transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3 py-1.5 rounded-md text-sm font-medium text-[#5F5E5B] hover:bg-[#F7F7F5] hover:text-[#191918] transition-colors"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-1.5 rounded-md text-sm font-medium bg-[#2383E2] text-white hover:bg-[#1a73cc] transition-colors"
              >
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="md:hidden inline-flex items-center justify-center p-2 rounded-md text-[#5F5E5B] hover:bg-[#EFEFED] hover:text-[#191918]"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {menuOpen && (
        <div className="md:hidden border-t border-[#E5E5E3] bg-white px-4 py-3 space-y-1">
          <NavLink
            to="/"
            end
            onClick={() => setMenuOpen(false)}
            className={({ isActive }) =>
              `block px-3 py-2 rounded-md text-sm font-medium ${
                isActive ? 'bg-[#EFEFED] text-[#191918]' : 'text-[#5F5E5B]'
              }`
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/report"
            onClick={() => setMenuOpen(false)}
            className={({ isActive }) =>
              `block px-3 py-2 rounded-md text-sm font-medium ${
                isActive ? 'bg-[#EFEFED] text-[#191918]' : 'text-[#5F5E5B]'
              }`
            }
          >
            Report an Issue
          </NavLink>
          <NavLink
            to="/track"
            onClick={() => setMenuOpen(false)}
            className={({ isActive }) =>
              `block px-3 py-2 rounded-md text-sm font-medium ${
                isActive ? 'bg-[#EFEFED] text-[#191918]' : 'text-[#5F5E5B]'
              }`
            }
          >
            Track Complaint
          </NavLink>
          {user && !isAdmin && (
            <>
              <NavLink
                to="/dashboard"
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-2 rounded-md text-sm font-medium ${
                    isActive ? 'bg-[#EFEFED] text-[#191918]' : 'text-[#5F5E5B]'
                  }`
                }
              >
                Dashboard
              </NavLink>
              <NavLink
                to="/my-complaints"
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-2 rounded-md text-sm font-medium ${
                    isActive ? 'bg-[#EFEFED] text-[#191918]' : 'text-[#5F5E5B]'
                  }`
                }
              >
                My Complaints
              </NavLink>
              <NavLink
                to="/profile"
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-2 rounded-md text-sm font-medium ${
                    isActive ? 'bg-[#EFEFED] text-[#191918]' : 'text-[#5F5E5B]'
                  }`
                }
              >
                Profile
              </NavLink>
            </>
          )}

          <div className="pt-2 mt-2 border-t border-[#E5E5E3] flex flex-col gap-1.5">
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="text-left px-3 py-2 rounded-md text-sm font-medium text-[#A5382B] hover:bg-[#FFE2DD]/50"
              >
                Logout ({displayName})
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="px-3 py-2 rounded-md text-sm font-medium text-[#191918] hover:bg-[#F7F7F5]"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="px-3 py-2 rounded-md text-sm font-medium bg-[#2383E2] text-white text-center"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
