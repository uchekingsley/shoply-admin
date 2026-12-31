import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Server, CheckCircle2, AlertCircle, LogOut, ShieldPlus, Users } from 'lucide-react';
import { adminApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { isValidEmail } from '../lib/validation';
import { AppColors } from '../lib/theme';

export function SettingsPage() {
  const { user, demoMode, logout } = useAuth();
  const queryClient = useQueryClient();

  const [healthResult, setHealthResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [checking, setChecking] = useState(false);

  const [staffFirstName, setStaffFirstName] = useState('');
  const [staffLastName, setStaffLastName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffNotice, setStaffNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const staffQuery = useQuery({
    queryKey: ['staff'],
    queryFn: adminApi.listStaff,
  });

  const createStaffMutation = useMutation({
    mutationFn: adminApi.createStaff,
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['staff'] });
      setStaffFirstName('');
      setStaffLastName('');
      setStaffEmail('');
      setStaffPassword('');
      setStaffNotice({
        ok: true,
        text: `Admin account created for ${created.email}. They can now sign in directly at /login.`,
      });
    },
    onError: (err) => {
      setStaffNotice({
        ok: false,
        text: err instanceof Error ? err.message : 'Unable to create admin account.',
      });
    },
  });

  const handleCheckHealth = async () => {
    setChecking(true);
    setHealthResult(null);
    try {
      const res = await adminApi.checkHealth();
      setHealthResult({
        ok: true,
        message: `Connected! Status: ${res.status}${res.database ? ` • DB: ${res.database}` : ''}`,
      });
    } catch (err) {
      setHealthResult({
        ok: false,
        message: err instanceof Error ? err.message : 'Unable to reach backend API.',
      });
    } finally {
      setChecking(false);
    }
  };

  const handleCreateStaff = (e: React.FormEvent) => {
    e.preventDefault();
    setStaffNotice(null);
    const firstName = staffFirstName.trim();
    const lastName = staffLastName.trim();
    const email = staffEmail.trim();
    if (firstName.length < 2 || lastName.length < 2) {
      setStaffNotice({ ok: false, text: 'First and last name must be at least 2 characters.' });
      return;
    }
    if (!isValidEmail(email)) {
      setStaffNotice({ ok: false, text: 'Please enter a valid work email address.' });
      return;
    }
    if (staffPassword.length < 6) {
      setStaffNotice({ ok: false, text: 'Initial password must be at least 6 characters.' });
      return;
    }
    createStaffMutation.mutate({
      firstName,
      lastName,
      email,
      password: staffPassword,
    });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Settings &amp; Team</h1>
        <p className="text-sm text-black/60">
          Add admin accounts without using the mobile app, configure your backend URL, and manage your session.
        </p>
      </div>

      {/* Team / Admin Accounts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleCreateStaff}
          className="bg-white rounded-2xl p-6 border border-black/5 shadow-sm space-y-4"
        >
          <h2 className="text-base font-bold flex items-center gap-2">
            <ShieldPlus className={`w-4 h-4 text-[${AppColors.limeText}]`} />
            <span>Add Admin Account</span>
          </h2>
          <p className="text-xs text-black/55">
            Creates a new <code className={`font-mono bg-[${AppColors.surface}] px-1 rounded`}>role=&quot;admin&quot;</code> user via{' '}
            <code className={`font-mono bg-[${AppColors.surface}] px-1 rounded`}>POST /api/admin/staff</code>.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-black/70 mb-1.5">
                First Name *
              </label>
              <input
                type="text"
                required
                value={staffFirstName}
                onChange={(e) => setStaffFirstName(e.target.value)}
                placeholder="Emeka"
                className={`w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[${AppColors.freshLime}]`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-black/70 mb-1.5">
                Last Name *
              </label>
              <input
                type="text"
                required
                value={staffLastName}
                onChange={(e) => setStaffLastName(e.target.value)}
                placeholder="Nwankwo"
                className={`w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[${AppColors.freshLime}]`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-black/70 mb-1.5">
              Work Email *
            </label>
            <input
              type="email"
              required
              value={staffEmail}
              onChange={(e) => setStaffEmail(e.target.value)}
              placeholder="ops@shoply.ng"
              className={`w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[${AppColors.freshLime}]`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-black/70 mb-1.5">
              Initial Password (min 6 chars) *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={staffPassword}
              onChange={(e) => setStaffPassword(e.target.value)}
              placeholder="••••••••"
              className={`w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[${AppColors.freshLime}]`}
            />
          </div>

          <button
            type="submit"
            disabled={createStaffMutation.isPending}
            className={`w-full px-4 py-2.5 rounded-xl bg-[${AppColors.freshLime}] text-[${AppColors.obsidian}] text-xs font-semibold hover:bg-[${AppColors.freshLimeHover}] disabled:opacity-50`}
          >
            {createStaffMutation.isPending ? 'Creating Admin...' : 'Create Admin Account'}
          </button>

          {staffNotice && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold border ${
                staffNotice.ok
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border-rose-200'
              }`}
            >
              {staffNotice.text}
            </div>
          )}
        </form>

        <div className="bg-white rounded-2xl p-6 border border-black/5 shadow-sm space-y-4">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Users className={`w-4 h-4 text-[${AppColors.limeText}]`} />
            <span>Active Admins ({staffQuery.data?.length ?? 0})</span>
          </h2>
          <div className="divide-y divide-black/5">
            {(staffQuery.data || []).map((admin) => (
              <div key={admin.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">{admin.fullName}</p>
                  <p className="text-xs text-black/55 truncate">{admin.email || admin.phoneNumber}</p>
                </div>
                <span className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[${AppColors.freshLime}]/20 text-[${AppColors.limeTextDark}]`}>
                  admin
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Backend API Health */}
      <div className="bg-white rounded-2xl p-6 border border-black/5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2">
              <Server className={`w-4 h-4 text-[${AppColors.limeText}]`} />
              <span>Backend API Status</span>
            </h2>
            <p className="text-xs text-black/55 mt-0.5">
              Locked to your production Shoply API endpoint.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCheckHealth}
            disabled={checking}
            className={`px-4 py-2.5 rounded-xl bg-[${AppColors.obsidian}] text-white text-xs font-semibold hover:bg-[${AppColors.obsidianHover}] disabled:opacity-50`}
          >
            {checking ? 'Pinging /api/health...' : 'Test Backend Health'}
          </button>
        </div>

        {healthResult && (
          <div
            className={`p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
              healthResult.ok
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            {healthResult.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{healthResult.message}</span>
          </div>
        )}
      </div>

      {/* Active Session */}
      <div className="bg-white rounded-2xl p-6 border border-black/5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold">Active Admin Session</h2>
          <p className="text-xs text-black/60 mt-1">
            Signed in as <span className={`font-semibold text-[${AppColors.obsidian}]`}>{user?.fullName}</span> (
            {demoMode ? 'Interactive Demo Mode' : 'Live API JWT'})
          </p>
        </div>

        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100"
        >
          <LogOut className="w-4 h-4" />
          <span>{demoMode ? 'Exit Demo & Go to Login' : 'Sign Out'}</span>
        </button>
      </div>
    </div>
  );
}
