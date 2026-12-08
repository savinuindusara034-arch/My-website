import type {
  Category,
  CurrencyCode,
  Product,
  ProductAvailability,
  ProductFilterState,
} from '../types/marketplace';

export function calculateDiscountPercentage(
  regularPrice: number,
  salePrice: number | null | undefined
): number {
  if (
    typeof regularPrice !== 'number' ||
    !Number.isFinite(regularPrice) ||
    regularPrice <= 0 ||
    salePrice === null ||
    salePrice === undefined ||
    !Number.isFinite(salePrice) ||
    salePrice < 0 ||
    salePrice >= regularPrice
  ) {
    return 0;
  }
  return Math.round(((regularPrice - salePrice) / regularPrice) * 100);
}

export function getEffectivePrice(product: Pick<Product, 'regularPrice' | 'salePrice'>): number {
  if (
    product.salePrice !== null &&
    product.salePrice !== undefined &&
    Number.isFinite(product.salePrice) &&
    product.salePrice >= 0 &&
    product.salePrice < product.regularPrice
  ) {
    return product.salePrice;
  }
  return product.regularPrice;
}

export function formatCurrency(amount: number, currency: CurrencyCode = 'USD'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function generateSlug(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned.slice(0, 200) || 'item';
}

export function generateSafeId(prefix: string): string {
  const cleanPrefix = generateSlug(prefix).slice(0, 40) || 'item';
  const rand = Math.random().toString(36).slice(2, 8);
  return `${cleanPrefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function isValidHttpUrl(url: string): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.length < 8 || trimmed.length > 1000) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function formatAvailabilityLabel(status: ProductAvailability): string {
  switch (status) {
    case 'in_stock':
      return 'In Stock';
    case 'limited':
      return 'Limited Availability';
    case 'preorder':
      return 'Pre-Order';
    case 'out_of_stock':
      return 'Currently Unavailable';
    default:
      return 'In Stock';
  }
}

export function filterAndSortProducts(
  products: Product[],
  filters: ProductFilterState,
  categories: Category[]
): Product[] {
  const categoryNameMap = new Map(categories.map((c) => [c.id, c.name.toLowerCase()]));
  const query = filters.query.trim().toLowerCase();
  const minPrice = filters.minPrice !== '' ? Number(filters.minPrice) : null;
  const maxPrice = filters.maxPrice !== '' ? Number(filters.maxPrice) : null;

  const filtered = products.filter((product) => {
    if (filters.categoryId && filters.categoryId !== 'all' && product.categoryId !== filters.categoryId) {
      return false;
    }

    if (
      filters.brand &&
      filters.brand !== 'all' &&
      product.brand.toLowerCase() !== filters.brand.toLowerCase()
    ) {
      return false;
    }

    if (filters.availability !== 'all' && product.availability !== filters.availability) {
      return false;
    }

    const discount = calculateDiscountPercentage(product.regularPrice, product.salePrice);
    if (filters.discountedOnly && discount <= 0) {
      return false;
    }

    const price = getEffectivePrice(product);
    if (minPrice !== null && Number.isFinite(minPrice) && price < minPrice) {
      return false;
    }
    if (maxPrice !== null && Number.isFinite(maxPrice) && price > maxPrice) {
      return false;
    }

    if (query) {
      const catName = categoryNameMap.get(product.categoryId) || '';
      const haystack = [
        product.name,
        product.brand,
        catName,
        product.description,
        ...product.tags,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }

    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (filters.sort) {
      case 'price_asc':
        return getEffectivePrice(a) - getEffectivePrice(b);
      case 'price_desc':
        return getEffectivePrice(b) - getEffectivePrice(a);
      case 'discount_desc':
        return (
          calculateDiscountPercentage(b.regularPrice, b.salePrice) -
          calculateDiscountPercentage(a.regularPrice, a.salePrice)
        );
      case 'newest':
      default:
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
  });

  return sorted;
}

export function getRelatedProducts(
  current: Product,
  allProducts: Product[],
  maxItems = 4
): Product[] {
  const candidates = allProducts.filter((p) => p.id !== current.id);
  const scored = candidates.map((p) => {
    let score = 0;
    if (p.categoryId === current.categoryId) score += 5;
    if (p.brand.toLowerCase() === current.brand.toLowerCase()) score += 2;
    const sharedTags = p.tags.filter((t) =>
      current.tags.some((ct) => ct.toLowerCase() === t.toLowerCase())
    );
    score += sharedTags.length;
    return { product: p, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, maxItems).map((s) => s.product);
}

export interface SearchSuggestion {
  type: 'product' | 'category' | 'brand';
  label: string;
  sublabel: string;
  target: string;
}

export function getSearchSuggestions(
  query: string,
  products: Product[],
  categories: Category[],
  limit = 6
): SearchSuggestion[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const suggestions: SearchSuggestion[] = [];
  const seen = new Set<string>();

  for (const cat of categories) {
    if (cat.name.toLowerCase().includes(q)) {
      const key = `cat:${cat.id}`;
      if (!seen.has(key)) {
        seen.add(key);
        suggestions.push({
          type: 'category',
          label: cat.name,
          sublabel: 'Category',
          target: `/category/${cat.slug}`,
        });
      }
    }
  }

  for (const prod of products) {
    const matchesProduct =
      prod.name.toLowerCase().includes(q) ||
      prod.brand.toLowerCase().includes(q) ||
      prod.tags.some((t) => t.toLowerCase().includes(q));
    if (matchesProduct) {
      const key = `prod:${prod.id}`;
      if (!seen.has(key)) {
        seen.add(key);
        suggestions.push({
          type: 'product',
          label: prod.name,
          sublabel: prod.brand,
          target: `/product/${prod.slug}`,
        });
      }
    }
    if (suggestions.length >= limit) break;
  }

  return suggestions.slice(0, limit);
}

export function paginateItems<T>(
  items: T[],
  page: number,
  pageSize: number
): { items: T[]; totalPages: number; currentPage: number } {
  const safeSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(items.length / safeSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = (currentPage - 1) * safeSize;
  return {
    items: items.slice(start, start + safeSize),
    totalPages,
    currentPage,
  };
}

export interface ProductInputValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateProductInput(input: {
  name: string;
  description: string;
  categoryId: string;
  brand: string;
  regularPrice: number;
  salePrice: number | null;
  images: string[];
  sellerUrl: string;
}): ProductInputValidationResult {
  const errors: string[] = [];

  if (!input.name || input.name.trim().length < 2 || input.name.trim().length > 200) {
    errors.push('Product name must be between 2 and 200 characters.');
  }
  if (!input.description || input.description.trim().length < 10 || input.description.trim().length > 5000) {
    errors.push('Description must be between 10 and 5000 characters.');
  }
  if (!input.categoryId || !/^[a-zA-Z0-9_-]+$/.test(input.categoryId)) {
    errors.push('Please select a valid category.');
  }
  if (!input.brand || input.brand.trim().length < 1 || input.brand.trim().length > 100) {
    errors.push('Brand name is required (max 100 characters).');
  }
  if (!Number.isFinite(input.regularPrice) || input.regularPrice <= 0) {
    errors.push('Regular price must be greater than 0.');
  }
  if (input.salePrice !== null) {
    if (!Number.isFinite(input.salePrice) || input.salePrice < 0) {
      errors.push('Discounted price cannot be negative.');
    } else if (input.salePrice > input.regularPrice) {
      errors.push('Discounted price cannot exceed regular price.');
    }
  }
  if (!Array.isArray(input.images) || input.images.length === 0) {
    errors.push('At least one product image is required.');
  }
  if (!isValidHttpUrl(input.sellerUrl)) {
    errors.push('Original seller URL must start with https:// or http://.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
