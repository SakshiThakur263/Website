import { Eye, Heart, MessageCircle, Plus } from "lucide-react";
import type { Product, ShopSettings } from "../../shared/types";
import { formatPrice } from "../../shared/whatsapp";

interface ProductCardProps {
  product: Product;
  settings: ShopSettings;
  wishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onOpenDetail: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onBuyNow: (product: Product) => void;
}

export function ProductCard({
  product,
  settings,
  wishlisted,
  onToggleWishlist,
  onOpenDetail,
  onAddToCart,
  onBuyNow,
}: ProductCardProps) {
  const discount =
    product.compare_at_price && product.compare_at_price > product.price
      ? Math.round(
          ((product.compare_at_price - product.price) / product.compare_at_price) * 100
        )
      : 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#EAE0D7] bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#D6C6B8] hover:shadow-xl">
      {/* Image */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#F3ECE6]">
        <button
          type="button"
          onClick={() => onOpenDetail(product)}
          className="h-full w-full text-left"
        >
          <img
            src={product.image_url || `/api/demo-art/${product.slug}`}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
          <span className="pointer-events-none absolute inset-x-3 bottom-3 flex translate-y-2 items-center justify-center gap-1.5 rounded-full bg-white/90 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#2B211E] opacity-0 shadow-sm backdrop-blur-md transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <Eye className="h-3.5 w-3.5 text-[#6D1D36]" />
            Quick View
          </span>
        </button>

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.badge && (
            <span className="rounded-full bg-[#6D1D36] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
              {product.badge}
            </span>
          )}
          {discount > 0 && (
            <span className="rounded-full bg-[#2B211E] px-2.5 py-0.5 text-[10px] font-semibold text-white">
              -{discount}%
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-xs transition ${
            wishlisted
              ? "bg-[#6D1D36] text-white"
              : "bg-white/90 text-[#2B211E] hover:bg-white"
          }`}
        >
          <Heart className={`h-4 w-4 ${wishlisted ? "fill-current" : ""}`} />
        </button>

        {!product.in_stock && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#2B211E]/45">
            <span className="rounded-full bg-white/95 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#2B211E]">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#6D1D36]">
            {product.category_name || "Collection"}
          </p>
          <button
            type="button"
            onClick={() => onOpenDetail(product)}
            className="mt-1 line-clamp-2 text-left font-serif-display text-base font-medium text-[#2B211E] transition hover:text-[#6D1D36] sm:text-lg"
          >
            {product.name}
          </button>

          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-base font-bold text-[#2B211E]">
              {formatPrice(product.price, settings.currency_symbol)}
            </span>
            {product.compare_at_price && product.compare_at_price > product.price && (
              <span className="text-xs text-[#9C8D85] line-through">
                {formatPrice(product.compare_at_price, settings.currency_symbol)}
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onBuyNow(product)}
            className="btn-sheen flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#6D1D36] px-3.5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-[#57152A] active:scale-[0.98]"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Buy Now
          </button>
          <button
            type="button"
            disabled={!product.in_stock}
            onClick={() => onAddToCart(product)}
            title="Add to Bag"
            aria-label={`Add ${product.name} to bag`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DFD4CA] bg-white text-[#2B211E] transition hover:border-[#2B211E] hover:bg-[#FAF6F2] active:scale-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
