import { MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import type { CartItem, ShopSettings } from "../../shared/types";
import { formatPrice } from "../../shared/whatsapp";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  settings: ShopSettings;
  onUpdateQty: (index: number, delta: number) => void;
  onRemoveItem: (index: number) => void;
  onClearCart: () => void;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  onClose,
  items,
  settings,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onCheckout,
}: CartDrawerProps) {
  if (!open) return null;

  const subtotal = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-[#2B211E]/55 backdrop-blur-xs">
      <div className="animate-drawer-slide flex h-full w-full max-w-md flex-col bg-[#FAF6F2] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E8DFD7] bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#6D1D36]" />
            <h2 className="font-serif-display text-lg font-semibold text-[#2B211E]">
              Your Bag ({items.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#6B5B54] hover:bg-[#FAF6F2] hover:text-[#2B211E]"
            aria-label="Close bag"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-[#9C8D85] shadow-xs">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <p className="mt-4 font-serif-display text-lg font-medium text-[#2B211E]">
                Your bag is empty
              </p>
              <p className="mt-1 max-w-xs text-sm text-[#6B5B54]">
                Add pieces you love and send your entire shortlist in one WhatsApp message or visit
                our store for trial &amp; pickup.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item, idx) => (
                <div
                  key={`${item.product.id}-${item.variant ?? idx}`}
                  className="flex gap-3.5 rounded-2xl border border-[#E8DFD7] bg-white p-3"
                >
                  <img
                    src={item.product.image_url || `/api/demo-art/${item.product.slug}`}
                    alt={item.product.name}
                    className="h-24 w-20 shrink-0 rounded-xl bg-[#F3ECE6] object-cover"
                  />
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-serif-display text-sm font-medium text-[#2B211E]">
                          {item.product.name}
                        </p>
                        {item.variant && (
                          <p className="text-xs text-[#7A6860]">Option: {item.variant}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(idx)}
                        className="text-[#9C8D85] hover:text-red-600"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-[#DFD4CA] bg-[#FAF6F2]">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(idx, -1)}
                          className="p-1.5 text-[#5A4B45] hover:text-[#2B211E]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[1.75rem] text-center text-xs font-bold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(idx, 1)}
                          className="p-1.5 text-[#5A4B45] hover:text-[#2B211E]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-bold text-[#2B211E]">
                        {formatPrice(item.product.price * item.quantity, settings.currency_symbol)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#E8DFD7] bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-medium text-[#6B5B54]">Estimated Total</span>
              <span className="text-xl font-bold text-[#2B211E]">
                {formatPrice(subtotal, settings.currency_symbol)}
              </span>
            </div>

            <button
              type="button"
              onClick={onCheckout}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#6D1D36] px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-white shadow-xs transition hover:bg-[#57152A]"
            >
              <MessageCircle className="h-4 w-4" />
              Buy via WhatsApp or Shop Visit
            </button>

            <button
              type="button"
              onClick={onClearCart}
              className="mt-2.5 w-full py-1 text-xs font-medium text-[#7A6860] hover:text-[#2B211E]"
            >
              Clear bag
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
