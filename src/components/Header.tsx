import React, { useMemo, useRef, useState } from 'react';
import {
  Heart,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { getSearchSuggestions } from '../utils/catalogLogic';

export function Header() {
  const {
    products,
    categories,
    siteSettings,
    currentPath,
    navigate,
    wishlistIds,
    theme,
    toggleTheme,
    isAdmin,
  } = useMarketplace();

  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const suggestions = useMemo(
    () => getSearchSuggestions(query, products, categories, 6),
    [query, products, categories]
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setSearchFocused(false);
    setMobileSearchOpen(false);
    if (trimmed) {
      navigate(`/shop?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/shop');
    }
  };

  const handleSuggestionSelect = (target: string) => {
    setSearchFocused(false);
    setMobileSearchOpen(false);
    setQuery('');
    navigate(target);
  };

  const isPathActive = (prefix: string) =>
    prefix === '/' ? currentPath === '/' : currentPath.startsWith(prefix);

  return (
    <>
      {!announcementDismissed && siteSettings.announcementText && (
        <div className="hidden md:flex items-center justify-center relative bg-[#0B162C] text-slate-200 text-xs py-2 px-10 border-b border-slate-800">
          <p className="truncate">{siteSettings.announcementText}</p>
          <button
            type="button"
            onClick={() => setAnnouncementDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-4 p-1 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-orange-500 rounded"
          >
            <span className="w-8 h-8 rounded-lg bg-[#0B162C] dark:bg-orange-500 text-white flex items-center justify-center font-display font-extrabold text-sm tracking-tight">
              NX
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight text-[#0B162C] dark:text-white">
              {siteSettings.siteName}
            </span>
          </a>

          {/* Zone 2: Live Search + Nav Links */}
          <div className="hidden md:flex flex-1 items-center gap-6 max-w-3xl">
            <div ref={searchRef} className="relative flex-1">
              <form onSubmit={handleSearchSubmit} className="relative flex items-center">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                  placeholder="Search products, brands, or tags..."
                  aria-label="Search marketplace products"
                  className="w-full h-10 pl-10 pr-20 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 dark:focus:border-orange-400"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 h-7 px-3 rounded-md bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Search
                </button>
              </form>

              {searchFocused && query.trim().length > 0 && (
                <div
                  role="listbox"
                  aria-label="Search suggestions"
                  className="absolute top-full left-0 right-0 mt-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden z-50"
                >
                  {suggestions.length > 0 ? (
                    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                      {suggestions.map((item) => (
                        <li key={`${item.type}-${item.target}`}>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => handleSuggestionSelect(item.target)}
                            className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
                          >
                            <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                              {item.label}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 ml-3 shrink-0">
                              {item.sublabel}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                      Press Enter to search for &ldquo;{query}&rdquo;
                    </div>
                  )}
                </div>
              )}
            </div>

            <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-5 text-sm font-medium">
              <a
                href="/shop"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/shop');
                }}
                className={`whitespace-nowrap shrink-0 transition-colors ${
                  isPathActive('/shop') && !currentPath.includes('deals=true')
                    ? 'text-orange-600 dark:text-orange-400 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Catalog
              </a>
              <a
                href="/shop?deals=true"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/shop?deals=true');
                }}
                className={`whitespace-nowrap shrink-0 transition-colors ${
                  currentPath.includes('deals=true')
                    ? 'text-orange-600 dark:text-orange-400 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Best Deals
              </a>
              <a
                href="/wishlist"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/wishlist');
                }}
                className={`whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors ${
                  isPathActive('/wishlist')
                    ? 'text-orange-600 dark:text-orange-400 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Wishlist
                <span className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
                  ({wishlistIds.length})
                </span>
              </a>
            </nav>
          </div>

          {/* Zone 3: Primary Actions & Utilities */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label="Toggle search bar"
              className="md:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Search className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/wishlist')}
              aria-label={`Open wishlist (${wishlistIds.length} ${wishlistIds.length === 1 ? 'item' : 'items'})`}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 relative cursor-pointer"
            >
              <Heart className="w-5 h-5" />
              {wishlistIds.length > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-orange-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {wishlistIds.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B162C] dark:bg-slate-800 text-white text-xs font-semibold hover:bg-[#172A4F] dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-orange-400" />
              {isAdmin ? 'Admin Console' : 'Owner Portal'}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Expandable Search */}
        {mobileSearchOpen && (
          <div className="md:hidden px-4 pb-3 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-[#0B1120]">
            <form onSubmit={handleSearchSubmit} className="pt-3 flex gap-2">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search products or brands..."
                aria-label="Search products mobile"
                className="flex-1 h-10 px-3.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                className="px-4 h-10 rounded-lg bg-orange-500 text-white text-sm font-semibold cursor-pointer"
              >
                Go
              </button>
            </form>
          </div>
        )}

        {/* Mobile Slide-Down Navigation */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] px-4 py-4 space-y-2"
          >
            <div className="grid grid-cols-2 gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/shop');
                }}
                className="py-2.5 px-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-sm font-semibold text-left text-slate-900 dark:text-slate-100 cursor-pointer"
              >
                All Products
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/shop?deals=true');
                }}
                className="py-2.5 px-3 rounded-lg bg-orange-500/10 text-sm font-semibold text-left text-orange-600 dark:text-orange-400 cursor-pointer"
              >
                Best Deals
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/wishlist');
                }}
                className="py-2.5 px-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-sm font-semibold text-left text-slate-900 dark:text-slate-100 cursor-pointer"
              >
                Wishlist ({wishlistIds.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/admin');
                }}
                className="py-2.5 px-3 rounded-lg bg-[#0B162C] text-white text-sm font-semibold text-left cursor-pointer"
              >
                {isAdmin ? 'Admin Console' : 'Owner Portal'}
              </button>
            </div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 pt-1">
              Categories
            </p>
            <div className="grid grid-cols-2 gap-1.5 max-h-56 overflow-y-auto">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate(`/category/${cat.slug}`);
                  }}
                  className="py-2 px-2.5 rounded-md text-xs text-left text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 truncate cursor-pointer"
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </nav>
        )}
      </header>

      {/* Non-sticky Category Strip so Mobile Sticky stays well under 15% */}
      <div className="bg-slate-100/80 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <nav
            aria-label="Product categories"
            className="flex items-center gap-5 overflow-x-auto py-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 no-scrollbar"
          >
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="whitespace-nowrap shrink-0 hover:text-orange-600 dark:hover:text-orange-400 transition-colors cursor-pointer font-semibold text-slate-900 dark:text-white"
            >
              All Categories
            </button>
            {categories.slice(0, 12).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate(`/category/${cat.slug}`)}
                className={`whitespace-nowrap shrink-0 hover:text-orange-600 dark:hover:text-orange-400 transition-colors cursor-pointer ${
                  currentPath === `/category/${cat.slug}`
                    ? 'text-orange-600 dark:text-orange-400 font-semibold'
                    : ''
                }`}
              >
                {cat.name}
              </button>
            ))}
          </nav>
        </div>
      </div>
    </>
  );
}
