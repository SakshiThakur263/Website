import { useState } from "react";
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Store,
  X,
} from "lucide-react";
import type { CartItem, Product, ShopSettings } from "../../shared/types";
import {
  buildCartWhatsAppUrl,
  buildSingleProductWhatsAppUrl,
  formatPrice,
} from "../../shared/whatsapp";

interface BuyOptionsModalProps {
  open: boolean;
  onClose: () => void;
  settings: ShopSettings;
  singleOrder?: {
    product: Product;
    quantity: number;
    variant?: string;
  } | null;
  cartItems?: CartItem[];
}

export function BuyOptionsModal({
  open,
  onClose,
  settings,
  singleOrder,
  cartItems,
}: BuyOptionsModalProps) {
  const [customerNote, setCustomerNote] = useState("");
  const [copiedAddress, setCopiedAddress] = useState(false);

  if (!open) return null;

  const isCartOrder = !singleOrder && Boolean(cartItems && cartItems.length > 0);
  const items: CartItem[] = singleOrder
    ? [
        {
          product: singleOrder.product,
          quantity: singleOrder.quantity,
          variant: singleOrder.variant,
        },
      ]
    : cartItems ?? [];

  const totalAmount = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  const whatsappUrl = singleOrder
    ? buildSingleProductWhatsAppUrl(settings, singleOrder.product, {
        quantity: singleOrder.quantity,
        variant: singleOrder.variant,
        customerNote,
      })
    : isCartOrder
      ? buildCartWhatsAppUrl(settings, items, customerNote)
      : `https://wa.me/${settings.whatsapp_number.replace(/[^\d]/g, "")}?text=${encodeURIComponent(
          `Hello ${settings.shop_name}! I would like to enquire about your hosiery collection.`
        )}`;

  const fullAddress = [settings.shop_address, settings.city_state]
    .filter(Boolean)
    .join(", ");

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(`${settings.shop_name}\n${fullAddress}`);
      setCopiedAddress(true);
      setTimeout(() => setCopiedAddress(false), 2000);
    } catch {
      // Clipboard may be blocked in restricted environments
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#2B211E]/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="buy-modal-title"
    >
      <div className="animate-modal-pop relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-[#FAF6F2] shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E8DFD7] bg-white/95 px-6 py-4 backdrop-blur">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6D1D36]">
              Direct Concierge · No Online Payment Required
            </p>
            <h2
              id="buy-modal-title"
              className="mt-0.5 font-serif-display text-xl font-semibold text-[#2B211E]"
            >
              Complete Your Enquiry or Visit Store
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#6B5B54] transition hover:bg-[#FAF6F2] hover:text-[#2B211E]"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {/* Selected Items Summary */}
          {items.length > 0 && (
            <div className="rounded-2xl border border-[#E8DFD7] bg-white p-4">
              <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#8A7972]">
                <span>Selected {items.length === 1 ? "Piece" : `Pieces (${items.length})`}</span>
                <span>Estimated Price</span>
              </div>
              <div className="space-y-2.5">
                {items.map((item, idx) => (
                  <div
                    key={`${item.product.id}-${item.variant ?? idx}`}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <img
                        src={item.product.image_url || `/api/demo-art/${item.product.slug}`}
                        alt={item.product.name}
                        className="h-12 w-10 shrink-0 rounded-lg bg-[#F3ECE6] object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-serif-display font-medium text-[#2B211E]">
                          {item.product.name}
                        </p>
                        <p className="text-xs text-[#7A6860]">
                          Qty {item.quantity}
                          {item.variant ? ` • ${item.variant}` : ""}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-bold text-[#2B211E]">
                      {formatPrice(item.product.price * item.quantity, settings.currency_symbol)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[#EFE7DF] pt-2.5 text-sm font-bold text-[#2B211E]">
                <span>Payable In-Store or On Delivery</span>
                <span className="text-base text-[#6D1D36]">
                  {formatPrice(totalAmount, settings.currency_symbol)}
                </span>
              </div>
            </div>
          )}

          {/* Option 1: WhatsApp Order */}
          <div className="rounded-2xl border border-[#6D1D36]/25 bg-white p-5 shadow-xs">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xs">
                <MessageCircle className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h3 className="font-serif-display text-lg font-medium text-[#2B211E]">
                  Order / Reserve on WhatsApp
                </h3>
                <p className="mt-0.5 text-xs leading-relaxed text-[#6B5B54]">
                  Your selected piece details are pre-filled automatically. Chat directly with{" "}
                  <span className="font-semibold text-[#2B211E]">{settings.shop_name}</span> to
                  confirm size, shade &amp; delivery.
                </p>
              </div>
            </div>

            <div className="mt-4">
              <label
                htmlFor="customer-note"
                className="mb-1.5 block text-xs font-medium text-[#5A4B45]"
              >
                Optional note (Your name, size preference, or pickup time)
              </label>
              <input
                id="customer-note"
                type="text"
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="e.g., Priya — Need M size, will pick up today at 5 PM"
                className="w-full rounded-xl border border-[#DFD4CA] bg-[#FAF6F2] px-3.5 py-2.5 text-sm text-[#2B211E] placeholder:text-[#9C8D85] focus:border-[#6D1D36] focus:bg-white focus:outline-none"
              />
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-white shadow-xs transition hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" />
              Continue to WhatsApp ({settings.phone_display || `+${settings.whatsapp_number}`})
              <ExternalLink className="h-3.5 w-3.5 opacity-80" />
            </a>
          </div>

          {/* Option 2: Visit Shop Address */}
          <div className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2B211E] text-white">
                <Store className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h3 className="font-serif-display text-lg font-medium text-[#2B211E]">
                  Visit Our Boutique Directly
                </h3>
                <p className="mt-0.5 text-xs text-[#6B5B54]">
                  Experience fabric texture &amp; sizing assistance in person at our showroom.
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5 rounded-xl bg-[#FAF6F2] p-3.5 text-sm text-[#4A3D38]">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#6D1D36]" />
                <div>
                  <p className="font-semibold text-[#2B211E]">{settings.shop_name}</p>
                  <p>{settings.shop_address}</p>
                  {settings.city_state && <p className="text-[#7A6860]">{settings.city_state}</p>}
                </div>
              </div>

              {settings.opening_hours && (
                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#7A6860]" />
                  <span>{settings.opening_hours}</span>
                </div>
              )}

              {settings.phone_display && (
                <div className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-[#7A6860]" />
                  <a
                    href={`tel:${settings.phone_display.replace(/\s+/g, "")}`}
                    className="font-semibold text-[#2B211E] underline decoration-[#DFD4CA] underline-offset-2 hover:text-[#6D1D36]"
                  >
                    {settings.phone_display}
                  </a>
                </div>
              )}

              {settings.email && (
                <div className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-[#7A6860]" />
                  <a
                    href={`mailto:${settings.email}`}
                    className="font-semibold text-emerald-700 hover:underline"
                  >
                    {settings.email}
                  </a>
                </div>
              )}
            </div>

            <div className="mt-3.5 flex flex-wrap gap-2.5">
              {settings.google_maps_url && (
                <a
                  href={settings.google_maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#2B211E] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-[#3F312D]"
                >
                  <MapPin className="h-4 w-4" />
                  Open Google Maps
                </a>
              )}
              <button
                type="button"
                onClick={handleCopyAddress}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#DFD4CA] bg-white px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#2B211E] transition hover:bg-[#FAF6F2]"
              >
                {copiedAddress ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copy Address
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
