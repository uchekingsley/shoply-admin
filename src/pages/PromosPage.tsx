import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Power } from 'lucide-react';
import { adminApi, formatNaira } from '../lib/api';
import type { PromoCode } from '../types/admin';
import { AppColors } from '../lib/theme';

export function PromosPage() {
  const queryClient = useQueryClient();

  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('percent');
  const [discountValue, setDiscountValue] = useState('');
  const [minSubtotal, setMinSubtotal] = useState('0');
  const [maxUses, setMaxUses] = useState('');

  const promosQuery = useQuery({
    queryKey: ['promos'],
    queryFn: adminApi.listPromos,
  });

  const saveMutation = useMutation({
    mutationFn: adminApi.savePromo,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['promos'] });
      setCode('');
      setDiscountValue('');
      setMinSubtotal('0');
      setMaxUses('');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !discountValue) return;
    saveMutation.mutate({
      code: code.trim().toUpperCase(),
      discountType,
      discountValue: Number(discountValue),
      minSubtotal: Number(minSubtotal || 0),
      maxUses: maxUses ? Number(maxUses) : null,
      isActive: true,
    });
  };

  const toggleActive = (promo: PromoCode) => {
    saveMutation.mutate({
      code: promo.code,
      discountType: promo.discountType,
      discountValue: promo.discountValue,
      minSubtotal: promo.minSubtotal,
      maxUses: promo.maxUses ?? null,
      isActive: !promo.isActive,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Promo Codes</h1>
        <p className="text-sm text-black/60">
          Create percentage or fixed Naira discounts and toggle active codes live.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl p-6 border border-black/5 shadow-sm space-y-4 h-fit"
        >
          <h2 className="text-base font-bold">Create / Update Promo</h2>

          <div>
            <label className="block text-xs font-semibold text-black/70 mb-1.5">
              Promo Code *
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="SHOPLY15"
              className={`w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm font-mono uppercase outline-none focus:border-[${AppColors.freshLime}]`}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-black/70 mb-1.5">
                Type
              </label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed')}
                className={`w-full px-3 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[${AppColors.freshLime}]`}
              >
                <option value="percent">Percent (%)</option>
                <option value="fixed">Fixed (₦)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-black/70 mb-1.5">
                Value *
              </label>
              <input
                type="number"
                required
                min={1}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                placeholder={discountType === 'percent' ? '15' : '5000'}
                className={`w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[${AppColors.freshLime}]`}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-black/70 mb-1.5">
                Min Subtotal (₦)
              </label>
              <input
                type="number"
                min={0}
                value={minSubtotal}
                onChange={(e) => setMinSubtotal(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[${AppColors.freshLime}]`}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-black/70 mb-1.5">
                Max Uses
              </label>
              <input
                type="number"
                min={1}
                value={maxUses}
                onChange={(e) => setMaxUses(e.target.value)}
                placeholder="Unlimited"
                className={`w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[${AppColors.freshLime}]`}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saveMutation.isPending}
            className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[${AppColors.freshLime}] text-[${AppColors.obsidian}] font-semibold text-xs hover:bg-[${AppColors.freshLimeHover}] disabled:opacity-50`}
          >
            <Plus className="w-4 h-4" />
            <span>{saveMutation.isPending ? 'Saving...' : 'Save Promo Code'}</span>
          </button>
        </form>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-black/5 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className={`bg-[${AppColors.surface}] text-xs font-semibold text-black/60`}>
                <tr>
                  <th className="px-6 py-3.5">Code</th>
                  <th className="px-6 py-3.5">Discount</th>
                  <th className="px-6 py-3.5">Min Order</th>
                  <th className="px-6 py-3.5">Usage</th>
                  <th className="px-6 py-3.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {(promosQuery.data || []).map((promo) => (
                  <tr key={promo.code} className={`hover:bg-[${AppColors.surface}]/50`}>
                    <td className="px-6 py-4 font-mono font-bold">{promo.code}</td>
                    <td className="px-6 py-4 font-semibold">
                      {promo.discountType === 'percent'
                        ? `${promo.discountValue}% off`
                        : `${formatNaira(promo.discountValue)} off`}
                    </td>
                    <td className="px-6 py-4 text-xs text-black/65">
                      {formatNaira(promo.minSubtotal)}
                    </td>
                    <td className="px-6 py-4 text-xs">
                      {promo.usesCount} / {promo.maxUses ?? '∞'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => toggleActive(promo)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                          promo.isActive
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-gray-100 text-gray-600 border-gray-200 hover:bg-gray-200'
                        }`}
                      >
                        <Power className="w-3 h-3" />
                        <span>{promo.isActive ? 'Active' : 'Paused'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

