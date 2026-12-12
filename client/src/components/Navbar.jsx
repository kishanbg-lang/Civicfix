import { Link } from 'react-router-dom';

export default function Navbar() {
  return (
    <header className="bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white font-bold text-sm">
            CF
          </span>
          <span className="font-semibold text-lg tracking-tight text-slate-900">
            CivicFix
          </span>
        </Link>

        <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
          <Link to="/" className="hover:text-blue-600 transition-colors">
            Home
          </Link>
          <span className="text-slate-400 cursor-not-allowed" title="Coming next">
            Report Issue
          </span>
          <span className="text-slate-400 cursor-not-allowed" title="Coming next">
            Admin Console
          </span>
        </nav>
      </div>
    </header>
  );
}
