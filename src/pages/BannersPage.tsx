import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Power, Trash2, UploadCloud, ExternalLink } from 'lucide-react';
import { adminApi } from '../lib/api';
import type { Banner } from '../types/admin';
import { AppColors } from '../lib/theme';

const TARGET_PRESETS = [
  { label: 'All Products', value: '/products' },
  { label: 'Low Stock / Flash Deals', value: '/products?filter=low_stock' },
  { label: 'Categories Directory', value: '/categories' },
  { label: 'Promo Codes', value: '/promos' },
];

export function BannersPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [badge, setBadge] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [targetRoute, setTargetRoute] = useState('/products');
  const [uploading, setUploading] = useState(false);

  const bannersQuery = useQuery({
    queryKey: ['banners'],
    queryFn: adminApi.listBanners,
  });

  const createMutation = useMutation({
    mutationFn: adminApi.createBanner,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['banners'] });
      setTitle('');
      setSubtitle('');
      setBadge('');
      setImageUrl('');
      setTargetRoute('/products');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (banner: Banner) =>
      adminApi.updateBanner(banner.id, { isActive: !banner.isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['banners'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: adminApi.deleteBanner,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['banners'] });
    },
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { uploadUrl, publicUrl } = await adminApi.presignUpload(
        file.name,
        file.type || 'image/jpeg'
      );
      if (uploadUrl) {
        await fetch(uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': file.type || 'image/jpeg' },
          body: file,
        });
      }
      setImageUrl(publicUrl);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !imageUrl.trim()) return;
    createMutation.mutate({
      title: title.trim(),
      subtitle: subtitle.trim() || undefined,
      badge: badge.trim() || undefined,
      imageUrl: imageUrl.trim(),
      targetRoute,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Storefront Banners</h1>
        <p className="text-sm text-black/60">
          Manage home carousel banners served to the Shoply mobile app via{' '}
          <code className="font-mono text-xs bg-white px-1.5 py-0.5 rounded border border-black/10">
            GET /api/banners
          </code>
          .
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Create Banner Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl p-6 border border-black/5 shadow-sm space-y-4 h-fit"
        >
          <h2 className="text-base font-bold">New Banner</h2>

          <div>
            <label className="block text-xs font-semibold text-black/70 mb-1.5">
              Headline *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Lagos Tech Flash Sale"
              className={`w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[${AppColors.freshLime}]`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-black/70 mb-1.5">
              Subtitle
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Up to 25% off Oraimo & Soundcore gear"
              className={`w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[${AppColors.freshLime}]`}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-black/70 mb-1.5">
                Badge Pill
              </label>
              <input
                type="text"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                placeholder="FLASH DEAL"
                className={`w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[${AppColors.freshLime}]`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-black/70 mb-1.5">
                Target Screen
              </label>
              <select
                value={targetRoute}
                onChange={(e) => setTargetRoute(e.target.value)}
                className={`w-full px-3 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[${AppColors.freshLime}]`}
              >
                {TARGET_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-black/70 mb-1.5">
              Banner Image URL *
            </label>
            <input
              type="url"
              required
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://..."
              className={`w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[${AppColors.freshLime}]`}
            />
          </div>

          <label className={`flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-[${AppColors.surface}] border border-dashed border-black/20 text-xs font-semibold cursor-pointer hover:bg-black/5`}>
            <UploadCloud className="w-4 h-4 text-black/60" />
            <span>{uploading ? 'Uploading to S3...' : 'Upload Banner Image'}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleUpload}
              className="hidden"
              disabled={uploading}
            />
          </label>

          <button
            type="submit"
            disabled={createMutation.isPending}
            className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[${AppColors.freshLime}] text-[${AppColors.obsidian}] font-semibold text-xs hover:bg-[${AppColors.freshLimeHover}] disabled:opacity-50`}
          >
            <Plus className="w-4 h-4" />
            <span>{createMutation.isPending ? 'Publishing...' : 'Publish Banner'}</span>
          </button>
        </form>

        {/* Active Banner Cards */}
        <div className="lg:col-span-2 space-y-4">
          {(bannersQuery.data || []).length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center text-sm text-black/55 border border-black/5">
              No banners created yet.
            </div>
          ) : (
            (bannersQuery.data || []).map((banner) => (
              <div
                key={banner.id}
                className="bg-white rounded-2xl border border-black/5 shadow-sm overflow-hidden"
              >
                <div className={`relative h-44 bg-[${AppColors.obsidian}]`}>
                  <img
                    src={banner.imageUrl}
                    alt={banner.title}
                    className="w-full h-full object-cover opacity-75"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-5 flex flex-col justify-end text-white">
                    {banner.badge && (
                      <span className={`w-fit px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[${AppColors.freshLime}] text-[${AppColors.obsidian}] mb-2`}>
                        {banner.badge}
                      </span>
                    )}
                    <h3 className="text-lg font-extrabold">{banner.title}</h3>
                    {banner.subtitle && (
                      <p className="text-xs text-white/80 mt-0.5">{banner.subtitle}</p>
                    )}
                  </div>
                </div>

                <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      navigate(banner.targetRoute.startsWith('/') ? banner.targetRoute : '/products')
                    }
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold text-[${AppColors.limeText}] hover:underline`}
                  >
                    <span>Open Target ({banner.targetRoute})</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleMutation.mutate(banner)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                        banner.isActive
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                          : 'bg-gray-100 text-gray-600 border-gray-200 hover:bg-gray-200'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      <span>{banner.isActive ? 'Live' : 'Paused'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete banner "${banner.title}"?`)) {
                          deleteMutation.mutate(banner.id);
                        }
                      }}
                      className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors"
                      aria-label="Delete banner"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

