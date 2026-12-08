import { Compass } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';

export function NotFoundPage() {
  const { navigate } = useMarketplace();

  return (
    <main className="max-w-2xl mx-auto px-4 sm:px-6 py-24 text-center space-y-5">
      <div className="mx-auto w-14 h-14 rounded-2xl bg-[#0B162C] dark:bg-slate-800 text-orange-400 flex items-center justify-center">
        <Compass className="w-7 h-7" />
      </div>
      <p className="text-xs font-bold tracking-wider text-orange-600 dark:text-orange-400 tabular-nums">
        404 — Page Not Found
      </p>
      <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
        We couldn&rsquo;t find that page
      </h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
        The product or destination you requested may have moved. Return to the storefront or search our catalog.
      </p>
      <div className="flex items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-5 py-2.5 rounded-lg bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 transition-colors cursor-pointer"
        >
          Back to Home
        </button>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          Browse Catalog
        </button>
      </div>
    </main>
  );
}
