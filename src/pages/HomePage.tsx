import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Mail,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { ProductCard } from '../components/ProductCard';
import { ProductImage } from '../components/ProductImage';
import { subscribeToNewsletter } from '../lib/firebase';
import { calculateDiscountPercentage } from '../utils/catalogLogic';

function ProductSkeletonGrid() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden animate-pulse"
        >
          <div className="aspect-[4/3] bg-slate-200 dark:bg-slate-800" />
          <div className="p-4 space-y-3">
            <div className="h-3 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-4 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-4 w-1/2 bg-slate-200 dark:bg-slate-800 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function HomePage() {
  const {
    products,
    categories,
    siteSettings,
    loadingCatalog,
    navigate,
    recentlyViewedIds,
    showToast,
  } = useMarketplace();

  const [slideIndex, setSlideIndex] = useState(0);
  const [collectionTab, setCollectionTab] = useState<'trending' | 'new' | 'recent'>('trending');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNewsletter, setSubmittingNewsletter] = useState(false);

  const slides = siteSettings.heroSlides;
  const activeSlide = slides[slideIndex % Math.max(1, slides.length)] || slides[0];

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const categoryCountMap = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      counts.set(p.categoryId, (counts.get(p.categoryId) || 0) + 1);
    }
    return counts;
  }, [products]);

  const popularCategories = useMemo(() => {
    return [...categories]
      .sort((a, b) => (categoryCountMap.get(b.id) || 0) - (categoryCountMap.get(a.id) || 0))
      .slice(0, 7);
  }, [categories, categoryCountMap]);

  const featuredProducts = useMemo(
    () => products.filter((p) => p.featured).slice(0, 4),
    [products]
  );

  const bestDeals = useMemo(
    () =>
      products
        .filter((p) => calculateDiscountPercentage(p.regularPrice, p.salePrice) > 0)
        .sort(
          (a, b) =>
            calculateDiscountPercentage(b.regularPrice, b.salePrice) -
            calculateDiscountPercentage(a.regularPrice, a.salePrice)
        )
        .slice(0, 4),
    [products]
  );

  const tabbedProducts = useMemo(() => {
    if (collectionTab === 'trending') {
      return products.filter((p) => p.isTrending).slice(0, 4);
    }
    if (collectionTab === 'new') {
      return products.filter((p) => p.isNewArrival).slice(0, 4);
    }
    return [...products]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 4);
  }, [products, collectionTab]);

  const recentlyViewedProducts = useMemo(() => {
    const map = new Map(products.map((p) => [p.id, p]));
    return recentlyViewedIds
      .map((id) => map.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .slice(0, 4);
  }, [products, recentlyViewedIds]);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newsletterEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    setSubmittingNewsletter(true);
    try {
      await subscribeToNewsletter(cleaned);
      setNewsletterEmail('');
      showToast('Subscribed to NEXORA MARKET product updates.');
    } catch {
      showToast('Could not complete subscription right now.', 'error');
    } finally {
      setSubmittingNewsletter(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-16">
      {/* 1. Promotional Hero Slider */}
      {activeSlide && (
        <section
          aria-label="Featured promotions"
          className="relative rounded-2xl overflow-hidden bg-[#0B162C] text-white border border-slate-800 shadow-sm"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[420px]">
            <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center gap-5 z-10">
              <p className="text-xs font-semibold tracking-wider text-orange-400">
                {activeSlide.eyebrow}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-[1.1] tracking-tight text-balance">
                {activeSlide.title}
              </h1>
              <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
                {activeSlide.subtitle}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate(activeSlide.ctaTarget)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {activeSlide.ctaLabel}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/shop?deals=true')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-700 text-slate-200 text-sm font-semibold hover:bg-slate-800/70 transition-colors cursor-pointer whitespace-nowrap"
                >
                  View Markdowns
                </button>
              </div>

              {slides.length > 1 && (
                <div className="flex items-center gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() =>
                      setSlideIndex((prev) => (prev - 1 + slides.length) % slides.length)
                    }
                    aria-label="Previous slide"
                    className="w-8 h-8 rounded-full bg-slate-900/70 border border-slate-700 text-white flex items-center justify-center hover:bg-slate-800 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="flex items-center gap-1.5">
                    {slides.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSlideIndex(idx)}
                        aria-label={`Go to slide ${idx + 1}`}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          idx === slideIndex % slides.length
                            ? 'w-6 bg-orange-500'
                            : 'w-2 bg-slate-500 hover:bg-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSlideIndex((prev) => (prev + 1) % slides.length)}
                    aria-label="Next slide"
                    className="w-8 h-8 rounded-full bg-slate-900/70 border border-slate-700 text-white flex items-center justify-center hover:bg-slate-800 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-full bg-slate-900">
              <ProductImage
                src={activeSlide.imageUrl}
                alt={activeSlide.title}
                priority
                className="lg:h-full object-cover"
              />
              <div className="hidden lg:block absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#0B162C] to-transparent pointer-events-none" />
            </div>
          </div>
        </section>
      )}

      {/* 2. Popular Categories */}
      <section aria-labelledby="heading-categories" className="space-y-5">
        <div className="flex items-baseline justify-between gap-4">
          <h2
            id="heading-categories"
            className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight"
          >
            Popular Categories
          </h2>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="text-sm font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer whitespace-nowrap"
          >
            Browse full catalog
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {popularCategories.map((cat) => {
            const count = categoryCountMap.get(cat.id) || 0;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate(`/category/${cat.slug}`)}
                className="group p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left hover:border-orange-500 dark:hover:border-orange-400 transition-colors cursor-pointer"
              >
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-orange-600 dark:group-hover:text-orange-400 truncate">
                  {cat.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  {count} {count === 1 ? 'item' : 'items'}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Featured Products */}
      <section aria-labelledby="heading-featured" className="space-y-6">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <h2
              id="heading-featured"
              className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight"
            >
              Featured Products
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Curated flagship selections linking directly to original seller stores.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="text-sm font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer whitespace-nowrap"
          >
            See all ({products.length})
          </button>
        </div>

        {loadingCatalog ? (
          <ProductSkeletonGrid />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                categoryName={categoryMap.get(product.categoryId)}
              />
            ))}
          </div>
        )}
      </section>

      {/* 4. Best Deals & Discounted Products */}
      {bestDeals.length > 0 && (
        <section aria-labelledby="heading-deals" className="space-y-6">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h2
                id="heading-deals"
                className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight"
              >
                Best Deals &amp; Markdowns
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Verified seller price reductions calculated automatically against regular retail.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/shop?deals=true')}
              className="text-sm font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer whitespace-nowrap"
            >
              View all deals
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {bestDeals.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                categoryName={categoryMap.get(product.categoryId)}
              />
            ))}
          </div>
        </section>
      )}

      {/* 5. Curated Tabs: Trending / New Arrivals / Recently Added */}
      <section aria-labelledby="heading-curated" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2
            id="heading-curated"
            className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight"
          >
            Discover More
          </h2>

          <div
            role="tablist"
            aria-label="Product collections"
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start"
          >
            {[
              { id: 'trending', label: 'Trending Now' },
              { id: 'new', label: 'New Arrivals' },
              { id: 'recent', label: 'Recently Added' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={collectionTab === tab.id}
                onClick={() => setCollectionTab(tab.id as typeof collectionTab)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  collectionTab === tab.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {tabbedProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              categoryName={categoryMap.get(product.categoryId)}
            />
          ))}
        </div>
      </section>

      {/* 6. Recently Viewed (persisted in localStorage) */}
      {recentlyViewedProducts.length > 0 && (
        <section aria-labelledby="heading-recent" className="space-y-6">
          <h2
            id="heading-recent"
            className="font-display text-xl font-bold text-slate-900 dark:text-white tracking-tight"
          >
            Recently Viewed
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentlyViewedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                categoryName={categoryMap.get(product.categoryId)}
              />
            ))}
          </div>
        </section>
      )}

      {/* 7. Newsletter Subscription */}
      <section
        aria-labelledby="heading-newsletter"
        className="rounded-2xl bg-[#0B162C] text-white p-8 sm:p-10 border border-slate-800 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6"
      >
        <div className="space-y-2 max-w-xl">
          <h2 id="heading-newsletter" className="font-display text-2xl font-bold tracking-tight">
            Receive curated drops and price alerts
          </h2>
          <p className="text-sm text-slate-300">
            Occasional dispatches when new products or verified seller markdowns go live on NEXORA MARKET.
          </p>
        </div>

        <form onSubmit={handleNewsletterSubmit} className="w-full lg:w-auto flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 sm:w-72">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="you@example.com"
              aria-label="Email address for newsletter"
              className="w-full h-11 pl-10 pr-4 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-orange-500"
            />
          </div>
          <button
            type="submit"
            disabled={submittingNewsletter}
            className="h-11 px-6 rounded-lg bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            {submittingNewsletter ? 'Subscribing...' : 'Subscribe'}
          </button>
        </form>
      </section>
    </main>
  );
}
