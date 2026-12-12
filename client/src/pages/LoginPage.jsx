import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, AlertCircle, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { signInWithEmail, fetchUserProfile } from '../services/authService.js';

export default function LoginPage() {
  const { isFirebaseConfigured, refreshProfile } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = location.state?.from?.pathname || null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const firebaseUser = await signInWithEmail(email, password);
      const profile = (await refreshProfile()) || (await fetchUserProfile(firebaseUser));
      toast.success(`Welcome back, ${profile?.name || 'User'}!`);

      if (redirectTarget) {
        navigate(redirectTarget, { replace: true });
      } else if (profile?.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/my-complaints', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#E9F5ED] text-[#176B45]">
            <LogIn className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Sign In to CivicFix</h1>
          <p className="mt-1 text-sm text-slate-600">
            Access your complaints, submit new reports, or open the admin console.
          </p>
        </div>

        {!isFirebaseConfigured && (
          <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 flex gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              Firebase Web SDK is not configured yet. Add `VITE_FIREBASE_*` keys
              to `client/.env` to enable authentication.
            </span>
          </div>
        )}

        {error && (
          <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#176B45] focus:outline-none focus:ring-2 focus:ring-[#176B45]/20"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#176B45] focus:outline-none focus:ring-2 focus:ring-[#176B45]/20"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !isFirebaseConfigured}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#176B45] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#125637] disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-semibold text-[#176B45] hover:underline"
          >
            Create a citizen account
          </Link>
        </p>
      </div>
    </div>
  );
}
