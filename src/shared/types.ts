export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  sort_order: number;
  product_count?: number;
  created_at: string;
}

export interface Product {
  id: string;
  category_id: string;
  category_name?: string;
  category_slug?: string;
  name: string;
  slug: string;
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
  created_at: string;
  updated_at: string;
}

export interface ShopSettings {
  shop_name: string;
  tagline: string;
  announcement_text: string;
  hero_badge: string;
  hero_title: string;
  hero_subtitle: string;
  hero_image_url: string;
  hero_video_url: string;
  whatsapp_number: string;
  phone_display: string;
  email: string;
  shop_address: string;
  city_state: string;
  opening_hours: string;
  google_maps_url: string;
  currency_symbol: string;
  updated_at?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  variant?: string;
}

export interface AdBanner {
  id: string;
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
  created_at: string;
}

export interface StorefrontPayload {
  settings: ShopSettings;
  categories: Category[];
  products: Product[];
  ads: AdBanner[];
}
