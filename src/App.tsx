/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { ToastContainer } from './components/ToastContainer';
import { MarketplaceProvider, useMarketplace } from './context/MarketplaceContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProductDetailsPage } from './pages/ProductDetailsPage';
import { ShopPage } from './pages/ShopPage';
import { WishlistPage } from './pages/WishlistPage';

function MarketplaceRouter() {
  const { currentPath, authReady, user, isAdmin } = useMarketplace();
  const pathname = currentPath.split('?')[0] || '/';

  let pageContent: React.ReactNode;

  if (pathname === '/') {
    pageContent = <HomePage />;
  } else if (pathname === '/shop') {
    pageContent = <ShopPage />;
  } else if (pathname.startsWith('/category/')) {
    const slug = decodeURIComponent(pathname.replace('/category/', '').split('/')[0] || '');
    pageContent = slug ? <ShopPage categorySlug={slug} /> : <NotFoundPage />;
  } else if (pathname.startsWith('/product/')) {
    const slug = decodeURIComponent(pathname.replace('/product/', '').split('/')[0] || '');
    pageContent = slug ? <ProductDetailsPage slug={slug} /> : <NotFoundPage />;
  } else if (pathname === '/wishlist') {
    pageContent = <WishlistPage />;
  } else if (pathname === '/admin' || pathname === '/admin/login') {
    if (!authReady || !user || !isAdmin) {
      pageContent = <AdminLoginPage />;
    } else {
      pageContent = <AdminDashboardPage />;
    }
  } else {
    pageContent = <NotFoundPage />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#070B14] text-slate-900 dark:text-slate-100">
      <Header />
      <div className="flex-1">{pageContent}</div>
      <Footer />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MarketplaceProvider>
        <MarketplaceRouter />
      </MarketplaceProvider>
    </ErrorBoundary>
  );
}
