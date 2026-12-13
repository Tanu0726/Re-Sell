import React, { useCallback, useEffect, useState } from 'react';
import { Package, Heart, MessageSquare, User as UserIcon, Plus, Pencil, Trash2, Upload, LogOut, Send } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { Enquiry, Product, ProductCondition, ProductStatus, User } from '../types';
import { SafeImage } from '../components/SafeImage';

type DashboardTab = 'listings' | 'inbox' | 'wishlist' | 'sent' | 'profile';

const PRESET_IMAGES = [
  { label: 'Laptop', url: '/src/assets/images/product_laptop_macbook_1797141020472.jpg' },
  { label: 'Camera', url: '/src/assets/images/product_camera_mirrorless_1797141020411.jpg' },
  { label: 'Furniture', url: '/src/assets/images/product_chair_ergonomic_1797141020300.jpg' },
  { label: 'Headphones', url: '/src/assets/images/product_headphones_studio_1797141021637.jpg' },
  { label: 'Books', url: '/src/assets/images/product_books_collectible_1797141023498.jpg' },
];

export function DashboardPage() {
  const { user, categories, currentPath, navigate, logout, refreshUser, refreshSiteData, toggleWishlist, notify, updateSeo } = useApp();
  const params = new URLSearchParams(currentPath.split('?')[1] || '');
  const initialTab = (params.get('tab') as DashboardTab) || 'listings';

  const [tab, setTab] = useState<DashboardTab>(initialTab);
  const [myListings, setMyListings] = useState<Product[]>([]);
  const [wishlistItems, setWishlistItems] = useState<Product[]>([]);
  const [receivedEnquiries, setReceivedEnquiries] = useState<Enquiry[]>([]);
  const [sentEnquiries, setSentEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);

  // Listing Form Modal
  const [editorOpen, setEditorOpen] = useState(params.get('new') === '1');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState<number>(categories[0]?.id || 1);
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [condition, setCondition] = useState<ProductCondition>('Like New');
  const [location, setLocation] = useState(user?.location || '');
  const [contactInfo, setContactInfo] = useState(user?.phone ? `${user.phone} · ${user.email}` : user?.email || '');
  const [galleryImages, setGalleryImages] = useState<string[]>([PRESET_IMAGES[0].url]);
  const [description, setDescription] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingListing, setSavingListing] = useState(false);

  // Reply state
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [replyingId, setReplyingId] = useState<number | null>(null);

  // Profile form state
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [profileLocation, setProfileLocation] = useState(user?.location || '');
  const [profileBio, setProfileBio] = useState(user?.bio || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    updateSeo({
      title: 'Member Dashboard – ReSell Marketplace',
      description: 'Manage your second-hand listings, buyer enquiries, wishlist, and profile on ReSell.',
    });
  }, [updateSeo]);

  useEffect(() => {
    if (categories.length > 0 && !editingProduct) {
      setCategoryId((prev) => prev || categories[0].id);
    }
  }, [categories, editingProduct]);

  useEffect(() => {
    if (user) {
      setProfileName(user.name);
      setProfilePhone(user.phone || '');
      setProfileLocation(user.location || '');
      setProfileBio(user.bio || '');
      if (!location) setLocation(user.location || '');
    }
  }, [user, location]);

  const loadDashboardData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [prodRes, wishRes, enqRes] = await Promise.all([
        apiRequest<{ products: Product[] }>(`/api/products?sellerId=${user.id}&limit=48`),
        apiRequest<{ items: Product[] }>('/api/wishlist'),
        apiRequest<{ received: Enquiry[]; sent: Enquiry[] }>('/api/enquiries'),
      ]);
      setMyListings(prodRes.products);
      setWishlistItems(wishRes.items);
      setReceivedEnquiries(enqRes.received);
      setSentEnquiries(enqRes.sent);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load dashboard data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, notify]);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#18181B] dark:text-[#F4F4F5]">Sign in to access your Dashboard</h1>
        <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
          Upload second-hand products, manage your wishlist, and respond to buyer enquiries in one workspace.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#14532D] text-white"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => navigate('/register')}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold border border-[#E5E5E0] dark:border-[#2A2F3B]"
          >
            Create Account
          </button>
        </div>
      </div>
    );
  }

  const parseProductGallery = (prod: Product): string[] => {
    const list: string[] = [];
    if (prod.image_url) list.push(prod.image_url);
    if (prod.images_json) {
      try {
        const parsed = JSON.parse(prod.images_json);
        if (Array.isArray(parsed)) {
          for (const url of parsed) {
            if (typeof url === 'string' && url.trim() && !list.includes(url)) {
              list.push(url);
            }
          }
        }
      } catch {
        // ignore invalid json
      }
    }
    return list.length > 0 ? list : [PRESET_IMAGES[0].url];
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setTitle('');
    setCategoryId(categories[0]?.id || 1);
    setPrice('');
    setOriginalPrice('');
    setCondition('Like New');
    setLocation(user.location || 'Bengaluru, Karnataka');
    setContactInfo(user.phone ? `${user.phone} · ${user.email}` : user.email);
    setGalleryImages([PRESET_IMAGES[0].url]);
    setDescription('');
    setEditorOpen(true);
  };

  const openEditModal = (prod: Product) => {
    setEditingProduct(prod);
    setTitle(prod.title);
    setCategoryId(prod.category_id);
    setPrice(String(prod.price));
    setOriginalPrice(prod.original_price ? String(prod.original_price) : '');
    setCondition(prod.condition);
    setLocation(prod.location);
    setContactInfo(prod.contact_info || (user.phone ? `${user.phone} · ${user.email}` : user.email));
    setGalleryImages(parseProductGallery(prod));
    setDescription(prod.description);
    setEditorOpen(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    if (galleryImages.length + files.length > 8) {
      notify('You can attach up to 8 photos per listing.', 'error');
      return;
    }
    setUploadingPhoto(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        if (file.size > 2.5 * 1024 * 1024) {
          notify(`${file.name} exceeds 2.5 MB and was skipped.`, 'error');
          continue;
        }
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('Failed to read image file'));
          reader.readAsDataURL(file);
        });
        const res = await apiRequest<{ url: string }>('/api/upload', {
          method: 'POST',
          body: JSON.stringify({ dataUrl }),
        });
        uploadedUrls.push(res.url);
      }
      if (uploadedUrls.length > 0) {
        setGalleryImages((prev) => [...prev, ...uploadedUrls].slice(0, 8));
        notify(`Uploaded ${uploadedUrls.length} photo${uploadedUrls.length > 1 ? 's' : ''}.`, 'success');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Photo upload failed.', 'error');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleSaveListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (galleryImages.length === 0) {
      notify('Please keep at least one product image.', 'error');
      return;
    }
    setSavingListing(true);
    try {
      const payload = {
        title,
        category_id: categoryId,
        price: Number(price),
        original_price: originalPrice ? Number(originalPrice) : null,
        condition,
        location,
        contact_info: contactInfo.trim(),
        image_url: galleryImages[0],
        image_urls: galleryImages,
        description,
      };
      if (editingProduct) {
        await apiRequest(`/api/products/${editingProduct.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        notify('Listing updated.', 'success');
      } else {
        await apiRequest('/api/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify('Product published to marketplace!', 'success');
      }
      setEditorOpen(false);
      await Promise.all([loadDashboardData(), refreshSiteData()]);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save listing.', 'error');
    } finally {
      setSavingListing(false);
    }
  };

  const handleStatusChange = async (productId: number, status: ProductStatus) => {
    try {
      await apiRequest(`/api/products/${productId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      notify(`Listing marked as ${status}.`, 'success');
      await Promise.all([loadDashboardData(), refreshSiteData()]);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update status.', 'error');
    }
  };

  const handleDeleteListing = async (productId: number) => {
    try {
      await apiRequest(`/api/products/${productId}`, { method: 'DELETE' });
      notify('Listing deleted.', 'info');
      await Promise.all([loadDashboardData(), refreshSiteData()]);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete listing.', 'error');
    }
  };

  const handleSendReply = async (enquiryId: number) => {
    const replyText = (replyDrafts[enquiryId] || '').trim();
    if (!replyText) return;
    setReplyingId(enquiryId);
    try {
      await apiRequest(`/api/enquiries/${enquiryId}/reply`, {
        method: 'PATCH',
        body: JSON.stringify({ reply: replyText, status: 'replied' }),
      });
      notify('Reply sent to buyer.', 'success');
      setReplyDrafts((prev) => ({ ...prev, [enquiryId]: '' }));
      await loadDashboardData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to send reply.', 'error');
    } finally {
      setReplyingId(null);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiRequest<{ user: User }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name: profileName,
          phone: profilePhone,
          location: profileLocation,
          bio: profileBio,
          currentPassword: currentPassword || undefined,
          newPassword: newPassword || undefined,
        }),
      });
      setCurrentPassword('');
      setNewPassword('');
      await refreshUser();
      notify('Profile settings saved.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const navItems: Array<{ id: DashboardTab; label: string; count?: number; icon: React.ReactNode }> = [
    { id: 'listings', label: 'My Listings', count: myListings.length, icon: <Package className="w-4 h-4" /> },
    { id: 'inbox', label: 'Seller Inbox', count: receivedEnquiries.length, icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'wishlist', label: 'Saved Wishlist', count: wishlistItems.length, icon: <Heart className="w-4 h-4" /> },
    { id: 'sent', label: 'Sent Enquiries', count: sentEnquiries.length, icon: <Send className="w-4 h-4" /> },
    { id: 'profile', label: 'Profile & Security', icon: <UserIcon className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Top Workspace Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E5E0] dark:border-[#262A34]">
        <div>
          <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">Member Workspace · {user.email}</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#18181B] dark:text-[#F4F4F5] mt-1">
            Welcome, {user.name}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#14532D] hover:bg-[#166534] dark:bg-[#16A34A] dark:hover:bg-[#15803D] text-white whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Listing</span>
          </button>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border border-[#E5E5E0] dark:border-[#2A2F3B] text-[#52525B] dark:text-[#D4D4D8] hover:text-[#18181B] dark:hover:text-[#F4F4F5] whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8">
        <aside className="lg:col-span-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                tab === item.id
                  ? 'bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] text-[#18181B] dark:text-[#F4F4F5] shadow-xs'
                  : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5]'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                {item.icon}
                <span>{item.label}</span>
              </span>
              {item.count !== undefined && (
                <span className="text-xs tabular-nums text-[#71717A] dark:text-[#A1A1AA]">{item.count}</span>
              )}
            </button>
          ))}
        </aside>

        <section className="lg:col-span-9 min-w-0">
          {loading ? (
            <div className="h-64 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] animate-pulse" />
          ) : tab === 'listings' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-[#18181B] dark:text-[#F4F4F5]">My Product Listings</h2>
                <span className="text-xs tabular-nums text-[#71717A]">{myListings.length} total</span>
              </div>

              {myListings.length === 0 ? (
                <div className="p-10 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] text-center space-y-3">
                  <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
                    You haven&apos;t uploaded any second-hand items yet.
                  </p>
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#14532D] text-white"
                  >
                    Create Your First Listing
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {myListings.map((prod) => (
                    <div
                      key={prod.id}
                      className="p-4 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-20 h-16 rounded-lg overflow-hidden bg-[#EFECE6] dark:bg-[#1D212A] shrink-0">
                          <SafeImage src={prod.image_url} alt={prod.title} className="w-full h-full object-cover" />
                        </div>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => navigate(`/product/${prod.slug}`)}
                            className="font-semibold text-sm text-[#18181B] dark:text-[#F4F4F5] hover:underline truncate block text-left"
                          >
                            {prod.title}
                          </button>
                          <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mt-0.5 tabular-nums">
                            ₹{prod.price.toLocaleString('en-IN')} · {prod.condition} · {prod.views} views
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          aria-label={`Availability for ${prod.title}`}
                          value={prod.status}
                          onChange={(e) => void handleStatusChange(prod.id, e.target.value as ProductStatus)}
                          className="px-2.5 py-1.5 text-xs rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                        >
                          <option value="available">Available</option>
                          <option value="reserved">Reserved</option>
                          <option value="sold">Sold</option>
                        </select>
                        {prod.status !== 'sold' && (
                          <button
                            type="button"
                            onClick={() => void handleStatusChange(prod.id, 'sold')}
                            className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#E5E5E0] dark:border-[#2A2F3B] hover:border-[#15803D] text-[#14532D] dark:text-[#4ADE80] whitespace-nowrap"
                          >
                            Mark Sold
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(prod)}
                          aria-label={`Edit ${prod.title}`}
                          className="p-2 rounded-lg border border-[#E5E5E0] dark:border-[#2A2F3B] hover:border-[#18181B]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteListing(prod.id)}
                          aria-label={`Delete ${prod.title}`}
                          className="p-2 rounded-lg border border-[#E5E5E0] dark:border-[#2A2F3B] text-[#DC2626] hover:bg-[#FEF2F2] dark:hover:bg-[#2A1515]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : tab === 'inbox' ? (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-[#18181B] dark:text-[#F4F4F5]">Buyer Enquiries Received</h2>
              {receivedEnquiries.length === 0 ? (
                <div className="p-10 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] text-center">
                  <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">No buyer enquiries have arrived yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {receivedEnquiries.map((enq) => (
                    <div
                      key={enq.id}
                      className="p-5 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                        <span>
                          From <strong className="text-[#18181B] dark:text-[#F4F4F5]">{enq.buyer_name}</strong> ({enq.buyer_email})
                        </span>
                        <span className="tabular-nums">
                          {enq.offer_price ? `Offer: ₹${enq.offer_price.toLocaleString('en-IN')} · ` : ''}Status: {enq.status}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate(`/product/${enq.product_slug}`)}
                        className="text-sm font-semibold text-[#15803D] dark:text-[#22C55E] hover:underline"
                      >
                        {enq.product_title}
                      </button>
                      <p className="text-sm text-[#18181B] dark:text-[#E4E4E7]">{enq.message}</p>

                      {enq.seller_reply ? (
                        <div className="p-3 rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#262A34] text-xs">
                          <span className="font-semibold text-[#18181B] dark:text-[#F4F4F5]">Your Reply: </span>
                          <span className="text-[#52525B] dark:text-[#A1A1AA]">{enq.seller_reply}</span>
                        </div>
                      ) : (
                        <div className="flex gap-2 pt-2">
                          <input
                            type="text"
                            value={replyDrafts[enq.id] || ''}
                            onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [enq.id]: e.target.value }))}
                            placeholder="Write a reply to the buyer..."
                            className="flex-1 px-3 py-2 text-xs rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                          />
                          <button
                            type="button"
                            disabled={replyingId === enq.id}
                            onClick={() => void handleSendReply(enq.id)}
                            className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#14532D] text-white whitespace-nowrap shrink-0"
                          >
                            {replyingId === enq.id ? 'Sending...' : 'Send Reply'}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : tab === 'wishlist' ? (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-[#18181B] dark:text-[#F4F4F5]">Saved Wishlist</h2>
              {wishlistItems.length === 0 ? (
                <div className="p-10 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] text-center space-y-3">
                  <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">Your wishlist is empty.</p>
                  <button
                    type="button"
                    onClick={() => navigate('/marketplace')}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#14532D] text-white"
                  >
                    Browse Marketplace
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {wishlistItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-16 h-14 rounded-lg overflow-hidden shrink-0 bg-[#EFECE6]">
                          <SafeImage src={item.image_url} alt={item.title} className="w-full h-full object-cover" />
                        </div>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => navigate(`/product/${item.slug}`)}
                            className="text-sm font-semibold text-[#18181B] dark:text-[#F4F4F5] hover:underline truncate block text-left"
                          >
                            {item.title}
                          </button>
                          <p className="text-xs text-[#71717A] tabular-nums">₹{item.price.toLocaleString('en-IN')} · {item.condition}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void toggleWishlist(item.id).then(loadDashboardData)}
                        className="text-xs font-medium text-[#DC2626] hover:underline shrink-0"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : tab === 'sent' ? (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-[#18181B] dark:text-[#F4F4F5]">Sent Buyer Enquiries</h2>
              {sentEnquiries.length === 0 ? (
                <div className="p-10 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] text-center">
                  <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">You haven&apos;t contacted any sellers yet.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {sentEnquiries.map((enq) => (
                    <div
                      key={enq.id}
                      className="p-5 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs text-[#71717A]">
                        <span>To {enq.seller_name}</span>
                        <span>Status: {enq.status}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate(`/product/${enq.product_slug}`)}
                        className="text-sm font-semibold text-[#18181B] dark:text-[#F4F4F5] hover:underline"
                      >
                        {enq.product_title}
                      </button>
                      <p className="text-sm text-[#52525B] dark:text-[#D4D4D8]">{enq.message}</p>
                      {enq.seller_reply && (
                        <div className="p-3 rounded-lg bg-[#F0FDF4] dark:bg-[#132A1C] border border-[#BBF7D0] dark:border-[#166534] text-xs">
                          <strong>Seller Reply: </strong>
                          {enq.seller_reply}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="p-6 sm:p-8 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] space-y-6">
              <h2 className="font-display text-xl font-bold text-[#18181B] dark:text-[#F4F4F5]">Profile & Password Settings</h2>
              <form onSubmit={handleProfileSave} className="space-y-4 max-w-xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold block">Full Name</label>
                    <input
                      type="text"
                      required
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold block">Phone</label>
                    <input
                      type="text"
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold block">City / Pickup Area</label>
                  <input
                    type="text"
                    value={profileLocation}
                    onChange={(e) => setProfileLocation(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold block">Seller Bio</label>
                  <textarea
                    rows={3}
                    value={profileBio}
                    onChange={(e) => setProfileBio(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                  />
                </div>

                <div className="pt-4 border-t border-[#E5E5E0] dark:border-[#262A34] space-y-3">
                  <p className="text-xs font-semibold text-[#52525B] dark:text-[#A1A1AA]">Change Password (Optional)</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Current password"
                      className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                    />
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New password (8+ chars)"
                      className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-5 py-2.5 rounded-lg text-xs font-semibold bg-[#14532D] text-white disabled:opacity-60"
                >
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            </div>
          )}
        </section>
      </div>

      {/* Create / Edit Listing Modal */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto" role="dialog" aria-modal="true">
          <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] p-6 sm:p-7 space-y-5 my-8">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#18181B] dark:text-[#F4F4F5]">
                {editingProduct ? 'Edit Product Listing' : 'Upload New Second-Hand Listing'}
              </h2>
              <button type="button" onClick={() => setEditorOpen(false)} className="text-xs text-[#71717A] hover:text-[#18181B]">
                Close
              </button>
            </div>

            <form onSubmit={handleSaveListing} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold block">Product Title</label>
                <input
                  type="text"
                  required
                  minLength={4}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., 14-inch Aluminum Laptop (16GB RAM, 512GB SSD)"
                  className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold block">Category</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold block">Condition</label>
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value as ProductCondition)}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                  >
                    <option value="New">New</option>
                    <option value="Like New">Like New</option>
                    <option value="Excellent">Excellent</option>
                    <option value="Good">Good</option>
                    <option value="Fair">Fair</option>
                    <option value="Needs Repair">Needs Repair</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold block">City / Location</label>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Indiranagar, Bengaluru"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold block">Asking Price (₹)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="25000"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B] tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold block">Original Price (₹ Opt.)</label>
                  <input
                    type="number"
                    min="1"
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    placeholder="49900"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B] tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold block">Contact Information</label>
                  <input
                    type="text"
                    value={contactInfo}
                    onChange={(e) => setContactInfo(e.target.value)}
                    placeholder="+91 98102 45120"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="text-xs font-semibold block">Product Photos ({galleryImages.length}/8)</label>
                {galleryImages.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                    {galleryImages.map((imgUrl, idx) => (
                      <div
                        key={`${imgUrl}-${idx}`}
                        className="relative aspect-[4/3] rounded-lg overflow-hidden border border-[#E5E5E0] dark:border-[#2A2F3B] bg-[#EFECE6] dark:bg-[#1D212A]"
                      >
                        <SafeImage src={imgUrl} alt={`Listing preview ${idx + 1}`} className="w-full h-full object-cover" />
                        <div className="absolute inset-x-0 bottom-0 p-1 bg-black/65 flex items-center justify-between text-[10px] text-white">
                          <span>{idx === 0 ? 'Cover' : `#${idx + 1}`}</span>
                          <button
                            type="button"
                            onClick={() => setGalleryImages((prev) => prev.filter((_, i) => i !== idx))}
                            aria-label="Remove photo"
                            className="px-1 rounded bg-[#DC2626] text-white"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border border-[#E5E5E0] dark:border-[#2A2F3B] cursor-pointer hover:border-[#18181B]">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingPhoto ? 'Uploading...' : 'Upload JPEG / PNG / WebP'}</span>
                    <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={handlePhotoUpload} className="hidden" />
                  </label>
                  <span className="text-xs text-[#71717A]">or add studio sample:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {PRESET_IMAGES.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          if (!galleryImages.includes(p.url) && galleryImages.length < 8) {
                            setGalleryImages((prev) => [...prev, p.url]);
                          }
                        }}
                        className={`px-2.5 py-1 rounded text-xs border ${
                          galleryImages.includes(p.url)
                            ? 'border-[#15803D] bg-[#F0FDF4] dark:bg-[#132A1C] text-[#14532D] dark:text-[#4ADE80]'
                            : 'border-[#E5E5E0] dark:border-[#2A2F3B]'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold block">Description & Condition Details</label>
                <textarea
                  required
                  minLength={10}
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe age, battery or mechanical condition, included accessories, and pickup options..."
                  className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium border border-[#E5E5E0] dark:border-[#2A2F3B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingListing}
                  className="px-5 py-2 rounded-lg text-xs font-semibold bg-[#14532D] text-white disabled:opacity-60"
                >
                  {savingListing ? 'Saving...' : editingProduct ? 'Save Changes' : 'Publish Listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
