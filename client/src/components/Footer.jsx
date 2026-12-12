import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-[#E5E5E3] bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#191918] text-white">
            <ShieldCheck className="h-3.5 w-3.5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-[#191918]">
              CivicFix – Intelligent Public Complaint Management
            </p>
            <p className="text-xs text-[#9B9A97]">
              Transparent citizen reporting powered by Firebase &amp; Google Gemini triage.
            </p>
          </div>
        </div>

        <nav className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#5F5E5B]">
          <Link to="/" className="hover:text-[#191918] transition-colors">
            Home
          </Link>
          <Link to="/report" className="hover:text-[#191918] transition-colors">
            Report an Issue
          </Link>
          <Link to="/track" className="hover:text-[#191918] transition-colors">
            Track Complaint
          </Link>
          <Link to="/login" className="hover:text-[#191918] transition-colors">
            Login
          </Link>
          <Link to="/register" className="hover:text-[#191918] transition-colors">
            Register
          </Link>
        </nav>
      </div>
    </footer>
  );
}
