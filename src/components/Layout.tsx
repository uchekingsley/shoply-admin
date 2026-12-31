import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  FolderTree,
  Users,
  Bike,
  TicketPercent,
  Image,
  CreditCard,
  Settings,
  LogOut,
  Menu,
  X,
  Search,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AppColors } from '../lib/theme';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/products', label: 'Products', icon: Package },
  { to: '/categories', label: 'Categories', icon: FolderTree },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/riders', label: 'Riders', icon: Bike },
  { to: '/promos', label: 'Promo Codes', icon: TicketPercent },
  { to: '/banners', label: 'Banners', icon: Image },
  { to: '/payments', label: 'Payments', icon: CreditCard },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Layout() {
  const { user, demoMode, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const navigate = useNavigate();

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickSearch.trim();
    if (!q) return;
    if (q.toUpperCase().startsWith('SHP-') || q.toUpperCase().startsWith('SH-')) {
      navigate(`/orders?q=${encodeURIComponent(q)}`);
    } else {
      navigate(`/products?q=${encodeURIComponent(q)}`);
    }
    setQuickSearch('');
  };

  return (
    <div className={`min-h-screen flex bg-[${AppColors.surface}] text-[${AppColors.obsidian}]`}>
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[${AppColors.obsidian}] text-white flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
          <button
            type="button"
            onClick={() => {
              navigate('/');
              setSidebarOpen(false);
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <div className={`w-9 h-9 rounded-xl bg-[${AppColors.freshLime}] text-[${AppColors.obsidian}] flex items-center justify-center font-extrabold text-lg`}>
              S
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight block leading-none">
                Shoply
              </span>
              <span className="text-[11px] text-white/60 font-medium">
                Admin Console
              </span>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[${AppColors.freshLime}] text-[${AppColors.obsidian}] font-semibold'
                      : 'text-white/75 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <button
            type="button"
            onClick={() => {
              navigate('/settings');
              setSidebarOpen(false);
            }}
            className="w-full flex items-center gap-3 px-2 py-1.5 rounded-xl hover:bg-white/10 transition-colors text-left"
          >
            <div className={`w-9 h-9 rounded-full bg-[${AppColors.freshLime}]/20 text-[${AppColors.freshLime}] flex items-center justify-center font-bold text-sm shrink-0`}>
              {user?.fullName?.charAt(0).toUpperCase() || 'A'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">
                {user?.fullName || 'Admin'}
              </p>
              <p className="text-xs text-white/60 truncate">
                {user?.email || 'admin@shoply.ng'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-white/80 bg-white/10 hover:bg-rose-500/20 hover:text-rose-200 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>{demoMode ? 'Exit Demo Mode' : 'Sign Out'}</span>
          </button>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-black/5 px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-black/10 hover:bg-black/5"
              aria-label="Open sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>

            <form onSubmit={handleQuickSearch} className="relative flex-1">
              <Search className="w-4 h-4 text-black/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Search order ID (SHP-...) or product & press Enter"
                className={`w-full pl-10 pr-4 py-2 text-sm bg-[${AppColors.surface}] border border-transparent focus:border-[${AppColors.freshLime}] focus:bg-white rounded-xl outline-none transition-all`}
              />
            </form>
          </div>

          <div className="flex items-center gap-2.5">
            {demoMode && (
              <button
                type="button"
                onClick={logout}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[${AppColors.freshLime}]/20 text-[${AppColors.obsidian}] border border-[${AppColors.freshLime}]/40 hover:bg-[${AppColors.freshLime}]/30 transition-colors`}
                title="Click to switch to Live API login"
              >
                <Sparkles className={`w-3.5 h-3.5 text-[${AppColors.freshLimeHover}]`} />
                <span>Demo Mode</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate('/products/new')}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[${AppColors.obsidian}] text-white hover:bg-[${AppColors.obsidianHover}] transition-colors`}
            >
              + New Product
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

