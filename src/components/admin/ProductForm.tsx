import React, { useMemo, useState } from 'react';
import { Eye, Plus, Trash2, Upload, X } from 'lucide-react';
import type { Category, CurrencyCode, Product, ProductAvailability } from '../../types/marketplace';
import {
  calculateDiscountPercentage,
  formatCurrency,
  generateSafeId,
  generateSlug,
  validateProductInput,
} from '../../utils/catalogLogic';
import { uploadProductImageToStorage } from '../../lib/firebase';
import { ProductImage } from '../ProductImage';

interface ProductFormProps {
  initialProduct?: Product | null;
  categories: Category[];
  currency: CurrencyCode;
  onSubmit: (payload: Omit<Product, 'createdAt' | 'updatedAt'>, isEdit: boolean) => Promise<void>;
  onCancel: () => void;
}

export function ProductForm({
  initialProduct,
  categories,
  currency,
  onSubmit,
  onCancel,
}: ProductFormProps) {
  const isEdit = Boolean(initialProduct);

  const [name, setName] = useState(initialProduct?.name || '');
  const [slug, setSlug] = useState(initialProduct?.slug || '');
  const [slugTouched, setSlugTouched] = useState(Boolean(initialProduct));
  const [description, setDescription] = useState(initialProduct?.description || '');
  const [categoryId, setCategoryId] = useState(
    initialProduct?.categoryId || categories[0]?.id || 'electronics'
  );
  const [brand, setBrand] = useState(initialProduct?.brand || '');
  const [regularPrice, setRegularPrice] = useState(
    initialProduct ? String(initialProduct.regularPrice) : ''
  );
  const [salePrice, setSalePrice] = useState(
    initialProduct?.salePrice !== null && initialProduct?.salePrice !== undefined
      ? String(initialProduct.salePrice)
      : ''
  );
  const [sellerUrl, setSellerUrl] = useState(initialProduct?.sellerUrl || '');
  const [availability, setAvailability] = useState<ProductAvailability>(
    initialProduct?.availability || 'in_stock'
  );
  const [featured, setFeatured] = useState(initialProduct?.featured ?? false);
  const [isTrending, setIsTrending] = useState(initialProduct?.isTrending ?? false);
  const [isNewArrival, setIsNewArrival] = useState(initialProduct?.isNewArrival ?? true);
  const [images, setImages] = useState<string[]>(initialProduct?.images || []);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [tagsText, setTagsText] = useState(initialProduct?.tags.join(', ') || '');
  const [specs, setSpecs] = useState<Array<{ key: string; value: string }>>(() => {
    const entries = Object.entries(initialProduct?.specifications || {});
    return entries.length > 0 ? entries.map(([key, value]) => ({ key, value })) : [{ key: '', value: '' }];
  });

  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);

  const parsedRegular = Number(regularPrice);
  const parsedSale = salePrice.trim() === '' ? null : Number(salePrice);
  const discountPct = useMemo(
    () => calculateDiscountPercentage(parsedRegular, parsedSale),
    [parsedRegular, parsedSale]
  );

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slugTouched) {
      setSlug(generateSlug(val));
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingImage(true);
    setUploadError('');
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const url = await uploadProductImageToStorage(file);
        uploadedUrls.push(url);
      }
      setImages((prev) => [...prev, ...uploadedUrls].slice(0, 10));
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Failed to upload image to Firebase Storage.'
      );
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (images.length >= 10) {
      setUploadError('Maximum 10 images per product.');
      return;
    }
    setImages((prev) => [...prev, trimmed]);
    setImageUrlInput('');
    setUploadError('');
  };

  const buildPayload = (): Omit<Product, 'createdAt' | 'updatedAt'> => {
    const specsRecord: Record<string, string> = {};
    for (const row of specs) {
      const k = row.key.trim();
      const v = row.value.trim();
      if (k && v) {
        specsRecord[k.slice(0, 60)] = v.slice(0, 200);
      }
    }
    const tagsList = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 15);

    return {
      id: initialProduct?.id || generateSafeId(name || 'product'),
      name: name.trim(),
      slug: generateSlug(slug || name),
      description: description.trim(),
      categoryId,
      brand: brand.trim(),
      regularPrice: Number(regularPrice),
      salePrice: salePrice.trim() === '' ? null : Number(salePrice),
      images,
      sellerUrl: sellerUrl.trim(),
      specifications: specsRecord,
      tags: tagsList,
      availability,
      featured,
      isTrending,
      isNewArrival,
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = buildPayload();
    const validation = validateProductInput(payload);
    if (!validation.valid) {
      setFormErrors(validation.errors);
      return;
    }
    setFormErrors([]);
    setSubmitting(true);
    try {
      await onSubmit(payload, isEdit);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {formErrors.length > 0 && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300 space-y-1"
        >
          <p className="font-semibold">Please correct the following fields:</p>
          <ul className="list-disc pl-5 space-y-0.5">
            {formErrors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Core Details */}
        <div className="lg:col-span-7 space-y-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Product Information
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="prod-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Product Name *
              </label>
              <input
                id="prod-name"
                type="text"
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g., Auralis Noir ANC Studio Headphones"
                className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="prod-slug" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                URL Slug *
              </label>
              <input
                id="prod-slug"
                type="text"
                required
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(generateSlug(e.target.value));
                }}
                className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="prod-brand" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Brand Name *
              </label>
              <input
                id="prod-brand"
                type="text"
                required
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="e.g., Auralis"
                className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="prod-category" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Category *
              </label>
              <select
                id="prod-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="prod-availability" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Availability Status
              </label>
              <select
                id="prod-availability"
                value={availability}
                onChange={(e) => setAvailability(e.target.value as ProductAvailability)}
                className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="in_stock">In Stock</option>
                <option value="limited">Limited Availability</option>
                <option value="preorder">Pre-Order</option>
                <option value="out_of_stock">Currently Unavailable</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="prod-desc" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Full Description *
            </label>
            <textarea
              id="prod-desc"
              rows={5}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write an accurate, detailed overview of materials, features, and included items..."
              className="w-full p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="prod-seller-url" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Original Seller URL (Buy Now Destination) *
            </label>
            <input
              id="prod-seller-url"
              type="url"
              required
              value={sellerUrl}
              onChange={(e) => setSellerUrl(e.target.value)}
              placeholder="https://official-seller.com/product-page"
              className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="prod-tags" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Search Tags (comma-separated)
            </label>
            <input
              id="prod-tags"
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="wireless, studio, bluetooth, noise-canceling"
              className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          {/* Specifications Builder */}
          <div className="space-y-2.5 pt-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Technical Specifications
              </span>
              <button
                type="button"
                onClick={() => setSpecs((p) => [...p, { key: '', value: '' }])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Row
              </button>
            </div>
            <div className="space-y-2">
              {specs.map((row, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={row.key}
                    onChange={(e) =>
                      setSpecs((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, key: e.target.value } : item))
                      )
                    }
                    placeholder="Attribute (e.g. Battery)"
                    aria-label={`Specification name ${idx + 1}`}
                    className="flex-1 h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <input
                    type="text"
                    value={row.value}
                    onChange={(e) =>
                      setSpecs((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, value: e.target.value } : item))
                      )
                    }
                    placeholder="Value (e.g. 38 Hours)"
                    aria-label={`Specification value ${idx + 1}`}
                    className="flex-1 h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => setSpecs((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Remove specification row"
                    className="p-2 text-slate-400 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Pricing, Images, Flags */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Pricing &amp; Visibility
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="prod-regular-price" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Regular Price ({currency}) *
                </label>
                <input
                  id="prod-regular-price"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={regularPrice}
                  onChange={(e) => setRegularPrice(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label htmlFor="prod-sale-price" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Discounted Price (Optional)
                </label>
                <input
                  id="prod-sale-price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  placeholder="Leave blank if none"
                  className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 px-4 py-2.5 flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-300">Calculated Discount</span>
              <span className="font-bold text-orange-600 dark:text-orange-400 tabular-nums">
                {discountPct > 0 ? `${discountPct}% OFF` : 'No discount'}
              </span>
            </div>

            <div className="space-y-2.5 pt-2">
              <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="w-4 h-4 rounded accent-orange-500"
                />
                <span>Featured on Homepage</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isTrending}
                  onChange={(e) => setIsTrending(e.target.checked)}
                  className="w-4 h-4 rounded accent-orange-500"
                />
                <span>Show in Trending Now</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isNewArrival}
                  onChange={(e) => setIsNewArrival(e.target.checked)}
                  className="w-4 h-4 rounded accent-orange-500"
                />
                <span>Mark as New Arrival</span>
              </label>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Product Images *
            </h3>

            <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-5 text-center cursor-pointer hover:border-orange-500 transition-colors">
              <Upload className="w-5 h-5 text-orange-500" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {uploadingImage ? 'Uploading to Firebase Storage...' : 'Upload images to Firebase Storage'}
              </span>
              <span className="text-[11px] text-slate-400">PNG, JPG, WebP up to 5 MB each</span>
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={uploadingImage}
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>

            <div className="flex gap-2">
              <input
                type="text"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Or paste image URL (https://...)"
                aria-label="Add image URL"
                className="flex-1 h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="px-3 h-9 rounded-lg bg-slate-800 dark:bg-slate-700 text-white text-xs font-semibold cursor-pointer"
              >
                Add
              </button>
            </div>

            {uploadError && (
              <p className="text-xs text-red-600 dark:text-red-400">{uploadError}</p>
            )}

            {images.length > 0 && (
              <div className="grid grid-cols-3 gap-2.5">
                {images.map((img, idx) => (
                  <div
                    key={`${img}-${idx}`}
                    className="relative aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800"
                  >
                    <ProductImage src={img} alt={`Preview ${idx + 1}`} />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Remove image ${idx + 1}`}
                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-red-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="flex-1 h-11 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              Preview
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="px-4 h-11 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || uploadingImage}
              className="flex-1 h-11 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? 'Saving...' : isEdit ? 'Update Product' : 'Publish Product'}
            </button>
          </div>
        </div>
      </div>

      {/* Live Preview Modal */}
      {previewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Product preview"
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="max-w-lg w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                Storefront Preview
              </span>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                aria-label="Close preview"
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-[4/3] bg-slate-100 dark:bg-slate-800">
              <ProductImage src={images[0] || ''} alt={name || 'Product preview'} />
            </div>
            <div className="p-6 space-y-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                <span>{brand || 'Brand'}</span>
                <span aria-hidden="true"> · </span>
                <span>{categories.find((c) => c.id === categoryId)?.name || 'Category'}</span>
                {discountPct > 0 && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span className="text-orange-500 font-semibold">-{discountPct}%</span>
                  </>
                )}
              </div>
              <h4 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {name || 'Untitled Product'}
              </h4>
              <div className="flex items-baseline gap-2.5 tabular-nums">
                <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {formatCurrency(
                    parsedSale !== null && Number.isFinite(parsedSale)
                      ? parsedSale
                      : Number.isFinite(parsedRegular)
                      ? parsedRegular
                      : 0,
                    currency
                  )}
                </span>
                {discountPct > 0 && Number.isFinite(parsedRegular) && (
                  <span className="text-sm text-slate-400 line-through">
                    {formatCurrency(parsedRegular, currency)}
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-3">
                {description || 'Product description preview will appear here.'}
              </p>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
