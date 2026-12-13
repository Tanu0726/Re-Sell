import React, { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { Product } from '../types';
import { ProductCard } from '../components/ProductCard';

export function MarketplacePage() {
  const { categories, currentPath, updateSeo } = useApp();
  const initialQuery = new URLSearchParams(currentPath.split('?')[1] || '').get('q') || '';
  const initialCategory = new URLSearchParams(currentPath.split('?')[1] || '').get('category') || 'all';

  const [q, setQ] = useState(initialQuery);
  const [debouncedQ, setDebouncedQ] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [condition, setCondition] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    updateSeo({
      title: 'Browse Second-Hand Products – ReSell Marketplace',
      description: 'Search and filter verified used laptops, cameras, furniture, audio gear, and books on ReSell.',
    });
  }, [updateSeo]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedQ(q);
      setPage(1);
    }, 220);
    return () => window.clearTimeout(t);
  }, [q]);

  useEffect(() => {
    let active = true;
    async function fetchCatalog() {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (debouncedQ) params.set('q', debouncedQ);
        if (category !== 'all') params.set('category', category);
        if (condition !== 'all') params.set('condition', condition);
        if (minPrice) params.set('minPrice', minPrice);
        if (maxPrice) params.set('maxPrice', maxPrice);
        params.set('sort', sort);
        params.set('page', String(page));
        params.set('limit', '9');

        const res = await apiRequest<{ products: Product[]; total: number; totalPages: number }>(
          `/api/products?${params.toString()}`
        );
        if (!active) return;
        setProducts(res.products);
        setTotal(res.total);
        setTotalPages(res.totalPages);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load catalog.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void fetchCatalog();
    return () => {
      active = false;
    };
  }, [debouncedQ, category, condition, minPrice, maxPrice, sort, page]);

  const resetFilters = () => {
    setQ('');
    setDebouncedQ('');
    setCategory('all');
    setCondition('all');
    setMinPrice('');
    setMaxPrice('');
    setSort('newest');
    setPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E5E5E0] dark:border-[#262A34]">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#18181B] dark:text-[#F4F4F5]">
            Marketplace Catalog
          </h1>
          <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] mt-1.5">
            {total} {total === 1 ? 'listing' : 'listings'} available across verified community sellers.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="sort-select" className="text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] whitespace-nowrap">
            Sort by
          </label>
          <select
            id="sort-select"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#2A2F3B] text-[#18181B] dark:text-[#F4F4F5]"
          >
            <option value="newest">Newest Listed</option>
            <option value="popular">Most Viewed</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="py-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by item title, spec, or city..."
              aria-label="Filter catalog by keyword"
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#2A2F3B] text-[#18181B] dark:text-[#F4F4F5] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by condition"
              value={condition}
              onChange={(e) => {
                setCondition(e.target.value);
                setPage(1);
              }}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#2A2F3B] text-[#18181B] dark:text-[#F4F4F5]"
            >
              <option value="all">All Conditions</option>
              <option value="New">New</option>
              <option value="Like New">Like New</option>
              <option value="Excellent">Excellent</option>
              <option value="Good">Good</option>
              <option value="Fair">Fair</option>
              <option value="Needs Repair">Needs Repair</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <input
              type="number"
              min="0"
              value={minPrice}
              onChange={(e) => {
                setMinPrice(e.target.value);
                setPage(1);
              }}
              placeholder="Min ₹"
              aria-label="Minimum price in Rupees"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#2A2F3B] text-[#18181B] dark:text-[#F4F4F5] tabular-nums"
            />
          </div>

          <div className="md:col-span-2">
            <input
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                setPage(1);
              }}
              placeholder="Max ₹"
              aria-label="Maximum price in Rupees"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#2A2F3B] text-[#18181B] dark:text-[#F4F4F5] tabular-nums"
            />
          </div>
        </div>

        {/* Category Segmented Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#EFECE6] dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => {
                setCategory('all');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                category === 'all'
                  ? 'bg-white dark:bg-[#232834] text-[#18181B] dark:text-[#F4F4F5] shadow-sm'
                  : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5]'
              }`}
            >
              All Categories
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setCategory(c.slug);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  category === c.slug
                    ? 'bg-white dark:bg-[#232834] text-[#18181B] dark:text-[#F4F4F5] shadow-sm'
                    : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5]'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          {(q || category !== 'all' || condition !== 'all' || minPrice || maxPrice) && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5]"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear Filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Results Grid */}
      {error ? (
        <div className="p-8 rounded-xl bg-white dark:bg-[#161920] border border-[#DC2626]/40 text-center space-y-3">
          <p className="text-sm text-[#DC2626]">{error}</p>
          <button type="button" onClick={resetFilters} className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#14532D] text-white">
            Retry
          </button>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-[360px] rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="p-14 rounded-xl bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] text-center space-y-3">
          <SlidersHorizontal className="w-8 h-8 mx-auto text-[#71717A]" />
          <h2 className="font-display text-xl font-semibold text-[#18181B] dark:text-[#F4F4F5]">
            No matching products found
          </h2>
          <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] max-w-md mx-auto">
            Try broadening your price ceiling or switching back to all product categories.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-[#14532D] text-white"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-4 py-2 rounded-lg text-xs font-medium border border-[#E5E5E0] dark:border-[#2A2F3B] bg-white dark:bg-[#161920] disabled:opacity-40"
              >
                Previous
              </button>
              <span className="px-3 text-xs tabular-nums text-[#52525B] dark:text-[#A1A1AA]">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-4 py-2 rounded-lg text-xs font-medium border border-[#E5E5E0] dark:border-[#2A2F3B] bg-white dark:bg-[#161920] disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
