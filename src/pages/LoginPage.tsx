import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, Sparkles, Server, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getApiBaseUrl, setApiBaseUrl } from '../lib/api';

export function LoginPage() {
  const { login, enterDemoMode } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [apiUrl, setApiUrl] = useState(() => getApiBaseUrl());
  const [showApiConfig, setShowApiConfig] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      setApiBaseUrl(apiUrl);
      await login(identifier.trim(), password);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = () => {
    enterDemoMode();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#141414] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden">
        <div className="bg-[#141414] px-8 pt-8 pb-6 text-white border-b border-white/10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-[#94C83D] text-[#141414] flex items-center justify-center font-extrabold text-xl">
              S
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight">Shoply Admin</h1>
              <p className="text-xs text-white/60">Operations &amp; Fulfillment Console</p>
            </div>
          </div>
          <p className="text-sm text-white/75">
            Sign in with your Shoply administrator account to manage orders, catalog, stock, and promos.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-black/70 mb-1.5">
              Admin Email or Phone
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-black/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="admin@shoply.ng or 0803..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#94C83D]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-black/70 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-black/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#94C83D]"
              />
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowApiConfig((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-black/60 hover:text-black"
            >
              <Server className="w-3.5 h-3.5" />
              <span>{showApiConfig ? 'Hide' : 'Configure'} Backend API URL</span>
            </button>

            {showApiConfig && (
              <div className="mt-2">
                <input
                  type="url"
                  value={apiUrl}
                  onChange={(e) => setApiUrl(e.target.value)}
                  placeholder="https://shoply-api.onrender.com/api"
                  className="w-full px-3.5 py-2 rounded-xl border border-black/15 text-xs font-mono focus:outline-none focus:border-[#94C83D]"
                />
                <p className="mt-1 text-[11px] text-black/50">
                  Saved in your browser for local or Render API testing.
                </p>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#141414] text-white font-semibold text-sm hover:bg-[#2a2a2a] disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
          >
            <span>{loading ? 'Signing in...' : 'Sign In to Admin'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-black/10" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-3 text-black/45">or preview locally</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDemo}
            className="w-full py-2.5 rounded-xl bg-[#94C83D]/20 text-[#141414] border border-[#94C83D]/50 font-semibold text-sm hover:bg-[#94C83D]/30 transition-colors flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-[#7BB026]" />
            <span>Launch Interactive Demo Mode</span>
          </button>
        </form>
      </div>
    </div>
  );
}

