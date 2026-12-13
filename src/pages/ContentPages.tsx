import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, CheckCircle2, Mail, MapPin, Clock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { BlogPost } from '../types';
import { SafeImage } from '../components/SafeImage';

export function AboutPage() {
  const { stats, navigate, updateSeo } = useApp();

  useEffect(() => {
    updateSeo({
      title: 'About ReSell – Circular Second-Hand Marketplace',
      description: 'Learn how ReSell connects buyers and sellers directly for affordable, sustainable second-hand electronics, furniture, and books.',
    });
  }, [updateSeo]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">
      <div className="space-y-4 max-w-3xl">
        <p className="text-xs font-medium text-[#15803D] dark:text-[#22C55E]">Our Mission</p>
        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#18181B] dark:text-[#F4F4F5] leading-tight">
          Extending the useful life of everyday laptops, optics, furniture, and books.
        </h1>
        <p className="text-base text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
          ReSell was built to solve a straightforward everyday friction: people hold onto capable electronics, furniture, and study books they no longer need, while buyers struggle to find reliable second-hand goods in one structured place.
        </p>
      </div>

      <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-[#E5E5E0] dark:border-[#262A34]">
        <SafeImage
          src="/src/assets/images/hero_resell_marketplace_1797141024166.jpg"
          alt="Curated workspace objects on ReSell"
          className="w-full h-full object-cover"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-8 border-y border-[#E5E5E0] dark:border-[#262A34]">
        <div>
          <p className="font-display text-3xl font-bold tabular-nums">{stats.activeListings}</p>
          <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-1">Verified items currently open for offers</p>
        </div>
        <div>
          <p className="font-display text-3xl font-bold tabular-nums">{stats.totalMembers}</p>
          <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-1">Community buyers and sellers registered</p>
        </div>
        <div>
          <p className="font-display text-3xl font-bold tabular-nums">{stats.enquiriesCount}</p>
          <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-1">Direct buyer-to-seller enquiries exchanged</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-3">
          <h2 className="font-display text-xl font-bold">How Buyers Benefit</h2>
          <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
            Filter items by category, exact condition grade, and price ceiling. Save candidates to your wishlist and send questions or offers directly to the owner without intermediary markups.
          </p>
        </div>
        <div className="space-y-3">
          <h2 className="font-display text-xl font-bold">How Sellers Benefit</h2>
          <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
            Publish clean product listings in under two minutes with zero upfront fees, update prices or availability in real time, and manage every buyer conversation from a unified inbox.
          </p>
        </div>
      </div>

      <div className="p-8 rounded-2xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-xl font-bold">Ready to buy or sell on ReSell?</h3>
          <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] mt-1">Explore live listings or create your free seller workspace.</p>
        </div>
        <div className="flex gap-3 shrink-0">
          <button type="button" onClick={() => navigate('/marketplace')} className="px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#14532D] text-white">
            Browse Items
          </button>
          <button type="button" onClick={() => navigate('/register')} className="px-4 py-2.5 rounded-lg text-xs font-semibold border border-[#E5E5E0] dark:border-[#2A2F3B]">
            Create Account
          </button>
        </div>
      </div>
    </div>
  );
}

export function PricingPage() {
  const { navigate, user, updateSeo } = useApp();
  const [salePrice, setSalePrice] = useState(45000);

  useEffect(() => {
    updateSeo({
      title: 'Seller Plans & Transparent Fees – ReSell',
      description: 'Compare ReSell seller tiers: ₹0 personal listings, verified studio plans, and instant savings calculator.',
    });
  }, [updateSeo]);

  const traditionalFee = Math.round(salePrice * 0.13);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="max-w-2xl space-y-3">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Seller Plans & Transparent Fees</h1>
        <p className="text-sm sm:text-base text-[#52525B] dark:text-[#A1A1AA]">
          Everyday personal sellers keep 100% of their local sale price. Upgrade only if you run a recurring refurbishment studio.
        </p>
      </div>

      {/* Interactive Fee Comparison Calculator */}
      <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-7 space-y-3">
          <label htmlFor="calc-price" className="text-sm font-semibold block">
            Estimate Your Take-Home Savings (Item Price: <span className="tabular-nums font-mono">₹{salePrice.toLocaleString('en-IN')}</span>)
          </label>
          <input
            id="calc-price"
            type="range"
            min="2000"
            max="200000"
            step="1000"
            value={salePrice}
            onChange={(e) => setSalePrice(Number(e.target.value))}
            className="w-full accent-[#14532D]"
          />
          <p className="text-xs text-[#71717A]">Drag to compare ReSell Personal (₹0 commission) against typical 13% marketplace fees.</p>
        </div>
        <div className="md:col-span-5 grid grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#262A34]">
            <p className="text-xs text-[#71717A]">You Keep on ReSell</p>
            <p className="font-display text-2xl font-bold tabular-nums text-[#15803D] dark:text-[#22C55E] mt-1">₹{salePrice.toLocaleString('en-IN')}</p>
          </div>
          <div className="p-4 rounded-xl bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#262A34]">
            <p className="text-xs text-[#71717A]">Fees Saved</p>
            <p className="font-display text-2xl font-bold tabular-nums mt-1">₹{traditionalFee.toLocaleString('en-IN')}</p>
          </div>
        </div>
      </div>

      {/* Concrete Tier Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]">For Individual Sellers</p>
            <h2 className="font-display text-2xl font-bold">Personal</h2>
            <p className="font-display text-3xl font-bold tabular-nums">₹0 <span className="text-xs font-normal text-[#71717A]">/ month</span></p>
            <ul className="space-y-2 text-sm text-[#52525B] dark:text-[#A1A1AA] pt-3 border-t border-[#F0EFEA] dark:border-[#232732]">
              <li>Up to 15 active listings at once</li>
              <li>0% commission on direct local pickups</li>
              <li>Direct buyer enquiry & offer inbox</li>
              <li>Wishlist & availability status toggles</li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => navigate(user ? '/dashboard?tab=listings&new=1' : '/register')}
            className="w-full py-2.5 rounded-lg text-xs font-semibold bg-[#14532D] text-white"
          >
            Start Selling Free
          </button>
        </div>

        <div className="p-6 rounded-2xl bg-white dark:bg-[#161920] border-2 border-[#14532D] dark:border-[#22C55E] flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-medium text-[#15803D] dark:text-[#22C55E]">For Frequent Upgraders</p>
            <h2 className="font-display text-2xl font-bold">Studio Verified</h2>
            <p className="font-display text-3xl font-bold tabular-nums">₹499 <span className="text-xs font-normal text-[#71717A]">/ month</span></p>
            <ul className="space-y-2 text-sm text-[#52525B] dark:text-[#A1A1AA] pt-3 border-t border-[#F0EFEA] dark:border-[#232732]">
              <li>Up to 75 concurrent active listings</li>
              <li>Priority placement in category searches</li>
              <li>Verified studio seller profile directory</li>
              <li>Exportable enquiry & inventory CSVs</li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => navigate('/contact?subject=Studio+Verified+Plan')}
            className="w-full py-2.5 rounded-lg text-xs font-semibold bg-[#18181B] dark:bg-[#F4F4F5] text-white dark:text-[#18181B]"
          >
            Request Studio Access
          </button>
        </div>

        <div className="p-6 rounded-2xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]">For Campus & Offices</p>
            <h2 className="font-display text-2xl font-bold">Partner Liquidator</h2>
            <p className="font-display text-3xl font-bold tabular-nums">₹1,999 <span className="text-xs font-normal text-[#71717A]">/ month</span></p>
            <ul className="space-y-2 text-sm text-[#52525B] dark:text-[#A1A1AA] pt-3 border-t border-[#F0EFEA] dark:border-[#232732]">
              <li>Unlimited office & lab hardware listings</li>
              <li>Dedicated batch onboarding support</li>
              <li>Multi-category inventory reporting</li>
              <li>Direct moderation & priority support</li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => navigate('/contact?subject=Partner+Liquidator+Inquiry')}
            className="w-full py-2.5 rounded-lg text-xs font-semibold border border-[#E5E5E0] dark:border-[#2A2F3B]"
          >
            Contact Sales Team
          </button>
        </div>
      </div>
    </div>
  );
}

export function ShowcasePage() {
  const { categories, navigate, updateSeo } = useApp();

  useEffect(() => {
    updateSeo({
      title: 'Category Showcase – ReSell Second-Hand Marketplace',
      description: 'Explore ReSell’s curated second-hand categories: laptops, mirrorless cameras, solid-wood furniture, audio gear, and books.',
    });
  }, [updateSeo]);

  const spotlights = [
    {
      title: 'Laptops & Portable Workstations',
      slug: 'laptops',
      summary: 'Inspected aluminum ultrabooks and developer workstations with verified battery cycle counts and chargers.',
      image: '/src/assets/images/product_laptop_macbook_1797141020472.jpg',
    },
    {
      title: 'Mirrorless Cameras & Prime Optics',
      slug: 'cameras',
      summary: 'Clean-glass prime lenses and tactile mirrorless camera kits priced 35–50% below retail.',
      image: '/src/assets/images/product_camera_mirrorless_1797141020411.jpg',
    },
    {
      title: 'Architectural Seating & Desks',
      slug: 'furniture',
      summary: 'Solid walnut, steel-frame, and full-grain leather office seating built to outlast flat-pack alternatives.',
      image: '/src/assets/images/product_chair_ergonomic_1797141020300.jpg',
    },
    {
      title: 'Studio Headphones & Audio Gear',
      slug: 'audio',
      summary: 'Closed-back and open-back studio monitors, portable DACs, and modular cables maintained by audio creators.',
      image: '/src/assets/images/product_headphones_studio_1797141021637.jpg',
    },
    {
      title: 'Design Monographs & Engineering Textbooks',
      slug: 'books',
      summary: 'Unmarked hardcover editions for architecture, typography, and mechanical engineering students.',
      image: '/src/assets/images/product_books_collectible_1797141023498.jpg',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="max-w-2xl space-y-3">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Curated Category Showcase</h1>
        <p className="text-sm sm:text-base text-[#52525B] dark:text-[#A1A1AA]">
          Jump straight into ReSell’s highest-demand second-hand departments.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {spotlights.map((item) => {
          const catInfo = categories.find((c) => c.slug === item.slug);
          return (
            <div
              key={item.slug}
              className="group rounded-2xl overflow-hidden bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] flex flex-col"
            >
              <div className="aspect-[16/10] overflow-hidden bg-[#EFECE6] dark:bg-[#1D212A]">
                <SafeImage
                  src={item.image}
                  alt={item.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-xs text-[#71717A] tabular-nums mb-1">
                    {catInfo?.product_count ?? 0} active listings
                  </p>
                  <h2 className="font-display text-xl font-bold text-[#18181B] dark:text-[#F4F4F5]">{item.title}</h2>
                  <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] mt-2 leading-relaxed">{item.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/marketplace?category=${item.slug}`)}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[#15803D] dark:text-[#22C55E] hover:underline self-start"
                >
                  <span>Browse {item.title.split(' ')[0]}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function BlogListPage() {
  const { navigate, updateSeo } = useApp();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCat, setSelectedCat] = useState('All');

  useEffect(() => {
    updateSeo({
      title: 'Journal & Buying Guides – ReSell',
      description: 'Read practical guides on inspecting used laptops, pricing furniture, and building sustainable workspaces.',
    });
    apiRequest<{ posts: BlogPost[] }>('/api/blog')
      .then((res) => setPosts(res.posts))
      .finally(() => setLoading(false));
  }, [updateSeo]);

  const cats = ['All', ...Array.from(new Set(posts.map((p) => p.category)))];
  const filtered = selectedCat === 'All' ? posts : posts.filter((p) => p.category === selectedCat);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E5E5E0] dark:border-[#262A34]">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">ReSell Journal</h1>
          <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] mt-1">
            Practical buying checklists, seller photography tips, and circular economy essays.
          </p>
        </div>
        <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-[#EFECE6] dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34]">
          {cats.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setSelectedCat(c)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                selectedCat === c ? 'bg-white dark:bg-[#232834] text-[#18181B] dark:text-[#F4F4F5]' : 'text-[#52525B] dark:text-[#A1A1AA]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-80 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {filtered.map((post) => (
            <article
              key={post.id}
              className="group rounded-2xl overflow-hidden bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] flex flex-col"
            >
              <button
                type="button"
                onClick={() => navigate(`/blog/${post.slug}`)}
                className="aspect-[16/9] overflow-hidden bg-[#EFECE6] block w-full"
              >
                <SafeImage
                  src={post.image_url}
                  alt={post.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </button>
              <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-[#71717A] mb-1.5">
                    <span>{post.category}</span>
                    <span className="mx-1.5">·</span>
                    <span>{post.read_time}</span>
                    <span className="mx-1.5">·</span>
                    <span>{post.author_name}</span>
                  </div>
                  <button type="button" onClick={() => navigate(`/blog/${post.slug}`)} className="text-left block">
                    <h2 className="font-display text-xl font-bold text-[#18181B] dark:text-[#F4F4F5] group-hover:text-[#15803D] dark:group-hover:text-[#22C55E]">
                      {post.title}
                    </h2>
                  </button>
                  <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] mt-2 leading-relaxed">{post.excerpt}</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/blog/${post.slug}`)}
                  className="text-xs font-semibold text-[#15803D] dark:text-[#22C55E] hover:underline self-start"
                >
                  Read Article
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function BlogDetailPage({ slug }: { slug: string }) {
  const { navigate, updateSeo } = useApp();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<{ post: BlogPost }>(`/api/blog/${encodeURIComponent(slug)}`)
      .then((res) => {
        setPost(res.post);
        updateSeo({
          title: `${res.post.title} – ReSell Journal`,
          description: res.post.excerpt,
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: res.post.title,
            description: res.post.excerpt,
            author: { '@type': 'Person', name: res.post.author_name },
          },
        });
      })
      .catch(() => setPost(null))
      .finally(() => setLoading(false));
  }, [slug, updateSeo]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-14 space-y-6">
        <div className="h-10 w-3/4 rounded bg-white dark:bg-[#161920] animate-pulse" />
        <div className="aspect-[16/9] rounded-2xl bg-white dark:bg-[#161920] animate-pulse" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold">Article Not Found</h1>
        <button type="button" onClick={() => navigate('/blog')} className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#14532D] text-white">
          Back to Journal
        </button>
      </div>
    );
  }

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <button
        type="button"
        onClick={() => navigate('/blog')}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Journal</span>
      </button>

      <header className="space-y-4">
        <div className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
          <span>{post.category}</span>
          <span className="mx-1.5">·</span>
          <span>{post.read_time}</span>
          <span className="mx-1.5">·</span>
          <span>By {post.author_name}</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#18181B] dark:text-[#F4F4F5] leading-tight">
          {post.title}
        </h1>
        <p className="text-base sm:text-lg text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">{post.excerpt}</p>
      </header>

      <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-[#E5E5E0] dark:border-[#262A34]">
        <SafeImage src={post.image_url} alt={post.title} priority className="w-full h-full object-cover" />
      </div>

      <div className="space-y-5 text-base text-[#18181B] dark:text-[#E4E4E7] leading-[1.75] whitespace-pre-line">
        {post.content}
      </div>
    </article>
  );
}

export function ContactPage() {
  const { settings, currentPath, notify, updateSeo } = useApp();
  const initialSubject = new URLSearchParams(currentPath.split('?')[1] || '').get('subject') || '';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState(initialSubject);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    updateSeo({
      title: 'Contact Support – ReSell Marketplace',
      description: 'Reach ReSell support for marketplace questions, seller verifications, or account assistance.',
    });
  }, [updateSeo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, subject, message }),
      });
      setSent(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      notify('Your message has been delivered to our support team.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to send message.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Contact ReSell</h1>
          <p className="text-sm sm:text-base text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
            Questions about a product listing, seller verification, or moderation report? Send us a direct note and our team will respond promptly.
          </p>
          <div className="space-y-4 pt-2 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-[#15803D] dark:text-[#22C55E] mt-0.5" />
              <div>
                <p className="font-semibold">Support Email</p>
                <p className="text-[#52525B] dark:text-[#A1A1AA]">{settings.support_email || 'support@resell.in'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-4 h-4 text-[#15803D] dark:text-[#22C55E] mt-0.5" />
              <div>
                <p className="font-semibold">Moderation Hours</p>
                <p className="text-[#52525B] dark:text-[#A1A1AA]">Monday – Saturday, 9:30 AM – 7:30 PM IST</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#15803D] dark:text-[#22C55E] mt-0.5" />
              <div>
                <p className="font-semibold">Marketplace Operations</p>
                <p className="text-[#52525B] dark:text-[#A1A1AA]">100 Feet Road, Indiranagar, Bengaluru 560038</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34]">
          {sent ? (
            <div className="py-10 text-center space-y-3">
              <CheckCircle2 className="w-8 h-8 text-[#15803D] dark:text-[#22C55E] mx-auto" />
              <h2 className="font-display text-xl font-bold">Message Received</h2>
              <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
                Thank you for contacting ReSell. An administrator can also review your ticket immediately inside the Admin Console.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#14532D] text-white"
              >
                Send Another Note
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold block">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold block">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold block">Subject</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Question about a listing or seller account"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold block">Message</label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can we help?"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F9F9F7] dark:bg-[#0F1115] border border-[#E5E5E0] dark:border-[#2A2F3B]"
                />
              </div>
              <button
                type="submit"
                disabled={sending}
                className="px-6 py-2.5 rounded-lg text-sm font-semibold bg-[#14532D] text-white disabled:opacity-60"
              >
                {sending ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function FaqPage() {
  const { updateSeo } = useApp();
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const [filter, setFilter] = useState('');

  const faqs = [
    {
      q: 'How does buying a second-hand product on ReSell work?',
      a: 'Browse or filter listings by category, condition, and price. On any product detail page, you can save the item to your wishlist or send a direct enquiry or offer directly to the seller to arrange inspection, pickup, or delivery.',
    },
    {
      q: 'Does ReSell charge a listing fee for personal sellers?',
      a: 'Personal accounts pay ₹0 to publish up to 15 active listings. You keep 100% of your agreed local sale price.',
    },
    {
      q: 'What do the condition grades (Like New, Excellent, Good, Fair) mean?',
      a: 'Like New indicates virtually zero cosmetic wear and full accessories. Excellent means minimal surface signs from careful indoor use. Good denotes normal everyday wear with 100% mechanical/electronic function. Fair indicates visible wear reflected in a lower price.',
    },
    {
      q: 'How do I edit prices or mark an item as Reserved or Sold?',
      a: 'Sign in and open your Member Dashboard. Under My Listings, you can edit details, adjust asking prices, upload updated photos, or switch status between Available, Reserved, and Sold immediately.',
    },
    {
      q: 'How are inappropriate or misleading listings handled?',
      a: 'Every product page includes a Report Listing button. Flagged listings are routed directly to the Admin Console moderation queue where administrators can remove non-compliant items and suspend offending accounts.',
    },
  ];

  useEffect(() => {
    updateSeo({
      title: 'Frequently Asked Questions – ReSell',
      description: 'Answers to common questions about buying, selling, condition grading, and safety on ReSell.',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    });
  }, [updateSeo]);

  const visible = faqs.filter(
    (f) => f.q.toLowerCase().includes(filter.toLowerCase()) || f.a.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="space-y-3">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Frequently Asked Questions</h1>
        <input
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search questions..."
          aria-label="Search FAQ"
          className="w-full px-4 py-2.5 text-sm rounded-lg bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#2A2F3B]"
        />
      </div>

      <div className="divide-y divide-[#E5E5E0] dark:divide-[#262A34] rounded-2xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34]">
        {visible.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={item.q} className="p-5 sm:p-6">
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                aria-expanded={isOpen}
                className="w-full flex items-center justify-between gap-4 text-left"
              >
                <span className="font-semibold text-sm sm:text-base text-[#18181B] dark:text-[#F4F4F5]">{item.q}</span>
                <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && <p className="mt-3 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">{item.a}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PrivacyPage() {
  const { updateSeo } = useApp();
  useEffect(() => {
    updateSeo({
      title: 'Privacy Policy – ReSell Marketplace',
      description: 'How ReSell collects, protects, and handles account, listing, and enquiry data.',
    });
  }, [updateSeo]);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="font-display text-3xl font-bold">Privacy Policy</h1>
      <p className="text-xs text-[#71717A]">Effective Date: December 2026</p>
      <div className="space-y-4 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
        <p>ReSell collects only the account, listing, and enquiry information necessary to operate our peer-to-peer second-hand marketplace.</p>
        <p>Account passwords are salted and hashed server-side using cryptographic scrypt derivation and are never stored in plaintext or exposed in client responses.</p>
        <p>Enquiry details (name, email, and message) are shared strictly with the seller of the listing you enquire about so they can reply directly.</p>
        <p>You may update or remove your profile details and product listings anytime from your Member Dashboard.</p>
      </div>
    </div>
  );
}

export function TermsPage() {
  const { updateSeo } = useApp();
  useEffect(() => {
    updateSeo({
      title: 'Terms & Conditions – ReSell Marketplace',
      description: 'Community guidelines, listing accuracy rules, and terms of use for ReSell.',
    });
  }, [updateSeo]);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="font-display text-3xl font-bold">Terms & Conditions</h1>
      <p className="text-xs text-[#71717A]">Effective Date: December 2026</p>
      <div className="space-y-4 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
        <p>Sellers are responsible for accurately describing item condition, defects, battery or mechanical status, and fair asking prices.</p>
        <p>Prohibited, stolen, counterfeit, or unsafe items are strictly forbidden and will be removed by ReSell moderators.</p>
        <p>Buyers and sellers agree to inspect goods transparently during pickup or delivery. ReSell provides the discovery, listing, and enquiry platform connecting both parties.</p>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  const { navigate, updateSeo } = useApp();
  useEffect(() => {
    updateSeo({
      title: 'Page Not Found – ReSell Marketplace',
      description: 'The requested page could not be found on ReSell.',
    });
  }, [updateSeo]);

  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
      <p className="font-mono text-sm text-[#71717A]">404</p>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#18181B] dark:text-[#F4F4F5]">Page not found</h1>
      <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
        The page or product listing you requested does not exist or may have been moved.
      </p>
      <div className="flex justify-center gap-3 pt-2">
        <button type="button" onClick={() => navigate('/')} className="px-5 py-2.5 rounded-lg text-xs font-semibold bg-[#14532D] text-white">
          Go Home
        </button>
        <button type="button" onClick={() => navigate('/marketplace')} className="px-5 py-2.5 rounded-lg text-xs font-semibold border border-[#E5E5E0] dark:border-[#2A2F3B]">
          Browse Marketplace
        </button>
      </div>
    </div>
  );
}
