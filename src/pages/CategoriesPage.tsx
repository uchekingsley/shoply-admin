import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, ArrowRight, FolderTree } from 'lucide-react';
import { adminApi } from '../lib/api';
import { AppColors } from '../lib/theme';

export function CategoriesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: adminApi.listCategories,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      adminApi.createCategory({
        name: name.trim(),
        slug: slug.trim() || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setName('');
      setSlug('');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Categories</h1>
        <p className="text-sm text-black/60">
          Organize storefront departments. Click any category to view its products.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl p-6 border border-black/5 shadow-sm space-y-4 h-fit"
        >
          <h2 className="text-base font-bold">Add Category</h2>
          <div>
            <label className="block text-xs font-semibold text-black/70 mb-1.5">
              Category Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Computing & Laptops"
              className={`w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[${AppColors.freshLime}]`}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-black/70 mb-1.5">
              Slug (optional)
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="computing-laptops"
              className={`w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm font-mono outline-none focus:border-[${AppColors.freshLime}]`}
            />
          </div>
          <button
            type="submit"
            disabled={createMutation.isPending}
            className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[${AppColors.freshLime}] text-[${AppColors.obsidian}] font-semibold text-xs hover:bg-[${AppColors.freshLimeHover}] disabled:opacity-50`}
          >
            <Plus className="w-4 h-4" />
            <span>{createMutation.isPending ? 'Creating...' : 'Create Category'}</span>
          </button>
        </form>

        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(categoriesQuery.data || []).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/products?category=${encodeURIComponent(cat.id)}`)}
              className={`text-left bg-white rounded-2xl p-5 border border-black/5 shadow-sm hover:border-[${AppColors.freshLime}] hover:shadow-md transition-all flex items-center justify-between gap-3`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className={`p-2.5 rounded-xl bg-[${AppColors.surface}] text-[${AppColors.obsidian}] shrink-0`}>
                  <FolderTree className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm truncate">{cat.name}</p>
                  <p className="text-xs text-black/50 font-mono truncate">/{cat.slug}</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-black/35 shrink-0" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

