import { ExternalLink, MapPin, MessageCircle, Sparkles } from "lucide-react";
import type { AdBanner, ShopSettings } from "../../shared/types";
import { Reveal } from "./Reveal";

interface AdBannerListProps {
  ads: AdBanner[];
  settings: ShopSettings;
  onOpenShopInfo: () => void;
}

export function AdBannerList({ ads, settings, onOpenShopInfo }: AdBannerListProps) {
  if (ads.length === 0) return null;

  const phone = settings.whatsapp_number.replace(/[^\d]/g, "");

  return (
    <Reveal>
      <section className="mx-auto max-w-[1380px] px-4 pt-8 sm:px-8">
        <div className={`grid gap-4 ${ads.length > 1 ? "md:grid-cols-2" : ""}`}>
          {ads.map((ad) => {
            const waHref = `https://wa.me/${phone}?text=${encodeURIComponent(
              `Hello *${settings.shop_name}*! I saw your offer: *${ad.title}* and would like more details.`
            )}`;

            return (
              <div
                key={ad.id}
                className="flex flex-col justify-between gap-4 overflow-hidden rounded-2xl border border-[#E5D8CE] bg-white p-5 shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-[#D4C0B2] hover:shadow-md sm:flex-row sm:items-center sm:p-6"
              >
              <div className="flex items-center gap-4">
                {ad.image_url && (
                  <img
                    src={ad.image_url}
                    alt={ad.title}
                    className="h-20 w-20 shrink-0 rounded-xl bg-[#F3ECE6] object-cover sm:h-24 sm:w-24"
                  />
                )}
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#6D1D36]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#6D1D36]">
                    <Sparkles className="h-3 w-3" />
                    {ad.badge_text || "FEATURED AD"}
                  </span>
                  <h3 className="mt-1.5 font-serif-display text-lg font-medium text-[#2B211E] sm:text-xl">
                    {ad.title}
                  </h3>
                  {ad.subtitle && (
                    <p className="mt-1 text-xs leading-relaxed text-[#6B5B54] sm:text-sm">
                      {ad.subtitle}
                    </p>
                  )}
                </div>
              </div>

              <div className="shrink-0">
                {ad.action_type === "shop_info" ? (
                  <button
                    type="button"
                    onClick={onOpenShopInfo}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#2B211E] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#3F312D] sm:w-auto"
                  >
                    <MapPin className="h-4 w-4 text-[#E8C5B8]" />
                    {ad.cta_text}
                  </button>
                ) : ad.action_type === "url" && ad.target_url ? (
                  <a
                    href={ad.target_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#6D1D36] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#57152A] sm:w-auto"
                  >
                    {ad.cta_text}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-sheen inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-emerald-700 active:scale-[0.98] sm:w-auto"
                  >
                    <MessageCircle className="h-4 w-4" />
                    {ad.cta_text}
                  </a>
                )}
              </div>
            </div>
          );
        })}
        </div>
      </section>
    </Reveal>
  );
}
