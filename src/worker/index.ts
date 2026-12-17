import { Hono } from "hono";
import type { Context, Next } from "hono";
import {
  ADMIN_COOKIE_NAME,
  buildClearSessionCookieHeader,
  buildSessionCookieHeader,
  createSessionToken,
  getCookieValue,
  timingSafeStringEqual,
  verifySessionToken,
} from "./auth";
import {
  ensureDatabaseReady,
  getShopSettings,
  listAds,
  listCategories,
  listProducts,
  slugify,
} from "./db";
import { renderDemoArtSvg } from "./demo-art";

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

const ALLOWED_VIDEO_TYPES: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_VIDEO_BYTES = 10 * 1024 * 1024; // 10 MB (D1 chunked storage)
const MEDIA_CHUNK_BYTES = 256 * 1024; // 256 KB per D1 BLOB chunk

const app = new Hono<{ Bindings: Env }>();

// Structured JSON request logging
app.use("/api/*", async (c, next) => {
  const start = Date.now();
  await next();
  console.log(
    JSON.stringify({
      message: "api_request",
      method: c.req.method,
      path: c.req.path,
      status: c.res.status,
      durationMs: Date.now() - start,
    })
  );
});

app.onError((err, c) => {
  console.error(
    JSON.stringify({
      message: "unhandled_worker_error",
      path: c.req.path,
      error: err instanceof Error ? err.message : String(err),
    })
  );
  return c.json({ error: "Internal server error" }, 500);
});

function extractMediaKey(imageUrl: string): string | null {
  const prefix = "/api/images/";
  if (!imageUrl.startsWith(prefix)) {
    return null;
  }
  const key = imageUrl.slice(prefix.length).trim();
  return key.length > 0 ? key : null;
}

function toUint8Array(raw: unknown): Uint8Array {
  if (raw instanceof Uint8Array) return raw;
  if (raw instanceof ArrayBuffer) return new Uint8Array(raw);
  if (Array.isArray(raw)) return Uint8Array.from(raw);
  return new Uint8Array(0);
}

function parseByteRange(
  rangeHeader: string,
  totalSize: number
): { start: number; end: number } | null {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
  if (!match) return null;
  const [, startStr, endStr] = match;
  let start = startStr ? Number(startStr) : 0;
  let end = endStr ? Number(endStr) : totalSize - 1;
  if (!startStr && endStr) {
    const suffix = Number(endStr);
    start = Math.max(0, totalSize - suffix);
    end = totalSize - 1;
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= totalSize) {
    return null;
  }
  end = Math.min(end, totalSize - 1);
  return start <= end ? { start, end } : null;
}

async function deleteMediaForUrls(db: D1Database, urls: string[]): Promise<void> {
  const keys = Array.from(
    new Set(urls.map(extractMediaKey).filter((k): k is string => k !== null))
  );
  if (keys.length === 0) {
    return;
  }
  const placeholders = keys.map(() => "?").join(", ");
  await db.batch([
    db.prepare(`DELETE FROM media_chunks WHERE file_id IN (${placeholders})`).bind(...keys),
    db.prepare(`DELETE FROM media_files WHERE id IN (${placeholders})`).bind(...keys),
  ]);
}

async function isAuthenticated(c: Context<{ Bindings: Env }>): Promise<boolean> {
  const sessionSecret = c.env.SESSION_SECRET;
  if (!sessionSecret) {
    return false;
  }
  const cookieToken = getCookieValue(c.req.header("cookie"), ADMIN_COOKIE_NAME);
  const authHeader = c.req.header("authorization");
  const bearerToken =
    authHeader && authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;

  const token = cookieToken || bearerToken;
  if (!token) {
    return false;
  }
  return verifySessionToken(token, sessionSecret);
}

async function requireAdmin(c: Context<{ Bindings: Env }>, next: Next) {
  if (!c.env.ADMIN_PASSWORD || !c.env.SESSION_SECRET) {
    return c.json(
      { error: "Admin secrets (ADMIN_PASSWORD / SESSION_SECRET) are not configured." },
      503
    );
  }
  const ok = await isAuthenticated(c);
  if (!ok) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  await next();
}

// ---------- Public Routes ----------

app.get("/api/health", (c) => c.json({ ok: true, timestamp: new Date().toISOString() }));

app.get("/api/demo-art/:slug", (c) => {
  const slug = c.req.param("slug");
  const svg = renderDemoArtSvg(slug);
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
});

app.get("/api/images/*", async (c) => {
  await ensureDatabaseReady(c.env.DB);
  const key = c.req.path.replace(/^\/api\/images\//, "");
  if (!key || key.includes("..")) {
    return c.json({ error: "Invalid media key" }, 400);
  }
  const meta = await c.env.DB.prepare("SELECT content_type, size FROM media_files WHERE id = ?")
    .bind(key)
    .first<{ content_type: string; size: number }>();
  if (!meta) {
    return c.json({ error: "Media not found" }, 404);
  }

  const totalSize = Number(meta.size);
  const rangeHeader = c.req.header("range");
  const parsedRange = rangeHeader ? parseByteRange(rangeHeader, totalSize) : null;

  const startByte = parsedRange ? parsedRange.start : 0;
  const endByte = parsedRange ? parsedRange.end : totalSize - 1;
  const startChunk = Math.floor(startByte / MEDIA_CHUNK_BYTES);
  const endChunk = totalSize > 0 ? Math.floor(endByte / MEDIA_CHUNK_BYTES) : 0;

  const { results: chunkRows } = await c.env.DB.prepare(
    "SELECT chunk_index, data FROM media_chunks WHERE file_id = ? AND chunk_index BETWEEN ? AND ? ORDER BY chunk_index ASC"
  )
    .bind(key, startChunk, endChunk)
    .all<{ chunk_index: number; data: unknown }>();

  const outLength = totalSize > 0 ? endByte - startByte + 1 : 0;
  const bodyBytes = new Uint8Array(outLength);
  for (const row of chunkRows) {
    const chunkBytes = toUint8Array(row.data);
    const chunkGlobalStart = Number(row.chunk_index) * MEDIA_CHUNK_BYTES;
    const chunkGlobalEnd = chunkGlobalStart + chunkBytes.byteLength - 1;
    const copyStart = Math.max(startByte, chunkGlobalStart);
    const copyEnd = Math.min(endByte, chunkGlobalEnd);
    if (copyStart <= copyEnd) {
      const srcOffset = copyStart - chunkGlobalStart;
      const dstOffset = copyStart - startByte;
      const sliceLen = copyEnd - copyStart + 1;
      bodyBytes.set(chunkBytes.subarray(srcOffset, srcOffset + sliceLen), dstOffset);
    }
  }

  const headers = new Headers();
  headers.set("Content-Type", meta.content_type || "application/octet-stream");
  headers.set("Accept-Ranges", "bytes");
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  headers.set("Content-Length", String(outLength));
  if (parsedRange) {
    headers.set("Content-Range", `bytes ${startByte}-${endByte}/${totalSize}`);
    return new Response(bodyBytes, { status: 206, headers });
  }
  return new Response(bodyBytes, { status: 200, headers });
});

app.get("/api/storefront", async (c) => {
  await ensureDatabaseReady(c.env.DB);
  const categoryId = c.req.query("category");
  const q = c.req.query("q");
  const inStockOnly = c.req.query("inStock") === "1";

  const [settings, categories, products, ads] = await Promise.all([
    getShopSettings(c.env.DB),
    listCategories(c.env.DB),
    listProducts(c.env.DB, { categoryId, q, inStockOnly }),
    listAds(c.env.DB),
  ]);

  return c.json({ settings, categories, products, ads });
});

// ---------- Admin Auth Routes ----------

app.get("/api/admin/session", async (c) => {
  const authenticated = await isAuthenticated(c);
  return c.json({ authenticated });
});

app.post("/api/admin/login", async (c) => {
  if (!c.env.ADMIN_PASSWORD || !c.env.SESSION_SECRET) {
    return c.json(
      { error: "Admin secrets (ADMIN_PASSWORD / SESSION_SECRET) are not configured." },
      503
    );
  }

  let body: { password?: string };
  try {
    body = await c.req.json<{ password?: string }>();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  const password = typeof body.password === "string" ? body.password : "";
  if (!password) {
    return c.json({ error: "Password is required" }, 400);
  }

  const valid = await timingSafeStringEqual(password, c.env.ADMIN_PASSWORD);
  if (!valid) {
    return c.json({ error: "Incorrect admin password" }, 401);
  }

  const token = await createSessionToken(c.env.SESSION_SECRET);
  const isHttps = new URL(c.req.url).protocol === "https:";
  c.header("Set-Cookie", buildSessionCookieHeader(token, isHttps));
  return c.json({ ok: true });
});

app.post("/api/admin/logout", (c) => {
  const isHttps = new URL(c.req.url).protocol === "https:";
  c.header("Set-Cookie", buildClearSessionCookieHeader(isHttps));
  return c.json({ ok: true });
});

// ---------- Protected Admin Routes ----------

app.use("/api/admin/*", requireAdmin);

app.put("/api/admin/settings", async (c) => {
  await ensureDatabaseReady(c.env.DB);
  const body = await c.req.json<Record<string, unknown>>();

  const shopName = String(body.shop_name ?? "").trim();
  const whatsappNumber = String(body.whatsapp_number ?? "").replace(/[^\d]/g, "");
  const shopAddress = String(body.shop_address ?? "").trim();

  if (!shopName || !whatsappNumber || !shopAddress) {
    return c.json(
      { error: "Shop name, WhatsApp number, and shop address are required." },
      400
    );
  }

  await c.env.DB.prepare(`
    UPDATE shop_settings SET
      shop_name = ?,
      tagline = ?,
      announcement_text = ?,
      hero_badge = ?,
      hero_title = ?,
      hero_subtitle = ?,
      hero_image_url = ?,
      hero_video_url = ?,
      whatsapp_number = ?,
      phone_display = ?,
      email = ?,
      shop_address = ?,
      city_state = ?,
      opening_hours = ?,
      google_maps_url = ?,
      currency_symbol = ?,
      updated_at = datetime('now')
    WHERE id = 1
  `)
    .bind(
      shopName,
      String(body.tagline ?? "").trim(),
      String(body.announcement_text ?? "").trim(),
      String(body.hero_badge ?? "").trim(),
      String(body.hero_title ?? "").trim(),
      String(body.hero_subtitle ?? "").trim(),
      String(body.hero_image_url ?? "").trim(),
      String(body.hero_video_url ?? "").trim(),
      whatsappNumber,
      String(body.phone_display ?? "").trim(),
      String(body.email ?? "").trim(),
      shopAddress,
      String(body.city_state ?? "").trim(),
      String(body.opening_hours ?? "").trim(),
      String(body.google_maps_url ?? "").trim(),
      String(body.currency_symbol ?? "₹").trim() || "₹"
    )
    .run();

  const updated = await getShopSettings(c.env.DB);
  return c.json({ settings: updated });
});

app.post("/api/admin/upload", async (c) => {
  await ensureDatabaseReady(c.env.DB);
  const formData = await c.req.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return c.json({ error: "No file provided" }, 400);
  }

  const imageExt = ALLOWED_IMAGE_TYPES[file.type];
  const videoExt = ALLOWED_VIDEO_TYPES[file.type];

  if (!imageExt && !videoExt) {
    return c.json(
      {
        error:
          "Unsupported format. Upload JPG, PNG, WebP, GIF, AVIF images or MP4/WebM videos.",
      },
      400
    );
  }

  const maxBytes = videoExt ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  if (file.size > maxBytes) {
    return c.json(
      { error: `File exceeds ${videoExt ? "10 MB video" : "5 MB image"} limit.` },
      400
    );
  }

  const folder = videoExt ? "videos" : "products";
  const ext = videoExt ?? imageExt;
  const key = `${folder}/${crypto.randomUUID()}.${ext}`;
  const bytes = new Uint8Array(await file.arrayBuffer());

  const statements: D1PreparedStatement[] = [
    c.env.DB.prepare("INSERT INTO media_files (id, content_type, size) VALUES (?, ?, ?)").bind(
      key,
      file.type,
      bytes.byteLength
    ),
  ];

  let chunkIdx = 0;
  for (let offset = 0; offset < bytes.byteLength || chunkIdx === 0; offset += MEDIA_CHUNK_BYTES) {
    const slice = bytes.subarray(offset, offset + MEDIA_CHUNK_BYTES);
    statements.push(
      c.env.DB.prepare(
        "INSERT INTO media_chunks (file_id, chunk_index, data) VALUES (?, ?, ?)"
      ).bind(key, chunkIdx, slice)
    );
    chunkIdx++;
    if (bytes.byteLength === 0) break;
  }

  await c.env.DB.batch(statements);
  return c.json({ url: `/api/images/${key}`, key }, 201);
});

app.post("/api/admin/categories", async (c) => {
  await ensureDatabaseReady(c.env.DB);
  const body = await c.req.json<{ name?: string; description?: string; sort_order?: number }>();
  const name = String(body.name ?? "").trim();
  if (!name) {
    return c.json({ error: "Category name is required" }, 400);
  }

  const baseSlug = slugify(name) || `category-${crypto.randomUUID().slice(0, 8)}`;
  const id = `cat-${baseSlug}-${crypto.randomUUID().slice(0, 4)}`;
  const slug = baseSlug;
  const description = String(body.description ?? "").trim();
  const sortOrder = Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 10;

  try {
    await c.env.DB.prepare(
      "INSERT INTO categories (id, name, slug, description, sort_order) VALUES (?, ?, ?, ?, ?)"
    )
      .bind(id, name, slug, description, sortOrder)
      .run();
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("UNIQUE")) {
      return c.json({ error: "A category with this name already exists." }, 409);
    }
    throw err;
  }

  const categories = await listCategories(c.env.DB);
  return c.json({ id, categories }, 201);
});

app.put("/api/admin/categories/:id", async (c) => {
  await ensureDatabaseReady(c.env.DB);
  const id = c.req.param("id");
  const body = await c.req.json<{ name?: string; description?: string; sort_order?: number }>();
  const name = String(body.name ?? "").trim();
  if (!name) {
    return c.json({ error: "Category name is required" }, 400);
  }

  const existing = await c.env.DB.prepare("SELECT id FROM categories WHERE id = ?")
    .bind(id)
    .first<{ id: string }>();
  if (!existing) {
    return c.json({ error: "Category not found" }, 404);
  }

  const slug = slugify(name) || existing.id;
  const description = String(body.description ?? "").trim();
  const sortOrder = Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0;

  try {
    await c.env.DB.prepare(
      "UPDATE categories SET name = ?, slug = ?, description = ?, sort_order = ? WHERE id = ?"
    )
      .bind(name, slug, description, sortOrder, id)
      .run();
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("UNIQUE")) {
      return c.json({ error: "Another category already uses that name." }, 409);
    }
    throw err;
  }

  const categories = await listCategories(c.env.DB);
  return c.json({ categories });
});

app.delete("/api/admin/categories/:id", async (c) => {
  await ensureDatabaseReady(c.env.DB);
  const id = c.req.param("id");

  const { results: items } = await c.env.DB.prepare(
    "SELECT image_url, gallery_json FROM products WHERE category_id = ?"
  )
    .bind(id)
    .all<{ image_url: string; gallery_json: string }>();

  const urlsToDelete: string[] = [];
  for (const item of items) {
    if (item.image_url) urlsToDelete.push(item.image_url);
    try {
      const gallery = JSON.parse(item.gallery_json);
      if (Array.isArray(gallery)) {
        for (const u of gallery) {
          if (typeof u === "string") urlsToDelete.push(u);
        }
      }
    } catch {
      // Ignore malformed gallery JSON
    }
  }

  await c.env.DB.prepare("DELETE FROM products WHERE category_id = ?").bind(id).run();
  const res = await c.env.DB.prepare("DELETE FROM categories WHERE id = ?").bind(id).run();

  if ((res.meta.changes ?? 0) === 0) {
    return c.json({ error: "Category not found" }, 404);
  }

  c.executionCtx.waitUntil(deleteMediaForUrls(c.env.DB, urlsToDelete));

  const categories = await listCategories(c.env.DB);
  return c.json({ ok: true, deletedProducts: items.length, categories });
});

app.post("/api/admin/products", async (c) => {
  await ensureDatabaseReady(c.env.DB);
  const body = await c.req.json<Record<string, unknown>>();

  const categoryId = String(body.category_id ?? "").trim();
  const name = String(body.name ?? "").trim();
  const price = Number(body.price);

  if (!categoryId || !name || !Number.isFinite(price) || price < 0) {
    return c.json({ error: "Category, product name, and valid price are required." }, 400);
  }

  const cat = await c.env.DB.prepare("SELECT id FROM categories WHERE id = ?")
    .bind(categoryId)
    .first<{ id: string }>();
  if (!cat) {
    return c.json({ error: "Selected category does not exist." }, 400);
  }

  const id = `prod-${crypto.randomUUID().slice(0, 8)}`;
  const slug = `${slugify(name) || "item"}-${id.slice(-4)}`;
  const compareAt =
    body.compare_at_price !== null &&
    body.compare_at_price !== undefined &&
    body.compare_at_price !== ""
      ? Number(body.compare_at_price)
      : null;

  const gallery = Array.isArray(body.gallery)
    ? body.gallery.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
    : [];
  const variants = Array.isArray(body.variants)
    ? body.variants.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
    : [];

  await c.env.DB.prepare(`
    INSERT INTO products (
      id, category_id, name, slug, description, price, compare_at_price,
      sku, badge, in_stock, featured, image_url, gallery_json, variants_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
    .bind(
      id,
      categoryId,
      name,
      slug,
      String(body.description ?? "").trim(),
      price,
      compareAt !== null && Number.isFinite(compareAt) ? compareAt : null,
      String(body.sku ?? "").trim(),
      String(body.badge ?? "").trim(),
      body.in_stock === false ? 0 : 1,
      body.featured === true ? 1 : 0,
      String(body.image_url ?? "").trim(),
      JSON.stringify(gallery),
      JSON.stringify(variants)
    )
    .run();

  const products = await listProducts(c.env.DB);
  return c.json({ id, products }, 201);
});

app.put("/api/admin/products/:id", async (c) => {
  await ensureDatabaseReady(c.env.DB);
  const id = c.req.param("id");
  const body = await c.req.json<Record<string, unknown>>();

  const existing = await c.env.DB.prepare("SELECT id, image_url FROM products WHERE id = ?")
    .bind(id)
    .first<{ id: string; image_url: string }>();
  if (!existing) {
    return c.json({ error: "Product not found" }, 404);
  }

  const categoryId = String(body.category_id ?? "").trim();
  const name = String(body.name ?? "").trim();
  const price = Number(body.price);

  if (!categoryId || !name || !Number.isFinite(price) || price < 0) {
    return c.json({ error: "Category, product name, and valid price are required." }, 400);
  }

  const compareAt =
    body.compare_at_price !== null &&
    body.compare_at_price !== undefined &&
    body.compare_at_price !== ""
      ? Number(body.compare_at_price)
      : null;

  const gallery = Array.isArray(body.gallery)
    ? body.gallery.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
    : [];
  const variants = Array.isArray(body.variants)
    ? body.variants.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
    : [];
  const newImageUrl = String(body.image_url ?? "").trim();

  await c.env.DB.prepare(`
    UPDATE products SET
      category_id = ?,
      name = ?,
      slug = ?,
      description = ?,
      price = ?,
      compare_at_price = ?,
      sku = ?,
      badge = ?,
      in_stock = ?,
      featured = ?,
      image_url = ?,
      gallery_json = ?,
      variants_json = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `)
    .bind(
      categoryId,
      name,
      `${slugify(name) || "item"}-${id.slice(-4)}`,
      String(body.description ?? "").trim(),
      price,
      compareAt !== null && Number.isFinite(compareAt) ? compareAt : null,
      String(body.sku ?? "").trim(),
      String(body.badge ?? "").trim(),
      body.in_stock === false ? 0 : 1,
      body.featured === true ? 1 : 0,
      newImageUrl,
      JSON.stringify(gallery),
      JSON.stringify(variants),
      id
    )
    .run();

  if (existing.image_url && existing.image_url !== newImageUrl) {
    c.executionCtx.waitUntil(deleteMediaForUrls(c.env.DB, [existing.image_url]));
  }

  const products = await listProducts(c.env.DB);
  return c.json({ products });
});

app.delete("/api/admin/products/:id", async (c) => {
  await ensureDatabaseReady(c.env.DB);
  const id = c.req.param("id");

  const existing = await c.env.DB.prepare(
    "SELECT image_url, gallery_json FROM products WHERE id = ?"
  )
    .bind(id)
    .first<{ image_url: string; gallery_json: string }>();

  if (!existing) {
    return c.json({ error: "Product not found" }, 404);
  }

  await c.env.DB.prepare("DELETE FROM products WHERE id = ?").bind(id).run();

  const urls: string[] = existing.image_url ? [existing.image_url] : [];
  try {
    const g = JSON.parse(existing.gallery_json);
    if (Array.isArray(g)) {
      urls.push(...g.filter((x): x is string => typeof x === "string"));
    }
  } catch {
    // Ignore malformed JSON
  }
  c.executionCtx.waitUntil(deleteMediaForUrls(c.env.DB, urls));

  const products = await listProducts(c.env.DB);
  return c.json({ ok: true, products });
});

app.post("/api/admin/products/bulk-delete", async (c) => {
  await ensureDatabaseReady(c.env.DB);
  const body = await c.req.json<{ ids?: string[]; categoryId?: string }>();

  let rows: { id: string; image_url: string; gallery_json: string }[] = [];

  if (body.categoryId) {
    const res = await c.env.DB.prepare(
      "SELECT id, image_url, gallery_json FROM products WHERE category_id = ?"
    )
      .bind(body.categoryId)
      .all<{ id: string; image_url: string; gallery_json: string }>();
    rows = res.results;
    await c.env.DB.prepare("DELETE FROM products WHERE category_id = ?")
      .bind(body.categoryId)
      .run();
  } else if (Array.isArray(body.ids) && body.ids.length > 0) {
    const cleanIds = body.ids.filter((x): x is string => typeof x === "string" && x.length > 0);
    if (cleanIds.length === 0) {
      return c.json({ error: "No product IDs provided" }, 400);
    }
    const placeholders = cleanIds.map(() => "?").join(", ");
    const res = await c.env.DB.prepare(
      `SELECT id, image_url, gallery_json FROM products WHERE id IN (${placeholders})`
    )
      .bind(...cleanIds)
      .all<{ id: string; image_url: string; gallery_json: string }>();
    rows = res.results;
    await c.env.DB.prepare(`DELETE FROM products WHERE id IN (${placeholders})`)
      .bind(...cleanIds)
      .run();
  } else {
    return c.json({ error: "Provide ids or categoryId" }, 400);
  }

  const urls: string[] = [];
  for (const r of rows) {
    if (r.image_url) urls.push(r.image_url);
    try {
      const g = JSON.parse(r.gallery_json);
      if (Array.isArray(g)) {
        urls.push(...g.filter((x): x is string => typeof x === "string"));
      }
    } catch {
      // Ignore malformed JSON
    }
  }

  c.executionCtx.waitUntil(deleteMediaForUrls(c.env.DB, urls));

  const products = await listProducts(c.env.DB);
  return c.json({ ok: true, deletedCount: rows.length, products });
});

// ---------- Ads & Promotional Banners ----------

app.post("/api/admin/ads", async (c) => {
  await ensureDatabaseReady(c.env.DB);
  const body = await c.req.json<Record<string, unknown>>();

  const title = String(body.title ?? "").trim();
  if (!title) {
    return c.json({ error: "Ad title is required." }, 400);
  }

  const actionType =
    body.action_type === "shop_info" || body.action_type === "url" ? body.action_type : "whatsapp";
  const placement = body.placement === "middle" ? "middle" : "top";
  const id = `ad-${crypto.randomUUID().slice(0, 8)}`;

  await c.env.DB.prepare(`
    INSERT INTO ads (
      id, title, subtitle, badge_text, image_url, cta_text, action_type, target_url, placement, active, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
    .bind(
      id,
      title,
      String(body.subtitle ?? "").trim(),
      String(body.badge_text ?? "FEATURED AD").trim() || "FEATURED AD",
      String(body.image_url ?? "").trim(),
      String(body.cta_text ?? "Enquire on WhatsApp").trim() || "Enquire on WhatsApp",
      actionType,
      String(body.target_url ?? "").trim(),
      placement,
      body.active === false ? 0 : 1,
      Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 10
    )
    .run();

  const ads = await listAds(c.env.DB);
  return c.json({ id, ads }, 201);
});

app.put("/api/admin/ads/:id", async (c) => {
  await ensureDatabaseReady(c.env.DB);
  const id = c.req.param("id");
  const body = await c.req.json<Record<string, unknown>>();

  const existing = await c.env.DB.prepare("SELECT id, image_url FROM ads WHERE id = ?")
    .bind(id)
    .first<{ id: string; image_url: string }>();
  if (!existing) {
    return c.json({ error: "Ad not found" }, 404);
  }

  const title = String(body.title ?? "").trim();
  if (!title) {
    return c.json({ error: "Ad title is required." }, 400);
  }

  const actionType =
    body.action_type === "shop_info" || body.action_type === "url" ? body.action_type : "whatsapp";
  const placement = body.placement === "middle" ? "middle" : "top";
  const newImageUrl = String(body.image_url ?? "").trim();

  await c.env.DB.prepare(`
    UPDATE ads SET
      title = ?,
      subtitle = ?,
      badge_text = ?,
      image_url = ?,
      cta_text = ?,
      action_type = ?,
      target_url = ?,
      placement = ?,
      active = ?,
      sort_order = ?
    WHERE id = ?
  `)
    .bind(
      title,
      String(body.subtitle ?? "").trim(),
      String(body.badge_text ?? "FEATURED AD").trim() || "FEATURED AD",
      newImageUrl,
      String(body.cta_text ?? "Enquire on WhatsApp").trim() || "Enquire on WhatsApp",
      actionType,
      String(body.target_url ?? "").trim(),
      placement,
      body.active === false ? 0 : 1,
      Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 10,
      id
    )
    .run();

  if (existing.image_url && existing.image_url !== newImageUrl) {
    c.executionCtx.waitUntil(deleteMediaForUrls(c.env.DB, [existing.image_url]));
  }

  const ads = await listAds(c.env.DB);
  return c.json({ ads });
});

app.delete("/api/admin/ads/:id", async (c) => {
  await ensureDatabaseReady(c.env.DB);
  const id = c.req.param("id");

  const existing = await c.env.DB.prepare("SELECT image_url FROM ads WHERE id = ?")
    .bind(id)
    .first<{ image_url: string }>();
  if (!existing) {
    return c.json({ error: "Ad not found" }, 404);
  }

  await c.env.DB.prepare("DELETE FROM ads WHERE id = ?").bind(id).run();
  if (existing.image_url) {
    c.executionCtx.waitUntil(deleteMediaForUrls(c.env.DB, [existing.image_url]));
  }

  const ads = await listAds(c.env.DB);
  return c.json({ ok: true, ads });
});

export default app;
