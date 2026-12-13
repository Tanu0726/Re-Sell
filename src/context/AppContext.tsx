import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, setAuthToken } from '../lib/api';
import type { Category, SiteSettings, User } from '../types';

export interface ToastItem {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface SeoPayload {
  title: string;
  description: string;
  jsonLd?: Record<string, unknown>;
}

interface AppContextValue {
  user: User | null;
  categories: Category[];
  settings: SiteSettings;
  stats: { activeListings: number; totalMembers: number; categoriesCount: number; enquiriesCount: number };
  wishlistIds: number[];
  theme: 'light' | 'dark';
  currentPath: string;
  toasts: ToastItem[];
  navigate: (to: string) => void;
  toggleTheme: () => void;
  setSession: (token: string, user: User) => void;
  refreshUser: () => Promise<void>;
  refreshSiteData: () => Promise<void>;
  logout: () => void;
  toggleWishlist: (productId: number) => Promise<void>;
  notify: (message: string, type?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: number) => void;
  updateSeo: (seo: SeoPayload) => void;
}

const defaultSettings: SiteSettings = {
  site_name: 'ReSell',
  support_email: 'support@resell.market',
  commission_rate: '0',
  announcement: 'Zero listing fees on all second-hand electronics, furniture, and books.',
  allow_registrations: 'true',
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(defaultSettings);
  const [stats, setStats] = useState({ activeListings: 0, totalMembers: 0, categoriesCount: 6, enquiriesCount: 0 });
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname + window.location.search);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = window.localStorage.getItem('resell_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage restrictions
    }
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('resell_theme', theme);
    } catch {
      // ignore storage restrictions
    }
  }, [theme]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(window.location.pathname + window.location.search);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const notify = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshSiteData = useCallback(async () => {
    try {
      const [siteRes, catRes] = await Promise.all([
        apiRequest<{ settings: SiteSettings; stats: { activeListings: number; totalMembers: number; categoriesCount: number; enquiriesCount: number } }>('/api/site'),
        apiRequest<{ categories: Category[] }>('/api/categories'),
      ]);
      setSettings({ ...defaultSettings, ...siteRes.settings });
      setStats(siteRes.stats);
      setCategories(catRes.categories);
    } catch {
      // keep fallback state
    }
  }, []);

  useEffect(() => {
    void refreshSiteData();
  }, [refreshSiteData]);

  const loadWishlist = useCallback(async () => {
    try {
      const res = await apiRequest<{ items: Array<{ id: number }> }>('/api/wishlist');
      setWishlistIds(res.items.map((i) => i.id));
    } catch {
      setWishlistIds([]);
    }
  }, []);

  const navigate = useCallback((to: string) => {
    if (to === window.location.pathname + window.location.search) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState({}, '', to);
    setCurrentPath(to);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const setSession = useCallback(
    (token: string, nextUser: User) => {
      setAuthToken(token);
      setUser(nextUser);
      void loadWishlist();
    },
    [loadWishlist]
  );

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiRequest<{ user: User }>('/api/auth/me');
      setUser(res.user);
    } catch {
      // ignore if unauthenticated
    }
  }, []);

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    setWishlistIds([]);
    notify('You have been signed out.', 'info');
    navigate('/');
  }, [navigate, notify]);

  const toggleWishlist = useCallback(
    async (productId: number) => {
      if (!user) {
        notify('Please sign in to save items to your wishlist.', 'info');
        navigate('/login');
        return;
      }
      try {
        const res = await apiRequest<{ wishlisted: boolean }>('/api/wishlist/toggle', {
          method: 'POST',
          body: JSON.stringify({ product_id: productId }),
        });
        setWishlistIds((prev) =>
          res.wishlisted ? Array.from(new Set([...prev, productId])) : prev.filter((id) => id !== productId)
        );
        notify(res.wishlisted ? 'Saved to your wishlist.' : 'Removed from wishlist.', 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Unable to update wishlist.', 'error');
      }
    },
    [user, navigate, notify]
  );

  const updateSeo = useCallback((seo: SeoPayload) => {
    document.title = seo.title;
    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };
    setMeta('meta[name="description"]', seo.description);
    setMeta('meta[property="og:title"]', seo.title);
    setMeta('meta[property="og:description"]', seo.description);
    setMeta('meta[name="twitter:title"]', seo.title);
    setMeta('meta[name="twitter:description"]', seo.description);

    const canonicalUrl = window.location.origin + window.location.pathname;
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);

    const existingJsonLd = document.getElementById('resell-jsonld');
    if (existingJsonLd) existingJsonLd.remove();
    if (seo.jsonLd) {
      const script = document.createElement('script');
      script.id = 'resell-jsonld';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(seo.jsonLd);
      document.head.appendChild(script);
    }
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        categories,
        settings,
        stats,
        wishlistIds,
        theme,
        currentPath,
        toasts,
        navigate,
        toggleTheme,
        setSession,
        refreshUser,
        refreshSiteData,
        logout,
        toggleWishlist,
        notify,
        dismissToast,
        updateSeo,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
