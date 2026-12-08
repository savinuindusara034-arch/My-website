import { useMarketplace } from '../context/MarketplaceContext';

export function Footer() {
  const { categories, siteSettings, navigate } = useMarketplace();

  return (
    <footer className="bg-[#0B162C] text-slate-300 border-t border-slate-800 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-orange-500 text-white flex items-center justify-center font-display font-extrabold text-sm">
              NX
            </span>
            <span className="font-display text-lg font-extrabold text-white tracking-tight">
              {siteSettings.siteName}
            </span>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">{siteSettings.tagline}</p>
          <p className="text-xs text-slate-400">
            Support:{' '}
            <a
              href={`mailto:${siteSettings.supportEmail}`}
              className="text-slate-200 hover:text-orange-400 underline underline-offset-2"
            >
              {siteSettings.supportEmail}
            </a>
          </p>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-white mb-3">Browse Catalog</h2>
          <ul className="space-y-2 text-sm text-slate-400">
            <li>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                All Products
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate('/shop?deals=true')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Best Deals
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate('/wishlist')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Saved Wishlist
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Store Management
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-white mb-3">Popular Categories</h2>
          <ul className="space-y-2 text-sm text-slate-400">
            {categories.slice(0, 6).map((cat) => (
              <li key={cat.id}>
                <button
                  type="button"
                  onClick={() => navigate(`/category/${cat.slug}`)}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {cat.name}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-white">Direct Seller Guarantee</h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            NEXORA MARKET curates products from verified brands and directs you straight to the original seller&rsquo;s official checkout.
          </p>
          <div className="flex items-center gap-4 text-xs text-slate-400 pt-1">
            <a href="/sitemap.xml" className="hover:text-white transition-colors">
              Sitemap
            </a>
            <a href="/robots.txt" className="hover:text-white transition-colors">
              Robots.txt
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <p>&copy; {new Date().getFullYear()} {siteSettings.siteName}. All rights reserved.</p>
          <p>Curated marketplace with direct original-seller purchasing.</p>
        </div>
      </div>
    </footer>
  );
}
