import { useEffect, useState } from "react";
import { Check, MapPin, MessageCircle, Minus, Plus, ShoppingBag, X } from "lucide-react";
import type { Product, ShopSettings } from "../../shared/types";
import { formatPrice } from "../../shared/whatsapp";

interface ProductDetailModalProps {
  product: Product | null;
  settings: ShopSettings;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number, variant?: string) => void;
  onBuyNow: (product: Product, quantity: number, variant?: string) => void;
}

export function ProductDetailModal({
  product,
  settings,
  onClose,
  onAddToCart,
  onBuyNow,
}: ProductDetailModalProps) {
  const [selectedVariant, setSelectedVariant] = useState<string | undefined>(undefined);
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedVariant(product.variants[0]);
      setQuantity(1);
      setAddedFeedback(false);
    }
  }, [product]);

  if (!product) return null;

  const discount =
    product.compare_at_price && product.compare_at_price > product.price
      ? Math.round(
          ((product.compare_at_price - product.price) / product.compare_at_price) * 100
        )
      : 0;

  const handleAdd = () => {
    onAddToCart(product, quantity, selectedVariant);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1600);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#2B211E]/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="animate-modal-pop relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-[#FAF6F2] shadow-2xl sm:rounded-3xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-10 rounded-full bg-white/90 p-2 text-[#5A4B45] shadow-xs backdrop-blur transition hover:bg-white hover:text-[#2B211E]"
          aria-label="Close product details"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid gap-6 p-6 sm:grid-cols-2 sm:p-8">
          {/* Product Image */}
          <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-[#F3ECE6]">
            <img
              src={product.image_url || `/api/demo-art/${product.slug}`}
              alt={product.name}
              className="h-full w-full object-cover"
            />
            {product.badge && (
              <span className="absolute left-3 top-3 rounded-full bg-[#6D1D36] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
                {product.badge}
              </span>
            )}
            {!product.in_stock && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#2B211E]/45">
                <span className="rounded-full bg-white px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#2B211E]">
                  Currently Out of Stock
                </span>
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6D1D36]">
                <span>{product.category_name || "Collection"}</span>
                {product.sku && <span className="text-[#9C8D85]">• {product.sku}</span>}
              </div>

              <h2 className="mt-1.5 font-serif-display text-2xl font-medium text-[#2B211E] sm:text-3xl">
                {product.name}
              </h2>

              <div className="mt-3 flex flex-wrap items-baseline gap-2.5">
                <span className="text-2xl font-bold text-[#2B211E]">
                  {formatPrice(product.price, settings.currency_symbol)}
                </span>
                {product.compare_at_price && product.compare_at_price > product.price && (
                  <>
                    <span className="text-base text-[#9C8D85] line-through">
                      {formatPrice(product.compare_at_price, settings.currency_symbol)}
                    </span>
                    <span className="rounded-full bg-[#6D1D36]/10 px-2.5 py-0.5 text-xs font-bold text-[#6D1D36]">
                      {discount}% OFF
                    </span>
                  </>
                )}
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#5A4B45]">
                {product.description || "Available in-store and for direct WhatsApp order."}
              </p>

              {/* Variants */}
              {product.variants.length > 0 && (
                <div className="mt-5">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#7A6860]">
                    Select Size / Shade
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((variant) => {
                      const active = selectedVariant === variant;
                      return (
                        <button
                          key={variant}
                          type="button"
                          onClick={() => setSelectedVariant(variant)}
                          className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                            active
                              ? "border-[#6D1D36] bg-[#6D1D36] text-white"
                              : "border-[#DFD4CA] bg-white text-[#2B211E] hover:border-[#6D1D36]"
                          }`}
                        >
                          {variant}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quantity */}
              <div className="mt-5 flex items-center gap-4">
                <span className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#7A6860]">
                  Quantity
                </span>
                <div className="inline-flex items-center rounded-full border border-[#DFD4CA] bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-2 text-[#5A4B45] hover:text-[#2B211E]"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="min-w-[2.25rem] text-center text-sm font-bold text-[#2B211E]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="p-2 text-[#5A4B45] hover:text-[#2B211E]"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-6 space-y-2.5 border-t border-[#E8DFD7] pt-5">
              <button
                type="button"
                onClick={() => onBuyNow(product, quantity, selectedVariant)}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#6D1D36] px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-white shadow-xs transition hover:bg-[#57152A]"
              >
                <MessageCircle className="h-4 w-4" />
                {product.in_stock
                  ? "Buy on WhatsApp / View Shop Address"
                  : "Enquire Restock on WhatsApp / Visit Shop"}
              </button>

              <button
                type="button"
                disabled={!product.in_stock}
                onClick={handleAdd}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-[#DFD4CA] bg-white px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#2B211E] transition hover:bg-[#F3ECE6] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {addedFeedback ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-600" />
                    Added to Bag
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" />
                    Add to Bag
                  </>
                )}
              </button>

              <p className="flex items-center justify-center gap-1.5 pt-1 text-xs text-[#7A6860]">
                <MapPin className="h-3.5 w-3.5 text-[#6D1D36]" />
                Available at {settings.shop_address}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
