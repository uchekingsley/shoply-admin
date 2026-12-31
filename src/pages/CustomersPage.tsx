import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, X, MapPin, ShoppingBag } from 'lucide-react';
import { adminApi } from '../lib/api';
import type { Customer } from '../types/admin';
import { AppColors } from '../lib/theme';

export function CustomersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [selected, setSelected] = useState<Customer | null>(null);

  const customersQuery = useQuery({
    queryKey: ['customers'],
    queryFn: adminApi.listCustomers,
  });

  const customers = customersQuery.data || [];
  const filtered = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.fullName.toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.phoneNumber || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Customers</h1>
          <p className="text-sm text-black/60">
            Click any customer to inspect saved delivery addresses and order history.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-black/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone..."
            className={`w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-white border border-black/10 focus:border-[${AppColors.freshLime}] outline-none`}
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-black/5 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className={`bg-[${AppColors.surface}] text-xs font-semibold text-black/60`}>
              <tr>
                <th className="px-6 py-3.5">Customer</th>
                <th className="px-6 py-3.5">Email</th>
                <th className="px-6 py-3.5">Phone</th>
                <th className="px-6 py-3.5">Role</th>
                <th className="px-6 py-3.5">Addresses</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {filtered.map((customer) => (
                <tr
                  key={customer.id}
                  onClick={() => setSelected(customer)}
                  className={`hover:bg-[${AppColors.surface}]/70 cursor-pointer transition-colors`}
                >
                  <td className="px-6 py-4 font-bold">{customer.fullName}</td>
                  <td className="px-6 py-4 text-black/70">{customer.email || '—'}</td>
                  <td className="px-6 py-4 text-black/70">{customer.phoneNumber || '—'}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[${AppColors.surface}] capitalize`}>
                      {customer.role}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-xs font-semibold">
                    {customer.addresses?.length || 0} saved
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Detail Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
          <div className="w-full max-w-md bg-white h-full p-6 overflow-y-auto space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/10 pb-4">
              <div>
                <h2 className="text-lg font-extrabold">{selected.fullName}</h2>
                <p className="text-xs text-black/55">{selected.email || selected.phoneNumber}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-2 rounded-xl hover:bg-black/5"
                aria-label="Close customer drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-black/50">
                Saved Delivery Addresses
              </h3>
              {selected.addresses.length === 0 ? (
                <p className="text-xs text-black/55">No saved delivery addresses.</p>
              ) : (
                selected.addresses.map((addr, i) => (
                  <div
                    key={addr.id || i}
                    className={`p-3.5 rounded-xl bg-[${AppColors.surface}] text-xs space-y-1`}
                  >
                    <p className="font-bold flex items-center gap-1.5">
                      <MapPin className={`w-3.5 h-3.5 text-[${AppColors.limeText}]`} />
                      <span>
                        {addr.cityOrLga}, {addr.state}
                      </span>
                    </p>
                    <p className="text-black/75">{addr.streetAddress}</p>
                    <p className="text-black/55">{addr.phoneNumber}</p>
                  </div>
                ))
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                const name = selected.fullName;
                setSelected(null);
                navigate(`/orders?q=${encodeURIComponent(name)}`);
              }}
              className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[${AppColors.obsidian}] text-white text-xs font-semibold hover:bg-[${AppColors.obsidianHover}]`}
            >
              <ShoppingBag className={`w-4 h-4 text-[${AppColors.freshLime}]`} />
              <span>View Orders by {selected.fullName}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

