import { useMemo } from 'react';
import { Heart } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { ProductCard } from '../components/ProductCard';

export function WishlistPage() {
  const { products, categories, wishlistIds, navigate } = useMarketplace();

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const savedProducts = useMemo(() => {
    const map = new Map(products.map((p) => [p.id, p]));
    return wishlistIds
      .map((id) => map.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
  }, [products, wishlistIds]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-8">
      <div className="flex items-baseline justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Saved Wishlist
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {savedProducts.length} saved {savedProducts.length === 1 ? 'item' : 'items'} stored in your browser
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="text-sm font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer"
        >
          Continue browsing
        </button>
      </div>

      {savedProducts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {savedProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              categoryName={categoryMap.get(product.categoryId)}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-orange-500/10 text-orange-500 flex items-center justify-center">
            <Heart className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Your wishlist is empty
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Click the heart icon on any product to save it here for quick comparison before buying from the seller.
          </p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="px-5 py-2.5 rounded-lg bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 transition-colors cursor-pointer"
          >
            Explore Marketplace
          </button>
        </div>
      )}
    </main>
  );
}
