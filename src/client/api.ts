import type { AdBanner, Category, Product, ShopSettings, StorefrontPayload } from "../shared/types";

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchStorefront(params?: {
  category?: string;
  q?: string;
  inStock?: boolean;
}): Promise<StorefrontPayload> {
  const search = new URLSearchParams();
  if (params?.category && params.category !== "all") {
    search.set("category", params.category);
  }
  if (params?.q?.trim()) {
    search.set("q", params.q.trim());
  }
  if (params?.inStock) {
    search.set("inStock", "1");
  }
  const qs = search.toString();
  const res = await fetch(`/api/storefront${qs ? `?${qs}` : ""}`);
  return parseJsonOrThrow<StorefrontPayload>(res);
}

export async function checkAdminSession(): Promise<boolean> {
  const res = await fetch("/api/admin/session");
  if (!res.ok) return false;
  const data = (await res.json()) as { authenticated?: boolean };
  return Boolean(data.authenticated);
}

export async function adminLogin(password: string): Promise<void> {
  const res = await fetch("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  await parseJsonOrThrow<{ ok: boolean }>(res);
}

export async function adminLogout(): Promise<void> {
  await fetch("/api/admin/logout", { method: "POST" });
}

export async function updateShopSettings(settings: ShopSettings): Promise<ShopSettings> {
  const res = await fetch("/api/admin/settings", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(settings),
  });
  const data = await parseJsonOrThrow<{ settings: ShopSettings }>(res);
  return data.settings;
}

export async function uploadProductImage(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/admin/upload", {
    method: "POST",
    body: form,
  });
  const data = await parseJsonOrThrow<{ url: string }>(res);
  return data.url;
}

export async function createCategory(payload: {
  name: string;
  description: string;
  sort_order: number;
}): Promise<Category[]> {
  const res = await fetch("/api/admin/categories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ categories: Category[] }>(res);
  return data.categories;
}

export async function updateCategory(
  id: string,
  payload: { name: string; description: string; sort_order: number }
): Promise<Category[]> {
  const res = await fetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ categories: Category[] }>(res);
  return data.categories;
}

export async function deleteCategory(id: string): Promise<Category[]> {
  const res = await fetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  const data = await parseJsonOrThrow<{ categories: Category[] }>(res);
  return data.categories;
}

export interface ProductPayload {
  category_id: string;
  name: string;
  description: string;
  price: number;
  compare_at_price: number | null;
  sku: string;
  badge: string;
  in_stock: boolean;
  featured: boolean;
  image_url: string;
  gallery: string[];
  variants: string[];
}

export async function createProduct(payload: ProductPayload): Promise<Product[]> {
  const res = await fetch("/api/admin/products", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ products: Product[] }>(res);
  return data.products;
}

export async function updateProduct(id: string, payload: ProductPayload): Promise<Product[]> {
  const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ products: Product[] }>(res);
  return data.products;
}

export async function deleteProduct(id: string): Promise<Product[]> {
  const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  const data = await parseJsonOrThrow<{ products: Product[] }>(res);
  return data.products;
}

export async function bulkDeleteProducts(
  payload: { ids: string[] } | { categoryId: string }
): Promise<{ deletedCount: number; products: Product[] }> {
  const res = await fetch("/api/admin/products/bulk-delete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<{ deletedCount: number; products: Product[] }>(res);
}

export interface AdPayload {
  title: string;
  subtitle: string;
  badge_text: string;
  image_url: string;
  cta_text: string;
  action_type: "whatsapp" | "shop_info" | "url";
  target_url: string;
  placement: "top" | "middle";
  active: boolean;
  sort_order: number;
}

export async function createAd(payload: AdPayload): Promise<AdBanner[]> {
  const res = await fetch("/api/admin/ads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ ads: AdBanner[] }>(res);
  return data.ads;
}

export async function updateAd(id: string, payload: AdPayload): Promise<AdBanner[]> {
  const res = await fetch(`/api/admin/ads/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ ads: AdBanner[] }>(res);
  return data.ads;
}

export async function deleteAd(id: string): Promise<AdBanner[]> {
  const res = await fetch(`/api/admin/ads/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  const data = await parseJsonOrThrow<{ ads: AdBanner[] }>(res);
  return data.ads;
}
