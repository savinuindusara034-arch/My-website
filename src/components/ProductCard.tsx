import { ExternalLink, Heart } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import type { Product } from '../types/marketplace';
import {
  calculateDiscountPercentage,
  formatAvailabilityLabel,
  formatCurrency,
  getEffectivePrice,
  isValidHttpUrl,
} from '../utils/catalogLogic';
import { ProductImage } from './ProductImage';

interface ProductCardProps {
  product: Product;
  categoryName?: string;
}

export function ProductCard({ product, categoryName }: ProductCardProps) {
  const { navigate, isInWishlist, toggleWishlist, siteSettings } = useMarketplace();
  const saved = isInWishlist(product.id);
  const discount = calculateDiscountPercentage(product.regularPrice, product.salePrice);
  const effectivePrice = getEffectivePrice(product);
  const currency = siteSettings.currency;

  const openDetails = () => navigate(`/product/${product.slug}`);

  return (
    <article className="group flex flex-col bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <button
          type="button"
          onClick={openDetails}
          aria-label={`View details for ${product.name}`}
          className="w-full h-full block text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-orange-500"
        >
          <ProductImage
            src={product.images[0] || ''}
            alt={product.name}
            className="transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer shadow-sm ${
            saved
              ? 'bg-orange-500 text-white'
              : 'bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 hover:text-orange-500'
          }`}
        >
          <Heart className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="flex-1 flex flex-col p-4 gap-2">
        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
          <span className="font-medium text-slate-700 dark:text-slate-300">{product.brand}</span>
          {categoryName && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate">{categoryName}</span>
            </>
          )}
          {discount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-orange-600 dark:text-orange-400 tabular-nums">
                -{discount}%
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={openDetails}
          className="text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-orange-500 rounded"
        >
          <h3 className="text-[15px] font-semibold leading-snug text-slate-900 dark:text-slate-100 line-clamp-2 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
            {product.name}
          </h3>
        </button>

        <div className="mt-auto pt-3 flex items-baseline justify-between gap-2 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-base font-bold text-slate-900 dark:text-white">
              {formatCurrency(effectivePrice, currency)}
            </span>
            {discount > 0 && (
              <span className="text-xs text-slate-400 dark:text-slate-500 line-through">
                {formatCurrency(product.regularPrice, currency)}
              </span>
            )}
          </div>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {formatAvailabilityLabel(product.availability)}
          </span>
        </div>

        <div className="pt-2 flex items-center gap-2">
          <button
            type="button"
            onClick={openDetails}
            className="flex-1 py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            Details
          </button>
          {isValidHttpUrl(product.sellerUrl) && (
            <a
              href={product.sellerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#0B162C] dark:bg-orange-500 text-white text-xs font-semibold hover:bg-[#16274A] dark:hover:bg-orange-600 transition-colors whitespace-nowrap"
            >
              Buy Now
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
