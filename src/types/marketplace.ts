export type ProductAvailability = 'in_stock' | 'limited' | 'out_of_stock' | 'preorder';

export type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'discount_desc';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP';

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  brand: string;
  regularPrice: number;
  salePrice: number | null;
  images: string[];
  sellerUrl: string;
  specifications: Record<string, string>;
  tags: string[];
  availability: ProductAvailability;
  featured: boolean;
  isTrending: boolean;
  isNewArrival: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface HeroSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaTarget: string;
  imageUrl: string;
}

export interface SiteSettings {
  id: string;
  siteName: string;
  tagline: string;
  announcementText: string;
  supportEmail: string;
  currency: CurrencyCode;
  heroSlides: HeroSlide[];
  updatedAt: string;
}

export interface AdminAllowlistEntry {
  uid: string;
  email: string;
  role: 'owner' | 'admin';
  active: boolean;
  createdAt: string;
}

export interface ProductFilterState {
  query: string;
  categoryId: string;
  brand: string;
  minPrice: string;
  maxPrice: string;
  discountedOnly: boolean;
  availability: ProductAvailability | 'all';
  sort: SortOption;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
