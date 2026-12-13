import React from 'react';
import { Heart } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Product } from '../types';
import { SafeImage } from './SafeImage';

export function ProductCard({ product }: { product: Product }) {
  const { navigate, wishlistIds, toggleWishlist } = useApp();
  const isSaved = wishlistIds.includes(product.id);
  const savingsPct =
    product.original_price && product.original_price > product.price
      ? Math.round(((product.original_price - product.price) / product.original_price) * 100)
      : null;

  return (
    <article className="group bg-white dark:bg-[#161920] border border-[#E5E5E0] dark:border-[#262A34] rounded-xl overflow-hidden transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:shadow-md flex flex-col">
      <div className="relative aspect-[4/3] w-full bg-[#F2F1EC] dark:bg-[#1D212A] overflow-hidden">
        <button
          type="button"
          onClick={() => navigate(`/product/${product.slug}`)}
          className="block w-full h-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D]"
          aria-label={`View ${product.title}`}
        >
          <SafeImage
            src={product.image_url}
            alt={product.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void toggleWishlist(product.id);
          }}
          aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/95 dark:bg-[#161920]/95 border border-[#E5E5E0] dark:border-[#2A2F3B] flex items-center justify-center text-[#52525B] dark:text-[#D4D4D8] hover:text-[#15803D] dark:hover:text-[#22C55E] transition-colors shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D]"
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-[#15803D] text-[#15803D] dark:fill-[#22C55E] dark:text-[#22C55E]' : ''}`} />
        </button>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-[#71717A] dark:text-[#A1A1AA] mb-1.5 truncate">
            <span className="font-medium text-[#52525B] dark:text-[#D4D4D8]">{product.category_name || 'Item'}</span>
            <span aria-hidden="true">·</span>
            <span>{product.condition}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{product.location}</span>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/product/${product.slug}`)}
            className="text-left block w-full focus-visible:outline-none focus-visible:underline"
          >
            <h3 className="text-[16px] font-semibold leading-snug text-[#18181B] dark:text-[#F4F4F5] group-hover:text-[#15803D] dark:group-hover:text-[#22C55E] transition-colors line-clamp-2">
              {product.title}
            </h3>
          </button>

          {product.description && (
            <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-1.5 line-clamp-2 leading-relaxed">
              {product.description}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-[#F0EFEA] dark:border-[#232732] flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="text-[16px] font-semibold tabular-nums text-[#18181B] dark:text-[#F4F4F5]">
              ₹{product.price.toLocaleString('en-IN')}
            </span>
            {product.original_price && product.original_price > product.price && (
              <span className="text-xs tabular-nums text-[#71717A] dark:text-[#A1A1AA] line-through">
                ₹{product.original_price.toLocaleString('en-IN')}
              </span>
            )}
          </div>
          <span className="text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] whitespace-nowrap shrink-0">
            {product.status === 'reserved'
              ? 'Reserved'
              : product.status === 'sold'
                ? 'Sold'
                : savingsPct
                  ? `Save ${savingsPct}%`
                  : 'Available'}
          </span>
        </div>
      </div>
    </article>
  );
}
