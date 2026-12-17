import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  Loader2,
  MapPin,
  MessageCircle,
  SlidersHorizontal,
  Sparkles,
  Store,
} from "lucide-react";
import type { AdBanner, CartItem, Category, Product, ShopSettings } from "../shared/types";
import { fetchStorefront } from "./api";
import { AdBannerList } from "./components/AdBannerList";
import { AdminDashboard } from "./components/AdminDashboard";
import { BuyOptionsModal } from "./components/BuyOptionsModal";
import { CartDrawer } from "./components/CartDrawer";
import { HeroSection } from "./components/HeroSection";
import { Navbar, type NavSection } from "./components/Navbar";
import { ProductCard } from "./components/ProductCard";
import { ProductDetailModal } from "./components/ProductDetailModal";
import { PromoBannerSection } from "./components/PromoBannerSection";
import { Reveal } from "./components/Reveal";
import { StoreLocationFooter } from "./components/StoreLocationFooter";
import { WishlistDrawer } from "./components/WishlistDrawer";

const CART_STORAGE_KEY = "arihant_bag_v1";
const WISHLIST_STORAGE_KEY = "arihant_wishlist_v1";

function loadJsonArray<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function App() {
  const [route, setRoute] = useState<"store" | "admin">(() =>
    window.location.pathname.startsWith("/admin") ? "admin" : "store"
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [ads, setAds] = useState<AdBanner[]>([]);

  const [activeSection, setActiveSection] = useState<NavSection>("home");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(() => loadJsonArray<CartItem>(CART_STORAGE_KEY));
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    loadJsonArray<string>(WISHLIST_STORAGE_KEY)
  );
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const [buyModalState, setBuyModalState] = useState<{
    open: boolean;
    singleOrder?: { product: Product; quantity: number; variant?: string } | null;
    useCart?: boolean;
  }>({ open: false });

  const shopRef = useRef<HTMLElement | null>(null);
  const collectionsRef = useRef<HTMLElement | null>(null);
  const aboutRef = useRef<HTMLElement | null>(null);
  const contactRef = useRef<HTMLElement | null>(null);

  const navigateTo = useCallback((target: "store" | "admin") => {
    const nextPath = target === "admin" ? "/admin" : "/";
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, "", nextPath);
    }
    setRoute(target);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname.startsWith("/admin") ? "admin" : "store");
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlistIds]);

  const loadStorefront = useCallback(async () => {
    try {
      setError(null);
      const data = await fetchStorefront();
      setSettings(data.settings);
      setCategories(data.categories);
      setProducts(data.products);
      setAds(data.ads ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load catalog");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStorefront();
  }, [loadStorefront]);

  const handleSelectNavSection = (section: NavSection) => {
    setActiveSection(section);
    if (section === "home") {
      setSelectedCategory("all");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (section === "shop" || section === "new-arrivals" || section === "best-sellers") {
      if (section === "shop") setSelectedCategory("all");
      shopRef.current?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (section === "collections") {
      collectionsRef.current?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (section === "about") {
      aboutRef.current?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (section === "contact") {
      contactRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const visibleProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (activeSection === "new-arrivals" && p.badge.toLowerCase() !== "new") {
        return false;
      }
      if (
        activeSection === "best-sellers" &&
        !p.featured &&
        !p.badge.toLowerCase().includes("best")
      ) {
        return false;
      }
      if (selectedCategory !== "all" && p.category_id !== selectedCategory) {
        return false;
      }
      if (inStockOnly && !p.in_stock) {
        return false;
      }
      if (q) {
        const hay = `${p.name} ${p.description} ${p.sku} ${p.category_name ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, activeSection, selectedCategory, inStockOnly, searchQuery]);

  const wishlistProducts = useMemo(
    () => products.filter((p) => wishlistIds.includes(p.id)),
    [products, wishlistIds]
  );

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => {
      setToastText((prev) => (prev === msg ? null : prev));
    }, 2200);
  };

  const toggleWishlist = (productId: string) => {
    const already = wishlistIds.includes(productId);
    setWishlistIds((prev) =>
      already ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
    showToast(already ? "Removed from Wishlist" : "Saved to Wishlist");
  };

  const handleAddToCart = (product: Product, quantity = 1, variant?: string) => {
    const chosenVariant = variant ?? product.variants[0];
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) => item.product.id === product.id && item.variant === chosenVariant
      );
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + quantity };
        return copy;
      }
      return [...prev, { product, quantity, variant: chosenVariant }];
    });
    showToast(`Added "${product.name}" to Bag`);
  };

  const handleBuySingle = (product: Product, quantity = 1, variant?: string) => {
    setDetailProduct(null);
    setBuyModalState({
      open: true,
      singleOrder: {
        product,
        quantity,
        variant: variant ?? product.variants[0],
      },
      useCart: false,
    });
  };

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#FAF6F2]">
        <Loader2 className="h-9 w-9 animate-spin text-[#6D1D36]" />
        <p className="text-sm font-medium text-[#7A6860]">Loading boutique showcase...</p>
      </div>
    );
  }

  if (error || !settings) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#FAF6F2] p-6 text-center">
        <p className="font-serif-display text-xl font-medium text-[#2B211E]">
          Unable to load storefront
        </p>
        <p className="text-sm text-[#7A6860]">{error || "Unknown error"}</p>
        <button
          type="button"
          onClick={loadStorefront}
          className="rounded-full bg-[#6D1D36] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  if (route === "admin") {
    return (
      <AdminDashboard
        settings={settings}
        categories={categories}
        products={products}
        ads={ads}
        onRefreshStorefront={loadStorefront}
        onBackToStore={() => navigateTo("store")}
      />
    );
  }

  const sectionHeading =
    activeSection === "new-arrivals"
      ? "New Arrivals"
      : activeSection === "best-sellers"
        ? "Best Sellers"
        : "Curated Showcase";

  return (
    <div className="min-h-screen bg-[#FAF6F2] text-[#2B211E]">
      <Navbar
        settings={settings}
        activeSection={activeSection}
        onSelectSection={handleSelectNavSection}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        wishlistCount={wishlistProducts.length}
        cartCount={cartCount}
        onOpenWishlist={() => setWishlistOpen(true)}
        onOpenCart={() => setCartOpen(true)}
        onNavigateAdmin={() => navigateTo("admin")}
      />

      <HeroSection
        settings={settings}
        onShopNow={() => handleSelectNavSection("shop")}
        onExploreCollections={() => handleSelectNavSection("collections")}
      />

      {/* Luxury Boutique Marquee Strip */}
      <div className="overflow-hidden border-b border-[#E5D8CE] bg-white py-3">
        <div className="animate-marquee items-center gap-8 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#6D1D36]">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex shrink-0 items-center gap-8 pr-8">
              <span>(TOUCH FEEL)®</span>
              <span className="text-[#C8B9B0]">•</span>
              <span>Manufacturing &amp; Wholesale</span>
              <span className="text-[#C8B9B0]">•</span>
              <span>Lingerie, Innerwear &amp; Night Wear</span>
              <span className="text-[#C8B9B0]">•</span>
              <span>Sheer · Soft · Confident</span>
              <span className="text-[#C8B9B0]">•</span>
              <span>LordGanj, Jabalpur Showroom</span>
              <span className="text-[#C8B9B0]">•</span>
              <span>Direct WhatsApp Ordering</span>
              <span className="text-[#C8B9B0]">•</span>
            </div>
          ))}
        </div>
      </div>

      {/* Admin-managed Top Promotional / Ad Banners */}
      <AdBannerList
        ads={ads.filter((a) => a.active && a.placement === "top")}
        settings={settings}
        onOpenShopInfo={() =>
          setBuyModalState({ open: true, singleOrder: null, useCart: false })
        }
      />

      {/* Shop / Catalog Section */}
      <main ref={shopRef} className="mx-auto max-w-[1380px] px-4 py-14 sm:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#6D1D36]">
              Direct Showcase · Zero Payment Gateway
            </p>
            <h2 className="mt-1 font-serif-display text-3xl font-medium text-[#2B211E] sm:text-4xl">
              {sectionHeading}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(["shop", "new-arrivals", "best-sellers"] as const).map((tab) => {
              const label =
                tab === "shop"
                  ? "All"
                  : tab === "new-arrivals"
                    ? "New Arrivals"
                    : "Best Sellers";
              const isSelected =
                activeSection === tab || (tab === "shop" && activeSection === "home");
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveSection(tab)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-wider transition ${
                    isSelected
                      ? "bg-[#2B211E] text-white"
                      : "border border-[#DFD4CA] bg-white text-[#5A4B45] hover:border-[#6D1D36]"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Category Pills + In-Stock Filter */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`shrink-0 rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-wider transition ${
                selectedCategory === "all"
                  ? "bg-[#6D1D36] text-white shadow-xs"
                  : "border border-[#DFD4CA] bg-white text-[#5A4B45] hover:border-[#6D1D36]"
              }`}
            >
              All ({products.length})
            </button>

            {categories.map((cat) => {
              const active = selectedCategory === cat.id;
              const count = products.filter((p) => p.category_id === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`shrink-0 rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-wider transition ${
                    active
                      ? "bg-[#6D1D36] text-white shadow-xs"
                      : "border border-[#DFD4CA] bg-white text-[#5A4B45] hover:border-[#6D1D36]"
                  }`}
                >
                  {cat.name} ({count})
                </button>
              );
            })}
          </div>

          <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 self-start rounded-full border border-[#DFD4CA] bg-white px-4 py-2 text-xs font-semibold text-[#5A4B45] sm:self-auto">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#6D1D36]" />
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="accent-[#6D1D36]"
            />
            In Stock Only
          </label>
        </div>

        {/* Product Grid */}
        {visibleProducts.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-[#DFD4CA] bg-white p-12 text-center">
            <p className="font-serif-display text-xl font-medium text-[#2B211E]">
              No matching pieces found
            </p>
            <p className="mt-1 text-sm text-[#7A6860]">
              Try switching categories or clearing your active filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveSection("shop");
                setSelectedCategory("all");
                setSearchQuery("");
                setInStockOnly(false);
              }}
              className="mt-4 rounded-full bg-[#6D1D36] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {visibleProducts.map((product, idx) => (
              <Reveal key={product.id} delayMs={Math.min(idx * 55, 280)}>
                <ProductCard
                  product={product}
                  settings={settings}
                  wishlisted={wishlistIds.includes(product.id)}
                  onToggleWishlist={toggleWishlist}
                  onOpenDetail={setDetailProduct}
                  onAddToCart={(p) => handleAddToCart(p, 1)}
                  onBuyNow={(p) => handleBuySingle(p, 1)}
                />
              </Reveal>
            ))}
          </div>
        )}
      </main>

      {/* Admin-managed Mid-Page Promotional / Ad Banners */}
      <AdBannerList
        ads={ads.filter((a) => a.active && a.placement === "middle")}
        settings={settings}
        onOpenShopInfo={() =>
          setBuyModalState({ open: true, singleOrder: null, useCart: false })
        }
      />

      {/* In-House Wholesale & Bulk Orders Promotional Banner */}
      <PromoBannerSection
        settings={settings}
        onOpenShopInfo={() =>
          setBuyModalState({ open: true, singleOrder: null, useCart: false })
        }
      />

      {/* Collections Grid Section */}
      <section
        ref={collectionsRef}
        className="border-t border-[#E8DFD7] bg-white py-14"
      >
        <div className="mx-auto max-w-[1380px] px-4 sm:px-8">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#6D1D36]">
                Browse By Category
              </p>
              <h2 className="mt-1 font-serif-display text-3xl font-medium text-[#2B211E]">
                Our Collections
              </h2>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((cat, idx) => {
              const count = products.filter((p) => p.category_id === cat.id).length;
              return (
                <Reveal key={cat.id} delayMs={idx * 70}>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSection("shop");
                      setSelectedCategory(cat.id);
                      shopRef.current?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="group flex h-full w-full flex-col justify-between rounded-2xl border border-[#EAE0D7] bg-[#FAF6F2] p-6 text-left transition-all duration-300 hover:-translate-y-1 hover:border-[#6D1D36] hover:bg-white hover:shadow-lg"
                  >
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#6D1D36]">
                        {count} {count === 1 ? "Piece" : "Pieces"}
                      </span>
                      <h3 className="mt-2 font-serif-display text-xl font-medium text-[#2B211E]">
                        {cat.name}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#7A6860]">
                        {cat.description || "Explore curated pieces in this collection."}
                      </p>
                    </div>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2B211E] group-hover:text-[#6D1D36]">
                      Explore <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </span>
                  </button>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* About Us Section */}
      <section ref={aboutRef} className="border-t border-[#E8DFD7] bg-[#FAF6F2] py-14">
        <div className="mx-auto grid max-w-[1380px] gap-8 px-4 sm:px-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#6D1D36]">
              About {settings.shop_name}
            </p>
            <h2 className="mt-2 font-serif-display text-3xl font-medium text-[#2B211E] sm:text-4xl">
              Crafted for Comfort, Tailored for Every Silhouette
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#5A4B45] sm:text-base">
              At {settings.shop_name}, we bring fine Italian-knit sheer hosiery, delicate French
              lace stockings, and breathable intimates directly to you. Browse our entire catalog
              online with complete pricing transparency — no forced account signup and no online
              payment gateway hassle.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3 lg:col-span-6">
            <div className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
              <Sparkles className="h-5 w-5 text-[#6D1D36]" />
              <h3 className="mt-3 font-serif-display text-base font-medium text-[#2B211E]">
                Curated Quality
              </h3>
              <p className="mt-1 text-xs text-[#7A6860]">
                Soft-touch deniers &amp; breathable modal blends checked in-store.
              </p>
            </div>
            <div className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
              <MessageCircle className="h-5 w-5 text-emerald-600" />
              <h3 className="mt-3 font-serif-display text-base font-medium text-[#2B211E]">
                WhatsApp Ordering
              </h3>
              <p className="mt-1 text-xs text-[#7A6860]">
                Confirm sizes, shades &amp; home delivery directly with our team.
              </p>
            </div>
            <div className="rounded-2xl border border-[#E8DFD7] bg-white p-5">
              <Store className="h-5 w-5 text-[#2B211E]" />
              <h3 className="mt-3 font-serif-display text-base font-medium text-[#2B211E]">
                Showroom Visit
              </h3>
              <p className="mt-1 text-xs text-[#7A6860]">
                Walk into our boutique anytime for personal fit guidance.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Contact / Showroom Footer */}
      <div ref={contactRef as React.RefObject<HTMLDivElement>}>
        <StoreLocationFooter
          settings={settings}
          onNavigateAdmin={() => navigateTo("admin")}
        />
      </div>

      {/* Floating WhatsApp + Shop Address Pill */}
      <div className="fixed bottom-4 right-4 z-30 flex items-center gap-2 sm:bottom-6 sm:right-6">
        <button
          type="button"
          onClick={() =>
            setBuyModalState({ open: true, singleOrder: null, useCart: false })
          }
          className="inline-flex items-center gap-2 rounded-full border border-[#DFD4CA] bg-white px-4 py-3 text-xs font-bold text-[#2B211E] shadow-lg transition hover:bg-[#FAF6F2] sm:hidden"
        >
          <MapPin className="h-4 w-4 text-[#6D1D36]" />
          Shop Address
        </button>

        <a
          href={`https://wa.me/${settings.whatsapp_number.replace(/[^\d]/g, "")}?text=${encodeURIComponent(
            `Hello ${settings.shop_name}! I need help choosing from your collection.`
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-sheen inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-emerald-700 active:scale-[0.98]"
        >
          <MessageCircle className="h-4 w-4" />
          WhatsApp Us
        </a>
      </div>

      {/* Subtle Toast Feedback */}
      {toastText && (
        <div className="animate-modal-pop fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#2B211E] px-5 py-2.5 text-xs font-semibold text-white shadow-xl">
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          <span>{toastText}</span>
        </div>
      )}

      {/* Modals & Drawers */}
      <ProductDetailModal
        product={detailProduct}
        settings={settings}
        onClose={() => setDetailProduct(null)}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuySingle}
      />

      <WishlistDrawer
        open={wishlistOpen}
        onClose={() => setWishlistOpen(false)}
        items={wishlistProducts}
        settings={settings}
        onRemove={toggleWishlist}
        onAddToCart={(p) => handleAddToCart(p, 1)}
        onBuyNow={(p) => handleBuySingle(p, 1)}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        settings={settings}
        onUpdateQty={(idx, delta) => {
          setCart((prev) =>
            prev
              .map((item, i) =>
                i === idx ? { ...item, quantity: item.quantity + delta } : item
              )
              .filter((item) => item.quantity > 0)
          );
        }}
        onRemoveItem={(idx) =>
          setCart((prev) => prev.filter((_, i) => i !== idx))
        }
        onClearCart={() => setCart([])}
        onCheckout={() => {
          setCartOpen(false);
          setBuyModalState({ open: true, singleOrder: null, useCart: true });
        }}
      />

      <BuyOptionsModal
        open={buyModalState.open}
        onClose={() => setBuyModalState({ open: false })}
        settings={settings}
        singleOrder={buyModalState.singleOrder}
        cartItems={buyModalState.useCart ? cart : undefined}
      />
    </div>
  );
}

export default App;
