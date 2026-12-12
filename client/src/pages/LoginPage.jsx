import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { validateLoginForm } from '../utils/validators.js';
import { mapFirebaseAuthError } from '../services/authService.js';

export default function LoginPage() {
  const { user, isAdmin, loading, login, isFirebaseConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      navigate(isAdmin ? '/admin' : redirectTo, { replace: true });
    }
  }, [loading, user, isAdmin, navigate, redirectTo]);

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    const errors = validateLoginForm({ email, password });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      setFormError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <div className="rounded-2xl bg-white border border-[#E5E5E3] p-7 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-[#191918]">
            Citizen Login
          </h1>
          <p className="text-sm text-[#5F5E5B]">
            Sign in with your Firebase email and password to report and track
            civic complaints.
          </p>
        </div>

        {!isFirebaseConfigured && (
          <div className="rounded-lg bg-[#FDECC8] border border-[#F6D799] px-3.5 py-2.5 text-xs text-[#9A6700]">
            Firebase is not configured. Add{' '}
            <code className="font-mono">VITE_FIREBASE_*</code> variables to{' '}
            <code className="font-mono">client/.env</code>.
          </div>
        )}

        {formError && (
          <div
            role="alert"
            className="rounded-lg bg-[#FFE2DD] border border-[#F8C4BC] px-3.5 py-2.5 text-xs font-medium text-[#A5382B]"
          >
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="login-email"
              className="block text-xs font-semibold text-[#191918]"
            >
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="citizen@example.com"
              className="w-full rounded-lg bg-[#F7F7F5] border border-[#E5E5E3] px-3.5 py-2.5 text-sm text-[#191918] placeholder:text-[#9B9A97] focus:outline-none focus:bg-white focus:border-[#2383E2] transition-colors"
            />
            {fieldErrors.email && (
              <p className="text-xs text-[#A5382B]">{fieldErrors.email}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="login-password"
              className="block text-xs font-semibold text-[#191918]"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-lg bg-[#F7F7F5] border border-[#E5E5E3] px-3.5 py-2.5 text-sm text-[#191918] placeholder:text-[#9B9A97] focus:outline-none focus:bg-white focus:border-[#2383E2] transition-colors"
            />
            {fieldErrors.password && (
              <p className="text-xs text-[#A5382B]">{fieldErrors.password}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#191918] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2f2f2d] disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="text-xs text-[#5F5E5B] text-center pt-3 border-t border-[#EFEFED]">
          New to CivicFix?{' '}
          <Link
            to="/register"
            className="font-medium text-[#2383E2] hover:underline"
          >
            Create a citizen account →
          </Link>
        </p>
      </div>
    </div>
  );
}
