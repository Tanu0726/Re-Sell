import React, { useEffect, useState } from 'react';
import { ArrowRight, Search, ShieldCheck, Repeat, MessageSquare, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { BlogPost, Product } from '../types';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';

export function HomePage() {
  const { categories, settings, stats, user, navigate, updateSeo } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    updateSeo({
      title: 'ReSell – Curated Second-Hand Marketplace',
      description:
        'Buy and sell pre-owned laptops, cameras, furniture, audio gear, and books directly with verified community members on ReSell.',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'ReSell',
        url: window.location.origin,
        description: 'Second-hand marketplace for electronics, furniture, and books.',
      },
    });
  }, [updateSeo]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [prodRes, blogRes] = await Promise.all([
          apiRequest<{ products: Product[] }>(`/api/products?category=${encodeURIComponent(selectedCategory)}&limit=6`),
          apiRequest<{ posts: BlogPost[] }>('/api/blog'),
        ]);
        if (!active) return;
        setProducts(prodRes.products);
        setPosts(blogRes.posts.slice(0, 3));
      } catch {
        // fail gracefully
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [selectedCategory]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/marketplace?q=${encodeURIComponent(q)}` : '/marketplace');
  };

  return (
    <div>
      {/* Optional Announcement Strip (<= 40px) */}
      {settings.announcement && (
        <div className="bg-[#14532D] dark:bg-[#132A1C] text-white text-xs py-2 px-4 text-center">
          <p className="max-w-7xl mx-auto truncate">{settings.announcement}</p>
        </div>
      )}

      {/* Hero Split Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2 space-y-8">
            <div className="space-y-5">
              <p className="text-xs font-medium tracking-wide text-[#52525B] dark:text-[#A1A1AA]">
                Verified Peer-to-Peer Resale · Direct Buyer & Seller Marketplace
              </p>
              <h1
                className="font-display font-bold tracking-tight text-[#18181B] dark:text-[#F4F4F5] text-balance leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.65rem)' }}
              >
                Quality gear deserves a second chapter.
              </h1>
              <p className="text-base sm:text-lg text-[#52525B] dark:text-[#A1A1AA] leading-relaxed max-w-xl">
                Buy gently used laptops, cameras, solid-wood furniture, and studio audio directly from owners—or list items you no longer need in minutes.
              </p>

              <form onSubmit={handleHeroSearch} className="flex flex-col sm:flex-row gap-2.5 pt-2 max-w-xl">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search laptops, cameras, chairs, books..."
                    aria-label="Search marketplace items"
                    className="w-full pl-10 pr-4 py-3 text-sm rounded-lg bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#2A2F3B] text-[#18181B] dark:text-[#F4F4F5] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-3 rounded-lg text-sm font-semibold bg-[#14532D] hover:bg-[#166534] dark:bg-[#16A34A] dark:hover:bg-[#15803D] text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Search Items
                </button>
              </form>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('/marketplace')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#18181B] dark:bg-[#F4F4F5] text-white dark:text-[#18181B] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                <span>Browse Marketplace</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/sell')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold border border-[#E5E5E0] dark:border-[#2A2F3B] bg-white dark:bg-[#161920] text-[#18181B] dark:text-[#F4F4F5] hover:border-[#18181B] dark:hover:border-[#F4F4F5] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Sell an Item</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[300px] lg:min-h-[440px] rounded-2xl overflow-hidden border border-[#E5E5E0] dark:border-[#262A34] bg-[#EFECE6] dark:bg-[#161920]">
              <SafeImage
                src="/src/assets/images/hero_resell_marketplace_1797141024166.jpg"
                alt="Curated pre-owned laptop, camera, hardcover books, headphones, and walnut chair"
                priority
                className="w-full h-full lg:h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Proof & Metrics Strip */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4 pt-8 border-t border-[#E5E5E0] dark:border-[#262A34]">
          <div className="p-4 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34]">
            <p className="text-2xl font-display font-bold tabular-nums text-[#18181B] dark:text-[#F4F4F5]">
              {stats.activeListings}
            </p>
            <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-1">Active verified listings live now</p>
          </div>
          <div className="p-4 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34]">
            <p className="text-2xl font-display font-bold tabular-nums text-[#18181B] dark:text-[#F4F4F5]">
              {settings.commission_rate || '0'}%
            </p>
            <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-1">Platform listing fee for individuals</p>
          </div>
          <div className="p-4 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34]">
            <p className="text-2xl font-display font-bold tabular-nums text-[#18181B] dark:text-[#F4F4F5]">
              42–55%
            </p>
            <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-1">Average buyer savings vs. retail price</p>
          </div>
          <div className="p-4 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34]">
            <p className="text-2xl font-display font-bold tabular-nums text-[#18181B] dark:text-[#F4F4F5]">
              {stats.categoriesCount}
            </p>
            <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-1">Curated second-hand product categories</p>
          </div>
        </div>
      </section>

      {/* Featured Marketplace Collection */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-[#E5E5E0] dark:border-[#262A34]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#18181B] dark:text-[#F4F4F5]">
              Featured Marketplace Listings
            </h2>
            <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] mt-1.5">
              Inspect condition grades, compare original retail value, and contact sellers directly.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#EFECE6] dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-white dark:bg-[#232834] text-[#18181B] dark:text-[#F4F4F5] shadow-sm'
                  : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5]'
              }`}
            >
              All Items
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  selectedCategory === cat.slug
                    ? 'bg-white dark:bg-[#232834] text-[#18181B] dark:text-[#F4F4F5] shadow-sm'
                    : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-[360px] rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] animate-pulse" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="p-12 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] text-center">
            <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">No listings in this category yet.</p>
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className="mt-4 px-4 py-2 rounded-lg text-xs font-semibold bg-[#14532D] text-white"
            >
              View All Categories
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => navigate('/marketplace')}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold border border-[#E5E5E0] dark:border-[#2A2F3B] bg-white dark:bg-[#161920] hover:border-[#18181B] dark:hover:border-[#F4F4F5] transition-colors"
          >
            <span>Explore Full Catalog</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* How ReSell Works & Trust Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#E5E5E0] dark:border-[#262A34]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#18181B] dark:text-[#F4F4F5]">
              Built for transparent second-hand trade.
            </h2>
            <p className="text-sm sm:text-base text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
              ReSell replaces cluttered classifieds with structured condition grading, verified accounts, wishlist tracking, and direct buyer-to-seller enquiries.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate('/about')}
                className="text-sm font-semibold text-[#15803D] dark:text-[#22C55E] hover:underline inline-flex items-center gap-1.5"
              >
                <span>Read our story and quality standards</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="p-6 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] space-y-2.5">
              <ShieldCheck className="w-5 h-5 text-[#15803D] dark:text-[#22C55E]" />
              <h3 className="font-semibold text-base text-[#18181B] dark:text-[#F4F4F5]">01. Honest Condition Grading</h3>
              <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                Every listing requires clear condition tiering (Like New, Excellent, Good, Fair) and original retail comparison.
              </p>
            </div>
            <div className="p-6 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] space-y-2.5">
              <MessageSquare className="w-5 h-5 text-[#15803D] dark:text-[#22C55E]" />
              <h3 className="font-semibold text-base text-[#18181B] dark:text-[#F4F4F5]">02. Direct Enquiries & Offers</h3>
              <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                Message sellers directly from any product page, submit fair offers, and manage conversations from your dashboard.
              </p>
            </div>
            <div className="p-6 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] space-y-2.5">
              <Repeat className="w-5 h-5 text-[#15803D] dark:text-[#22C55E]" />
              <h3 className="font-semibold text-base text-[#18181B] dark:text-[#F4F4F5]">03. Instant Availability Control</h3>
              <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                Sellers update prices, upload new photos, or switch items between Available, Reserved, and Sold in one click.
              </p>
            </div>
            <div className="p-6 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] space-y-2.5">
              <Sparkles className="w-5 h-5 text-[#15803D] dark:text-[#22C55E]" />
              <h3 className="font-semibold text-base text-[#18181B] dark:text-[#F4F4F5]">04. Active Moderation</h3>
              <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                Built-in listing reporting and administrative oversight keep categories tidy and counterfeit posts off the platform.
              </p>
            </div>
          </div>
        </div>

        {/* Attributable Community Testimonials */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          <blockquote className="p-6 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] flex flex-col justify-between gap-4">
            <p className="text-sm text-[#18181B] dark:text-[#F4F4F5] leading-relaxed">
              “Sold my 14-inch workstation and studio headphones in Bengaluru within three days. Having all buyer enquiries organized in one inbox saved hours of back-and-forth.”
            </p>
            <footer className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
              <strong className="text-[#18181B] dark:text-[#F4F4F5] font-semibold">Devika Menon</strong> · Product Designer, Bengaluru
            </footer>
          </blockquote>
          <blockquote className="p-6 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] flex flex-col justify-between gap-4">
            <p className="text-sm text-[#18181B] dark:text-[#F4F4F5] leading-relaxed">
              “Picked up a Fujifilm X-T5 with prime lens in Bandra for ₹58,000 below retail. The condition breakdown and direct shutter-count enquiry made buying effortless.”
            </p>
            <footer className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
              <strong className="text-[#18181B] dark:text-[#F4F4F5] font-semibold">Priya Ramanathan</strong> · Architectural Photographer, Mumbai
            </footer>
          </blockquote>
          <blockquote className="p-6 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] flex flex-col justify-between gap-4">
            <p className="text-sm text-[#18181B] dark:text-[#F4F4F5] leading-relaxed">
              “Furnished my entire study corner—solid teak chair, studio headphones, and engineering textbooks—for under ₹34,000 using ReSell’s local filter and wishlist.”
            </p>
            <footer className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
              <strong className="text-[#18181B] dark:text-[#F4F4F5] font-semibold">Arjun Deshmukh</strong> · Graduate Researcher, Pune
            </footer>
          </blockquote>
        </div>
      </section>

      {/* Latest Journal / Buying Guides */}
      {posts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-[#E5E5E0] dark:border-[#262A34]">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#18181B] dark:text-[#F4F4F5]">
                From the ReSell Journal
              </h2>
              <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] mt-1">
                Inspection checklists, fair pricing guides, and circular workspace essays.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/blog')}
              className="text-sm font-semibold text-[#15803D] dark:text-[#22C55E] hover:underline whitespace-nowrap shrink-0"
            >
              All Articles
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {posts.map((post) => (
              <article
                key={post.id}
                className="group bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] rounded-xl overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/blog/${post.slug}`)}
                  className="aspect-[16/10] w-full overflow-hidden bg-[#EFECE6] dark:bg-[#1D212A] block"
                >
                  <SafeImage
                    src={post.image_url}
                    alt={post.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </button>
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-xs text-[#71717A] dark:text-[#A1A1AA] mb-1.5">
                      <span>{post.category}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{post.read_time}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/blog/${post.slug}`)}
                      className="text-left block"
                    >
                      <h3 className="font-semibold text-base text-[#18181B] dark:text-[#F4F4F5] group-hover:text-[#15803D] dark:group-hover:text-[#22C55E] transition-colors line-clamp-2">
                        {post.title}
                      </h3>
                    </button>
                    <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] mt-2 line-clamp-2">{post.excerpt}</p>
                  </div>
                  <div className="text-xs text-[#71717A] dark:text-[#A1A1AA] pt-2 border-t border-[#F0EFEA] dark:border-[#232732]">
                    By {post.author_name}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
