import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import Loading from './Loading.jsx';

export default function ProtectedRoute({
  children,
  citizenOnly = true,
  requireAdmin = false,
}) {
  const { user, isAdmin, loading, logout } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Loading label="Verifying your session..." fullScreen />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return (
      <Navigate
        to="/dashboard"
        state={{
          accessDenied:
            'Administrator access is required to view the Admin Portal.',
        }}
        replace
      />
    );
  }

  if (citizenOnly && !requireAdmin && isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="rounded-2xl bg-white border border-[#E5E5E3] p-8 text-center space-y-4">
          <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#FDECC8] text-[#9A6700]">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-bold text-[#191918]">
            Administrator Account Detected
          </h1>
          <p className="text-sm text-[#5F5E5B] leading-relaxed">
            Admin accounts cannot access citizen-only pages as ordinary
            citizens. Use the Admin Portal or sign out to log in with a citizen
            account.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              to="/admin"
              className="rounded-lg bg-[#2383E2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a73cc] transition-colors"
            >
              Go to Admin Portal
            </Link>
            <button
              type="button"
              onClick={logout}
              className="rounded-lg border border-[#E5E5E3] bg-white px-4 py-2 text-sm font-medium text-[#191918] hover:bg-[#F7F7F5] transition-colors cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
