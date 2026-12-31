import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Trash2, UploadCloud } from 'lucide-react';
import { adminApi } from '../lib/api';
import { AppColors } from '../lib/theme';

export function ProductEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: adminApi.listCategories,
  });

  const productQuery = useQuery({
    queryKey: ['product', id],
    queryFn: () => adminApi.getProduct(id!),
    enabled: !isNew,
  });

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [brand, setBrand] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [stockEdits, setStockEdits] = useState<Record<string, number>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (productQuery.data) {
      const p = productQuery.data;
      setName(p.name);
      setPrice(String(p.price));
      setOriginalPrice(p.originalPrice ? String(p.originalPrice) : '');
      setBrand(p.brand || '');
      setCategoryId(p.categoryId);
      setDescription(p.description);
      setImageUrl(p.images[0] || '');
      const initialStocks: Record<string, number> = {};
      for (const v of p.variations) initialStocks[v.id] = v.stock;
      setStockEdits(initialStocks);
    } else if (isNew && categoriesQuery.data?.length && !categoryId) {
      setCategoryId(categoriesQuery.data[0].id);
    }
  }, [productQuery.data, categoriesQuery.data, isNew, categoryId]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (isNew) {
        return adminApi.createProduct({
          name: name.trim(),
          categoryId,
          price: Number(price),
          originalPrice: originalPrice ? Number(originalPrice) : null,
          description: description.trim(),
          images: imageUrl.trim() ? [imageUrl.trim()] : [],
          brand: brand.trim() || undefined,
        });
      }
      return adminApi.updateProduct(id!, {
        name: name.trim(),
        price: Number(price),
        originalPrice: originalPrice ? Number(originalPrice) : null,
        description: description.trim(),
        images: imageUrl.trim() ? [imageUrl.trim()] : [],
        brand: brand.trim(),
      });
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['product', saved.id] });
      setMessage(isNew ? 'Product created!' : 'Product changes saved!');
      if (isNew) {
        navigate(`/products/${saved.id}`, { replace: true });
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => adminApi.deleteProduct(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      navigate('/products');
    },
  });

  const stockMutation = useMutation({
    mutationFn: ({ variationId, stock }: { variationId: string; stock: number }) =>
      adminApi.updateVariationStock(id!, variationId, stock),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['product', id] });
      setMessage('Variation stock updated!');
    },
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
      setMessage('Image uploaded and attached.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate();
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="p-2.5 rounded-xl bg-white border border-black/10 hover:bg-black/5 transition-colors"
            aria-label="Back to Products"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              {isNew ? 'Create New Product' : `Edit ${name || 'Product'}`}
            </h1>
            <p className="text-xs text-black/55">
              {isNew ? 'Add a new item to the Shoply catalog' : `Product ID: ${id}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {!isNew && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Delete this product permanently?')) {
                  deleteMutation.mutate();
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete</span>
            </button>
          )}

          <button
            type="submit"
            form="product-form"
            disabled={saveMutation.isPending}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[${AppColors.freshLime}] text-[${AppColors.obsidian}] hover:bg-[${AppColors.freshLimeHover}] disabled:opacity-50 transition-colors`}
          >
            <Save className="w-4 h-4" />
            <span>{saveMutation.isPending ? 'Saving...' : 'Save Product'}</span>
          </button>
        </div>
      </div>

      {message && (
        <div className={`p-3.5 rounded-xl bg-[${AppColors.freshLime}]/20 border border-[${AppColors.freshLime}] text-sm font-semibold`}>
          {message}
        </div>
      )}

      <form
        id="product-form"
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl p-6 border border-black/5 shadow-sm space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-black/70 mb-1.5">
              Product Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Oraimo PowerBox 27000mAh"
              className={`w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[${AppColors.freshLime}]`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-black/70 mb-1.5">
              Category *
            </label>
            <select
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[${AppColors.freshLime}]`}
            >
              {(categoriesQuery.data || []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-black/70 mb-1.5">
              Price (₦) *
            </label>
            <input
              type="number"
              required
              min={1}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="38500"
              className={`w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[${AppColors.freshLime}]`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-black/70 mb-1.5">
              Original / Compare-at Price (₦)
            </label>
            <input
              type="number"
              min={0}
              value={originalPrice}
              onChange={(e) => setOriginalPrice(e.target.value)}
              placeholder="46000"
              className={`w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[${AppColors.freshLime}]`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-black/70 mb-1.5">Brand</label>
            <input
              type="text"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Oraimo"
              className={`w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[${AppColors.freshLime}]`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-black/70 mb-1.5">
              Primary Image URL (or upload below)
            </label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://..."
              className={`w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[${AppColors.freshLime}]`}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-black/70 mb-1.5">
            Description *
          </label>
          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Key specs, warranty, and highlights..."
            className={`w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm outline-none focus:border-[${AppColors.freshLime}]`}
          />
        </div>

        <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl bg-[${AppColors.surface}] border border-dashed border-black/20`}>
          <div className="flex items-center gap-3">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt="Preview"
                className="w-14 h-14 rounded-xl object-cover bg-white"
              />
            ) : (
              <div className="w-14 h-14 rounded-xl bg-white flex items-center justify-center">
                <UploadCloud className="w-5 h-5 text-black/40" />
              </div>
            )}
            <div>
              <p className="text-xs font-bold">S3 Presigned Product Image Upload</p>
              <p className="text-[11px] text-black/55">
                Uploads directly to S3 via POST /api/admin/uploads/presign
              </p>
            </div>
          </div>

          <label className={`cursor-pointer px-4 py-2 rounded-xl bg-[${AppColors.obsidian}] text-white text-xs font-semibold hover:bg-[${AppColors.obsidianHover}] transition-colors`}>
            <span>{uploading ? 'Uploading...' : 'Choose Image'}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
              disabled={uploading}
            />
          </label>
        </div>
      </form>

      {/* Variations & Stock */}
      {!isNew && productQuery.data && productQuery.data.variations.length > 0 && (
        <div className="bg-white rounded-2xl p-6 border border-black/5 shadow-sm space-y-4">
          <h2 className="text-base font-bold">Variation Stock Control</h2>
          <div className="divide-y divide-black/5">
            {productQuery.data.variations.map((v) => (
              <div
                key={v.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold">{v.name}</p>
                  <p className="text-xs text-black/50 font-mono">SKU: {v.sku}</p>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    value={stockEdits[v.id] ?? v.stock}
                    onChange={(e) =>
                      setStockEdits((prev) => ({
                        ...prev,
                        [v.id]: Number(e.target.value),
                      }))
                    }
                    className="w-24 px-3 py-1.5 rounded-xl border border-black/15 text-sm font-semibold"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      stockMutation.mutate({
                        variationId: v.id,
                        stock: stockEdits[v.id] ?? v.stock,
                      })
                    }
                    className={`px-3.5 py-1.5 rounded-xl bg-[${AppColors.obsidian}] text-white text-xs font-semibold hover:bg-[${AppColors.obsidianHover}]`}
                  >
                    Update Stock
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

