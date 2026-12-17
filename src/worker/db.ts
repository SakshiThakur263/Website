import type { AdBanner, Category, Product, ShopSettings } from "../shared/types";

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

/**
 * Ensures D1 tables exist, upgrades older local schemas safely, and seeds
 * Arihant Hosiery starter showcase items once on a fresh database.
 */
export async function ensureDatabaseReady(db: D1Database): Promise<void> {
  // Fast path: skip DDL/PRAGMA checks once schema, ads table & Arihant Hosiery seed are in place
  try {
    const [quick, adsCheck, mediaCheck] = await Promise.all([
      db
        .prepare(
          "SELECT id, shop_name, email, shop_address, hero_video_url FROM shop_settings WHERE id = 1"
        )
        .first<{
          id: number;
          shop_name: string;
          email: string;
          shop_address: string;
          hero_video_url: string;
        }>(),
      db.prepare("SELECT count(*) as cnt FROM ads").first<{ cnt: number }>(),
      db.prepare("SELECT count(*) as cnt FROM media_files").first<{ cnt: number }>(),
    ]);
    if (
      quick &&
      adsCheck !== null &&
      mediaCheck !== null &&
      quick.shop_name !== "Urban Craft Store" &&
      !quick.shop_address.includes("MG Road Arcade")
    ) {
      return;
    }
  } catch {
    // Table or column missing — fall through to full initialization
  }

  await db.batch([
    db.prepare(`
      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        slug TEXT NOT NULL UNIQUE,
        description TEXT NOT NULL DEFAULT '',
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY,
        category_id TEXT NOT NULL,
        name TEXT NOT NULL,
        slug TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        price REAL NOT NULL DEFAULT 0,
        compare_at_price REAL,
        sku TEXT NOT NULL DEFAULT '',
        badge TEXT NOT NULL DEFAULT '',
        in_stock INTEGER NOT NULL DEFAULT 1,
        featured INTEGER NOT NULL DEFAULT 0,
        image_url TEXT NOT NULL DEFAULT '',
        gallery_json TEXT NOT NULL DEFAULT '[]',
        variants_json TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
      )
    `),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_products_featured ON products(featured)`),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS shop_settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        shop_name TEXT NOT NULL,
        tagline TEXT NOT NULL DEFAULT '',
        announcement_text TEXT NOT NULL DEFAULT '',
        hero_badge TEXT NOT NULL DEFAULT '',
        hero_title TEXT NOT NULL DEFAULT '',
        hero_subtitle TEXT NOT NULL DEFAULT '',
        hero_image_url TEXT NOT NULL DEFAULT '',
        hero_video_url TEXT NOT NULL DEFAULT '',
        whatsapp_number TEXT NOT NULL,
        phone_display TEXT NOT NULL DEFAULT '',
        email TEXT NOT NULL DEFAULT '',
        shop_address TEXT NOT NULL,
        city_state TEXT NOT NULL DEFAULT '',
        opening_hours TEXT NOT NULL DEFAULT '',
        google_maps_url TEXT NOT NULL DEFAULT '',
        currency_symbol TEXT NOT NULL DEFAULT '₹',
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS ads (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        subtitle TEXT NOT NULL DEFAULT '',
        badge_text TEXT NOT NULL DEFAULT 'SPECIAL OFFER',
        image_url TEXT NOT NULL DEFAULT '',
        cta_text TEXT NOT NULL DEFAULT 'Enquire on WhatsApp',
        action_type TEXT NOT NULL DEFAULT 'whatsapp',
        target_url TEXT NOT NULL DEFAULT '',
        placement TEXT NOT NULL DEFAULT 'top',
        active INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS media_files (
        id TEXT PRIMARY KEY,
        content_type TEXT NOT NULL,
        size INTEGER NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS media_chunks (
        file_id TEXT NOT NULL,
        chunk_index INTEGER NOT NULL,
        data BLOB NOT NULL,
        PRIMARY KEY (file_id, chunk_index),
        FOREIGN KEY (file_id) REFERENCES media_files(id) ON DELETE CASCADE
      )
    `),
  ]);

  // Safely add new columns if upgrading an existing local D1 database
  const { results: cols } = await db
    .prepare("PRAGMA table_info(shop_settings)")
    .all<{ name: string }>();
  const colNames = new Set(cols.map((c) => c.name));
  if (!colNames.has("announcement_text")) {
    await db
      .prepare("ALTER TABLE shop_settings ADD COLUMN announcement_text TEXT NOT NULL DEFAULT ''")
      .run();
  }
  if (!colNames.has("hero_badge")) {
    await db
      .prepare("ALTER TABLE shop_settings ADD COLUMN hero_badge TEXT NOT NULL DEFAULT ''")
      .run();
  }
  if (!colNames.has("email")) {
    await db
      .prepare("ALTER TABLE shop_settings ADD COLUMN email TEXT NOT NULL DEFAULT ''")
      .run();
  }
  if (!colNames.has("hero_image_url")) {
    await db
      .prepare("ALTER TABLE shop_settings ADD COLUMN hero_image_url TEXT NOT NULL DEFAULT ''")
      .run();
  }
  if (!colNames.has("hero_video_url")) {
    await db
      .prepare("ALTER TABLE shop_settings ADD COLUMN hero_video_url TEXT NOT NULL DEFAULT ''")
      .run();
  }

  const existingSettings = await db
    .prepare("SELECT id, shop_name, shop_address FROM shop_settings WHERE id = 1")
    .first<{ id: number; shop_name: string; shop_address: string }>();

  if (existingSettings && existingSettings.shop_name !== "Urban Craft Store") {
    await db
      .prepare(
        "UPDATE products SET image_url = '/products/' || slug || '.jpg' WHERE image_url LIKE '/api/demo-art/%'"
      )
      .run();
    const existingAdCount = await db
      .prepare("SELECT COUNT(*) as cnt FROM ads")
      .first<{ cnt: number }>();
    if ((existingAdCount?.cnt ?? 0) === 0) {
      await db
        .prepare(`
          INSERT OR IGNORE INTO ads (
            id, title, subtitle, badge_text, image_url, cta_text, action_type, target_url, placement, active, sort_order
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .bind(
          "ad-starter-1",
          "Festive Wholesale & Boutique Offer — Up to 15% Off",
          "Direct factory pricing on (TOUCH FEEL)® Lingerie, Innerwear & Night Wear. Enquire on WhatsApp or visit our LordGanj, Jabalpur showroom.",
          "FEATURED OFFER",
          "/products/french-lace-stay-ups.jpg",
          "Enquire on WhatsApp",
          "whatsapp",
          "",
          "top",
          1,
          1
        )
        .run();
    }
    if (existingSettings.shop_address.includes("MG Road Arcade")) {
      await db
        .prepare(`
          UPDATE shop_settings SET
            tagline = ?,
            email = ?,
            shop_address = ?,
            city_state = ?,
            opening_hours = ?,
            google_maps_url = ?,
            updated_at = datetime('now')
          WHERE id = 1
        `)
        .bind(
          "MANUFACTURING & WHOLESALE · LINGERIE, INNERWEAR & NIGHT WEAR (TOUCH FEEL)®",
          "arihanthosiery8989@gmail.com",
          "ARIHANT HOSIERY, TOUCH FEEL, Kachiyana Road, Jilla, LordGanj",
          "Jabalpur, Madhya Pradesh 482002, India",
          "Open Daily: 11:00 AM – 10:00 PM (11:00 – 22:00)",
          "https://maps.google.com/?q=Arihant+Hosiery+Kachiyana+Road+LordGanj+Jabalpur+482002"
        )
        .run();
    }
    return;
  }

  if (existingSettings && existingSettings.shop_name === "Urban Craft Store") {
    await db.batch([
      db.prepare("DELETE FROM products WHERE id IN ('prod-1','prod-2','prod-3','prod-4','prod-5','prod-6','prod-7','prod-8')"),
      db.prepare("DELETE FROM categories WHERE id IN ('cat-electronics','cat-fashion','cat-home','cat-accessories')"),
      db.prepare("DELETE FROM shop_settings WHERE id = 1"),
    ]);
  }

  await db.batch([
    db.prepare(`
      INSERT INTO shop_settings (
        id, shop_name, tagline, announcement_text, hero_badge, hero_title, hero_subtitle,
        hero_image_url, hero_video_url, whatsapp_number, phone_display, email, shop_address, city_state,
        opening_hours, google_maps_url, currency_symbol
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      1,
      "Arihant Hosiery",
      "MANUFACTURING & WHOLESALE · LINGERIE, INNERWEAR & NIGHT WEAR (TOUCH FEEL)®",
      "ARIHANT HOSIERY (TOUCH FEEL)® · MANUFACTURING & WHOLESALE · DIRECT WHATSAPP & STORE ORDERS",
      "TOUCH FEEL® · MANUFACTURING & WHOLESALE",
      "Comfort Meets Confidence",
      "Manufacturing & Wholesale Lingerie, Innerwear, Night Wear & Luxury Hosiery (TOUCH FEEL)® crafted for everyday elegance.",
      "/hero-banner.jpg",
      "",
      "919876543210",
      "+91 98765 43210",
      "arihanthosiery8989@gmail.com",
      "ARIHANT HOSIERY, TOUCH FEEL, Kachiyana Road, Jilla, LordGanj",
      "Jabalpur, Madhya Pradesh 482002, India",
      "Open Daily: 11:00 AM – 10:00 PM (11:00 – 22:00)",
      "https://maps.google.com/?q=Arihant+Hosiery+Kachiyana+Road+LordGanj+Jabalpur+482002",
      "₹"
    ),
    db
      .prepare("INSERT OR IGNORE INTO categories (id, name, slug, description, sort_order) VALUES (?, ?, ?, ?, ?)")
      .bind("cat-tights", "Sheer Tights", "sheer-tights", "Ultra-sheer 15D–40D Italian-knit hosiery with matte finish", 1),
    db
      .prepare("INSERT OR IGNORE INTO categories (id, name, slug, description, sort_order) VALUES (?, ?, ?, ?, ?)")
      .bind("cat-stockings", "Lace Stockings", "lace-stockings", "French Chantilly lace stay-ups and bridal thigh-highs", 2),
    db
      .prepare("INSERT OR IGNORE INTO categories (id, name, slug, description, sort_order) VALUES (?, ?, ?, ?, ?)")
      .bind("cat-cashmere", "Cashmere Legwear", "cashmere-legwear", "Warm ribbed winter tights, merino leggings & ankle socks", 3),
    db
      .prepare("INSERT OR IGNORE INTO categories (id, name, slug, description, sort_order) VALUES (?, ?, ?, ?, ?)")
      .bind("cat-intimates", "Intimates & Shapewear", "intimates-shapewear", "Seamless second-skin shapewear and modal essentials", 4),
    db
      .prepare(`
        INSERT OR IGNORE INTO products (
          id, category_id, name, slug, description, price, compare_at_price,
          sku, badge, in_stock, featured, image_url, gallery_json, variants_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        "prod-1",
        "cat-tights",
        "Velvet Sheer 20D Italian Tights",
        "velvet-sheer-20-tights",
        "Silky-matte 20 denier sheer tights with reinforced comfort waistband and invisible toe. Ideal for festive and evening silhouettes.",
        699,
        899,
        "AH-T20-01",
        "Best Seller",
        1,
        1,
        "/products/velvet-sheer-20-tights.jpg",
        "[]",
        JSON.stringify(["S/M", "L/XL", "Espresso", "Nude"])
      ),
    db
      .prepare(`
        INSERT OR IGNORE INTO products (
          id, category_id, name, slug, description, price, compare_at_price,
          sku, badge, in_stock, featured, image_url, gallery_json, variants_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        "prod-2",
        "cat-stockings",
        "French Chantilly Lace Stay-Ups",
        "french-lace-stay-ups",
        "Delicate floral French lace top band with dual hypoallergenic silicone grip strips for effortless all-day hold.",
        949,
        1250,
        "AH-LS-02",
        "New",
        1,
        1,
        "/products/french-lace-stay-ups.jpg",
        "[]",
        JSON.stringify(["S/M", "L/XL", "Burgundy", "Noir"])
      ),
    db
      .prepare(`
        INSERT OR IGNORE INTO products (
          id, category_id, name, slug, description, price, compare_at_price,
          sku, badge, in_stock, featured, image_url, gallery_json, variants_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        "prod-3",
        "cat-cashmere",
        "Cashmere Ribbed Winter Tights",
        "cashmere-ribbed-tights",
        "Luxuriously soft cashmere-cotton blend ribbed tights offering breathable warmth without bulk.",
        1499,
        1899,
        "AH-CW-03",
        "Best Seller",
        1,
        1,
        "/products/cashmere-ribbed-tights.jpg",
        "[]",
        JSON.stringify(["S", "M", "L", "XL"])
      ),
    db
      .prepare(`
        INSERT OR IGNORE INTO products (
          id, category_id, name, slug, description, price, compare_at_price,
          sku, badge, in_stock, featured, image_url, gallery_json, variants_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        "prod-4",
        "cat-intimates",
        "Seamless Sculpt High-Waist Shorts",
        "seamless-sculpt-shorts",
        "Zero-seam laser-cut shaping shorts that smooth effortlessly under fitted dresses and sarees.",
        1199,
        1499,
        "AH-SH-04",
        "New",
        1,
        1,
        "/products/seamless-sculpt-shorts.jpg",
        "[]",
        JSON.stringify(["S", "M", "L", "XL"])
      ),
    db
      .prepare(`
        INSERT OR IGNORE INTO products (
          id, category_id, name, slug, description, price, compare_at_price,
          sku, badge, in_stock, featured, image_url, gallery_json, variants_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        "prod-5",
        "cat-stockings",
        "Bridal Pearl Satin Stockings",
        "bridal-pearl-stockings",
        "Ivory and wine-toned bridal stockings finished with satin-sheen trim and ultra-fine 15D weave.",
        1099,
        1399,
        "AH-BP-05",
        "New",
        1,
        0,
        "/products/bridal-pearl-stockings.jpg",
        "[]",
        JSON.stringify(["S/M", "L/XL"])
      ),
    db
      .prepare(`
        INSERT OR IGNORE INTO products (
          id, category_id, name, slug, description, price, compare_at_price,
          sku, badge, in_stock, featured, image_url, gallery_json, variants_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        "prod-6",
        "cat-cashmere",
        "Thermal Merino Fleece Leggings",
        "merino-fleece-leggings",
        "Brushed micro-fleece interior with translucent-look outer knit — sleek style with winter insulation.",
        1699,
        2199,
        "AH-MF-06",
        "Best Seller",
        1,
        1,
        "/products/merino-fleece-leggings.jpg",
        "[]",
        JSON.stringify(["Free Size", "Plus Size"])
      ),
    db
      .prepare(`
        INSERT OR IGNORE INTO products (
          id, category_id, name, slug, description, price, compare_at_price,
          sku, badge, in_stock, featured, image_url, gallery_json, variants_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        "prod-7",
        "cat-intimates",
        "Modal & Lace Everyday Camisole",
        "modal-lace-camisole",
        "Featherlight beechwood modal camisole accented with soft scalloped neckline lace and adjustable straps.",
        899,
        1150,
        "AH-CM-07",
        "",
        1,
        0,
        "/products/modal-lace-camisole.jpg",
        "[]",
        JSON.stringify(["S", "M", "L", "XL"])
      ),
    db
      .prepare(`
        INSERT OR IGNORE INTO products (
          id, category_id, name, slug, description, price, compare_at_price,
          sku, badge, in_stock, featured, image_url, gallery_json, variants_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        "prod-8",
        "cat-cashmere",
        "Silk-Touch Ankle Socks (3-Pair Box)",
        "silk-touch-ankle-socks",
        "Breathable mercerized cotton & silk-touch ankle socks packaged in a signature Arihant gift box.",
        549,
        699,
        "AH-SK-08",
        "",
        0,
        0,
        "/products/silk-touch-ankle-socks.jpg",
        "[]",
        JSON.stringify(["Assorted Neutral", "Wine & Charcoal"])
      ),
    db
      .prepare(`
        INSERT OR IGNORE INTO ads (
          id, title, subtitle, badge_text, image_url, cta_text, action_type, target_url, placement, active, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        "ad-starter-1",
        "Festive Wholesale & Boutique Offer — Up to 15% Off",
        "Direct factory pricing on (TOUCH FEEL)® Lingerie, Innerwear & Night Wear. Enquire on WhatsApp or visit our LordGanj, Jabalpur showroom.",
        "FEATURED OFFER",
        "/products/french-lace-stay-ups.jpg",
        "Enquire on WhatsApp",
        "whatsapp",
        "",
        "top",
        1,
        1
      ),
  ]);
}

interface ProductRow {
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
  in_stock: number;
  featured: number;
  image_url: string;
  gallery_json: string;
  variants_json: string;
  created_at: string;
  updated_at: string;
}

function safeParseArray(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function mapProductRow(row: ProductRow): Product {
  return {
    id: row.id,
    category_id: row.category_id,
    category_name: row.category_name,
    category_slug: row.category_slug,
    name: row.name,
    slug: row.slug,
    description: row.description,
    price: Number(row.price),
    compare_at_price: row.compare_at_price === null ? null : Number(row.compare_at_price),
    sku: row.sku,
    badge: row.badge,
    in_stock: row.in_stock === 1,
    featured: row.featured === 1,
    image_url: row.image_url,
    gallery: safeParseArray(row.gallery_json),
    variants: safeParseArray(row.variants_json),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function getShopSettings(db: D1Database): Promise<ShopSettings> {
  const row = await db
    .prepare("SELECT * FROM shop_settings WHERE id = 1")
    .first<ShopSettings>();
  if (!row) {
    throw new Error("Shop settings record missing");
  }
  return row;
}

export async function listCategories(db: D1Database): Promise<Category[]> {
  const { results } = await db
    .prepare(`
      SELECT c.*, COUNT(p.id) as product_count
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id
      GROUP BY c.id
      ORDER BY c.sort_order ASC, c.name ASC
    `)
    .all<Category>();
  return results;
}

export async function listProducts(
  db: D1Database,
  filters?: { categoryId?: string; q?: string; inStockOnly?: boolean }
): Promise<Product[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters?.categoryId && filters.categoryId !== "all") {
    conditions.push("(p.category_id = ? OR c.slug = ?)");
    params.push(filters.categoryId, filters.categoryId);
  }
  if (filters?.inStockOnly) {
    conditions.push("p.in_stock = 1");
  }
  if (filters?.q?.trim()) {
    const pattern = `%${filters.q.trim()}%`;
    conditions.push("(p.name LIKE ? OR p.description LIKE ? OR p.sku LIKE ? OR c.name LIKE ?)");
    params.push(pattern, pattern, pattern, pattern);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const sql = `
    SELECT p.*, c.name as category_name, c.slug as category_slug
    FROM products p
    JOIN categories c ON c.id = p.category_id
    ${whereClause}
    ORDER BY p.featured DESC, p.created_at DESC
  `;

  const stmt = db.prepare(sql);
  const { results } = params.length > 0 ? await stmt.bind(...params).all<ProductRow>() : await stmt.all<ProductRow>();
  return results.map(mapProductRow);
}

interface AdRow {
  id: string;
  title: string;
  subtitle: string;
  badge_text: string;
  image_url: string;
  cta_text: string;
  action_type: string;
  target_url: string;
  placement: string;
  active: number;
  sort_order: number;
  created_at: string;
}

export async function listAds(db: D1Database): Promise<AdBanner[]> {
  const { results } = await db
    .prepare("SELECT * FROM ads ORDER BY sort_order ASC, created_at DESC")
    .all<AdRow>();
  return results.map((row) => ({
    id: row.id,
    title: row.title,
    subtitle: row.subtitle,
    badge_text: row.badge_text,
    image_url: row.image_url,
    cta_text: row.cta_text,
    action_type:
      row.action_type === "shop_info" || row.action_type === "url" ? row.action_type : "whatsapp",
    target_url: row.target_url,
    placement: row.placement === "middle" ? "middle" : "top",
    active: row.active === 1,
    sort_order: Number(row.sort_order),
    created_at: row.created_at,
  }));
}
