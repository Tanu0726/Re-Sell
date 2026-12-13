import React, { useState } from 'react';
import { Menu, Moon, Sun, X, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, settings, theme, toggleTheme, currentPath, navigate, logout, toasts, dismissToast, notify } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterBusy, setNewsletterBusy] = useState(false);

  const cleanPath = currentPath.split('?')[0];

  const navLinks = [
    { label: 'Marketplace', to: '/marketplace' },
    { label: 'Sell an Item', to: '/sell' },
    { label: 'Seller Plans', to: '/pricing' },
    { label: 'Journal', to: '/blog' },
    { label: 'About', to: '/about' },
  ];

  const handleNav = (to: string) => {
    setMobileOpen(false);
    navigate(to);
  };

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterBusy(true);
    try {
      await apiRequest('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: newsletterEmail }),
      });
      setNewsletterEmail('');
      notify('Subscribed to ReSell weekly curated drops.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to subscribe right now.', 'error');
    } finally {
      setNewsletterBusy(false);
    }
  };

  const primaryCtaLabel = user ? (user.role === 'admin' ? 'Admin' : 'Dashboard') : 'Sign In';
  const primaryCtaTarget = user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/login';

  return (
    <div className="min-h-screen flex flex-col bg-[#F9F9F7] text-[#18181B] dark:bg-[#0F1115] dark:text-[#F4F4F5] transition-colors duration-150">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-16 bg-[#F9F9F7]/95 dark:bg-[#0F1115]/95 backdrop-blur-sm border-b border-[#E5E5E0] dark:border-[#262A34]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleNav('/');
            }}
            className="font-display text-xl font-bold tracking-tight text-[#18181B] dark:text-[#F4F4F5] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] rounded-sm"
          >
            {settings.site_name || 'ReSell'}
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52525B] dark:text-[#A1A1AA]" aria-label="Primary navigation">
            {navLinks.map((link) => {
              const active = cleanPath === link.to || (link.to === '/blog' && cleanPath.startsWith('/blog/'));
              return (
                <a
                  key={link.to}
                  href={link.to}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav(link.to);
                  }}
                  className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#18181B] dark:hover:text-[#F4F4F5] ${
                    active
                      ? 'text-[#18181B] dark:text-[#F4F4F5] underline underline-offset-8 decoration-[#15803D] dark:decoration-[#22C55E] decoration-2'
                      : 'hover:underline underline-offset-8 decoration-[#D4D4D8] dark:decoration-[#3F3F46]'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action + mobile menu button */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleNav(primaryCtaTarget)}
              className="hidden md:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#166534] dark:bg-[#16A34A] dark:hover:bg-[#15803D] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D]"
            >
              {primaryCtaLabel}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="md:hidden w-11 h-11 inline-flex items-center justify-center rounded-lg border border-[#E5E5E0] dark:border-[#262A34] bg-white dark:bg-[#161920] text-[#18181B] dark:text-[#F4F4F5]"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-b border-[#E5E5E0] dark:border-[#262A34] bg-white dark:bg-[#161920] px-4 py-5 space-y-4">
          <nav className="flex flex-col gap-2" aria-label="Mobile navigation">
            {navLinks.map((link) => (
              <a
                key={link.to}
                href={link.to}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(link.to);
                }}
                className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#18181B] dark:text-[#F4F4F5] hover:bg-[#F2F1EC] dark:hover:bg-[#1D212A]"
              >
                {link.label}
              </a>
            ))}
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/contact');
              }}
              className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#18181B] dark:text-[#F4F4F5] hover:bg-[#F2F1EC] dark:hover:bg-[#1D212A]"
            >
              Contact
            </a>
            <a
              href="/faq"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/faq');
              }}
              className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#18181B] dark:text-[#F4F4F5] hover:bg-[#F2F1EC] dark:hover:bg-[#1D212A]"
            >
              FAQ
            </a>
          </nav>

          <div className="pt-3 border-t border-[#E5E5E0] dark:border-[#262A34] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border border-[#E5E5E0] dark:border-[#262A34] text-[#52525B] dark:text-[#D4D4D8]"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </button>

            <div className="flex items-center gap-2">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleNav(user.role === 'admin' ? '/admin' : '/dashboard')}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#14532D] text-white"
                  >
                    {user.role === 'admin' ? 'Admin' : 'Dashboard'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      logout();
                    }}
                    className="px-3 py-2 rounded-lg text-xs font-medium border border-[#E5E5E0] dark:border-[#262A34]"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => handleNav('/login')}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#14532D] text-white"
                >
                  Sign In
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Toast Stack */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl bg-white dark:bg-[#1C2029] border border-[#E5E5E0] dark:border-[#2C313E] shadow-lg text-sm"
          >
            {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#22C55E] shrink-0 mt-0.5" />}
            {toast.type === 'error' && <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />}
            {toast.type === 'info' && <Info className="w-4 h-4 text-[#52525B] dark:text-[#A1A1AA] shrink-0 mt-0.5" />}
            <span className="flex-1 text-[#18181B] dark:text-[#F4F4F5]">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-[#71717A] hover:text-[#18181B] dark:hover:text-[#F4F4F5]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Editorial Footer */}
      <footer className="bg-white dark:bg-[#13161C] border-t border-[#E5E5E0] dark:border-[#262A34] mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#E5E5E0] dark:border-[#262A34]">
            <div className="md:col-span-4 space-y-4">
              <div className="font-display text-xl font-bold tracking-tight text-[#18181B] dark:text-[#F4F4F5]">
                {settings.site_name || 'ReSell'}
              </div>
              <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed max-w-sm">
                A direct community marketplace for pre-owned laptops, studio cameras, solid-wood furniture, audio gear, and books.
              </p>
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#E5E5E0] dark:border-[#262A34] text-[#52525B] dark:text-[#D4D4D8] hover:border-[#18181B] dark:hover:border-[#F4F4F5] transition-colors"
                >
                  {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  <span>{theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}</span>
                </button>
              </div>
            </div>

            <div className="md:col-span-2 space-y-3">
              <h3 className="text-sm font-semibold text-[#18181B] dark:text-[#F4F4F5]">Marketplace</h3>
              <ul className="space-y-2 text-sm text-[#52525B] dark:text-[#A1A1AA]">
                <li><a href="/marketplace" onClick={(e) => { e.preventDefault(); navigate('/marketplace'); }} className="hover:text-[#18181B] dark:hover:text-[#F4F4F5]">Browse All Items</a></li>
                <li><a href="/showcase" onClick={(e) => { e.preventDefault(); navigate('/showcase'); }} className="hover:text-[#18181B] dark:hover:text-[#F4F4F5]">Category Showcase</a></li>
                <li><a href="/pricing" onClick={(e) => { e.preventDefault(); navigate('/pricing'); }} className="hover:text-[#18181B] dark:hover:text-[#F4F4F5]">Seller Plans & Fees</a></li>
                <li><a href="/dashboard" onClick={(e) => { e.preventDefault(); navigate(user ? '/dashboard' : '/login'); }} className="hover:text-[#18181B] dark:hover:text-[#F4F4F5]">List an Item</a></li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-3">
              <h3 className="text-sm font-semibold text-[#18181B] dark:text-[#F4F4F5]">Resources</h3>
              <ul className="space-y-2 text-sm text-[#52525B] dark:text-[#A1A1AA]">
                <li><a href="/about" onClick={(e) => { e.preventDefault(); navigate('/about'); }} className="hover:text-[#18181B] dark:hover:text-[#F4F4F5]">About ReSell</a></li>
                <li><a href="/blog" onClick={(e) => { e.preventDefault(); navigate('/blog'); }} className="hover:text-[#18181B] dark:hover:text-[#F4F4F5]">Buying Guides</a></li>
                <li><a href="/faq" onClick={(e) => { e.preventDefault(); navigate('/faq'); }} className="hover:text-[#18181B] dark:hover:text-[#F4F4F5]">FAQ</a></li>
                <li><a href="/contact" onClick={(e) => { e.preventDefault(); navigate('/contact'); }} className="hover:text-[#18181B] dark:hover:text-[#F4F4F5]">Contact Support</a></li>
              </ul>
            </div>

            <div className="md:col-span-4 space-y-3">
              <h3 className="text-sm font-semibold text-[#18181B] dark:text-[#F4F4F5]">Weekly Market Digest</h3>
              <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
                Receive vetted electronics and workspace highlights once a week.
              </p>
              <form onSubmit={handleNewsletter} className="flex gap-2">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="you@example.com"
                  aria-label="Email for newsletter"
                  className="flex-1 min-w-0 px-3.5 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B] text-[#18181B] dark:text-[#F4F4F5] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
                <button
                  type="submit"
                  disabled={newsletterBusy}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#14532D] hover:bg-[#166534] dark:bg-[#16A34A] dark:hover:bg-[#15803D] text-white whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  {newsletterBusy ? 'Saving...' : 'Subscribe'}
                </button>
              </form>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#71717A] dark:text-[#A1A1AA]">
            <p>© {new Date().getFullYear()} {settings.site_name || 'ReSell'} Marketplace. Built for circular commerce.</p>
            <div className="flex flex-wrap items-center gap-5">
              <a href="/privacy" onClick={(e) => { e.preventDefault(); navigate('/privacy'); }} className="hover:text-[#18181B] dark:hover:text-[#F4F4F5]">Privacy Policy</a>
              <a href="/terms" onClick={(e) => { e.preventDefault(); navigate('/terms'); }} className="hover:text-[#18181B] dark:hover:text-[#F4F4F5]">Terms & Conditions</a>
              <a href="/admin" onClick={(e) => { e.preventDefault(); navigate('/admin'); }} className="hover:text-[#18181B] dark:hover:text-[#F4F4F5]">Admin Portal</a>
              {user && (
                <button type="button" onClick={logout} className="hover:text-[#18181B] dark:hover:text-[#F4F4F5]">
                  Sign Out ({user.name})
                </button>
              )}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
