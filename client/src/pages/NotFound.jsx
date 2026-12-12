import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
      <span className="inline-flex items-center rounded-md bg-[#EFEFED] px-2.5 py-1 text-xs font-mono font-medium text-[#5F5E5B]">
        404 · Page not found
      </span>
      <h1 className="text-3xl font-bold tracking-tight text-[#191918]">
        This page could not be found
      </h1>
      <p className="text-sm text-[#5F5E5B]">
        The route you requested does not exist in the CivicFix Citizen Portal.
      </p>
      <div className="pt-2 flex justify-center gap-3">
        <Link
          to="/"
          className="rounded-lg bg-[#2383E2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a73cc] transition-colors"
        >
          Go Home
        </Link>
        <Link
          to="/dashboard"
          className="rounded-lg border border-[#E5E5E3] bg-white px-4 py-2 text-sm font-medium text-[#191918] hover:bg-[#F7F7F5] transition-colors"
        >
          Citizen Dashboard
        </Link>
      </div>
    </div>
  );
}
