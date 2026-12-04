import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Server, CheckCircle2, AlertCircle, LogOut, ShieldPlus, Users } from 'lucide-react';
import { adminApi, getApiBaseUrl, setApiBaseUrl } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export function SettingsPage() {
  const { user, demoMode, logout } = useAuth();
  const queryClient = useQueryClient();

  const [apiUrl, setApiUrl] = useState(() => getApiBaseUrl());
  const [healthResult, setHealthResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [checking, setChecking] = useState(false);

  const [staffName, setStaffName] = useState('');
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
      setStaffName('');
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

  const handleSaveApi = (e: React.FormEvent) => {
    e.preventDefault();
    setApiBaseUrl(apiUrl);
    setHealthResult({ ok: true, message: 'API URL saved to browser storage.' });
  };

  const handleCheckHealth = async () => {
    setChecking(true);
    setHealthResult(null);
    try {
      setApiBaseUrl(apiUrl);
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
    createStaffMutation.mutate({
      fullName: staffName.trim(),
      email: staffEmail.trim(),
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
            <ShieldPlus className="w-4 h-4 text-[#5d8a14]" />
            <span>Add Admin Account</span>
          </h2>
          <p className="text-xs text-black/55">
            Creates a new <code className="font-mono bg-[#F4F5F2] px-1 rounded">role=&quot;admin&quot;</code> user via{' '}
            <code className="font-mono bg-[#F4F5F2] px-1 rounded">POST /api/admin/staff</code>.
          </p>

          <div>
            <label className="block text-xs font-semibold text-black/70 mb-1.5">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              placeholder="Emeka Nwankwo"
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[#94C83D]"
            />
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
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[#94C83D]"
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
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[#94C83D]"
            />
          </div>

          <button
            type="submit"
            disabled={createStaffMutation.isPending}
            className="w-full px-4 py-2.5 rounded-xl bg-[#94C83D] text-[#141414] text-xs font-semibold hover:bg-[#7BB026] disabled:opacity-50"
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
            <Users className="w-4 h-4 text-[#5d8a14]" />
            <span>Active Admins ({staffQuery.data?.length ?? 0})</span>
          </h2>
          <div className="divide-y divide-black/5">
            {(staffQuery.data || []).map((admin) => (
              <div key={admin.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">{admin.fullName}</p>
                  <p className="text-xs text-black/55 truncate">{admin.email || admin.phoneNumber}</p>
                </div>
                <span className="shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#94C83D]/20 text-[#3a5a0a]">
                  admin
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Backend API Connection */}
      <form
        onSubmit={handleSaveApi}
        className="bg-white rounded-2xl p-6 border border-black/5 shadow-sm space-y-4"
      >
        <h2 className="text-base font-bold flex items-center gap-2">
          <Server className="w-4 h-4 text-[#5d8a14]" />
          <span>Backend API Connection</span>
        </h2>

        <div>
          <label className="block text-xs font-semibold text-black/70 mb-1.5">
            API Base URL
          </label>
          <input
            type="url"
            value={apiUrl}
            onChange={(e) => setApiUrl(e.target.value)}
            placeholder="https://shoply-api.onrender.com/api"
            className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm font-mono outline-none focus:border-[#94C83D]"
          />
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-[#94C83D] text-[#141414] text-xs font-semibold hover:bg-[#7BB026]"
          >
            Save API URL
          </button>
          <button
            type="button"
            onClick={handleCheckHealth}
            disabled={checking}
            className="px-4 py-2.5 rounded-xl bg-[#141414] text-white text-xs font-semibold hover:bg-[#2a2a2a] disabled:opacity-50"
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
      </form>

      {/* Active Session */}
      <div className="bg-white rounded-2xl p-6 border border-black/5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold">Active Admin Session</h2>
          <p className="text-xs text-black/60 mt-1">
            Signed in as <span className="font-semibold text-[#141414]">{user?.fullName}</span> (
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
