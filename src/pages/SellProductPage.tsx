import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, ImagePlus, Plus, Trash2, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { Product, ProductCondition, User } from '../types';
import { SafeImage } from '../components/SafeImage';

const DEMO_CUSTOMERS = [
  { name: 'Tanu', email: 'tanu@resell.in', city: 'Bengaluru' },
  { name: 'Yashika', email: 'yashika@resell.in', city: 'Mumbai' },
  { name: 'Vandana', email: 'vandana@resell.in', city: 'New Delhi' },
  { name: 'Vanshika', email: 'vanshika@resell.in', city: 'Pune' },
  { name: 'Tripti', email: 'tripti@resell.in', city: 'Hyderabad' },
];

const CONDITION_OPTIONS: Array<{ value: ProductCondition; hint: string }> = [
  { value: 'New', hint: 'Unused or sealed box' },
  { value: 'Like New', hint: 'Mint condition, no visible wear' },
  { value: 'Good', hint: 'Light everyday use, works 100%' },
  { value: 'Fair', hint: 'Visible wear, fully functional' },
  { value: 'Needs Repair', hint: 'Requires service or parts' },
];

const STUDIO_SAMPLES = [
  { label: 'Electronics', url: '/src/assets/images/product_laptop_macbook_1797141020472.jpg' },
  { label: 'Camera', url: '/src/assets/images/product_camera_mirrorless_1797141020411.jpg' },
  { label: 'Furniture', url: '/src/assets/images/product_chair_ergonomic_1797141020300.jpg' },
  { label: 'Audio', url: '/src/assets/images/product_headphones_studio_1797141021637.jpg' },
  { label: 'Books', url: '/src/assets/images/product_books_collectible_1797141023498.jpg' },
];

const PRIORITY_CATEGORY_NAMES = [
  'Furniture',
  'Electronics',
  'Books',
  'Clothing',
  'Vehicles',
  'Home Appliances',
  'Other',
];

export function SellProductPage() {
  const { user, categories, setSession, refreshSiteData, navigate, notify, updateSeo } = useApp();

  const [productName, setProductName] = useState('');
  const [categoryId, setCategoryId] = useState<number>(0);
  const [images, setImages] = useState<string[]>([]);
  const [sellingPrice, setSellingPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [condition, setCondition] = useState<ProductCondition>('Like New');
  const [description, setDescription] = useState('');
  const [sellerLocation, setSellerLocation] = useState('');
  const [contactInfo, setContactInfo] = useState('');

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [switchingCustomer, setSwitchingCustomer] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    updateSeo({
      title: 'Sell Your Product – ReSell Marketplace',
      description: 'List your second-hand furniture, electronics, books, clothing, vehicles, or home appliances on ReSell at ₹0 listing fee.',
    });
  }, [updateSeo]);

  // Sort categories so the 7 requested categories appear clearly first
  const orderedCategories = [...categories].sort((a, b) => {
    const idxA = PRIORITY_CATEGORY_NAMES.indexOf(a.name);
    const idxB = PRIORITY_CATEGORY_NAMES.indexOf(b.name);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.name.localeCompare(b.name);
  });

  useEffect(() => {
    if (orderedCategories.length > 0 && categoryId === 0) {
      setCategoryId(orderedCategories[0].id);
    }
  }, [orderedCategories, categoryId]);

  useEffect(() => {
    if (user) {
      if (!sellerLocation) setSellerLocation(user.location || '');
      if (!contactInfo) {
        setContactInfo(user.phone ? `${user.phone} · ${user.email}` : user.email);
      }
    }
  }, [user, sellerLocation, contactInfo]);

  const handleQuickCustomerLogin = async (email: string) => {
    setSwitchingCustomer(email);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/demo-customer', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setSession(res.token, res.user);
      setSellerLocation(res.user.location || '');
      setContactInfo(res.user.phone ? `${res.user.phone} · ${res.user.email}` : res.user.email);
      notify(`Signed in as ${res.user.name}. Ready to publish your item.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to sign in customer.', 'error');
    } finally {
      setSwitchingCustomer(null);
    }
  };

  const handleMultiFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (!user) {
      notify('Please sign in first (or pick a customer account above) to upload photos.', 'info');
      return;
    }

    if (images.length + files.length > 8) {
      notify('You can attach up to 8 product photos per listing.', 'error');
      return;
    }

    setUploading(true);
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
          reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
          reader.readAsDataURL(file);
        });
        const res = await apiRequest<{ url: string }>('/api/upload', {
          method: 'POST',
          body: JSON.stringify({ dataUrl }),
        });
        uploadedUrls.push(res.url);
      }
      if (uploadedUrls.length > 0) {
        setImages((prev) => [...prev, ...uploadedUrls].slice(0, 8));
        setErrors((prev) => ({ ...prev, images: '' }));
        notify(`Uploaded ${uploadedUrls.length} product photo${uploadedUrls.length > 1 ? 's' : ''}.`, 'success');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Photo upload failed.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const addSampleImage = (url: string) => {
    if (images.includes(url)) return;
    if (images.length >= 8) {
      notify('Maximum 8 images per listing.', 'info');
      return;
    }
    setImages((prev) => [...prev, url]);
    setErrors((prev) => ({ ...prev, images: '' }));
  };

  const setAsCover = (index: number) => {
    setImages((prev) => {
      const copy = [...prev];
      const [picked] = copy.splice(index, 1);
      return [picked, ...copy];
    });
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const validateForm = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (productName.trim().length < 3) nextErrors.productName = 'Enter a product name (at least 3 characters).';
    if (!categoryId) nextErrors.categoryId = 'Select a product category.';
    if (images.length === 0) nextErrors.images = 'Upload or add at least 1 product image.';
    const priceNum = Number(sellingPrice);
    if (!sellingPrice || !Number.isFinite(priceNum) || priceNum < 1) {
      nextErrors.sellingPrice = 'Enter a valid expected selling price in ₹.';
    }
    if (originalPrice && (!Number.isFinite(Number(originalPrice)) || Number(originalPrice) < priceNum)) {
      nextErrors.originalPrice = 'Original retail price must be greater than or equal to selling price.';
    }
    if (description.trim().length < 10) {
      nextErrors.description = 'Add at least 10 characters describing condition and details.';
    }
    if (sellerLocation.trim().length < 2) {
      nextErrors.sellerLocation = 'Enter your city or neighborhood.';
    }
    if (contactInfo.trim().length < 5) {
      nextErrors.contactInfo = 'Enter phone, WhatsApp, or email contact information.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      notify('Please sign in to publish your listing.', 'error');
      return;
    }
    if (!validateForm()) {
      notify('Please fix the highlighted fields before publishing.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ product: Product }>('/api/products', {
        method: 'POST',
        body: JSON.stringify({
          title: productName.trim(),
          category_id: categoryId,
          price: Number(sellingPrice),
          original_price: originalPrice ? Number(originalPrice) : null,
          condition,
          description: description.trim(),
          location: sellerLocation.trim(),
          contact_info: contactInfo.trim(),
          image_url: images[0],
          image_urls: images,
        }),
      });
      await refreshSiteData();
      notify('Listing published! Now live on Homepage and Marketplace.', 'success');
      navigate(`/product/${res.product.slug}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to publish listing.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5] mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </button>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#18181B] dark:text-[#F4F4F5]">
            Sell Your Product
          </h1>
          <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] mt-1.5">
            Publish your second-hand item at ₹0 listing fee. Listings go live immediately on the homepage and category catalog.
          </p>
        </div>

        {user && (
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="px-4 py-2 rounded-lg text-xs font-medium border border-[#E5E5E0] dark:border-[#2A2F3B] bg-white dark:bg-[#161920] whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            Manage My Listings
          </button>
        )}
      </div>

      {/* Inline Seller Sign-In Banner if not logged in */}
      {!user ? (
        <div className="p-6 rounded-2xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#18181B] dark:text-[#F4F4F5]">
                Choose a Customer Profile or Sign In to Publish
              </h2>
              <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-0.5">
                Listings are linked to your seller account so you can edit, mark as Sold, or reply to buyers anytime.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-[#E5E5E0] dark:border-[#2A2F3B]"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => navigate('/register')}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#14532D] text-white"
              >
                Register
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-[#F0EFEA] dark:border-[#232732]">
            <p className="text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] mb-2.5">
              Quick Sign-In as Customer:
            </p>
            <div className="flex flex-wrap gap-2">
              {DEMO_CUSTOMERS.map((cust) => (
                <button
                  key={cust.email}
                  type="button"
                  disabled={switchingCustomer === cust.email}
                  onClick={() => void handleQuickCustomerLogin(cust.email)}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B] hover:border-[#15803D] dark:hover:border-[#22C55E] transition-colors whitespace-nowrap"
                >
                  {switchingCustomer === cust.email ? `Signing in...` : `${cust.name} · ${cust.city}`}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="px-4 py-3 rounded-xl bg-[#F0FDF4] dark:bg-[#132A1C] border border-[#BBF7D0] dark:border-[#166534] flex items-center justify-between gap-3 text-xs">
          <span className="inline-flex items-center gap-2 font-medium text-[#14532D] dark:text-[#4ADE80]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Publishing as <strong>{user.name}</strong> ({user.email})</span>
          </span>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="text-[#166534] dark:text-[#BBF7D0] underline whitespace-nowrap shrink-0"
          >
            Switch Account
          </button>
        </div>
      )}

      {/* Product Listing Form */}
      <form
        onSubmit={handlePublish}
        noValidate
        className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] space-y-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Product Name */}
          <div className="md:col-span-7 space-y-1.5">
            <label htmlFor="sell-name" className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] block">
              Product Name *
            </label>
            <input
              id="sell-name"
              type="text"
              required
              value={productName}
              onChange={(e) => {
                setProductName(e.target.value);
                if (errors.productName) setErrors((p) => ({ ...p, productName: '' }));
              }}
              placeholder="e.g., Solid Sheesham Study Table or Sony Mirrorless Camera"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
            />
            {errors.productName && <p className="text-xs text-[#DC2626]">{errors.productName}</p>}
          </div>

          {/* Product Category */}
          <div className="md:col-span-5 space-y-1.5">
            <label htmlFor="sell-category" className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] block">
              Product Category *
            </label>
            <select
              id="sell-category"
              value={categoryId}
              onChange={(e) => {
                setCategoryId(Number(e.target.value));
                if (errors.categoryId) setErrors((p) => ({ ...p, categoryId: '' }));
              }}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
            >
              {orderedCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {errors.categoryId && <p className="text-xs text-[#DC2626]">{errors.categoryId}</p>}
          </div>
        </div>

        {/* Upload Multiple Product Images */}
        <div className="space-y-3 pt-2 border-t border-[#F0EFEA] dark:border-[#232732]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <label className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] block">
                Product Images * (Upload Multiple Photos, up to 8)
              </label>
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                First image becomes the cover photo on product cards.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#18181B] dark:bg-[#F4F4F5] text-white dark:text-[#18181B] cursor-pointer hover:opacity-90 transition-opacity whitespace-nowrap shrink-0">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? 'Uploading...' : 'Select Photos'}</span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={handleMultiFileUpload}
                className="hidden"
              />
            </label>
          </div>

          {images.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {images.map((imgUrl, idx) => (
                <div
                  key={`${imgUrl}-${idx}`}
                  className="relative group aspect-[4/3] rounded-xl overflow-hidden border border-[#E5E5E0] dark:border-[#2A2F3B] bg-[#F2F1EC] dark:bg-[#1D212A]"
                >
                  <SafeImage src={imgUrl} alt={`Upload preview ${idx + 1}`} className="w-full h-full object-cover" />
                  <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/75 via-black/40 to-transparent flex items-center justify-between gap-1 text-[11px] text-white">
                    {idx === 0 ? (
                      <span className="font-semibold px-1">Cover Photo</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setAsCover(idx)}
                        className="px-1.5 py-0.5 rounded bg-white/20 hover:bg-white/30"
                      >
                        Set Cover
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      aria-label="Remove uploaded photo"
                      className="p-1 rounded bg-black/50 hover:bg-[#DC2626] text-white"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-6 rounded-xl border border-dashed border-[#D4D4D8] dark:border-[#3F3F46] bg-[#F9F9F7] dark:bg-[#0F1115] text-center space-y-2">
              <ImagePlus className="w-6 h-6 mx-auto text-[#71717A]" />
              <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
                Upload JPEG, PNG, or WebP photos from your device—or quick-attach studio sample photos below:
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-[#71717A] mr-1">Quick sample photos:</span>
            {STUDIO_SAMPLES.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => addSampleImage(s.url)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs border border-[#E5E5E0] dark:border-[#2A2F3B] hover:border-[#15803D] transition-colors"
              >
                <Plus className="w-3 h-3" />
                <span>{s.label}</span>
              </button>
            ))}
          </div>
          {errors.images && <p className="text-xs text-[#DC2626]">{errors.images}</p>}
        </div>

        {/* Expected Selling Price & Optional Original Price */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-[#F0EFEA] dark:border-[#232732]">
          <div className="space-y-1.5">
            <label htmlFor="sell-price" className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] block">
              Expected Selling Price (₹) *
            </label>
            <input
              id="sell-price"
              type="number"
              required
              min="1"
              value={sellingPrice}
              onChange={(e) => {
                setSellingPrice(e.target.value);
                if (errors.sellingPrice) setErrors((p) => ({ ...p, sellingPrice: '' }));
              }}
              placeholder="e.g., 18500"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#15803D]"
            />
            {errors.sellingPrice && <p className="text-xs text-[#DC2626]">{errors.sellingPrice}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="sell-original" className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] block">
              Original Retail Price (₹ Optional)
            </label>
            <input
              id="sell-original"
              type="number"
              min="1"
              value={originalPrice}
              onChange={(e) => {
                setOriginalPrice(e.target.value);
                if (errors.originalPrice) setErrors((p) => ({ ...p, originalPrice: '' }));
              }}
              placeholder="e.g., 34000"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#15803D]"
            />
            {errors.originalPrice && <p className="text-xs text-[#DC2626]">{errors.originalPrice}</p>}
          </div>
        </div>

        {/* Product Condition Segmented Selector */}
        <div className="space-y-2 pt-2 border-t border-[#F0EFEA] dark:border-[#232732]">
          <label className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] block">
            Product Condition *
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {CONDITION_OPTIONS.map((opt) => {
              const active = condition === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setCondition(opt.value)}
                  className={`p-3 rounded-xl text-left border transition-colors ${
                    active
                      ? 'border-[#14532D] bg-[#F0FDF4] dark:bg-[#132A1C] dark:border-[#22C55E]'
                      : 'border-[#E5E5E0] dark:border-[#2A2F3B] bg-[#F9F9F7] dark:bg-[#0F1115] hover:border-[#A1A1AA]'
                  }`}
                >
                  <span className="text-xs font-semibold block text-[#18181B] dark:text-[#F4F4F5]">{opt.value}</span>
                  <span className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] block mt-0.5 leading-snug">{opt.hint}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Product Description */}
        <div className="space-y-1.5 pt-2 border-t border-[#F0EFEA] dark:border-[#232732]">
          <div className="flex items-center justify-between">
            <label htmlFor="sell-desc" className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] block">
              Product Description *
            </label>
            <span className="text-[11px] tabular-nums text-[#71717A]">{description.length} / 3000</span>
          </div>
          <textarea
            id="sell-desc"
            required
            rows={4}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (errors.description) setErrors((p) => ({ ...p, description: '' }));
            }}
            placeholder="Share age of the item, included accessories/bill, cosmetic wear, dimensions, and pickup preferences..."
            className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
          />
          {errors.description && <p className="text-xs text-[#DC2626]">{errors.description}</p>}
        </div>

        {/* Seller Location & Contact Information */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-[#F0EFEA] dark:border-[#232732]">
          <div className="space-y-1.5">
            <label htmlFor="sell-location" className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] block">
              Seller Location *
            </label>
            <input
              id="sell-location"
              type="text"
              required
              value={sellerLocation}
              onChange={(e) => {
                setSellerLocation(e.target.value);
                if (errors.sellerLocation) setErrors((p) => ({ ...p, sellerLocation: '' }));
              }}
              placeholder="e.g., Indiranagar, Bengaluru"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
            />
            {errors.sellerLocation && <p className="text-xs text-[#DC2626]">{errors.sellerLocation}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="sell-contact" className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] block">
              Contact Information *
            </label>
            <input
              id="sell-contact"
              type="text"
              required
              value={contactInfo}
              onChange={(e) => {
                setContactInfo(e.target.value);
                if (errors.contactInfo) setErrors((p) => ({ ...p, contactInfo: '' }));
              }}
              placeholder="e.g., +91 98102 45120 or WhatsApp / Email"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
            />
            {errors.contactInfo && <p className="text-xs text-[#DC2626]">{errors.contactInfo}</p>}
          </div>
        </div>

        {/* Publish Listing Bar */}
        <div className="pt-4 border-t border-[#E5E5E0] dark:border-[#262A34] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
            Published items appear automatically on the Homepage and Category Catalog.
          </p>
          <button
            type="submit"
            disabled={submitting || uploading}
            className="px-6 py-3 rounded-lg text-sm font-semibold bg-[#14532D] hover:bg-[#166534] dark:bg-[#16A34A] dark:hover:bg-[#15803D] text-white transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {submitting ? 'Publishing Listing...' : 'Publish Listing'}
          </button>
        </div>
      </form>
    </div>
  );
}
