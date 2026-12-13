import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { MarketplacePage } from './pages/MarketplacePage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { DashboardPage } from './pages/DashboardPage';
import { AdminPage } from './pages/AdminPage';
import { SellProductPage } from './pages/SellProductPage';
import {
  AboutPage,
  BlogDetailPage,
  BlogListPage,
  ContactPage,
  FaqPage,
  NotFoundPage,
  PricingPage,
  PrivacyPage,
  ShowcasePage,
  TermsPage,
} from './pages/ContentPages';

function RouteView() {
  const { currentPath } = useApp();
  const path = currentPath.split('?')[0].replace(/\/+$/, '') || '/';

  if (path === '/') return <HomePage />;
  if (path === '/marketplace' || path === '/products') return <MarketplacePage />;
  if (path === '/sell') return <SellProductPage />;
  if (path.startsWith('/product/')) {
    const slug = decodeURIComponent(path.slice('/product/'.length));
    return <ProductDetailPage slug={slug} />;
  }
  if (path === '/about') return <AboutPage />;
  if (path === '/pricing') return <PricingPage />;
  if (path === '/showcase' || path === '/portfolio') return <ShowcasePage />;
  if (path === '/blog') return <BlogListPage />;
  if (path.startsWith('/blog/')) {
    const slug = decodeURIComponent(path.slice('/blog/'.length));
    return <BlogDetailPage slug={slug} />;
  }
  if (path === '/contact') return <ContactPage />;
  if (path === '/faq') return <FaqPage />;
  if (path === '/login') return <LoginPage />;
  if (path === '/register') return <RegisterPage />;
  if (path === '/dashboard') return <DashboardPage />;
  if (path === '/admin') return <AdminPage />;
  if (path === '/privacy') return <PrivacyPage />;
  if (path === '/terms') return <TermsPage />;

  return <NotFoundPage />;
}

export default function App() {
  return (
    <AppProvider>
      <Layout>
        <RouteView />
      </Layout>
    </AppProvider>
  );
}
