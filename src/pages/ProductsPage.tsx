import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Search, Edit3, AlertTriangle } from 'lucide-react';
import { adminApi, formatNaira } from '../lib/api';
import { AppColors } from '../lib/theme';

export function ProductsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const categoryFilter = searchParams.get('category') || 'all';
  const stockFilter = searchParams.get('filter') || 'all';

  const productsQuery = useQuery({
    queryKey: ['products'],
    queryFn: adminApi.listProducts,
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: adminApi.listCategories,
  });

  const products = productsQuery.data || [];
  const categories = categoriesQuery.data || [];

  const filtered = products.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchesQ =
      !q ||
      p.name.toLowerCase().includes(q) ||
      (p.brand || '').toLowerCase().includes(q);
    const matchesCat = categoryFilter === 'all' || p.categoryId === categoryFilter;
    const isLow = p.variations.some((v) => v.stock <= (p.lowStockThreshold ?? 5));
    const matchesStock = stockFilter !== 'low_stock' || isLow;
    return matchesQ && matchesCat && matchesStock;
  });

  const setFilterParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    setSearchParams(next);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Products &amp; Inventory</h1>
          <p className="text-sm text-black/60">
            Manage catalog pricing, S3 product photos, and variation stock counts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/products/new')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[${AppColors.freshLime}] text-[${AppColors.obsidian}] hover:bg-[${AppColors.freshLimeHover}] transition-colors`}
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 border border-black/5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setFilterParam('category', e.target.value)}
            className={`px-3.5 py-2 rounded-xl bg-[${AppColors.surface}] text-xs font-semibold outline-none focus:ring-2 focus:ring-[${AppColors.freshLime}]`}
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() =>
              setFilterParam('filter', stockFilter === 'low_stock' ? 'all' : 'low_stock')
            }
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
              stockFilter === 'low_stock'
                ? 'bg-rose-600 text-white'
                : 'bg-[${AppColors.surface}] text-black/75 hover:bg-black/10'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Low Stock Only</span>
          </button>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-black/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products or brands..."
            className={`w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-[${AppColors.surface}] border border-transparent focus:border-[${AppColors.freshLime}] focus:bg-white outline-none`}
          />
        </div>
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="sm:col-span-2 xl:col-span-3 bg-white rounded-2xl p-10 text-center text-sm text-black/55 border border-black/5">
            No products match your current filter.
          </div>
        ) : (
          filtered.map((product) => {
            const totalStock = product.variations.reduce((acc, v) => acc + v.stock, 0);
            const hasLow = product.variations.some((v) => v.stock <= 5);
            return (
              <div
                key={product.id}
                onClick={() => navigate(`/products/${product.id}`)}
                className={`bg-white rounded-2xl border border-black/5 shadow-sm hover:border-[${AppColors.freshLime}] hover:shadow-md transition-all cursor-pointer overflow-hidden flex flex-col`}
              >
                <div className={`h-44 bg-[${AppColors.surface}] relative overflow-hidden`}>
                  {product.images[0] ? (
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-black/40">
                      No Image
                    </div>
                  )}
                  {hasLow && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-600 text-white">
                      Low Stock
                    </span>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-black/45">
                      {product.categoryName || product.categoryId}
                    </p>
                    <h3 className="font-bold text-base mt-0.5 line-clamp-1">
                      {product.name}
                    </h3>
                    <p className="text-xs text-black/55 mt-1 line-clamp-2">
                      {product.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-black/5">
                    <div>
                      <p className="font-extrabold text-base">{formatNaira(product.price)}</p>
                      <p className="text-[11px] text-black/50">
                        {product.variations.length > 0
                          ? `${totalStock} units (${product.variations.length} var)`
                          : 'Standard stock'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/products/${product.id}`);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[${AppColors.surface}] hover:bg-[${AppColors.freshLime}] transition-colors`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

