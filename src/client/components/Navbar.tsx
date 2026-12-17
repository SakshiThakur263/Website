import { useState } from "react";
import {
  Heart,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import type { ShopSettings } from "../../shared/types";

export type NavSection =
  | "home"
  | "shop"
  | "new-arrivals"
  | "best-sellers"
  | "collections"
  | "about"
  | "contact";

interface NavbarProps {
  settings: ShopSettings;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  wishlistCount: number;
  cartCount: number;
  onOpenWishlist: () => void;
  onOpenCart: () => void;
  onNavigateAdmin: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "shop", label: "Shop" },
  { id: "collections", label: "Collections" },
  { id: "about", label: "About Us" },
  { id: "contact", label: "Contact" },
];

export function Navbar({
  settings,
  activeSection,
  onSelectSection,
  searchQuery,
  onSearchChange,
  wishlistCount,
  cartCount,
  onOpenWishlist,
  onOpenCart,
  onNavigateAdmin,
}: NavbarProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (section: NavSection) => {
    onSelectSection(section);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-30">
      {/* Top Announcement Bar */}
      {settings.announcement_text && (
        <div className="bg-[#6D1D36] px-4 py-2 text-center text-[11px] font-medium uppercase tracking-[0.18em] text-[#FAF6F2]">
          <span className="inline-flex items-center justify-center gap-2">
            <Sparkles className="h-3 w-3 shrink-0 text-[#F1C6D3]" />
            <span className="truncate">{settings.announcement_text}</span>
          </span>
        </div>
      )}

      {/* Main Header */}
      <div className="border-b border-[#E8DFD7] bg-[#FAF6F2]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-6 px-4 py-3.5 sm:px-8">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => handleNavClick("home")}
            className="flex shrink-0 items-center gap-3 text-left"
          >
            <svg
              viewBox="0 0 36 36"
              className="h-9 w-9 shrink-0 text-[#6D1D36]"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M18 4C11 9.5 8 15.5 13 24.5C15 28 17.5 30.5 18 32C18.5 30.5 21 28 23 24.5C28 15.5 25 9.5 18 4Z"
                stroke="currentColor"
                strokeWidth="2.2"
              />
              <path
                d="M18 10C15 14 14 18 18 24C22 18 21 14 18 10Z"
                fill="currentColor"
                fillOpacity="0.22"
                stroke="currentColor"
                strokeWidth="1.6"
              />
            </svg>
            <div className="whitespace-nowrap">
              <p className="font-serif-display text-xl font-semibold leading-none tracking-tight text-[#2B211E] sm:text-2xl">
                {settings.shop_name}
              </p>
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7A6860]">
                TOUCH FEEL® · HOSIERY &amp; NIGHT WEAR
              </p>
            </div>
          </button>

          {/* Clean Single-Line Navigation */}
          <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary">
            {NAV_ITEMS.map((item) => {
              const active =
                activeSection === item.id ||
                (item.id === "shop" &&
                  (activeSection === "new-arrivals" || activeSection === "best-sellers"));
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`relative whitespace-nowrap py-1.5 text-[13px] font-medium transition ${
                    active
                      ? "font-semibold text-[#2B211E]"
                      : "text-[#6B5B54] hover:text-[#2B211E]"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-[#6D1D36]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Utility Actions */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              className="rounded-full p-2 text-[#2B211E] transition hover:bg-[#EFE7DF]"
              aria-label="Toggle product search"
              title="Search products"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>

            <button
              type="button"
              onClick={onNavigateAdmin}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#DFD4CA] bg-white px-3 py-1.5 text-xs font-medium text-[#2B211E] transition hover:border-[#6D1D36] hover:text-[#6D1D36]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#6D1D36]" />
              <span>Admin</span>
            </button>

            <button
              type="button"
              onClick={onOpenWishlist}
              className="relative rounded-full p-2 text-[#2B211E] transition hover:bg-[#EFE7DF]"
              aria-label="Open wishlist"
              title="Wishlist"
            >
              <Heart className="h-[18px] w-[18px]" />
              {wishlistCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-[#6D1D36] px-1 text-[10px] font-bold text-white">
                  {wishlistCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              className="relative rounded-full p-2 text-[#2B211E] transition hover:bg-[#EFE7DF]"
              aria-label="Open shopping bag"
              title="Shopping Bag"
            >
              <ShoppingBag className="h-[18px] w-[18px]" />
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-[#6D1D36] px-1 text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="rounded-full p-2 text-[#2B211E] hover:bg-[#EFE7DF] lg:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-[#E8DFD7] bg-white px-4 py-3 sm:px-8">
            <div className="mx-auto flex max-w-2xl items-center gap-2">
              <Search className="h-4 w-4 text-[#8A7972]" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  if (activeSection === "home") onSelectSection("shop");
                }}
                placeholder="Search hosiery, lingerie, night wear, or SKU..."
                className="w-full bg-transparent text-sm text-[#2B211E] placeholder:text-[#9D8D85] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  className="text-xs font-semibold text-[#6D1D36]"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        )}

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[#E8DFD7] bg-[#FAF6F2] px-4 py-3 lg:hidden">
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`rounded-xl px-3 py-2 text-left text-sm font-medium ${
                      active
                        ? "bg-[#6D1D36] text-white"
                        : "text-[#2B211E] hover:bg-[#EFE7DF]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
