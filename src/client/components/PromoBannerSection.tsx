import { CheckCircle2, MapPin, MessageCircle, Sparkles } from "lucide-react";
import type { ShopSettings } from "../../shared/types";
import { Reveal } from "./Reveal";

interface PromoBannerSectionProps {
  settings: ShopSettings;
  onOpenShopInfo: () => void;
}

export function PromoBannerSection({ settings, onOpenShopInfo }: PromoBannerSectionProps) {
  const wholesaleWhatsAppUrl = `https://wa.me/${settings.whatsapp_number.replace(/[^\d]/g, "")}?text=${encodeURIComponent(
    `Hello *${settings.shop_name} (TOUCH FEEL)®*!\n\nI am interested in *Wholesale / Bulk Orders* for Lingerie, Innerwear & Night Wear. Please share your wholesale catalog and factory rates.`
  )}`;

  return (
    <Reveal>
      <section className="mx-auto max-w-[1380px] px-4 pb-14 sm:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#6D1D36] via-[#57152A] to-[#2B211E] p-7 text-white shadow-xl sm:p-10 lg:p-12">
          <div className="animate-float-glow pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#F1C6D3]/20 blur-3xl" />
          <div className="animate-float-glow pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-amber-200/15 blur-3xl" />

        <div className="relative grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F7DCE4]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>(TOUCH FEEL)® · Manufacturing &amp; Wholesale</span>
            </div>

            <h2 className="mt-4 font-serif-display text-3xl font-medium leading-tight text-white sm:text-4xl">
              Wholesale &amp; Boutique Bulk Orders Welcome
            </h2>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#F1E4E8] sm:text-base">
              Looking for retail stock or festive bulk sets in Lingerie, Innerwear &amp; Night Wear?
              Order directly from {settings.shop_name} at factory-direct wholesale pricing — zero
              middlemen, zero online payment fees.
            </p>

            <div className="mt-5 grid gap-2.5 text-xs font-medium text-[#FAF6F2] sm:grid-cols-3">
              <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                <span>Direct Factory Rates</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                <span>Mixed Size &amp; Shade Sets</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                <span>Store Pickup &amp; Dispatch</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-white/15 bg-black/20 p-5 backdrop-blur-xs lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F1C6D3]">
              Instant Wholesale Desk
            </p>
            <p className="text-sm text-[#EDE3DC]">
              Request today&apos;s wholesale price sheet on WhatsApp or visit our showroom at{" "}
              <span className="font-semibold text-white">{settings.shop_address}</span>.
            </p>

            <a
              href={wholesaleWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-sheen mt-1 flex items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition hover:bg-emerald-500 active:scale-[0.98]"
            >
              <MessageCircle className="h-4 w-4" />
              Enquire Wholesale on WhatsApp
            </a>

            <button
              type="button"
              onClick={onOpenShopInfo}
              className="flex items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-white/20 active:scale-[0.98]"
            >
              <MapPin className="h-4 w-4 text-[#F1C6D3]" />
              View Showroom Address &amp; Timings
            </button>
          </div>
        </div>
      </div>
      </section>
    </Reveal>
  );
}
