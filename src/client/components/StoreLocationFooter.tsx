import { Clock, Mail, MapPin, MessageCircle, Phone, ShieldCheck, Store } from "lucide-react";
import type { ShopSettings } from "../../shared/types";

interface StoreLocationFooterProps {
  settings: ShopSettings;
  onNavigateAdmin: () => void;
}

export function StoreLocationFooter({ settings, onNavigateAdmin }: StoreLocationFooterProps) {
  const whatsappUrl = `https://wa.me/${settings.whatsapp_number.replace(/[^\d]/g, "")}?text=${encodeURIComponent(
    `Hello ${settings.shop_name}! I would like to enquire about visiting your showroom.`
  )}`;

  return (
    <footer className="mt-16 border-t border-[#E8DFD7] bg-[#2B211E] text-[#FAF6F2]">
      <div className="mx-auto max-w-[1380px] px-4 py-12 sm:px-8">
        <div className="grid gap-8 rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E8C5B8]">
              <Store className="h-3.5 w-3.5" />
              Visit Our Showroom · Direct Contact
            </div>
            <h2 className="mt-4 font-serif-display text-3xl font-medium text-white">
              {settings.shop_name}
            </h2>
            <p className="mt-1 text-xs uppercase tracking-[0.2em] text-[#C8B9B0]">
              {settings.tagline}
            </p>

            <div className="mt-6 space-y-3 text-sm text-[#DFD4CA]">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#E8C5B8]" />
                <div>
                  <p className="font-semibold text-white">{settings.shop_address}</p>
                  {settings.city_state && <p className="text-[#C8B9B0]">{settings.city_state}</p>}
                </div>
              </div>

              {settings.opening_hours && (
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#C8B9B0]" />
                  <span>{settings.opening_hours}</span>
                </div>
              )}

              {settings.phone_display && (
                <div className="flex items-center gap-3">
                  <Phone className="h-5 w-5 shrink-0 text-[#C8B9B0]" />
                  <a
                    href={`tel:${settings.phone_display.replace(/\s+/g, "")}`}
                    className="font-semibold text-white hover:text-[#E8C5B8]"
                  >
                    {settings.phone_display}
                  </a>
                </div>
              )}

              {settings.email && (
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 shrink-0 text-[#C8B9B0]" />
                  <a
                    href={`mailto:${settings.email}`}
                    className="font-semibold text-emerald-400 hover:underline"
                  >
                    {settings.email}
                  </a>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-center gap-3 lg:col-span-5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-white shadow-xs transition hover:bg-emerald-500"
            >
              <MessageCircle className="h-4 w-4" />
              Message Us on WhatsApp
            </a>

            {settings.google_maps_url && (
              <a
                href={settings.google_maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-white/20"
              >
                <MapPin className="h-4 w-4" />
                Get Directions on Google Maps
              </a>
            )}
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#B3A39A]">
          <p>
            © {new Date().getFullYear()} {settings.shop_name}. Direct Product Showcase (No Payment
            Gateway).
          </p>
          <button
            type="button"
            onClick={onNavigateAdmin}
            className="inline-flex items-center gap-1.5 font-semibold text-[#E8C5B8] hover:text-white"
          >
            <ShieldCheck className="h-4 w-4" />
            Admin Dashboard
          </button>
        </div>
      </div>
    </footer>
  );
}
