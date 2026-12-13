import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Flag, Heart, MapPin, Phone, Send, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { Product } from '../types';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';

export function ProductDetailPage({ slug }: { slug: string }) {
  const { user, wishlistIds, toggleWishlist, navigate, notify, updateSeo } = useApp();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  // Enquiry Form State
  const [buyerName, setBuyerName] = useState(user?.name || '');
  const [buyerEmail, setBuyerEmail] = useState(user?.email || '');
  const [offerPrice, setOfferPrice] = useState('');
  const [message, setMessage] = useState('');
  const [sendingEnquiry, setSendingEnquiry] = useState(false);
  const [enquirySent, setEnquirySent] = useState(false);

  // Report Modal State
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [sendingReport, setSendingReport] = useState(false);

  useEffect(() => {
    if (user) {
      setBuyerName(user.name);
      setBuyerEmail(user.email);
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    async function loadProduct() {
      setLoading(true);
      setNotFound(false);
      setEnquirySent(false);
      try {
        const res = await apiRequest<{ product: Product; related: Product[] }>(`/api/products/${encodeURIComponent(slug)}`);
        if (!active) return;
        setProduct(res.product);
        setActiveImageIdx(0);
        setRelated(res.related);
        updateSeo({
          title: `${res.product.title} – ReSell Marketplace`,
          description: res.product.description.slice(0, 155),
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: res.product.title,
            description: res.product.description,
            image: res.product.image_url,
            offers: {
              '@type': 'Offer',
              priceCurrency: 'INR',
              price: String(res.product.price),
              availability:
                res.product.status === 'available'
                  ? 'https://schema.org/InStock'
                  : 'https://schema.org/OutOfStock',
              itemCondition: 'https://schema.org/UsedCondition',
            },
          },
        });
      } catch {
        if (!active) return;
        setNotFound(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadProduct();
    return () => {
      active = false;
    };
  }, [slug, updateSeo]);

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setSendingEnquiry(true);
    try {
      await apiRequest('/api/enquiries', {
        method: 'POST',
        body: JSON.stringify({
          product_id: product.id,
          buyer_name: buyerName,
          buyer_email: buyerEmail,
          offer_price: offerPrice ? Number(offerPrice) : undefined,
          message,
        }),
      });
      setEnquirySent(true);
      setMessage('');
      setOfferPrice('');
      notify('Enquiry sent to seller.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to send enquiry.', 'error');
    } finally {
      setSendingEnquiry(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setSendingReport(true);
    try {
      await apiRequest('/api/reports', {
        method: 'POST',
        body: JSON.stringify({ product_id: product.id, reason: reportReason }),
      });
      setReportOpen(false);
      setReportReason('');
      notify('Thank you. Our moderation team has received this report.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to submit report.', 'error');
    } finally {
      setSendingReport(false);
    }
  };

  const galleryImages = useMemo(() => {
    if (!product) return [];
    const list: string[] = [];
    if (product.image_url) list.push(product.image_url);
    if (product.images_json) {
      try {
        const parsed = JSON.parse(product.images_json);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (typeof item === 'string' && item.trim() && !list.includes(item)) {
              list.push(item);
            }
          }
        }
      } catch {
        // ignore invalid json
      }
    }
    return list;
  }, [product]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 aspect-[4/3] rounded-2xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] animate-pulse" />
          <div className="lg:col-span-5 h-[480px] rounded-2xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] animate-pulse" />
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#18181B] dark:text-[#F4F4F5]">Listing Not Found</h1>
        <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
          This product may have been sold or removed by its seller.
        </p>
        <button
          type="button"
          onClick={() => navigate('/marketplace')}
          className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#14532D] text-white"
        >
          Back to Marketplace
        </button>
      </div>
    );
  }

  const isSaved = wishlistIds.includes(product.id);
  const savings = product.original_price && product.original_price > product.price ? product.original_price - product.price : 0;
  const activeImageUrl = galleryImages[activeImageIdx] || product.image_url;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={() => navigate('/marketplace')}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Marketplace</span>
      </button>

      {/* Contiguous Purchase & Enquiry Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Product Gallery & Description */}
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-3">
            <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden border border-[#E5E5E0] dark:border-[#262A34] bg-white dark:bg-[#161920]">
              <SafeImage src={activeImageUrl} alt={product.title} priority className="w-full h-full object-cover" />
            </div>
            {galleryImages.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                {galleryImages.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    aria-label={`View photo ${idx + 1} of ${product.title}`}
                    className={`aspect-[4/3] rounded-xl overflow-hidden border-2 transition-colors bg-white dark:bg-[#161920] ${
                      idx === activeImageIdx
                        ? 'border-[#14532D] dark:border-[#22C55E]'
                        : 'border-[#E5E5E0] dark:border-[#262A34] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <SafeImage src={imgUrl} alt={`${product.title} thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#18181B] dark:text-[#F4F4F5]">
              Item Description & Condition Notes
            </h2>
            <p className="text-sm sm:text-base text-[#52525B] dark:text-[#D4D4D8] leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
            <div className="pt-4 border-t border-[#F0EFEA] dark:border-[#232732] grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="text-[#71717A] dark:text-[#A1A1AA] block">Condition Grade</span>
                <span className="font-semibold text-[#18181B] dark:text-[#F4F4F5] mt-0.5 block">{product.condition}</span>
              </div>
              <div>
                <span className="text-[#71717A] dark:text-[#A1A1AA] block">Category</span>
                <span className="font-semibold text-[#18181B] dark:text-[#F4F4F5] mt-0.5 block">{product.category_name}</span>
              </div>
              <div>
                <span className="text-[#71717A] dark:text-[#A1A1AA] block">Listing Views</span>
                <span className="font-semibold tabular-nums text-[#18181B] dark:text-[#F4F4F5] mt-0.5 block">{product.views}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Sticky Purchase & Seller Contact Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
          <div className="p-6 sm:p-7 rounded-2xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                <span>{product.category_name}</span>
                <span aria-hidden="true">·</span>
                <span>{product.condition}</span>
                <span aria-hidden="true">·</span>
                <span>{product.status === 'available' ? 'Available Now' : product.status === 'reserved' ? 'Reserved' : 'Sold'}</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#18181B] dark:text-[#F4F4F5] leading-tight">
                {product.title}
              </h1>
            </div>

            <div className="flex items-baseline gap-3 pb-5 border-b border-[#E5E5E0] dark:border-[#262A34]">
              <span className="font-display text-3xl font-bold tabular-nums text-[#18181B] dark:text-[#F4F4F5]">
                ₹{product.price.toLocaleString('en-IN')}
              </span>
              {product.original_price && product.original_price > product.price && (
                <>
                  <span className="text-sm tabular-nums text-[#71717A] line-through">
                    ₹{product.original_price.toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs font-medium text-[#15803D] dark:text-[#22C55E]">
                    Save ₹{savings.toLocaleString('en-IN')}
                  </span>
                </>
              )}
            </div>

            {/* Seller Summary */}
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">Listed by</p>
                <p className="text-sm font-semibold text-[#18181B] dark:text-[#F4F4F5]">{product.seller_name}</p>
                <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>{product.location}</span>
                </p>
                {product.contact_info && (
                  <p className="text-xs text-[#15803D] dark:text-[#4ADE80] font-medium flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    <span>{product.contact_info}</span>
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => void toggleWishlist(product.id)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border border-[#E5E5E0] dark:border-[#2A2F3B] hover:border-[#18181B] dark:hover:border-[#F4F4F5] transition-colors whitespace-nowrap shrink-0"
              >
                <Heart className={`w-4 h-4 ${isSaved ? 'fill-[#15803D] text-[#15803D] dark:fill-[#22C55E] dark:text-[#22C55E]' : ''}`} />
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>
            </div>

            {/* Contact Seller / Make Offer Form */}
            {enquirySent ? (
              <div className="p-4 rounded-xl bg-[#F0FDF4] dark:bg-[#132A1C] border border-[#BBF7D0] dark:border-[#166534] space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#14532D] dark:text-[#4ADE80]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Enquiry Delivered</span>
                </div>
                <p className="text-xs text-[#166534] dark:text-[#BBF7D0]">
                  Your message has been sent to {product.seller_name}. {user ? 'Track replies inside your Dashboard.' : 'Sign in anytime to manage enquiries.'}
                </p>
                <button
                  type="button"
                  onClick={() => setEnquirySent(false)}
                  className="text-xs font-semibold text-[#14532D] dark:text-[#4ADE80] underline"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleEnquirySubmit} className="space-y-3 pt-2 border-t border-[#E5E5E0] dark:border-[#262A34]">
                <h2 className="text-sm font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                  Contact Seller or Submit Offer
                </h2>

                {!user && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      required
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      placeholder="Your name"
                      aria-label="Your name"
                      className="px-3 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                    />
                    <input
                      type="email"
                      required
                      value={buyerEmail}
                      onChange={(e) => setBuyerEmail(e.target.value)}
                      placeholder="you@example.com"
                      aria-label="Your email"
                      className="px-3 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                    />
                  </div>
                )}

                <div>
                  <input
                    type="number"
                    min="1"
                    value={offerPrice}
                    onChange={(e) => setOfferPrice(e.target.value)}
                    placeholder={`Optional offer price (Asking ₹${product.price.toLocaleString('en-IN')})`}
                    aria-label="Optional offer price"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B] tabular-nums"
                  />
                </div>

                <div>
                  <textarea
                    required
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Ask about item condition, battery cycle count, pickup availability, or shipping..."
                    aria-label="Message to seller"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={sendingEnquiry || product.status === 'sold'}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#14532D] hover:bg-[#166534] dark:bg-[#16A34A] dark:hover:bg-[#15803D] text-white transition-colors disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>{product.status === 'sold' ? 'Item Marked as Sold' : sendingEnquiry ? 'Sending...' : 'Send Enquiry to Seller'}</span>
                </button>
              </form>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs text-[#71717A] hover:text-[#DC2626] transition-colors"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Report this listing</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#18181B] dark:text-[#F4F4F5]">Report Listing</h3>
            <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
              Let our moderation team know why this listing violates ReSell guidelines.
            </p>
            <form onSubmit={handleReportSubmit} className="space-y-3">
              <textarea
                required
                rows={3}
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Describe misleading info, prohibited item, or suspicious pricing..."
                className="w-full px-3 py-2 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium border border-[#E5E5E0] dark:border-[#2A2F3B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingReport}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#DC2626] text-white disabled:opacity-60"
                >
                  {sendingReport ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Related Listings */}
      {related.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#E5E5E0] dark:border-[#262A34]">
          <h2 className="font-display text-2xl font-bold text-[#18181B] dark:text-[#F4F4F5] mb-6">
            More in {product.category_name}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
