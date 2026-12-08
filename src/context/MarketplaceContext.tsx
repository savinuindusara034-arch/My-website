import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  fetchPublicCatalog,
  testConnection,
  verifyAdminAccess,
} from '../lib/firebase';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_PRODUCTS,
  DEFAULT_SITE_SETTINGS,
} from '../data/seedCatalog';
import type { Category, Product, SiteSettings, ToastMessage } from '../types/marketplace';

interface MarketplaceContextValue {
  products: Product[];
  categories: Category[];
  siteSettings: SiteSettings;
  loadingCatalog: boolean;
  catalogSyncedToCloud: boolean;
  dbConnected: boolean | null;
  reloadCatalog: () => Promise<void>;
  currentPath: string;
  navigate: (to: string) => void;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;
  recentlyViewedIds: string[];
  recordProductView: (productId: string) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  toasts: ToastMessage[];
  showToast: (message: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
}

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

const WISHLIST_KEY = 'nexora_wishlist_v1';
const RECENT_KEY = 'nexora_recent_v1';
const THEME_KEY = 'nexora_theme';

function readStoredIds(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function MarketplaceProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogSyncedToCloud, setCatalogSyncedToCloud] = useState(false);
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);

  const [currentPath, setCurrentPath] = useState<string>(
    () => window.location.pathname + window.location.search
  );

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => readStoredIds(WISHLIST_KEY));
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() =>
    readStoredIds(RECENT_KEY)
  );

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastMessage['type'] = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const reloadCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const result = await fetchPublicCatalog();
      setProducts(result.products);
      setCategories(result.categories);
      setSiteSettings(result.siteSettings);
      setCatalogSyncedToCloud(result.fromFirestore);
    } catch (err) {
      console.error('Catalog load fallback active:', err);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    testConnection().then((ok) => setDbConnected(ok));
    reloadCatalog();
  }, [reloadCatalog]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const verifiedAdmin = await verifyAdminAccess(
          nextUser.uid,
          nextUser.email,
          nextUser.emailVerified
        );
        setIsAdmin(verifiedAdmin);
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string) => {
    if (to === window.location.pathname + window.location.search) return;
    window.history.pushState({}, '', to);
    setCurrentPath(to);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        const next = exists ? prev.filter((id) => id !== productId) : [productId, ...prev];
        try {
          localStorage.setItem(WISHLIST_KEY, JSON.stringify(next));
        } catch {}
        showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist', 'info');
        return next;
      });
    },
    [showToast]
  );

  const isInWishlist = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const recordProductView = useCallback((productId: string) => {
    setRecentlyViewedIds((prev) => {
      const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, 8);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {}
      document.documentElement.classList.toggle('dark', next === 'dark');
      return next;
    });
  }, []);

  const value = useMemo<MarketplaceContextValue>(
    () => ({
      products,
      categories,
      siteSettings,
      loadingCatalog,
      catalogSyncedToCloud,
      dbConnected,
      reloadCatalog,
      currentPath,
      navigate,
      wishlistIds,
      toggleWishlist,
      isInWishlist,
      recentlyViewedIds,
      recordProductView,
      theme,
      toggleTheme,
      authReady,
      user,
      isAdmin,
      toasts,
      showToast,
      dismissToast,
    }),
    [
      products,
      categories,
      siteSettings,
      loadingCatalog,
      catalogSyncedToCloud,
      dbConnected,
      reloadCatalog,
      currentPath,
      navigate,
      wishlistIds,
      toggleWishlist,
      isInWishlist,
      recentlyViewedIds,
      recordProductView,
      theme,
      toggleTheme,
      authReady,
      user,
      isAdmin,
      toasts,
      showToast,
      dismissToast,
    ]
  );

  return <MarketplaceContext.Provider value={value}>{children}</MarketplaceContext.Provider>;
}

export function useMarketplace() {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) {
    throw new Error('useMarketplace must be used inside MarketplaceProvider');
  }
  return ctx;
}
