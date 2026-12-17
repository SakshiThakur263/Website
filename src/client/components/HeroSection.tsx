import { ArrowRight, Sparkles } from "lucide-react";
import type { ShopSettings } from "../../shared/types";

interface HeroSectionProps {
  settings: ShopSettings;
  onShopNow: () => void;
  onExploreCollections: () => void;
}

export function HeroSection({
  settings,
  onShopNow,
  onExploreCollections,
}: HeroSectionProps) {
  const titleWords = (settings.hero_title || "Comfort Meets Confidence").trim().split(/\s+/);
  const lastWord = titleWords.length > 1 ? titleWords.pop() : "";
  const leadingWords = titleWords.join(" ");

  const posterImage = settings.hero_image_url || "/hero-banner.jpg";
  const hasVideo = Boolean(settings.hero_video_url && settings.hero_video_url.trim());

  return (
    <section className="relative min-h-[540px] overflow-hidden bg-[#2B211E] text-white sm:min-h-[600px] lg:min-h-[640px]">
      {/* Background Video or Full-Head Editorial Photo */}
      {hasVideo ? (
        <video
          key={settings.hero_video_url}
          src={settings.hero_video_url}
          poster={posterImage}
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      ) : (
        <img
          src={posterImage}
          alt={settings.shop_name}
          className="animate-ken-burns absolute inset-0 h-full w-full object-cover object-[78%_top] will-change-transform"
        />
      )}

      {/* Warm Espresso Gradient Scrim for Left Typography */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(90deg, rgba(43,33,30,0.94) 0%, rgba(43,33,30,0.82) 42%, rgba(43,33,30,0.22) 78%, rgba(43,33,30,0.12) 100%)",
        }}
      />

      <div className="relative mx-auto flex min-h-[540px] max-w-[1380px] flex-col justify-center px-6 py-16 sm:min-h-[600px] sm:px-10 lg:min-h-[640px]">
        <div className="max-w-xl">
          {/* Collection Badge */}
          <div className="animate-hero-1 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/25 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#EDE3DC] backdrop-blur-xs">
            <Sparkles className="h-3 w-3 text-[#E8C5B8]" />
            <span>{settings.hero_badge || "AUTUMN / WINTER 2026 COLLECTION"}</span>
          </div>

          {/* Serif Display Headline */}
          <h1 className="animate-hero-2 mt-6 font-serif-display text-4xl font-medium leading-[1.06] tracking-tight text-white sm:text-6xl lg:text-[68px]">
            {leadingWords}
            {lastWord && (
              <>
                <br />
                <em className="font-normal italic text-[#F7F1EB]">{lastWord}</em>
              </>
            )}
          </h1>

          {/* Subtitle */}
          <p className="animate-hero-3 mt-5 max-w-md text-sm leading-relaxed text-[#D8CCC4] sm:text-base">
            {settings.hero_subtitle}
          </p>

          {/* CTA Pill Buttons */}
          <div className="animate-hero-4 mt-8 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={onShopNow}
              className="btn-sheen inline-flex items-center gap-2.5 rounded-full bg-white px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#2B211E] shadow-sm transition hover:bg-[#FAF6F2] active:scale-[0.98]"
            >
              <span>Shop Now</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={onExploreCollections}
              className="inline-flex items-center justify-center rounded-full border border-white/25 bg-black/20 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-white backdrop-blur-xs transition hover:border-white/50 hover:bg-white/10 active:scale-[0.98]"
            >
              Explore Collection
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Right Subtle Tagline */}
      <p className="pointer-events-none absolute bottom-6 right-8 hidden text-[11px] font-medium uppercase tracking-[0.28em] text-white/70 sm:block">
        SHEER · SOFT · CONFIDENT
      </p>
    </section>
  );
}
