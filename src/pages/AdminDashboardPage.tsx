import React, { useEffect, useMemo, useState } from 'react';
import {
  Database,
  Edit3,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  PackagePlus,
  Plus,
  Settings,
  Shield,
  Star,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import {
  addAdminAllowlistEntry,
  createCategoryInFirestore,
  createProductInFirestore,
  deleteCategoryInFirestore,
  deleteProductInFirestore,
  fetchAdminAllowlist,
  logoutAdmin,
  removeAdminAllowlistEntry,
  saveSiteSettingsInFirestore,
  seedCatalogToFirestore,
  updateCategoryInFirestore,
  updateProductInFirestore,
} from '../lib/firebase';
import type { AdminAllowlistEntry, Category, CurrencyCode, Product } from '../types/marketplace';
import {
  calculateDiscountPercentage,
  formatCurrency,
  generateSafeId,
  generateSlug,
  getEffectivePrice,
} from '../utils/catalogLogic';
import { ProductForm } from '../components/admin/ProductForm';
import { ProductImage } from '../components/ProductImage';

type AdminTab =
  | 'overview'
  | 'add-product'
  | 'all-products'
  | 'categories'
  | 'featured'
  | 'settings'
  | 'profile';

export function AdminDashboardPage() {
  const {
    products,
    categories,
    siteSettings,
    catalogSyncedToCloud,
    dbConnected,
    reloadCatalog,
    user,
    navigate,
    showToast,
  } = useMarketplace();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [adminSearch, setAdminSearch] = useState('');
  const [adminCategoryFilter, setAdminCategoryFilter] = useState('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [seedingCloud, setSeedingCloud] = useState(false);

  // Category state
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catOrder, setCatOrder] = useState('15');
  const [editingCat, setEditingCat] = useState<Category | null>(null);

  // Settings state
  const [siteNameInput, setSiteNameInput] = useState(siteSettings.siteName);
  const [taglineInput, setTaglineInput] = useState(siteSettings.tagline);
  const [announcementInput, setAnnouncementInput] = useState(siteSettings.announcementText);
  const [supportEmailInput, setSupportEmailInput] = useState(siteSettings.supportEmail);
  const [currencyInput, setCurrencyInput] = useState<CurrencyCode>(siteSettings.currency);
  const [savingSettings, setSavingSettings] = useState(false);

  // Allowlist state
  const [allowlist, setAllowlist] = useState<AdminAllowlistEntry[]>([]);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');

  useEffect(() => {
    setSiteNameInput(siteSettings.siteName);
    setTaglineInput(siteSettings.tagline);
    setAnnouncementInput(siteSettings.announcementText);
    setSupportEmailInput(siteSettings.supportEmail);
    setCurrencyInput(siteSettings.currency);
  }, [siteSettings]);

  useEffect(() => {
    if (activeTab === 'profile') {
      fetchAdminAllowlist()
        .then(setAllowlist)
        .catch(() => {});
    }
  }, [activeTab]);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const filteredAdminProducts = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (adminCategoryFilter !== 'all' && p.categoryId !== adminCategoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [products, adminSearch, adminCategoryFilter]);

  const handleSeedCloud = async () => {
    setSeedingCloud(true);
    try {
      await seedCatalogToFirestore();
      await reloadCatalog();
      showToast('Initial catalog and categories synced to Cloud Firestore.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to sync catalog.', 'error');
    } finally {
      setSeedingCloud(false);
    }
  };

  const handleSaveProduct = async (
    payload: Omit<Product, 'createdAt' | 'updatedAt'>,
    isEdit: boolean
  ) => {
    try {
      if (isEdit) {
        const { id: _id, ...rest } = payload;
        await updateProductInFirestore(payload.id, rest);
        showToast('Product updated in Cloud Firestore.');
      } else {
        await createProductInFirestore(payload);
        showToast('Product published to NEXORA MARKET.');
      }
      await reloadCatalog();
      setEditingProduct(null);
      setActiveTab('all-products');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save product.', 'error');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await deleteProductInFirestore(id);
      await reloadCatalog();
      setConfirmDeleteId(null);
      showToast('Product removed from catalog.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const handleToggleProductFlag = async (
    product: Product,
    field: 'featured' | 'isTrending' | 'isNewArrival'
  ) => {
    try {
      const { id, createdAt: _c, updatedAt: _u, ...rest } = product;
      await updateProductInFirestore(id, { ...rest, [field]: !product[field] });
      await reloadCatalog();
      showToast('Product visibility updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = catName.trim();
    if (trimmed.length < 2) {
      showToast('Category name must be at least 2 characters.', 'error');
      return;
    }
    try {
      if (editingCat) {
        await updateCategoryInFirestore(editingCat.id, {
          name: trimmed,
          slug: generateSlug(trimmed),
          description: catDesc.trim(),
          displayOrder: Number(catOrder) || 0,
        });
        showToast('Category updated.');
      } else {
        await createCategoryInFirestore({
          id: generateSafeId(trimmed),
          name: trimmed,
          slug: generateSlug(trimmed),
          description: catDesc.trim(),
          displayOrder: Number(catOrder) || categories.length + 1,
        });
        showToast('Category created.');
      }
      setCatName('');
      setCatDesc('');
      setEditingCat(null);
      await reloadCatalog();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Category save failed.', 'error');
    }
  };

  const handleDeleteCategory = async (catId: string) => {
    const inUse = products.some((p) => p.categoryId === catId);
    if (inUse) {
      showToast('Reassign or delete products in this category before deleting it.', 'error');
      return;
    }
    try {
      await deleteCategoryInFirestore(catId);
      await reloadCatalog();
      showToast('Category deleted.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete category failed.', 'error');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveSiteSettingsInFirestore({
        siteName: siteNameInput.trim() || 'NEXORA MARKET',
        tagline: taglineInput.trim(),
        announcementText: announcementInput.trim(),
        supportEmail: supportEmailInput.trim(),
        currency: currencyInput,
        heroSlides: siteSettings.heroSlides,
      });
      await reloadCatalog();
      showToast('Website settings saved.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save settings.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminUid.trim() || !newAdminEmail.trim()) return;
    try {
      await addAdminAllowlistEntry({
        uid: newAdminUid.trim(),
        email: newAdminEmail.trim().toLowerCase(),
        role: 'admin',
        active: true,
      });
      setNewAdminUid('');
      setNewAdminEmail('');
      const updated = await fetchAdminAllowlist();
      setAllowlist(updated);
      showToast('Administrator allowlist updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add admin.', 'error');
    }
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'add-product', label: editingProduct ? 'Edit Product' : 'Add Product', icon: PackagePlus },
    { id: 'all-products', label: 'All Products', icon: FolderTree },
    { id: 'categories', label: 'Categories', icon: FolderTree },
    { id: 'featured', label: 'Featured Products', icon: Star },
    { id: 'settings', label: 'Website Settings', icon: Settings },
    { id: 'profile', label: 'Admin Profile', icon: Shield },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-16">
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Admin Sidebar */}
        <aside className="w-full lg:w-64 shrink-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2 lg:sticky lg:top-24">
          <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 mb-2">
            <p className="text-xs font-semibold text-orange-600 dark:text-orange-400">
              Owner Console
            </p>
            <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
              {siteSettings.siteName}
            </p>
          </div>

          <nav aria-label="Admin navigation" className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'add-product' && activeTab !== 'add-product') {
                      setEditingProduct(null);
                    }
                    setActiveTab(item.id);
                  }}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0B162C] dark:bg-orange-500 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={async () => {
                await logoutAdmin();
                showToast('Logged out cleanly.');
                navigate('/');
              }}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 whitespace-nowrap transition-colors cursor-pointer lg:mt-4"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Logout</span>
            </button>
          </nav>
        </aside>

        {/* Main Panel */}
        <section className="flex-1 w-full min-w-0 space-y-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    Marketplace Overview
                  </h1>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Manage products, categories, external seller links, and storefront settings.
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  {!catalogSyncedToCloud && (
                    <button
                      type="button"
                      disabled={seedingCloud}
                      onClick={handleSeedCloud}
                      className="px-4 py-2 rounded-lg border border-orange-500 text-orange-600 dark:text-orange-400 text-xs font-semibold hover:bg-orange-500/10 cursor-pointer"
                    >
                      {seedingCloud ? 'Syncing...' : 'Sync Starter Catalog to Firestore'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProduct(null);
                      setActiveTab('add-product');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Add Product
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Total Products</p>
                  <p className="font-display text-3xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
                    {products.length}
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Total Categories</p>
                  <p className="font-display text-3xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
                    {categories.length}
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Active Markdowns</p>
                  <p className="font-display text-3xl font-extrabold text-orange-600 dark:text-orange-400 mt-1 tabular-nums">
                    {products.filter((p) => calculateDiscountPercentage(p.regularPrice, p.salePrice) > 0).length}
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5" />
                    Database Status
                  </p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white mt-2">
                    {dbConnected === false
                      ? 'Offline / Check Config'
                      : catalogSyncedToCloud
                      ? 'Cloud Firestore Active'
                      : 'Starter Catalog Ready'}
                  </p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Recently Added Products
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('all-products')}
                    className="text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer"
                  >
                    Manage all
                  </button>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {products.slice(0, 5).map((p) => (
                    <div key={p.id} className="px-6 py-3.5 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-9 rounded-md overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                          <ProductImage src={p.images[0] || ''} alt={p.name} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {p.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {p.brand} · {categoryMap.get(p.categoryId) || p.categoryId}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                          {formatCurrency(getEffectivePrice(p), siteSettings.currency)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProduct(p);
                            setActiveTab('add-product');
                          }}
                          className="text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'add-product' && (
            <div className="space-y-4">
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                {editingProduct ? `Edit: ${editingProduct.name}` : 'Add New Product'}
              </h1>
              <ProductForm
                key={editingProduct?.id || 'new'}
                initialProduct={editingProduct}
                categories={categories}
                currency={siteSettings.currency}
                onSubmit={handleSaveProduct}
                onCancel={() => {
                  setEditingProduct(null);
                  setActiveTab('all-products');
                }}
              />
            </div>
          )}

          {activeTab === 'all-products' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  All Products ({filteredAdminProducts.length})
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setActiveTab('add-product');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 cursor-pointer self-start"
                >
                  <Plus className="w-4 h-4" />
                  New Product
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="search"
                  value={adminSearch}
                  onChange={(e) => setAdminSearch(e.target.value)}
                  placeholder="Search products by name, brand, or tag..."
                  aria-label="Filter admin products"
                  className="flex-1 h-10 px-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                />
                <select
                  value={adminCategoryFilter}
                  onChange={(e) => setAdminCategoryFilter(e.target.value)}
                  aria-label="Filter admin products by category"
                  className="h-10 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="all">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                      <th className="py-3 px-4 font-semibold">Product</th>
                      <th className="py-3 px-4 font-semibold">Category</th>
                      <th className="py-3 px-4 font-semibold">Price</th>
                      <th className="py-3 px-4 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredAdminProducts.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-9 rounded overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                              <ProductImage src={p.images[0] || ''} alt={p.name} />
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 dark:text-white truncate max-w-xs">
                                {p.name}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {p.brand}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {categoryMap.get(p.categoryId) || p.categoryId}
                        </td>
                        <td className="py-3 px-4 tabular-nums whitespace-nowrap font-semibold text-slate-900 dark:text-white">
                          {formatCurrency(getEffectivePrice(p), siteSettings.currency)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProduct(p);
                                setActiveTab('add-product');
                              }}
                              aria-label={`Edit ${p.name}`}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <a
                              href={p.sellerUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open seller link for ${p.name}`}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                            {confirmDeleteId === p.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteProduct(p.id)}
                                  className="px-2 py-1 rounded bg-red-600 text-white text-xs font-semibold cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(p.id)}
                                aria-label={`Delete ${p.name}`}
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'categories' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 self-start">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {editingCat ? `Edit Category: ${editingCat.name}` : 'Create Category'}
                </h2>
                <form onSubmit={handleCategorySubmit} className="space-y-4">
                  <div>
                    <label htmlFor="cat-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Category Name *
                    </label>
                    <input
                      id="cat-name"
                      type="text"
                      required
                      value={catName}
                      onChange={(e) => setCatName(e.target.value)}
                      placeholder="e.g., Smart Home"
                      className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="cat-desc" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Description
                    </label>
                    <textarea
                      id="cat-desc"
                      rows={3}
                      value={catDesc}
                      onChange={(e) => setCatDesc(e.target.value)}
                      className="w-full p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="cat-order" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Display Order
                    </label>
                    <input
                      id="cat-order"
                      type="number"
                      min="0"
                      value={catOrder}
                      onChange={(e) => setCatOrder(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm tabular-nums text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 h-10 rounded-lg bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 cursor-pointer"
                    >
                      {editingCat ? 'Update Category' : 'Add Category'}
                    </button>
                    {editingCat && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCat(null);
                          setCatName('');
                          setCatDesc('');
                        }}
                        className="px-4 h-10 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </div>

              <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
                {categories.map((cat) => (
                  <div key={cat.id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {cat.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        /{cat.slug} · Order {cat.displayOrder}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCat(cat);
                          setCatName(cat.name);
                          setCatDesc(cat.description);
                          setCatOrder(String(cat.displayOrder));
                        }}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.id)}
                        aria-label={`Delete category ${cat.name}`}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-red-600 dark:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'featured' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
                <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Homepage Merchandising Controls
                </h1>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {products.map((p) => (
                  <div key={p.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{p.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{p.brand}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleProductFlag(p, 'featured')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                          p.featured
                            ? 'bg-orange-500 text-white border-orange-500'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Featured
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleProductFlag(p, 'isTrending')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                          p.isTrending
                            ? 'bg-[#0B162C] dark:bg-slate-700 text-white border-[#0B162C]'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Trending
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleProductFlag(p, 'isNewArrival')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                          p.isNewArrival
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        New Arrival
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <form
              onSubmit={handleSaveSettings}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5 max-w-2xl"
            >
              <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Website Settings
              </h1>

              <div>
                <label htmlFor="set-sitename" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Marketplace Name
                </label>
                <input
                  id="set-sitename"
                  type="text"
                  required
                  value={siteNameInput}
                  onChange={(e) => setSiteNameInput(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label htmlFor="set-tagline" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Storefront Tagline
                </label>
                <input
                  id="set-tagline"
                  type="text"
                  required
                  value={taglineInput}
                  onChange={(e) => setTaglineInput(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label htmlFor="set-announce" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Top Announcement Banner
                </label>
                <input
                  id="set-announce"
                  type="text"
                  value={announcementInput}
                  onChange={(e) => setAnnouncementInput(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="set-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Support Email
                  </label>
                  <input
                    id="set-email"
                    type="email"
                    required
                    value={supportEmailInput}
                    onChange={(e) => setSupportEmailInput(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="set-currency" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Display Currency
                  </label>
                  <select
                    id="set-currency"
                    value={currencyInput}
                    onChange={(e) => setCurrencyInput(e.target.value as CurrencyCode)}
                    className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="px-6 h-10 rounded-lg bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 disabled:opacity-60 cursor-pointer"
              >
                {savingSettings ? 'Saving...' : 'Save Website Settings'}
              </button>
            </form>
          )}

          {activeTab === 'profile' && (
            <div className="space-y-6 max-w-2xl">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
                <div className="flex items-center gap-3">
                  <UserCheck className="w-5 h-5 text-orange-500" />
                  <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    Admin Profile &amp; Allowlist
                  </h1>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Signed in email: <span className="font-semibold">{user?.email}</span>
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  UID: {user?.uid}
                </p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Authorized Admin Allowlist
                </h2>
                <form onSubmit={handleAddAdmin} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    required
                    value={newAdminUid}
                    onChange={(e) => setNewAdminUid(e.target.value)}
                    placeholder="Firebase Auth UID"
                    aria-label="New admin Firebase UID"
                    className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <input
                    type="email"
                    required
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    placeholder="admin@example.com"
                    aria-label="New admin email"
                    className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="submit"
                    className="h-9 px-4 rounded-lg bg-[#0B162C] dark:bg-orange-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Authorize Admin
                  </button>
                </form>

                {allowlist.length > 0 ? (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {allowlist.map((entry) => (
                      <div key={entry.uid} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">{entry.email}</p>
                          <p className="text-slate-400 font-mono">{entry.uid}</p>
                        </div>
                        {entry.uid !== user?.uid && (
                          <button
                            type="button"
                            onClick={async () => {
                              await removeAdminAllowlistEntry(entry.uid);
                              setAllowlist((prev) => prev.filter((x) => x.uid !== entry.uid));
                              showToast('Admin entry removed.');
                            }}
                            className="text-red-500 hover:underline cursor-pointer"
                          >
                            Revoke
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Primary verified owner account is active via Firestore security rules. Add secondary admin UIDs above if needed.
                  </p>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
