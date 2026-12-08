import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDiscountPercentage,
  filterAndSortProducts,
  generateSlug,
  getRelatedProducts,
  getSearchSuggestions,
  isValidHttpUrl,
  paginateItems,
  validateProductInput,
} from './catalogLogic';
import type { Category, Product, ProductFilterState } from '../types/marketplace';

const sampleCategories: Category[] = [
  {
    id: 'electronics',
    name: 'Electronics',
    slug: 'electronics',
    description: 'Audio & devices',
    displayOrder: 1,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'computers',
    name: 'Computers',
    slug: 'computers',
    description: 'Laptops & workstations',
    displayOrder: 2,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
];

const sampleProducts: Product[] = [
  {
    id: 'p1',
    name: 'Auralis ANC Wireless Headphones',
    slug: 'auralis-anc-wireless-headphones',
    description: 'Studio-grade wireless active noise canceling over-ear headphones.',
    categoryId: 'electronics',
    brand: 'Auralis',
    regularPrice: 400,
    salePrice: 300,
    images: ['/img/1.jpg'],
    sellerUrl: 'https://example.com/headphones',
    specifications: { Driver: '40mm' },
    tags: ['audio', 'wireless', 'anc'],
    availability: 'in_stock',
    featured: true,
    isTrending: true,
    isNewArrival: false,
    createdAt: '2026-02-01T00:00:00Z',
    updatedAt: '2026-02-01T00:00:00Z',
  },
  {
    id: 'p2',
    name: 'Vanguard Pro Ultrabook 14',
    slug: 'vanguard-pro-ultrabook-14',
    description: 'Precision anodized aluminum ultrabook with 32GB unified memory.',
    categoryId: 'computers',
    brand: 'Vanguard',
    regularPrice: 1800,
    salePrice: null,
    images: ['/img/2.jpg'],
    sellerUrl: 'https://example.com/laptop',
    specifications: { RAM: '32GB' },
    tags: ['laptop', 'workstation'],
    availability: 'in_stock',
    featured: true,
    isTrending: false,
    isNewArrival: true,
    createdAt: '2026-03-01T00:00:00Z',
    updatedAt: '2026-03-01T00:00:00Z',
  },
  {
    id: 'p3',
    name: 'Auralis Studio Earbuds',
    slug: 'auralis-studio-earbuds',
    description: 'Compact studio monitor wireless earbuds with spatial audio.',
    categoryId: 'electronics',
    brand: 'Auralis',
    regularPrice: 200,
    salePrice: 150,
    images: ['/img/3.jpg'],
    sellerUrl: 'https://example.com/earbuds',
    specifications: { Battery: '28h' },
    tags: ['audio', 'earbuds'],
    availability: 'limited',
    featured: false,
    isTrending: true,
    isNewArrival: true,
    createdAt: '2026-02-15T00:00:00Z',
    updatedAt: '2026-02-15T00:00:00Z',
  },
];

test('calculateDiscountPercentage computes accurate integer discounts', () => {
  assert.equal(calculateDiscountPercentage(400, 300), 25);
  assert.equal(calculateDiscountPercentage(100, null), 0);
  assert.equal(calculateDiscountPercentage(100, 120), 0);
  assert.equal(calculateDiscountPercentage(0, 0), 0);
});

test('isValidHttpUrl rejects dangerous schemes and accepts http/https', () => {
  assert.equal(isValidHttpUrl('https://store.example.com/item'), true);
  assert.equal(isValidHttpUrl('http://store.example.com/item'), true);
  assert.equal(isValidHttpUrl('javascript:alert(1)'), false);
  assert.equal(isValidHttpUrl('data:text/html,hi'), false);
  assert.equal(isValidHttpUrl('ftp://files.example.com'), false);
});

test('generateSlug creates clean URL-safe slugs', () => {
  assert.equal(generateSlug('NEXORA Pro Headphones (2026)!'), 'nexora-pro-headphones-2026');
});

test('filterAndSortProducts filters by query, category, discount, and price sort', () => {
  const baseFilters: ProductFilterState = {
    query: '',
    categoryId: 'all',
    brand: 'all',
    minPrice: '',
    maxPrice: '',
    discountedOnly: false,
    availability: 'all',
    sort: 'newest',
  };

  const allNewest = filterAndSortProducts(sampleProducts, baseFilters, sampleCategories);
  assert.deepEqual(allNewest.map((p) => p.id), ['p2', 'p3', 'p1']);

  const discountedOnly = filterAndSortProducts(
    sampleProducts,
    { ...baseFilters, discountedOnly: true, sort: 'price_asc' },
    sampleCategories
  );
  assert.deepEqual(discountedOnly.map((p) => p.id), ['p3', 'p1']);

  const brandSearch = filterAndSortProducts(
    sampleProducts,
    { ...baseFilters, query: 'ultrabook' },
    sampleCategories
  );
  assert.deepEqual(brandSearch.map((p) => p.id), ['p2']);
});

test('getRelatedProducts prioritizes shared category and brand', () => {
  const related = getRelatedProducts(sampleProducts[0], sampleProducts, 2);
  assert.equal(related[0].id, 'p3');
});

test('getSearchSuggestions returns matching categories and products', () => {
  const suggestions = getSearchSuggestions('elect', sampleProducts, sampleCategories);
  assert.equal(suggestions[0].type, 'category');
  assert.equal(suggestions[0].label, 'Electronics');
});

test('paginateItems slices accurately and clamps page bounds', () => {
  const res = paginateItems([1, 2, 3, 4, 5], 2, 2);
  assert.deepEqual(res.items, [3, 4]);
  assert.equal(res.totalPages, 3);
  assert.equal(res.currentPage, 2);
});

test('validateProductInput catches invalid seller URL and inverted prices', () => {
  const bad = validateProductInput({
    name: 'Test Item',
    description: 'A long enough product description.',
    categoryId: 'electronics',
    brand: 'Brand',
    regularPrice: 100,
    salePrice: 150,
    images: ['/img.jpg'],
    sellerUrl: 'javascript:alert(1)',
  });
  assert.equal(bad.valid, false);
  assert.equal(bad.errors.length, 2);
});
