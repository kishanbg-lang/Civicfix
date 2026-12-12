import { useEffect, useState } from 'react';
import { UserCircle, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getMyComplaints } from '../services/complaintService.js';
import { formatDate } from '../utils/formatDate.js';
import Sidebar from '../components/Sidebar.jsx';

export default function ProfilePage() {
  const { user, userProfile, role, updateProfileName } = useAuth();
  const currentName =
    userProfile?.name || user?.displayName || user?.email?.split('@')[0] || '';

  const [name, setName] = useState(currentName);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  const [stats, setStats] = useState({ total: 0, resolved: 0 });

  useEffect(() => {
    setName(currentName);
  }, [currentName]);

  useEffect(() => {
    let active = true;
    getMyComplaints()
      .then((data) => {
        const list = Array.isArray(data?.complaints) ? data.complaints : [];
        if (active) {
          setStats({
            total: list.length,
            resolved: list.filter((c) => c.status === 'Resolved').length,
          });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setSaveMessage('');
    setSaveError('');
    if (!name.trim()) {
      setSaveError('Name cannot be empty.');
      return;
    }

    setSaving(true);
    try {
      await updateProfileName(name);
      setSaveMessage('Profile updated successfully.');
    } catch (err) {
      setSaveError(err?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex gap-8">
      <Sidebar />

      <div className="flex-1 min-w-0 max-w-2xl space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#191918]">
            Citizen Profile
          </h1>
          <p className="text-sm text-[#5F5E5B]">
            View your account details and complaint activity summary.
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-xl bg-white border border-[#E5E5E3] p-5">
            <p className="text-xs font-medium text-[#5F5E5B]">
              Total Complaints
            </p>
            <p className="mt-1 text-2xl font-bold text-[#191918]">
              {stats.total}
            </p>
          </div>
          <div className="rounded-xl bg-white border border-[#E5E5E3] p-5">
            <p className="text-xs font-medium text-[#5F5E5B]">
              Resolved Complaints
            </p>
            <p className="mt-1 text-2xl font-bold text-[#2B6E44]">
              {stats.resolved}
            </p>
          </div>
        </div>

        {/* Profile Form */}
        <form
          onSubmit={handleSave}
          className="rounded-2xl bg-white border border-[#E5E5E3] p-6 sm:p-7 space-y-5"
        >
          <div className="flex items-center gap-3 pb-4 border-b border-[#EFEFED]">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#EFEFED] text-[#191918]">
              <UserCircle className="h-6 w-6" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[#191918]">
                {currentName}
              </p>
              <p className="text-xs text-[#9B9A97] capitalize">
                Role: {role} · Member since{' '}
                {formatDate(
                  userProfile?.createdAt || user?.metadata?.creationTime
                )}
              </p>
            </div>
          </div>

          {saveError && (
            <div className="rounded-lg bg-[#FFE2DD] border border-[#F8C4BC] px-3.5 py-2.5 text-xs font-medium text-[#A5382B]">
              {saveError}
            </div>
          )}

          {saveMessage && (
            <div className="rounded-lg bg-[#DBEDDB] border border-[#BFE0BF] px-3.5 py-2.5 text-xs font-medium text-[#2B6E44] inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5" />
              <span>{saveMessage}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="profile-name"
              className="block text-xs font-semibold text-[#191918]"
            >
              Citizen Name
            </label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg bg-[#F7F7F5] border border-[#E5E5E3] px-3.5 py-2.5 text-sm text-[#191918] focus:outline-none focus:bg-white focus:border-[#2383E2]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="profile-email"
              className="block text-xs font-semibold text-[#191918]"
            >
              Email Address (read-only)
            </label>
            <input
              id="profile-email"
              type="email"
              value={user?.email || ''}
              disabled
              className="w-full rounded-lg bg-[#EFEFED] border border-[#E5E5E3] px-3.5 py-2.5 text-sm text-[#5F5E5B] cursor-not-allowed"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#191918] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2f2f2d] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
}
