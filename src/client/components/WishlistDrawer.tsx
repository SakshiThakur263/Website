import { Heart, MessageCircle, ShoppingBag, Trash2, X } from "lucide-react";
import type { Product, ShopSettings } from "../../shared/types";
import { formatPrice } from "../../shared/whatsapp";

interface WishlistDrawerProps {
  open: boolean;
  onClose: () => void;
  items: Product[];
  settings: ShopSettings;
  onRemove: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onBuyNow: (product: Product) => void;
}

export function WishlistDrawer({
  open,
  onClose,
  items,
  settings,
  onRemove,
  onAddToCart,
  onBuyNow,
}: WishlistDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-[#2B211E]/55 backdrop-blur-xs">
      <div className="animate-drawer-slide flex h-full w-full max-w-md flex-col bg-[#FAF6F2] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E8DFD7] bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Heart className="h-5 w-5 fill-[#6D1D36] text-[#6D1D36]" />
            <h2 className="font-serif-display text-lg font-semibold text-[#2B211E]">
              Saved Wishlist ({items.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#6B5B54] hover:bg-[#FAF6F2] hover:text-[#2B211E]"
            aria-label="Close wishlist"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-[#9C8D85] shadow-xs">
                <Heart className="h-7 w-7" />
              </div>
              <p className="mt-4 font-serif-display text-lg font-medium text-[#2B211E]">
                No saved items yet
              </p>
              <p className="mt-1 max-w-xs text-sm text-[#6B5B54]">
                Tap the heart icon on any piece to save it here for WhatsApp enquiry or store visit.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {items.map((p) => (
                <div
                  key={p.id}
                  className="flex gap-3.5 rounded-2xl border border-[#E8DFD7] bg-white p-3"
                >
                  <img
                    src={p.image_url || `/api/demo-art/${p.slug}`}
                    alt={p.name}
                    className="h-24 w-20 shrink-0 rounded-xl bg-[#F3ECE6] object-cover"
                  />
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6D1D36]">
                          {p.category_name}
                        </p>
                        <p className="truncate font-serif-display text-sm font-medium text-[#2B211E]">
                          {p.name}
                        </p>
                        <p className="mt-0.5 text-sm font-bold text-[#2B211E]">
                          {formatPrice(p.price, settings.currency_symbol)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(p.id)}
                        className="text-[#9C8D85] hover:text-red-600"
                        aria-label="Remove from wishlist"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onBuyNow(p);
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[#6D1D36] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-white hover:bg-[#57152A]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Buy Now
                      </button>
                      <button
                        type="button"
                        disabled={!p.in_stock}
                        onClick={() => onAddToCart(p)}
                        className="inline-flex items-center justify-center gap-1 rounded-full border border-[#DFD4CA] px-3 py-1.5 text-[11px] font-semibold text-[#2B211E] hover:bg-[#FAF6F2] disabled:opacity-40"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        Bag
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
