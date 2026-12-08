import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Heart,
  Share2,
  ShieldCheck,
  X,
  ZoomIn,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { ProductImage } from '../components/ProductImage';
import { ProductCard } from '../components/ProductCard';
import {
  calculateDiscountPercentage,
  formatAvailabilityLabel,
  formatCurrency,
  getEffectivePrice,
  getRelatedProducts,
  isValidHttpUrl,
} from '../utils/catalogLogic';

interface ProductDetailsPageProps {
  slug: string;
}

export function ProductDetailsPage({ slug }: ProductDetailsPageProps) {
  const {
    products,
    categories,
    siteSettings,
    navigate,
    isInWishlist,
    toggleWishlist,
    recordProductView,
    showToast,
  } = useMarketplace();

  const product = useMemo(
    () => products.find((p) => p.slug === slug || p.id === slug),
    [products, slug]
  );

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [isHoverZoom, setIsHoverZoom] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setSelectedImageIdx(0);
    setLightboxOpen(false);
  }, [slug]);

  useEffect(() => {
    if (!product) return;
    recordProductView(product.id);
    document.title = `${product.name} — NEXORA MARKET`;
    return () => {
      document.title = 'NEXORA MARKET — Curated Global Online Marketplace';
    };
  }, [product, recordProductView]);

  const category = useMemo(
    () => categories.find((c) => c.id === product?.categoryId),
    [categories, product]
  );

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const related = useMemo(
    () => (product ? getRelatedProducts(product, products, 4) : []),
    [product, products]
  );

  if (!product) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          Product not found
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          This listing may have been removed or its URL has changed.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-5 py-2.5 rounded-lg bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 cursor-pointer"
        >
          Browse Catalog
        </button>
      </main>
    );
  }

  const saved = isInWishlist(product.id);
  const discount = calculateDiscountPercentage(product.regularPrice, product.salePrice);
  const effectivePrice = getEffectivePrice(product);
  const activeImage = product.images[selectedImageIdx] || product.images[0] || '';
  const validSellerUrl = isValidHttpUrl(product.sellerUrl);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin({ x, y });
  };

  const handleCopyLink = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      showToast('Product link copied to clipboard.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Copy failed. You can copy the URL from your browser bar.', 'error');
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${product.name} — NEXORA MARKET`,
          text: `${product.brand} · ${formatCurrency(effectivePrice, siteSettings.currency)}`,
          url,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopyLink();
  };

  const specEntries = Object.entries(product.specifications || {});

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-16">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <button type="button" onClick={() => navigate('/')} className="hover:text-orange-500 cursor-pointer">
          Home
        </button>
        <span aria-hidden="true">/</span>
        {category && (
          <>
            <button
              type="button"
              onClick={() => navigate(`/category/${category.slug}`)}
              className="hover:text-orange-500 cursor-pointer"
            >
              {category.name}
            </button>
            <span aria-hidden="true">/</span>
          </>
        )}
        <span className="text-slate-900 dark:text-slate-200 font-medium truncate">
          {product.name}
        </span>
      </nav>

      {/* Main Split: Gallery Left, Purchase Module Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div
            onMouseEnter={() => setIsHoverZoom(true)}
            onMouseLeave={() => setIsHoverZoom(false)}
            onMouseMove={handleMouseMove}
            onClick={() => setLightboxOpen(true)}
            className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 cursor-zoom-in"
          >
            <div
              className="w-full h-full transition-transform duration-150"
              style={
                isHoverZoom
                  ? {
                      transform: 'scale(1.65)',
                      transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                    }
                  : undefined
              }
            >
              <ProductImage src={activeImage} alt={product.name} priority />
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxOpen(true);
              }}
              aria-label="Zoom product image"
              className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 shadow-sm cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
              Zoom
            </button>
          </div>

          {product.images.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  aria-label={`View product image ${idx + 1}`}
                  className={`w-20 h-16 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition-colors ${
                    idx === selectedImageIdx
                      ? 'border-orange-500'
                      : 'border-slate-200 dark:border-slate-800 opacity-75 hover:opacity-100'
                  }`}
                >
                  <ProductImage src={img} alt={`${product.name} thumbnail ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sticky Purchase Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-slate-800 dark:text-slate-200">{product.brand}</span>
              {category && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{category.name}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{formatAvailabilityLabel(product.availability)}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance">
              {product.name}
            </h1>
          </div>

          <div className="flex items-baseline gap-3 pb-5 border-b border-slate-100 dark:border-slate-800 tabular-nums">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
              {formatCurrency(effectivePrice, siteSettings.currency)}
            </span>
            {discount > 0 && (
              <>
                <span className="text-base text-slate-400 dark:text-slate-500 line-through">
                  {formatCurrency(product.regularPrice, siteSettings.currency)}
                </span>
                <span className="text-sm font-bold text-orange-600 dark:text-orange-400">
                  Save {discount}%
                </span>
              </>
            )}
          </div>

          <div className="space-y-3">
            {validSellerUrl ? (
              <a
                href={product.sellerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-12 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                Buy Now on Official Seller Site
                <ExternalLink className="w-4 h-4" />
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="w-full h-12 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-500 font-semibold text-sm cursor-not-allowed"
              >
                Seller Link Unavailable
              </button>
            )}

            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className={`h-10 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  saved
                    ? 'border-orange-500 bg-orange-500/10 text-orange-600 dark:text-orange-400'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Heart className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                {saved ? 'Saved' : 'Wishlist'}
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className="h-10 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied' : 'Copy Link'}
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="h-10 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                Share
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
            <p>
              Purchases are completed directly on the original seller&rsquo;s verified store in a new browser tab. NEXORA MARKET never intercepts your payment details.
            </p>
          </div>
        </div>
      </div>

      {/* Description & Specifications */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-4 border-t border-slate-200 dark:border-slate-800">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Product Overview
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line max-w-[70ch]">
            {product.description}
          </p>

          {product.tags.length > 0 && (
            <div className="pt-2 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Tags:</span>
              {product.tags.map((tag, idx) => (
                <React.Fragment key={tag}>
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <button
                    type="button"
                    onClick={() => navigate(`/shop?q=${encodeURIComponent(tag)}`)}
                    className="hover:text-orange-500 cursor-pointer"
                  >
                    {tag}
                  </button>
                </React.Fragment>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Technical Specifications
          </h2>
          {specEntries.length > 0 ? (
            <dl className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
              {specEntries.map(([key, val]) => (
                <div key={key} className="px-4 py-3 grid grid-cols-2 gap-4 text-sm">
                  <dt className="font-medium text-slate-500 dark:text-slate-400">{key}</dt>
                  <dd className="font-medium text-slate-900 dark:text-slate-100 text-right tabular-nums">
                    {val}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No additional specifications listed for this product.
            </p>
          )}
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-6 pt-4 border-t border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Related Products
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                categoryName={categoryMap.get(item.categoryId)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Lightbox Modal for Full Image Inspection */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Zoomed product image"
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close zoomed image"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div
            className="max-w-4xl w-full aspect-[4/3] rounded-xl overflow-hidden bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <ProductImage src={activeImage} alt={product.name} className="object-contain" />
          </div>
        </div>
      )}
    </main>
  );
}
