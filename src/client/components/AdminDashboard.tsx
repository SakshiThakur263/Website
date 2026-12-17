import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  Edit3,
  FolderPlus,
  ImagePlus,
  Loader2,
  Lock,
  LogOut,
  Megaphone,
  Package,
  Plus,
  Settings,
  Tag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { AdBanner, Category, Product, ShopSettings } from "../../shared/types";
import { formatPrice } from "../../shared/whatsapp";
import {
  adminLogin,
  adminLogout,
  bulkDeleteProducts,
  checkAdminSession,
  createAd,
  createCategory,
  createProduct,
  deleteAd,
  deleteCategory,
  deleteProduct,
  updateAd,
  updateCategory,
  updateProduct,
  updateShopSettings,
  uploadProductImage,
} from "../api";

interface AdminDashboardProps {
  settings: ShopSettings;
  categories: Category[];
  products: Product[];
  ads: AdBanner[];
  onRefreshStorefront: () => Promise<void>;
  onBackToStore: () => void;
}

type AdminTab = "products" | "categories" | "ads" | "settings";

interface ProductFormState {
  id?: string;
  category_id: string;
  name: string;
  description: string;
  price: string;
  compare_at_price: string;
  sku: string;
  badge: string;
  in_stock: boolean;
  featured: boolean;
  image_url: string;
  variantsText: string;
}

export function AdminDashboard({
  settings,
  categories,
  products,
  ads,
  onRefreshStorefront,
  onBackToStore,
}: AdminDashboardProps) {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>("products");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("all");
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Product modal state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [productForm, setProductForm] = useState<ProductFormState>({
    category_id: categories[0]?.id ?? "",
    name: "",
    description: "",
    price: "",
    compare_at_price: "",
    sku: "",
    badge: "",
    in_stock: true,
    featured: false,
    image_url: "",
    variantsText: "",
  });

  // Category form state
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [catName, setCatName] = useState("");
  const [catDescription, setCatDescription] = useState("");
  const [catSortOrder, setCatSortOrder] = useState("10");

  // Shop settings form state
  const [settingsForm, setSettingsForm] = useState<ShopSettings>(settings);

  // Ad / Promotional Banner form state
  const [editingAdId, setEditingAdId] = useState<string | null>(null);
  const [uploadingAdImage, setUploadingAdImage] = useState(false);
  const [uploadingHeroMedia, setUploadingHeroMedia] = useState<"image" | "video" | null>(null);
  const [adForm, setAdForm] = useState<{
    title: string;
    subtitle: string;
    badge_text: string;
    image_url: string;
    cta_text: string;
    action_type: "whatsapp" | "shop_info" | "url";
    target_url: string;
    placement: "top" | "middle";
    active: boolean;
    sort_order: string;
  }>({
    title: "",
    subtitle: "",
    badge_text: "FEATURED AD",
    image_url: "",
    cta_text: "Enquire on WhatsApp",
    action_type: "whatsapp",
    target_url: "",
    placement: "top",
    active: true,
    sort_order: "10",
  });

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  useEffect(() => {
    let active = true;
    checkAdminSession()
      .then((ok) => {
        if (active) setAuthenticated(ok);
      })
      .finally(() => {
        if (active) setCheckingAuth(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const showToast = (type: "ok" | "err", text: string) => {
    setBanner({ type, text });
    setTimeout(() => {
      setBanner((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const filteredProducts = useMemo(() => {
    if (selectedCategoryFilter === "all") return products;
    return products.filter((p) => p.category_id === selectedCategoryFilter);
  }, [products, selectedCategoryFilter]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      await adminLogin(password);
      setAuthenticated(true);
      setPassword("");
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await adminLogout();
    setAuthenticated(false);
  };

  const openNewProductModal = (defaultCatId?: string) => {
    const targetCategory =
      defaultCatId && defaultCatId !== "all"
        ? defaultCatId
        : selectedCategoryFilter !== "all"
          ? selectedCategoryFilter
          : categories[0]?.id ?? "";

    setProductForm({
      category_id: targetCategory,
      name: "",
      description: "",
      price: "",
      compare_at_price: "",
      sku: "",
      badge: "",
      in_stock: true,
      featured: false,
      image_url: "",
      variantsText: "",
    });
    setProductModalOpen(true);
  };

  const openEditProductModal = (p: Product) => {
    setProductForm({
      id: p.id,
      category_id: p.category_id,
      name: p.name,
      description: p.description,
      price: String(p.price),
      compare_at_price: p.compare_at_price !== null ? String(p.compare_at_price) : "",
      sku: p.sku,
      badge: p.badge,
      in_stock: p.in_stock,
      featured: p.featured,
      image_url: p.image_url,
      variantsText: p.variants.join(", "),
    });
    setProductModalOpen(true);
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const url = await uploadProductImage(file);
      setProductForm((prev) => ({ ...prev, image_url: url }));
      showToast("ok", "Image uploaded to Cloudflare R2 storage.");
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(productForm.price);
    if (!productForm.category_id) {
      showToast("err", "Please create or select a category first.");
      return;
    }
    if (!productForm.name.trim() || !Number.isFinite(price) || price < 0) {
      showToast("err", "Enter a valid product name and price.");
      return;
    }

    const compareAt =
      productForm.compare_at_price.trim() !== ""
        ? Number(productForm.compare_at_price)
        : null;

    const payload = {
      category_id: productForm.category_id,
      name: productForm.name.trim(),
      description: productForm.description.trim(),
      price,
      compare_at_price: compareAt !== null && Number.isFinite(compareAt) ? compareAt : null,
      sku: productForm.sku.trim(),
      badge: productForm.badge.trim(),
      in_stock: productForm.in_stock,
      featured: productForm.featured,
      image_url: productForm.image_url.trim(),
      gallery: [],
      variants: productForm.variantsText
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean),
    };

    setBusyMessage(productForm.id ? "Updating product..." : "Uploading product...");
    try {
      if (productForm.id) {
        await updateProduct(productForm.id, payload);
        showToast("ok", "Product updated.");
      } else {
        await createProduct(payload);
        showToast("ok", "Product uploaded to catalog.");
      }
      await onRefreshStorefront();
      setProductModalOpen(false);
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Failed to save product");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleDeleteSingleProduct = async (p: Product) => {
    if (!window.confirm(`Delete "${p.name}"?`)) return;
    setBusyMessage("Deleting product...");
    try {
      await deleteProduct(p.id);
      setSelectedProductIds((prev) => prev.filter((id) => id !== p.id));
      await onRefreshStorefront();
      showToast("ok", `"${p.name}" deleted.`);
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleToggleStock = async (p: Product) => {
    try {
      await updateProduct(p.id, {
        category_id: p.category_id,
        name: p.name,
        description: p.description,
        price: p.price,
        compare_at_price: p.compare_at_price,
        sku: p.sku,
        badge: p.badge,
        in_stock: !p.in_stock,
        featured: p.featured,
        image_url: p.image_url,
        gallery: p.gallery,
        variants: p.variants,
      });
      await onRefreshStorefront();
      showToast("ok", `${p.name} marked ${!p.in_stock ? "In Stock" : "Out of Stock"}.`);
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Could not update stock");
    }
  };

  const handleBulkDeleteSelected = async () => {
    if (selectedProductIds.length === 0) return;
    if (!window.confirm(`Delete ${selectedProductIds.length} selected product(s)?`)) return;
    setBusyMessage("Deleting selected items...");
    try {
      const res = await bulkDeleteProducts({ ids: selectedProductIds });
      setSelectedProductIds([]);
      await onRefreshStorefront();
      showToast("ok", `Deleted ${res.deletedCount} item(s).`);
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Bulk delete failed");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleDeleteAllInActiveCategory = async () => {
    if (selectedCategoryFilter === "all") return;
    const cat = categories.find((c) => c.id === selectedCategoryFilter);
    if (!cat) return;
    if (
      !window.confirm(
        `Delete ALL ${filteredProducts.length} product(s) inside category "${cat.name}"? (The empty category will remain.)`
      )
    ) {
      return;
    }
    setBusyMessage("Clearing category items...");
    try {
      const res = await bulkDeleteProducts({ categoryId: cat.id });
      setSelectedProductIds([]);
      await onRefreshStorefront();
      showToast("ok", `Removed ${res.deletedCount} item(s) from ${cat.name}.`);
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Failed to clear category");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) {
      showToast("err", "Category name is required.");
      return;
    }
    setBusyMessage("Saving category...");
    try {
      const payload = {
        name: catName.trim(),
        description: catDescription.trim(),
        sort_order: Number(catSortOrder) || 10,
      };
      if (editingCategoryId) {
        await updateCategory(editingCategoryId, payload);
        showToast("ok", "Category updated.");
      } else {
        await createCategory(payload);
        showToast("ok", "Category created.");
      }
      setEditingCategoryId(null);
      setCatName("");
      setCatDescription("");
      setCatSortOrder("10");
      await onRefreshStorefront();
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Failed to save category");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    const count = products.filter((p) => p.category_id === cat.id).length;
    if (
      !window.confirm(
        `Delete category "${cat.name}"${count > 0 ? ` AND all ${count} item(s) inside it` : ""}?`
      )
    ) {
      return;
    }
    setBusyMessage("Deleting category...");
    try {
      await deleteCategory(cat.id);
      if (selectedCategoryFilter === cat.id) {
        setSelectedCategoryFilter("all");
      }
      await onRefreshStorefront();
      showToast("ok", `Deleted category "${cat.name}".`);
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Failed to delete category");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyMessage("Saving shop settings...");
    try {
      await updateShopSettings(settingsForm);
      await onRefreshStorefront();
      showToast("ok", "Shop address & WhatsApp settings saved.");
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setBusyMessage(null);
    }
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-700" />
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-100 p-4">
        <div className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-7 shadow-xl">
          <button
            type="button"
            onClick={onBackToStore}
            className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Storefront
          </button>

          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-900 text-emerald-400">
            <Lock className="h-6 w-6" />
          </div>

          <h1 className="mt-4 font-display text-2xl font-extrabold text-stone-900">
            Admin Panel Login
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Sign in to upload or delete items category-wise and manage your shop address &amp;
            WhatsApp number.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600"
              >
                Admin Password
              </label>
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoFocus
                placeholder="Enter admin password"
                className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm text-stone-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            {loginError && (
              <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {loggingIn && <Loader2 className="h-4 w-4 animate-spin" />}
              Unlock Admin Dashboard
            </button>
          </form>

          <p className="mt-5 rounded-xl bg-stone-50 p-3 text-xs text-stone-500">
            Local dev password is configured in <code className="font-semibold">.dev.vars</code>.
            For production Workers, set it via{" "}
            <code className="font-semibold">wrangler secret put ADMIN_PASSWORD</code>.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E8DFD7] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD4CA] px-3.5 py-2 text-xs font-semibold text-[#2B211E] hover:bg-[#FAF6F2]"
            >
              <ArrowLeft className="h-4 w-4" />
              View Store
            </button>
            <div>
              <h1 className="font-serif-display text-lg font-semibold text-[#2B211E] sm:text-xl">
                {settings.shop_name} — Admin
              </h1>
              <p className="text-xs text-[#7A6860]">
                {products.length} products across {categories.length} categories
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openNewProductModal()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#6D1D36] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-xs hover:bg-[#57152A]"
            >
              <Plus className="h-4 w-4" />
              Upload Product
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD4CA] px-3.5 py-2 text-xs font-semibold text-[#2B211E] hover:bg-[#FAF6F2]"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-7xl gap-1 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab("products")}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
              activeTab === "products"
                ? "border-[#6D1D36] text-[#6D1D36]"
                : "border-transparent text-[#7A6860] hover:text-[#2B211E]"
            }`}
          >
            <Package className="h-4 w-4" />
            Products (Category-wise)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("categories")}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
              activeTab === "categories"
                ? "border-[#6D1D36] text-[#6D1D36]"
                : "border-transparent text-[#7A6860] hover:text-[#2B211E]"
            }`}
          >
            <Tag className="h-4 w-4" />
            Categories ({categories.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("ads")}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
              activeTab === "ads"
                ? "border-[#6D1D36] text-[#6D1D36]"
                : "border-transparent text-[#7A6860] hover:text-[#2B211E]"
            }`}
          >
            <Megaphone className="h-4 w-4" />
            Ads &amp; Banners ({ads.filter((a) => a.active).length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
              activeTab === "settings"
                ? "border-[#6D1D36] text-[#6D1D36]"
                : "border-transparent text-[#7A6860] hover:text-[#2B211E]"
            }`}
          >
            <Settings className="h-4 w-4" />
            Shop Address &amp; WhatsApp
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {banner && (
          <div
            className={`mb-5 flex items-center justify-between rounded-2xl border px-4 py-3 text-sm font-medium ${
              banner.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-red-200 bg-red-50 text-red-900"
            }`}
          >
            <span>{banner.text}</span>
            <button type="button" onClick={() => setBanner(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {busyMessage && (
          <div className="mb-5 flex items-center gap-2 rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm font-medium text-stone-700">
            <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
            {busyMessage}
          </div>
        )}

        {/* TAB 1: PRODUCTS (CATEGORY-WISE) */}
        {activeTab === "products" && (
          <div className="space-y-5">
            {/* Category Filter & Bulk Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategoryFilter("all");
                    setSelectedProductIds([]);
                  }}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    selectedCategoryFilter === "all"
                      ? "bg-stone-900 text-white"
                      : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                  }`}
                >
                  All ({products.length})
                </button>
                {categories.map((cat) => {
                  const count = products.filter((p) => p.category_id === cat.id).length;
                  const active = selectedCategoryFilter === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategoryFilter(cat.id);
                        setSelectedProductIds([]);
                      }}
                      className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                        active
                          ? "bg-emerald-700 text-white"
                          : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                      }`}
                    >
                      {cat.name} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selectedProductIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleBulkDeleteSelected}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Selected ({selectedProductIds.length})
                  </button>
                )}

                {selectedCategoryFilter !== "all" && filteredProducts.length > 0 && (
                  <button
                    type="button"
                    onClick={handleDeleteAllInActiveCategory}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear Category Items
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => openNewProductModal(selectedCategoryFilter)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Item Here
                </button>
              </div>
            </div>

            {/* Products Table */}
            {filteredProducts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center">
                <Package className="mx-auto h-10 w-10 text-stone-300" />
                <p className="mt-3 text-base font-bold text-stone-900">
                  No products in this category yet
                </p>
                <p className="mt-1 text-sm text-stone-500">
                  Upload a product directly into this category with photos and pricing.
                </p>
                <button
                  type="button"
                  onClick={() => openNewProductModal(selectedCategoryFilter)}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
                >
                  <Plus className="h-4 w-4" />
                  Upload Item
                </button>
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-stone-200 bg-stone-50 text-xs font-semibold uppercase tracking-wider text-stone-500">
                      <tr>
                        <th className="px-4 py-3">
                          <input
                            type="checkbox"
                            aria-label="Select all visible products"
                            checked={
                              filteredProducts.length > 0 &&
                              selectedProductIds.length === filteredProducts.length
                            }
                            onChange={(e) =>
                              setSelectedProductIds(
                                e.target.checked ? filteredProducts.map((p) => p.id) : []
                              )
                            }
                          />
                        </th>
                        <th className="px-4 py-3">Product</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Price</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {filteredProducts.map((p) => {
                        const checked = selectedProductIds.includes(p.id);
                        return (
                          <tr key={p.id} className="hover:bg-stone-50/70">
                            <td className="px-4 py-3">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) =>
                                  setSelectedProductIds((prev) =>
                                    e.target.checked
                                      ? [...prev, p.id]
                                      : prev.filter((id) => id !== p.id)
                                  )
                                }
                              />
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <img
                                  src={p.image_url || `/api/demo-art/${p.slug}`}
                                  alt={p.name}
                                  className="h-12 w-12 shrink-0 rounded-xl bg-stone-100 object-cover"
                                />
                                <div>
                                  <p className="font-semibold text-stone-900">{p.name}</p>
                                  <p className="text-xs text-stone-500">
                                    {p.sku || "No SKU"}
                                    {p.variants.length > 0 ? ` • ${p.variants.join(", ")}` : ""}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-700">
                                {p.category_name}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-bold text-stone-900">
                              {formatPrice(p.price, settings.currency_symbol)}
                            </td>
                            <td className="px-4 py-3">
                              <button
                                type="button"
                                onClick={() => handleToggleStock(p)}
                                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                                  p.in_stock
                                    ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                                    : "bg-amber-100 text-amber-800 hover:bg-amber-200"
                                }`}
                              >
                                {p.in_stock ? "In Stock" : "Out of Stock"}
                              </button>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openEditProductModal(p)}
                                  className="rounded-lg border border-stone-200 p-2 text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                                  title="Edit product"
                                >
                                  <Edit3 className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSingleProduct(p)}
                                  className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50"
                                  title="Delete product"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CATEGORIES */}
        {activeTab === "categories" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleSaveCategory}
              className="h-fit rounded-2xl border border-stone-200 bg-white p-6 lg:col-span-5"
            >
              <div className="flex items-center gap-2">
                <FolderPlus className="h-5 w-5 text-emerald-700" />
                <h2 className="text-lg font-bold text-stone-900">
                  {editingCategoryId ? "Edit Category" : "Create New Category"}
                </h2>
              </div>

              <div className="mt-4 space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Category Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="e.g., Menswear, Mobile Accessories"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Short Description
                  </label>
                  <input
                    type="text"
                    value={catDescription}
                    onChange={(e) => setCatDescription(e.target.value)}
                    placeholder="Optional subtitle shown on storefront"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Display Order
                  </label>
                  <input
                    type="number"
                    value={catSortOrder}
                    onChange={(e) => setCatSortOrder(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    className="flex-1 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
                  >
                    {editingCategoryId ? "Update Category" : "Add Category"}
                  </button>
                  {editingCategoryId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCategoryId(null);
                        setCatName("");
                        setCatDescription("");
                        setCatSortOrder("10");
                      }}
                      className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </form>

            <div className="space-y-3 lg:col-span-7">
              {categories.map((cat) => {
                const count = products.filter((p) => p.category_id === cat.id).length;
                return (
                  <div
                    key={cat.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-stone-900">{cat.name}</h3>
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                          {count} items
                        </span>
                      </div>
                      {cat.description && (
                        <p className="mt-0.5 text-xs text-stone-500">{cat.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategoryFilter(cat.id);
                          setActiveTab("products");
                        }}
                        className="rounded-xl bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-200"
                      >
                        Manage Items
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCategoryId(cat.id);
                          setCatName(cat.name);
                          setCatDescription(cat.description);
                          setCatSortOrder(String(cat.sort_order));
                        }}
                        className="rounded-xl border border-stone-200 p-2 text-stone-600 hover:bg-stone-50"
                        title="Edit category"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat)}
                        className="rounded-xl border border-red-200 p-2 text-red-600 hover:bg-red-50"
                        title="Delete category"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: SHOP SETTINGS */}
        {activeTab === "settings" && (
          <form
            onSubmit={handleSaveSettings}
            className="mx-auto max-w-3xl space-y-5 rounded-2xl border border-stone-200 bg-white p-6 sm:p-8"
          >
            <div>
              <h2 className="text-lg font-bold text-stone-900">
                Shop Address &amp; WhatsApp Configuration
              </h2>
              <p className="text-sm text-stone-500">
                When customers click <strong>Buy Now</strong>, they will see this shop address and
                be redirected to this WhatsApp number.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Shop Name *
                </label>
                <input
                  type="text"
                  required
                  value={settingsForm.shop_name}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, shop_name: e.target.value }))
                  }
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Currency Symbol
                </label>
                <input
                  type="text"
                  value={settingsForm.currency_symbol}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, currency_symbol: e.target.value }))
                  }
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  WhatsApp Number (with country code, digits only) *
                </label>
                <input
                  type="text"
                  required
                  value={settingsForm.whatsapp_number}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, whatsapp_number: e.target.value }))
                  }
                  placeholder="919876543210"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Display Phone Number
                </label>
                <input
                  type="text"
                  value={settingsForm.phone_display}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, phone_display: e.target.value }))
                  }
                  placeholder="+91 98765 43210"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Business Email
                </label>
                <input
                  type="email"
                  value={settingsForm.email}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, email: e.target.value }))
                  }
                  placeholder="arihanthosiery8989@gmail.com"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">
                Shop Street Address *
              </label>
              <textarea
                rows={2}
                required
                value={settingsForm.shop_address}
                onChange={(e) =>
                  setSettingsForm((s) => ({ ...s, shop_address: e.target.value }))
                }
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  City, State &amp; Pincode
                </label>
                <input
                  type="text"
                  value={settingsForm.city_state}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, city_state: e.target.value }))
                  }
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Opening Hours
                </label>
                <input
                  type="text"
                  value={settingsForm.opening_hours}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, opening_hours: e.target.value }))
                  }
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">
                Google Maps Link
              </label>
              <input
                type="url"
                value={settingsForm.google_maps_url}
                onChange={(e) =>
                  setSettingsForm((s) => ({ ...s, google_maps_url: e.target.value }))
                }
                placeholder="https://maps.google.com/?q=..."
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Brand Subtitle / Tagline
                </label>
                <input
                  type="text"
                  value={settingsForm.tagline}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, tagline: e.target.value }))
                  }
                  placeholder="WOMEN'S HOSIERY & INTIMATES"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Top Announcement Bar Text
                </label>
                <input
                  type="text"
                  value={settingsForm.announcement_text}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, announcement_text: e.target.value }))
                  }
                  placeholder="ARIHANT HOSIERY FESTIVE OFFER..."
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Hero Collection Pill
                </label>
                <input
                  type="text"
                  value={settingsForm.hero_badge}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, hero_badge: e.target.value }))
                  }
                  placeholder="AUTUMN / WINTER 2026 COLLECTION"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Hero Headline
                </label>
                <input
                  type="text"
                  value={settingsForm.hero_title}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, hero_title: e.target.value }))
                  }
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">
                Hero Subtitle
              </label>
              <textarea
                rows={2}
                value={settingsForm.hero_subtitle}
                onChange={(e) =>
                  setSettingsForm((s) => ({ ...s, hero_subtitle: e.target.value }))
                }
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid gap-4 rounded-2xl border border-stone-200 bg-stone-50 p-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-stone-700">
                  Hero Background Video (MP4 / WebM, max 25 MB)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#6D1D36] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#57152A]">
                    {uploadingHeroMedia === "video" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {uploadingHeroMedia === "video" ? "Uploading..." : "Upload Video"}
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setUploadingHeroMedia("video");
                        try {
                          const url = await uploadProductImage(file);
                          setSettingsForm((s) => ({ ...s, hero_video_url: url }));
                          showToast("ok", "Hero video uploaded! Click Save Shop Settings.");
                        } catch (err) {
                          showToast(
                            "err",
                            err instanceof Error ? err.message : "Video upload failed"
                          );
                        } finally {
                          setUploadingHeroMedia(null);
                          e.target.value = "";
                        }
                      }}
                    />
                  </label>
                  {settingsForm.hero_video_url && (
                    <button
                      type="button"
                      onClick={() =>
                        setSettingsForm((s) => ({ ...s, hero_video_url: "" }))
                      }
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      Remove Video
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={settingsForm.hero_video_url}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, hero_video_url: e.target.value }))
                  }
                  placeholder="Paste .mp4/.webm URL or upload above (leave empty for photo)"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-stone-700">
                  Hero Photo / Video Poster Fallback
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-stone-800">
                    {uploadingHeroMedia === "image" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {uploadingHeroMedia === "image" ? "Uploading..." : "Upload Hero Photo"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setUploadingHeroMedia("image");
                        try {
                          const url = await uploadProductImage(file);
                          setSettingsForm((s) => ({ ...s, hero_image_url: url }));
                          showToast("ok", "Hero photo uploaded! Click Save Shop Settings.");
                        } catch (err) {
                          showToast(
                            "err",
                            err instanceof Error ? err.message : "Image upload failed"
                          );
                        } finally {
                          setUploadingHeroMedia(null);
                          e.target.value = "";
                        }
                      }}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={settingsForm.hero_image_url}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, hero_image_url: e.target.value }))
                  }
                  placeholder="/hero-banner.jpg"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700"
            >
              <Check className="h-4 w-4" />
              Save Shop Settings
            </button>
          </form>
        )}

        {/* TAB 4: ADS & PROMOTIONAL BANNERS */}
        {activeTab === "ads" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!adForm.title.trim()) {
                  showToast("err", "Ad title is required.");
                  return;
                }
                setBusyMessage(editingAdId ? "Updating ad banner..." : "Publishing ad banner...");
                try {
                  const payload = {
                    title: adForm.title.trim(),
                    subtitle: adForm.subtitle.trim(),
                    badge_text: adForm.badge_text.trim() || "FEATURED AD",
                    image_url: adForm.image_url.trim(),
                    cta_text: adForm.cta_text.trim() || "Enquire on WhatsApp",
                    action_type: adForm.action_type,
                    target_url: adForm.target_url.trim(),
                    placement: adForm.placement,
                    active: adForm.active,
                    sort_order: Number(adForm.sort_order) || 10,
                  };
                  if (editingAdId) {
                    await updateAd(editingAdId, payload);
                    showToast("ok", "Ad banner updated.");
                  } else {
                    await createAd(payload);
                    showToast("ok", "New ad banner published.");
                  }
                  setEditingAdId(null);
                  setAdForm({
                    title: "",
                    subtitle: "",
                    badge_text: "FEATURED AD",
                    image_url: "",
                    cta_text: "Enquire on WhatsApp",
                    action_type: "whatsapp",
                    target_url: "",
                    placement: "top",
                    active: true,
                    sort_order: "10",
                  });
                  await onRefreshStorefront();
                } catch (err) {
                  showToast("err", err instanceof Error ? err.message : "Failed to save ad");
                } finally {
                  setBusyMessage(null);
                }
              }}
              className="h-fit space-y-4 rounded-2xl border border-stone-200 bg-white p-6 lg:col-span-5"
            >
              <div className="flex items-center gap-2">
                <Megaphone className="h-5 w-5 text-[#6D1D36]" />
                <h2 className="text-lg font-bold text-stone-900">
                  {editingAdId ? "Edit Ad / Banner" : "Create Ad / Promo Banner"}
                </h2>
              </div>
              <p className="text-xs text-stone-500">
                Upload a custom offer banner, partner ad, or festive campaign. Turn any ad ON or OFF
                anytime.
              </p>

              {/* Image Upload */}
              <div className="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-stone-200 bg-white">
                  {adForm.image_url ? (
                    <img
                      src={adForm.image_url}
                      alt="Ad preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ImagePlus className="h-6 w-6 text-stone-300" />
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#6D1D36] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#57152A]">
                    {uploadingAdImage ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {uploadingAdImage ? "Uploading..." : "Upload Ad Image"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setUploadingAdImage(true);
                        try {
                          const url = await uploadProductImage(file);
                          setAdForm((prev) => ({ ...prev, image_url: url }));
                          showToast("ok", "Ad image uploaded to R2.");
                        } catch (err) {
                          showToast("err", err instanceof Error ? err.message : "Upload failed");
                        } finally {
                          setUploadingAdImage(false);
                          e.target.value = "";
                        }
                      }}
                    />
                  </label>
                  <input
                    type="text"
                    value={adForm.image_url}
                    onChange={(e) => setAdForm((prev) => ({ ...prev, image_url: e.target.value }))}
                    placeholder="Or paste image URL..."
                    className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Ad Headline *
                </label>
                <input
                  type="text"
                  required
                  value={adForm.title}
                  onChange={(e) => setAdForm((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g., Monsoon Wholesale Sale — Flat 15% Off"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Description / Offer Details
                </label>
                <textarea
                  rows={2}
                  value={adForm.subtitle}
                  onChange={(e) => setAdForm((prev) => ({ ...prev, subtitle: e.target.value }))}
                  placeholder="Short details shown inside the banner..."
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Label Badge
                  </label>
                  <input
                    type="text"
                    value={adForm.badge_text}
                    onChange={(e) => setAdForm((prev) => ({ ...prev, badge_text: e.target.value }))}
                    placeholder="FEATURED AD / OFFER"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Placement on Page
                  </label>
                  <select
                    value={adForm.placement}
                    onChange={(e) =>
                      setAdForm((prev) => ({
                        ...prev,
                        placement: e.target.value === "middle" ? "middle" : "top",
                      }))
                    }
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="top">Below Hero (Top of Shop)</option>
                    <option value="middle">Below Products (Mid Page)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Button Text
                  </label>
                  <input
                    type="text"
                    value={adForm.cta_text}
                    onChange={(e) => setAdForm((prev) => ({ ...prev, cta_text: e.target.value }))}
                    placeholder="Enquire on WhatsApp"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Click Action
                  </label>
                  <select
                    value={adForm.action_type}
                    onChange={(e) =>
                      setAdForm((prev) => ({
                        ...prev,
                        action_type:
                          e.target.value === "shop_info" || e.target.value === "url"
                            ? e.target.value
                            : "whatsapp",
                      }))
                    }
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="whatsapp">Open Shop WhatsApp</option>
                    <option value="shop_info">Show Shop Address</option>
                    <option value="url">Open Custom Link / URL</option>
                  </select>
                </div>
              </div>

              {adForm.action_type === "url" && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Target URL
                  </label>
                  <input
                    type="url"
                    required
                    value={adForm.target_url}
                    onChange={(e) => setAdForm((prev) => ({ ...prev, target_url: e.target.value }))}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                  />
                </div>
              )}

              <label className="flex items-center gap-2 text-sm font-medium text-stone-800">
                <input
                  type="checkbox"
                  checked={adForm.active}
                  onChange={(e) => setAdForm((prev) => ({ ...prev, active: e.target.checked }))}
                />
                Show this Ad on Storefront
              </label>

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-[#6D1D36] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#57152A]"
                >
                  {editingAdId ? "Update Ad" : "Publish Ad"}
                </button>
                {editingAdId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAdId(null);
                      setAdForm({
                        title: "",
                        subtitle: "",
                        badge_text: "FEATURED AD",
                        image_url: "",
                        cta_text: "Enquire on WhatsApp",
                        action_type: "whatsapp",
                        target_url: "",
                        placement: "top",
                        active: true,
                        sort_order: "10",
                      });
                    }}
                    className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="space-y-3 lg:col-span-7">
              {ads.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
                  <Megaphone className="mx-auto h-9 w-9 text-stone-300" />
                  <p className="mt-2 font-bold text-stone-900">No ads or promo banners yet</p>
                  <p className="text-xs text-stone-500">
                    Create your first promotional banner using the form on the left.
                  </p>
                </div>
              ) : (
                ads.map((ad) => (
                  <div
                    key={ad.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-4"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3.5">
                      {ad.image_url && (
                        <img
                          src={ad.image_url}
                          alt={ad.title}
                          className="h-16 w-16 shrink-0 rounded-xl bg-stone-100 object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#6D1D36]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#6D1D36]">
                            {ad.badge_text}
                          </span>
                          <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[10px] font-semibold text-stone-600">
                            {ad.placement === "top" ? "Below Hero" : "Mid Page"}
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await updateAd(ad.id, { ...ad, active: !ad.active });
                                await onRefreshStorefront();
                                showToast(
                                  "ok",
                                  `Ad "${ad.title}" ${!ad.active ? "enabled" : "hidden"}.`
                                );
                              } catch (err) {
                                showToast(
                                  "err",
                                  err instanceof Error ? err.message : "Failed to toggle ad"
                                );
                              }
                            }}
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              ad.active
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-stone-200 text-stone-600"
                            }`}
                          >
                            {ad.active ? "Visible (ON)" : "Hidden (OFF)"}
                          </button>
                        </div>
                        <h3 className="mt-1 truncate font-bold text-stone-900">{ad.title}</h3>
                        {ad.subtitle && (
                          <p className="line-clamp-1 text-xs text-stone-500">{ad.subtitle}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAdId(ad.id);
                          setAdForm({
                            title: ad.title,
                            subtitle: ad.subtitle,
                            badge_text: ad.badge_text,
                            image_url: ad.image_url,
                            cta_text: ad.cta_text,
                            action_type: ad.action_type,
                            target_url: ad.target_url,
                            placement: ad.placement,
                            active: ad.active,
                            sort_order: String(ad.sort_order),
                          });
                        }}
                        className="rounded-xl border border-stone-200 p-2 text-stone-600 hover:bg-stone-50"
                        title="Edit ad"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm(`Delete ad "${ad.title}"?`)) return;
                          setBusyMessage("Deleting ad...");
                          try {
                            await deleteAd(ad.id);
                            await onRefreshStorefront();
                            showToast("ok", "Ad banner deleted.");
                          } catch (err) {
                            showToast("err", err instanceof Error ? err.message : "Delete failed");
                          } finally {
                            setBusyMessage(null);
                          }
                        }}
                        className="rounded-xl border border-red-200 p-2 text-red-600 hover:bg-red-50"
                        title="Delete ad"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>

      {/* PRODUCT UPLOAD / EDIT MODAL */}
      {productModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-stone-200 pb-4">
              <h2 className="text-lg font-bold text-stone-900">
                {productForm.id ? "Edit Product" : "Upload New Product"}
              </h2>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="rounded-full p-2 text-stone-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-5 space-y-4">
              {/* Image Upload */}
              <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-stone-200 bg-stone-50 p-4">
                <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-stone-200 bg-white">
                  {productForm.image_url ? (
                    <img
                      src={productForm.image_url}
                      alt="Preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ImagePlus className="h-8 w-8 text-stone-300" />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">
                    {uploadingImage ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    {uploadingImage ? "Uploading..." : "Upload Photo (R2)"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                      onChange={handleImageFileChange}
                      className="hidden"
                    />
                  </label>

                  <input
                    type="text"
                    value={productForm.image_url}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, image_url: e.target.value }))
                    }
                    placeholder="Or paste an image URL..."
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Category *
                  </label>
                  <select
                    required
                    value={productForm.category_id}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, category_id: e.target.value }))
                    }
                    className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm"
                  >
                    <option value="" disabled>
                      Select category
                    </option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.name}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="e.g., Wireless Earbuds Pro"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Selling Price ({settings.currency_symbol}) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={productForm.price}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, price: e.target.value }))
                    }
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    MRP / Compare Price (optional)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={productForm.compare_at_price}
                    onChange={(e) =>
                      setProductForm((prev) => ({
                        ...prev,
                        compare_at_price: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    SKU / Item Code
                  </label>
                  <input
                    type="text"
                    value={productForm.sku}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, sku: e.target.value }))
                    }
                    placeholder="e.g., SH-104"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Badge (optional)
                  </label>
                  <input
                    type="text"
                    value={productForm.badge}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, badge: e.target.value }))
                    }
                    placeholder="New, Bestseller, Limited"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Options / Variants (comma separated)
                </label>
                <input
                  type="text"
                  value={productForm.variantsText}
                  onChange={(e) =>
                    setProductForm((prev) => ({ ...prev, variantsText: e.target.value }))
                  }
                  placeholder="e.g., S, M, L, XL or Black, Silver"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="Material, warranty, size details..."
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="flex items-center gap-2 text-sm font-medium text-stone-800">
                  <input
                    type="checkbox"
                    checked={productForm.in_stock}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, in_stock: e.target.checked }))
                    }
                  />
                  In Stock
                </label>

                <label className="flex items-center gap-2 text-sm font-medium text-stone-800">
                  <input
                    type="checkbox"
                    checked={productForm.featured}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, featured: e.target.checked }))
                    }
                  />
                  Featured on Top
                </label>
              </div>

              <div className="flex justify-end gap-2 border-t border-stone-200 pt-4">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
                >
                  {productForm.id ? "Save Changes" : "Publish Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
