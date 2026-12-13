import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { User } from '../types';

const QUICK_CUSTOMERS = [
  { name: 'Tanu', email: 'tanu@resell.in' },
  { name: 'Yashika', email: 'yashika@resell.in' },
  { name: 'Vandana', email: 'vandana@resell.in' },
  { name: 'Vanshika', email: 'vanshika@resell.in' },
  { name: 'Tripti', email: 'tripti@resell.in' },
];

export function LoginPage() {
  const { setSession, navigate, notify, updateSeo } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [quickBusy, setQuickBusy] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    updateSeo({
      title: 'Sign In – ReSell Marketplace',
      description: 'Sign in to manage your ReSell product listings, buyer enquiries, and saved wishlist.',
    });
  }, [updateSeo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setSession(res.token, res.user);
      notify(`Welcome back, ${res.user.name}.`, 'success');
      navigate(res.user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickCustomer = async (customerEmail: string) => {
    setError('');
    setQuickBusy(customerEmail);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/demo-customer', {
        method: 'POST',
        body: JSON.stringify({ email: customerEmail }),
      });
      setSession(res.token, res.user);
      notify(`Signed in as ${res.user.name}.`, 'success');
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setQuickBusy(null);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
      <div className="p-7 sm:p-8 rounded-2xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#18181B] dark:text-[#F4F4F5]">Sign in to ReSell</h1>
          <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] mt-1">
            Access your seller listings, enquiries, and saved wishlist.
          </p>
        </div>

        {/* Quick Customer Profiles */}
        <div className="p-4 rounded-xl bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#262A34] space-y-2.5">
          <p className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5]">
            Quick Customer Login
          </p>
          <div className="flex flex-wrap gap-2">
            {QUICK_CUSTOMERS.map((c) => (
              <button
                key={c.email}
                type="button"
                disabled={quickBusy === c.email}
                onClick={() => void handleQuickCustomer(c.email)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#2A2F3B] hover:border-[#15803D] dark:hover:border-[#22C55E] transition-colors whitespace-nowrap"
              >
                {quickBusy === c.email ? 'Signing in...' : c.name}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#2A1515] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#DC2626] dark:text-[#FCA5A5]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] block">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-password" className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] block">
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPw ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-3.5 pr-10 py-2.5 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#18181B] dark:hover:text-[#F4F4F5]"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#14532D] hover:bg-[#166534] dark:bg-[#16A34A] dark:hover:bg-[#15803D] text-white transition-colors disabled:opacity-60"
          >
            <span>{busy ? 'Signing in...' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-4 border-t border-[#E5E5E0] dark:border-[#262A34] flex flex-col gap-2 text-xs text-[#52525B] dark:text-[#A1A1AA]">
          <p>
            New to ReSell?{' '}
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="font-semibold text-[#15803D] dark:text-[#22C55E] hover:underline"
            >
              Create a free account
            </button>
          </p>
          <p>
            Platform moderator?{' '}
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="font-semibold text-[#18181B] dark:text-[#F4F4F5] hover:underline"
            >
              Open Admin Console
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { setSession, navigate, notify, updateSeo } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    updateSeo({
      title: 'Create Account – ReSell Marketplace',
      description: 'Register for free to buy and sell second-hand laptops, cameras, furniture, and books on ReSell.',
    });
  }, [updateSeo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, location, phone }),
      });
      setSession(res.token, res.user);
      notify('Account created! Welcome to ReSell.', 'success');
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14 sm:py-16">
      <div className="p-7 sm:p-8 rounded-2xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#18181B] dark:text-[#F4F4F5]">Create your ReSell account</h1>
          <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] mt-1">
            Buy with confidence or list your first second-hand item at zero listing cost.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#2A1515] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#DC2626] dark:text-[#FCA5A5]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="reg-name" className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] block">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Rivera"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-email" className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] block">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@example.com"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="reg-city" className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] block">
                City / Region
              </label>
              <input
                id="reg-city"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Bengaluru, Karnataka"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="reg-phone" className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] block">
                Phone (Optional)
              </label>
              <input
                id="reg-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98450 11234"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-password" className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] block">
              Password (8+ characters)
            </label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPw ? 'text' : 'password'}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Choose a strong password"
                className="w-full pl-3.5 pr-10 py-2.5 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#71717A]"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#14532D] hover:bg-[#166534] dark:bg-[#16A34A] dark:hover:bg-[#15803D] text-white transition-colors disabled:opacity-60"
          >
            <span>{busy ? 'Creating Account...' : 'Create Account'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="pt-4 border-t border-[#E5E5E0] dark:border-[#262A34] text-xs text-[#52525B] dark:text-[#A1A1AA]">
          Already registered?{' '}
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="font-semibold text-[#15803D] dark:text-[#22C55E] hover:underline"
          >
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
}
