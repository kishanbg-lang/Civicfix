import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { validateRegisterForm } from '../utils/validators.js';
import { mapFirebaseAuthError } from '../services/authService.js';

export default function RegisterPage() {
  const { user, register, isFirebaseConfigured } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      navigate('/dashboard', { replace: true });
    }
  }, [user, navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    const errors = validateRegisterForm({
      name,
      email,
      password,
      confirmPassword,
    });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await register(name, email, password);
      navigate('/dashboard', { replace: true });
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
            Create Citizen Account
          </h1>
          <p className="text-sm text-[#5F5E5B]">
            Register to submit civic complaints, receive Gemini AI triage, and
            track resolution progress.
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
              htmlFor="register-name"
              className="block text-xs font-semibold text-[#191918]"
            >
              Full name
            </label>
            <input
              id="register-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Sharma"
              className="w-full rounded-lg bg-[#F7F7F5] border border-[#E5E5E3] px-3.5 py-2.5 text-sm text-[#191918] placeholder:text-[#9B9A97] focus:outline-none focus:bg-white focus:border-[#2383E2] transition-colors"
            />
            {fieldErrors.name && (
              <p className="text-xs text-[#A5382B]">{fieldErrors.name}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-email"
              className="block text-xs font-semibold text-[#191918]"
            >
              Email address
            </label>
            <input
              id="register-email"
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
              htmlFor="register-password"
              className="block text-xs font-semibold text-[#191918]"
            >
              Password
            </label>
            <input
              id="register-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full rounded-lg bg-[#F7F7F5] border border-[#E5E5E3] px-3.5 py-2.5 text-sm text-[#191918] placeholder:text-[#9B9A97] focus:outline-none focus:bg-white focus:border-[#2383E2] transition-colors"
            />
            {fieldErrors.password && (
              <p className="text-xs text-[#A5382B]">{fieldErrors.password}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-confirm"
              className="block text-xs font-semibold text-[#191918]"
            >
              Confirm password
            </label>
            <input
              id="register-confirm"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              className="w-full rounded-lg bg-[#F7F7F5] border border-[#E5E5E3] px-3.5 py-2.5 text-sm text-[#191918] placeholder:text-[#9B9A97] focus:outline-none focus:bg-white focus:border-[#2383E2] transition-colors"
            />
            {fieldErrors.confirmPassword && (
              <p className="text-xs text-[#A5382B]">
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#2383E2] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a73cc] disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {submitting ? 'Creating account...' : 'Create citizen account'}
          </button>
        </form>

        <p className="text-xs text-[#5F5E5B] text-center pt-3 border-t border-[#EFEFED]">
          Already registered?{' '}
          <Link
            to="/login"
            className="font-medium text-[#2383E2] hover:underline"
          >
            Sign in →
          </Link>
        </p>
      </div>
    </div>
  );
}
