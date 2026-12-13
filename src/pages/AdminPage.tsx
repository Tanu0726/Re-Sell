import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Users,
  Package,
  Flag,
  FolderKanban,
  FileText,
  Mail,
  Settings,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { AdminOverview, SiteSettings, User } from '../types';

type AdminTab = 'overview' | 'users' | 'products' | 'reports' | 'categories' | 'blog' | 'messages' | 'settings';

export function AdminPage() {
  const { user, setSession, refreshSiteData, notify, updateSeo } = useApp();
  const [adminStatus, setAdminStatus] = useState<{ configured: boolean; viaEnv: boolean } | null>(null);
  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);

  // Claim / Login state
  const [claimName, setClaimName] = useState('');
  const [claimEmail, setClaimEmail] = useState('');
  const [claimPassword, setClaimPassword] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Admin creation forms
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [blogTitle, setBlogTitle] = useState('');
  const [blogCategory, setBlogCategory] = useState('Buying Guides');
  const [blogExcerpt, setBlogExcerpt] = useState('');
  const [blogContent, setBlogContent] = useState('');
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings | null>(null);
  const [userFilter, setUserFilter] = useState('');

  useEffect(() => {
    updateSeo({
      title: 'Admin Console – ReSell Marketplace',
      description: 'Platform administration, moderation, category management, and analytics for ReSell.',
    });
  }, [updateSeo]);

  const loadAdminOverview = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<AdminOverview>('/api/admin/overview');
      setOverview(data);
      setSettingsDraft(data.settings);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load admin overview.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    let active = true;
    async function init() {
      if (user?.role === 'admin') {
        await loadAdminOverview();
        return;
      }
      setLoading(true);
      try {
        const status = await apiRequest<{ configured: boolean; viaEnv: boolean }>('/api/admin/status');
        if (active) setAdminStatus(status);
      } catch {
        // ignore
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [user, loadAdminOverview]);

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/admin/claim', {
        method: 'POST',
        body: JSON.stringify({ name: claimName, email: claimEmail, password: claimPassword }),
      });
      setSession(res.token, res.user);
      notify('Administrator account claimed and activated.', 'success');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to claim admin account.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      setSession(res.token, res.user);
      notify('Signed in to Admin Console.', 'success');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid administrator credentials.');
    } finally {
      setAuthBusy(false);
    }
  };

  if (!user || user.role !== 'admin') {
    if (loading || !adminStatus) {
      return (
        <div className="max-w-md mx-auto px-4 py-20">
          <div className="h-72 rounded-2xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] animate-pulse" />
        </div>
      );
    }

    return (
      <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
        <div className="p-7 sm:p-8 rounded-2xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] space-y-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#15803D] dark:text-[#22C55E]">
              <ShieldCheck className="w-4 h-4" />
              <span>{adminStatus.configured ? 'Administrator Authentication' : 'First-Run Admin Setup'}</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-[#18181B] dark:text-[#F4F4F5]">
              {adminStatus.configured ? 'Admin Console Sign-In' : 'Claim Administrator Account'}
            </h1>
            <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
              {adminStatus.configured
                ? adminStatus.viaEnv
                  ? 'Enter the server administrator passcode (or administrator credentials) to unlock the console.'
                  : 'Sign in with your administrator email and password.'
                : 'No administrator account has been configured yet. Create the primary administrator account below to lock setup.'}
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#2A1515] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#DC2626] dark:text-[#FCA5A5]">
              {authError}
            </div>
          )}

          {!adminStatus.configured ? (
            <form onSubmit={handleClaimAdmin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold block">Administrator Name</label>
                <input
                  type="text"
                  required
                  value={claimName}
                  onChange={(e) => setClaimName(e.target.value)}
                  placeholder="Marketplace Admin"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold block">Administrator Email</label>
                <input
                  type="email"
                  required
                  value={claimEmail}
                  onChange={(e) => setClaimEmail(e.target.value)}
                  placeholder="admin@resell.market"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold block">Password (8+ characters)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={claimPassword}
                  onChange={(e) => setClaimPassword(e.target.value)}
                  placeholder="Choose strong admin password"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                />
              </div>
              <button
                type="submit"
                disabled={authBusy}
                className="w-full px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#14532D] text-white disabled:opacity-60"
              >
                {authBusy ? 'Setting up...' : 'Claim Admin Access'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleAdminLogin} className="space-y-4">
              {!adminStatus.viaEnv && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold block">Administrator Email</label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="admin@resell.market"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                  />
                </div>
              )}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold block">
                  {adminStatus.viaEnv ? 'Admin Passcode' : 'Password'}
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder={adminStatus.viaEnv ? 'Enter server ADMIN_PASSCODE' : 'Enter admin password'}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                />
              </div>
              <button
                type="submit"
                disabled={authBusy}
                className="w-full px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#14532D] text-white disabled:opacity-60"
              >
                {authBusy ? 'Verifying...' : 'Sign In to Admin Console'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const handleToggleUserStatus = async (u: User) => {
    try {
      await apiRequest(`/api/admin/users/${u.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: u.status === 'active' ? 'suspended' : 'active' }),
      });
      notify(`Updated ${u.name}'s account status.`, 'success');
      await loadAdminOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update user.', 'error');
    }
  };

  const handleProductModeration = async (productId: number, status: 'available' | 'removed') => {
    try {
      await apiRequest(`/api/admin/products/${productId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      notify(`Listing updated to ${status}.`, 'success');
      await Promise.all([loadAdminOverview(), refreshSiteData()]);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to moderate product.', 'error');
    }
  };

  const handleReportAction = async (reportId: number, status: 'resolved' | 'dismissed') => {
    try {
      await apiRequest(`/api/admin/reports/${reportId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      notify(`Report marked ${status}.`, 'success');
      await loadAdminOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update report.', 'error');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ name: newCatName, description: newCatDesc }),
      });
      setNewCatName('');
      setNewCatDesc('');
      notify('Category added.', 'success');
      await Promise.all([loadAdminOverview(), refreshSiteData()]);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create category.', 'error');
    }
  };

  const handleDeleteCategory = async (id: number) => {
    try {
      await apiRequest(`/api/admin/categories/${id}`, { method: 'DELETE' });
      notify('Category deleted.', 'info');
      await Promise.all([loadAdminOverview(), refreshSiteData()]);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to delete category.', 'error');
    }
  };

  const handleAddBlogPost = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/blog', {
        method: 'POST',
        body: JSON.stringify({
          title: blogTitle,
          category: blogCategory,
          excerpt: blogExcerpt,
          content: blogContent,
          image_url: '/src/assets/images/hero_resell_marketplace_1797141024166.jpg',
        }),
      });
      setBlogTitle('');
      setBlogExcerpt('');
      setBlogContent('');
      notify('Article published to Journal.', 'success');
      await loadAdminOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to publish article.', 'error');
    }
  };

  const handleDeleteBlog = async (id: number) => {
    try {
      await apiRequest(`/api/admin/blog/${id}`, { method: 'DELETE' });
      notify('Article deleted.', 'info');
      await loadAdminOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete article.', 'error');
    }
  };

  const handleResolveMessage = async (id: number) => {
    try {
      await apiRequest(`/api/admin/messages/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'resolved' }),
      });
      notify('Message marked resolved.', 'success');
      await loadAdminOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update message.', 'error');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsDraft) return;
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settingsDraft),
      });
      notify('Platform settings saved.', 'success');
      await Promise.all([loadAdminOverview(), refreshSiteData()]);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save settings.', 'error');
    }
  };

  const sidebarLinks: Array<{ id: AdminTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'overview', label: 'Overview & Analytics', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'users', label: 'Users', icon: <Users className="w-4 h-4" />, badge: overview?.counts.users },
    { id: 'products', label: 'Listings', icon: <Package className="w-4 h-4" />, badge: overview?.counts.products },
    { id: 'reports', label: 'Moderation Reports', icon: <Flag className="w-4 h-4" />, badge: overview?.counts.pendingReports },
    { id: 'categories', label: 'Categories', icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'blog', label: 'Journal CMS', icon: <FileText className="w-4 h-4" /> },
    { id: 'messages', label: 'Contact Inbox', icon: <Mail className="w-4 h-4" />, badge: overview?.counts.unreadMessages },
    { id: 'settings', label: 'Platform Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const maxCategoryCount = Math.max(1, ...(overview?.categoryBreakdown.map((c) => c.count) || [1]));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="pb-6 border-b border-[#E5E5E0] dark:border-[#262A34] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">Administration / {sidebarLinks.find((l) => l.id === tab)?.label}</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#18181B] dark:text-[#F4F4F5] mt-1">
            ReSell Admin Console
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void loadAdminOverview()}
          className="px-4 py-2 rounded-lg text-xs font-medium border border-[#E5E5E0] dark:border-[#2A2F3B] bg-white dark:bg-[#161920] whitespace-nowrap shrink-0"
        >
          Refresh Metrics
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8">
        <aside className="lg:col-span-3 space-y-1">
          {sidebarLinks.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                tab === item.id
                  ? 'bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] text-[#18181B] dark:text-[#F4F4F5]'
                  : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5]'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                {item.icon}
                <span>{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="text-xs tabular-nums font-mono text-[#52525B] dark:text-[#A1A1AA]">{item.badge}</span>
              )}
            </button>
          ))}
        </aside>

        <section className="lg:col-span-9 min-w-0">
          {loading || !overview ? (
            <div className="h-72 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] animate-pulse" />
          ) : tab === 'overview' ? (
            <div className="space-y-8">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34]">
                  <p className="text-xs text-[#71717A]">Active Listings</p>
                  <p className="text-2xl font-display font-bold tabular-nums mt-1">{overview.counts.availableProducts}</p>
                </div>
                <div className="p-4 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34]">
                  <p className="text-xs text-[#71717A]">Inventory Value</p>
                  <p className="text-2xl font-display font-bold tabular-nums mt-1">
                    ₹{overview.counts.totalInventoryValue.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34]">
                  <p className="text-xs text-[#71717A]">Registered Users</p>
                  <p className="text-2xl font-display font-bold tabular-nums mt-1">{overview.counts.users}</p>
                </div>
                <div className="p-4 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34]">
                  <p className="text-xs text-[#71717A]">Buyer Enquiries</p>
                  <p className="text-2xl font-display font-bold tabular-nums mt-1">{overview.counts.enquiries}</p>
                </div>
              </div>

              <div className="p-6 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] space-y-4">
                <h2 className="font-display text-lg font-bold">Category Inventory Breakdown</h2>
                <div className="space-y-3">
                  {overview.categoryBreakdown.map((cat) => (
                    <div key={cat.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#18181B] dark:text-[#F4F4F5]">{cat.name}</span>
                        <span className="tabular-nums font-mono text-[#52525B] dark:text-[#A1A1AA]">
                          {cat.count} items · ₹{Number(cat.value).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#EFECE6] dark:bg-[#232732] overflow-hidden">
                        <div
                          className="h-full bg-[#15803D] dark:bg-[#22C55E] rounded-full"
                          style={{ width: `${Math.round((cat.count / maxCategoryCount) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : tab === 'users' ? (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold">Registered Members</h2>
                <input
                  type="search"
                  value={userFilter}
                  onChange={(e) => setUserFilter(e.target.value)}
                  placeholder="Filter by name or email..."
                  className="px-3.5 py-2 text-xs rounded-lg bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                />
              </div>
              <div className="overflow-x-auto rounded-xl border border-[#E5E5E0] dark:border-[#262A34] bg-white dark:bg-[#161920]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E5E5E0] dark:border-[#262A34] text-[#71717A]">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Member</th>
                      <th className="py-3 px-4 font-semibold">Role</th>
                      <th className="py-3 px-4 font-semibold text-right">Listings</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0EFEA] dark:divide-[#232732]">
                    {overview.users
                      .filter(
                        (u) =>
                          u.name.toLowerCase().includes(userFilter.toLowerCase()) ||
                          u.email.toLowerCase().includes(userFilter.toLowerCase())
                      )
                      .map((u) => (
                        <tr key={u.id}>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-[#18181B] dark:text-[#F4F4F5]">{u.name}</p>
                            <p className="text-[#71717A]">{u.email}</p>
                          </td>
                          <td className="py-3 px-4 capitalize">{u.role}</td>
                          <td className="py-3 px-4 text-right tabular-nums">{u.listing_count ?? 0}</td>
                          <td className="py-3 px-4">
                            <span className={u.status === 'active' ? 'text-[#15803D] dark:text-[#22C55E]' : 'text-[#DC2626]'}>
                              {u.status === 'active' ? 'Active' : 'Suspended'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            {u.id !== user.id && (
                              <button
                                type="button"
                                onClick={() => void handleToggleUserStatus(u)}
                                className="px-3 py-1.5 rounded border border-[#E5E5E0] dark:border-[#2A2F3B] hover:border-[#18181B]"
                              >
                                {u.status === 'active' ? 'Suspend' : 'Activate'}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === 'products' ? (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold">Product Listings Moderation</h2>
              <div className="overflow-x-auto rounded-xl border border-[#E5E5E0] dark:border-[#262A34] bg-white dark:bg-[#161920]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E5E5E0] dark:border-[#262A34] text-[#71717A]">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Product</th>
                      <th className="py-3 px-4 font-semibold">Seller</th>
                      <th className="py-3 px-4 font-semibold text-right">Price</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Moderation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0EFEA] dark:divide-[#232732]">
                    {overview.products.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#18181B] dark:text-[#F4F4F5]">{p.title}</p>
                          <p className="text-[#71717A]">{p.category_name}</p>
                        </td>
                        <td className="py-3 px-4">{p.seller_name}</td>
                        <td className="py-3 px-4 text-right tabular-nums">₹{p.price.toLocaleString('en-IN')}</td>
                        <td className="py-3 px-4 capitalize">{p.status}</td>
                        <td className="py-3 px-4 text-right">
                          {p.status !== 'removed' ? (
                            <button
                              type="button"
                              onClick={() => void handleProductModeration(p.id, 'removed')}
                              className="px-3 py-1.5 rounded border border-[#FECACA] text-[#DC2626] hover:bg-[#FEF2F2]"
                            >
                              Remove
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleProductModeration(p.id, 'available')}
                              className="px-3 py-1.5 rounded border border-[#E5E5E0] text-[#15803D]"
                            >
                              Restore
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === 'reports' ? (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold">Flagged Content Reports</h2>
              {overview.reports.length === 0 ? (
                <div className="p-10 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] text-center text-sm text-[#52525B]">
                  No reports submitted yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {overview.reports.map((r) => (
                    <div
                      key={r.id}
                      className="p-4 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <p className="text-sm font-semibold">{r.product_title}</p>
                        <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">{r.reason}</p>
                        <p className="text-xs text-[#71717A]">Report status: {r.status} · Listing: {r.product_status}</p>
                      </div>
                      {r.status === 'pending' && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleProductModeration(r.product_id, 'removed')}
                            className="px-3 py-1.5 rounded text-xs font-semibold bg-[#DC2626] text-white"
                          >
                            Remove Listing
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleReportAction(r.id, 'dismissed')}
                            className="px-3 py-1.5 rounded text-xs border border-[#E5E5E0] dark:border-[#2A2F3B]"
                          >
                            Dismiss
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : tab === 'categories' ? (
            <div className="space-y-6">
              <form
                onSubmit={handleAddCategory}
                className="p-5 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] space-y-3"
              >
                <h2 className="font-display text-lg font-bold">Add Marketplace Category</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="Category name (e.g., Musical Instruments)"
                    className="px-3.5 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                  />
                  <input
                    type="text"
                    value={newCatDesc}
                    onChange={(e) => setNewCatDesc(e.target.value)}
                    placeholder="Short category description"
                    className="px-3.5 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                  />
                </div>
                <button type="submit" className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#14532D] text-white">
                  Add Category
                </button>
              </form>

              <div className="space-y-2">
                {overview.categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="p-4 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-semibold">{cat.name}</p>
                      <p className="text-xs text-[#71717A]">{cat.description} · {cat.total_products ?? 0} listings</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteCategory(cat.id)}
                      className="p-2 rounded-lg text-[#DC2626] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                      aria-label={`Delete ${cat.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : tab === 'blog' ? (
            <div className="space-y-6">
              <form
                onSubmit={handleAddBlogPost}
                className="p-5 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] space-y-3"
              >
                <h2 className="font-display text-lg font-bold">Publish Journal Article</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={blogTitle}
                    onChange={(e) => setBlogTitle(e.target.value)}
                    placeholder="Article headline"
                    className="px-3.5 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                  />
                  <input
                    type="text"
                    required
                    value={blogCategory}
                    onChange={(e) => setBlogCategory(e.target.value)}
                    placeholder="Category"
                    className="px-3.5 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={blogExcerpt}
                  onChange={(e) => setBlogExcerpt(e.target.value)}
                  placeholder="Short 1-2 sentence excerpt"
                  className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                />
                <textarea
                  required
                  rows={4}
                  value={blogContent}
                  onChange={(e) => setBlogContent(e.target.value)}
                  placeholder="Full article body..."
                  className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                />
                <button type="submit" className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#14532D] text-white">
                  Publish Article
                </button>
              </form>

              <div className="space-y-3">
                {overview.posts.map((post) => (
                  <div
                    key={post.id}
                    className="p-4 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-semibold">{post.title}</p>
                      <p className="text-xs text-[#71717A]">{post.category} · {post.read_time}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteBlog(post.id)}
                      className="p-2 rounded-lg text-[#DC2626] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                      aria-label={`Delete ${post.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : tab === 'messages' ? (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold">Contact Support Messages</h2>
              {overview.messages.length === 0 ? (
                <div className="p-10 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] text-center text-sm text-[#52525B]">
                  No contact submissions yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {overview.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className="p-5 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs text-[#71717A]">
                        <span>{msg.name} ({msg.email})</span>
                        <span className="capitalize">{msg.status}</span>
                      </div>
                      <p className="text-sm font-semibold">{msg.subject}</p>
                      <p className="text-sm text-[#52525B] dark:text-[#D4D4D8]">{msg.message}</p>
                      {msg.status !== 'resolved' && (
                        <button
                          type="button"
                          onClick={() => void handleResolveMessage(msg.id)}
                          className="mt-2 px-3 py-1.5 rounded text-xs font-semibold bg-[#14532D] text-white"
                        >
                          Mark Resolved
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            settingsDraft && (
              <form
                onSubmit={handleSaveSettings}
                className="p-6 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] space-y-4 max-w-xl"
              >
                <h2 className="font-display text-xl font-bold">Marketplace Configuration</h2>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold block">Platform Name</label>
                  <input
                    type="text"
                    value={settingsDraft.site_name}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, site_name: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold block">Support Email</label>
                  <input
                    type="email"
                    value={settingsDraft.support_email}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, support_email: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold block">Announcement Banner</label>
                  <input
                    type="text"
                    value={settingsDraft.announcement}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, announcement: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold block">Commission Rate (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="25"
                      value={settingsDraft.commission_rate}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, commission_rate: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B] tabular-nums"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold block">Allow New Registrations</label>
                    <select
                      value={settingsDraft.allow_registrations}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, allow_registrations: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                    >
                      <option value="true">Enabled</option>
                      <option value="false">Paused</option>
                    </select>
                  </div>
                </div>
                <button type="submit" className="px-5 py-2.5 rounded-lg text-xs font-semibold bg-[#14532D] text-white">
                  Save Settings
                </button>
              </form>
            )
          )}
        </section>
      </div>
    </div>
  );
}
