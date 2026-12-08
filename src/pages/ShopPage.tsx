import { useEffect, useMemo, useState } from 'react';
import { Filter, SearchX, SlidersHorizontal, X } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { ProductCard } from '../components/ProductCard';
import type { ProductFilterState, SortOption } from '../types/marketplace';
import { filterAndSortProducts, paginateItems } from '../utils/catalogLogic';

interface ShopPageProps {
  categorySlug?: string;
}

const PAGE_SIZE = 8;

export function ShopPage({ categorySlug }: ShopPageProps) {
  const { products, categories, currentPath, navigate } = useMarketplace();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);

  const searchParams = useMemo(() => {
    const queryIdx = currentPath.indexOf('?');
    return new URLSearchParams(queryIdx >= 0 ? currentPath.slice(queryIdx) : '');
  }, [currentPath]);

  const matchedCategory = useMemo(
    () => (categorySlug ? categories.find((c) => c.slug === categorySlug) : undefined),
    [categories, categorySlug]
  );

  const [filters, setFilters] = useState<ProductFilterState>(() => ({
    query: searchParams.get('q') || '',
    categoryId: matchedCategory?.id || 'all',
    brand: 'all',
    minPrice: '',
    maxPrice: '',
    discountedOnly: searchParams.get('deals') === 'true',
    availability: 'all',
    sort: 'newest',
  }));

  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      query: searchParams.get('q') ?? prev.query,
      categoryId: matchedCategory ? matchedCategory.id : categorySlug ? '__missing__' : 'all',
      discountedOnly: searchParams.get('deals') === 'true' ? true : prev.discountedOnly,
    }));
    setPage(1);
  }, [searchParams, matchedCategory, categorySlug]);

  const brands = useMemo(() => {
    const set = new Set(products.map((p) => p.brand));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const filteredProducts = useMemo(
    () => filterAndSortProducts(products, filters, categories),
    [products, filters, categories]
  );

  const paginated = useMemo(
    () => paginateItems(filteredProducts, page, PAGE_SIZE),
    [filteredProducts, page]
  );

  const resetFilters = () => {
    setFilters({
      query: '',
      categoryId: 'all',
      brand: 'all',
      minPrice: '',
      maxPrice: '',
      discountedOnly: false,
      availability: 'all',
      sort: 'newest',
    });
    setPage(1);
    if (categorySlug || currentPath.includes('?')) {
      navigate('/shop');
    }
  };

  const pageHeading = matchedCategory
    ? matchedCategory.name
    : filters.discountedOnly
    ? 'Best Deals & Markdowns'
    : filters.query
    ? `Results for "${filters.query}"`
    : 'Complete Catalog';

  const filterForm = (
    <div className="space-y-6">
      <div>
        <label
          htmlFor="filter-keyword"
          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2"
        >
          Keyword Search
        </label>
        <input
          id="filter-keyword"
          type="search"
          value={filters.query}
          onChange={(e) => {
            setFilters((p) => ({ ...p, query: e.target.value }));
            setPage(1);
          }}
          placeholder="Name, brand, tag..."
          className="w-full h-10 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
        />
      </div>

      <div>
        <label
          htmlFor="filter-category"
          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2"
        >
          Category
        </label>
        <select
          id="filter-category"
          value={filters.categoryId}
          onChange={(e) => {
            setFilters((p) => ({ ...p, categoryId: e.target.value }));
            setPage(1);
          }}
          className="w-full h-10 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="filter-brand"
          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2"
        >
          Brand
        </label>
        <select
          id="filter-brand"
          value={filters.brand}
          onChange={(e) => {
            setFilters((p) => ({ ...p, brand: e.target.value }));
            setPage(1);
          }}
          className="w-full h-10 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
        >
          <option value="all">All Brands</option>
          {brands.map((brand) => (
            <option key={brand} value={brand}>
              {brand}
            </option>
          ))}
        </select>
      </div>

      <div>
        <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
          Price Range
        </span>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            value={filters.minPrice}
            onChange={(e) => {
              setFilters((p) => ({ ...p, minPrice: e.target.value }));
              setPage(1);
            }}
            placeholder="Min $"
            aria-label="Minimum price"
            className="w-full h-10 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
          />
          <input
            type="number"
            min="0"
            value={filters.maxPrice}
            onChange={(e) => {
              setFilters((p) => ({ ...p, maxPrice: e.target.value }));
              setPage(1);
            }}
            placeholder="Max $"
            aria-label="Maximum price"
            className="w-full h-10 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="filter-availability"
          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2"
        >
          Availability
        </label>
        <select
          id="filter-availability"
          value={filters.availability}
          onChange={(e) => {
            setFilters((p) => ({
              ...p,
              availability: e.target.value as ProductFilterState['availability'],
            }));
            setPage(1);
          }}
          className="w-full h-10 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
        >
          <option value="all">Any Status</option>
          <option value="in_stock">In Stock</option>
          <option value="limited">Limited Availability</option>
          <option value="preorder">Pre-Order</option>
          <option value="out_of_stock">Currently Unavailable</option>
        </select>
      </div>

      <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
        <input
          type="checkbox"
          checked={filters.discountedOnly}
          onChange={(e) => {
            setFilters((p) => ({ ...p, discountedOnly: e.target.checked }));
            setPage(1);
          }}
          className="w-4 h-4 rounded accent-orange-500"
        />
        <span>Discounted products only</span>
      </label>

      <button
        type="button"
        onClick={resetFilters}
        className="w-full py-2.5 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            {pageHeading}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            Showing {filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </button>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
              Sort by
            </label>
            <select
              id="sort-select"
              value={filters.sort}
              onChange={(e) => {
                setFilters((p) => ({ ...p, sort: e.target.value as SortOption }));
                setPage(1);
              }}
              className="h-10 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="newest">Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="discount_desc">Highest Discount</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8">
        <aside aria-label="Catalog filters" className="hidden lg:block lg:col-span-3">
          <div className="sticky top-24 p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 pb-4 mb-5 border-b border-slate-100 dark:border-slate-800">
              <Filter className="w-4 h-4 text-orange-500" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Refine Results</h2>
            </div>
            {filterForm}
          </div>
        </aside>

        <div className="lg:col-span-9 space-y-8">
          {paginated.items.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {paginated.items.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    categoryName={categoryMap.get(product.categoryId)}
                  />
                ))}
              </div>

              {paginated.totalPages > 1 && (
                <nav
                  aria-label="Catalog pagination"
                  className="flex items-center justify-center gap-2 pt-4"
                >
                  <button
                    type="button"
                    disabled={paginated.currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>
                  {Array.from({ length: paginated.totalPages }).map((_, idx) => {
                    const pNum = idx + 1;
                    return (
                      <button
                        key={pNum}
                        type="button"
                        onClick={() => setPage(pNum)}
                        className={`w-9 h-9 rounded-lg text-xs font-semibold tabular-nums cursor-pointer ${
                          pNum === paginated.currentPage
                            ? 'bg-orange-500 text-white'
                            : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {pNum}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    disabled={paginated.currentPage >= paginated.totalPages}
                    onClick={() => setPage((p) => Math.min(paginated.totalPages, p + 1))}
                    className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </nav>
              )}
            </>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center space-y-4">
              <div className="mx-auto w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center justify-center">
                <SearchX className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                No matching products found
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Try clearing some filters or adjusting your keyword search to see available marketplace items.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 transition-colors cursor-pointer"
              >
                Clear All Filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative ml-auto w-full max-w-xs bg-white dark:bg-slate-950 h-full p-6 overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-200 dark:border-slate-800">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Filters
              </h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterForm}
          </div>
        </div>
      )}
    </main>
  );
}
