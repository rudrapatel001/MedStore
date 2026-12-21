import { useEffect, useState } from 'react';
import {
  Store,
  Bell,
  Lock,
  ShieldCheck,
  Save,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { fetchProfile, updateProfile, changePassword } from './profileApi';

const PLAN_BADGES = {
  FREE: {
    label: 'Free Plan',
    style: 'bg-slate-100 text-slate-700 border-slate-200',
    note: 'Standard starter tier. Subscriptions & billing will be enabled here later.',
  },
  PRO: {
    label: 'Pro Plan',
    style: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    note: 'Full access to all store management features.',
  },
  LIFETIME_FREE: {
    label: 'Lifetime Free (VIP)',
    style: 'bg-amber-50 text-amber-800 border-amber-200',
    note: 'Lifetime complimentary access — all future subscription paywalls bypassed.',
  },
};

export default function ProfilePage() {
  const { updateUser } = useAuth();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Store & Owner form
  const [storeName, setStoreName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [expiryAlertDays, setExpiryAlertDays] = useState('30');
  const [savingProfile, setSavingProfile] = useState(false);

  // Password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    setLoading(true);
    setError('');
    try {
      const res = await fetchProfile();
      const p = res.profile;
      setProfile(p);
      setStoreName(p.store?.name || '');
      setOwnerName(p.name || '');
      setPhone(p.store?.phone || '');
      setAddress(p.store?.address || '');
      setExpiryAlertDays(String(p.store?.expiryAlertDays ?? 30));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSavingProfile(true);

    try {
      const res = await updateProfile({
        name: ownerName,
        storeName,
        phone,
        address,
        expiryAlertDays: Number(expiryAlertDays),
      });
      setProfile(res.profile);
      updateUser(res.profile);
      setSuccess('Store profile and expiry alert threshold saved.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setProfile((prev) => ({ ...prev, hasPassword: true }));
      setPasswordSuccess('Password updated successfully.');
    } catch (err) {
      setPasswordError(err.message);
    } finally {
      setSavingPassword(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        Loading profile...
      </div>
    );
  }

  const planInfo =
    PLAN_BADGES[profile?.store?.plan] || PLAN_BADGES.FREE;

  return (
    <div className="max-w-3xl space-y-6">
      {/* Subscription & Account Overview */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <h2 className="text-base font-semibold text-slate-900">
              Account &amp; Plan
            </h2>
          </div>
          <p className="text-sm text-slate-600">{profile?.email}</p>
          <p className="text-xs text-slate-500">{planInfo.note}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span
            className={`text-xs font-semibold px-3 py-1 rounded-full border ${planInfo.style}`}
          >
            {planInfo.label}
          </span>
          {profile?.hasGoogleLinked && (
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
              Google Connected
            </span>
          )}
        </div>
      </section>

      {/* Store Details & Expiry Alert Threshold */}
      <section className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex items-center gap-2 mb-4">
          <Store className="w-5 h-5 text-emerald-600" />
          <h2 className="text-base font-semibold text-slate-900">
            Store Information &amp; Expiry Alerts
          </h2>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm text-emerald-700">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Store Name *
            </label>
            <input
              type="text"
              required
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Owner Name
            </label>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="e.g. Vijaybhai Patel"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Phone Number
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. +91 98765 43210"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-1">
              <Bell className="w-3.5 h-3.5 text-amber-600" />
              <span>Expiry Alert Threshold (Days) *</span>
            </label>
            <input
              type="number"
              min="1"
              max="365"
              step="1"
              required
              value={expiryAlertDays}
              onChange={(e) => setExpiryAlertDays(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Warn me when medicines expire within this many days (e.g. 30, 60, or 90).
            </p>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Store Address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Shop address, city"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end pt-1">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white text-sm font-semibold px-5 py-2 rounded-lg transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{savingProfile ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Security / Password Section */}
      <section className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex items-center gap-2 mb-1">
          <Lock className="w-5 h-5 text-emerald-600" />
          <h2 className="text-base font-semibold text-slate-900">
            {profile?.hasPassword ? 'Change Password' : 'Set a Password'}
          </h2>
        </div>
        <p className="text-xs text-slate-500 mb-4">
          {profile?.hasPassword
            ? 'Update your email login password.'
            : 'You signed up with Google. Optionally set a password so you can also log in with email.'}
        </p>

        {passwordError && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
            {passwordError}
          </div>
        )}

        {passwordSuccess && (
          <div className="mb-4 flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm text-emerald-700">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{passwordSuccess}</span>
          </div>
        )}

        <form
          onSubmit={handlePasswordSubmit}
          className="grid gap-4 sm:grid-cols-2"
        >
          {profile?.hasPassword && (
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Current Password *
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              New Password *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Confirm New Password *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end pt-1">
            <button
              type="submit"
              disabled={savingPassword}
              className="bg-slate-800 hover:bg-slate-900 disabled:bg-slate-400 text-white text-sm font-semibold px-5 py-2 rounded-lg transition cursor-pointer"
            >
              {savingPassword
                ? 'Updating...'
                : profile?.hasPassword
                ? 'Update Password'
                : 'Set Password'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}