# Arihant Hosiery — Product Showcase + WhatsApp & Shop Address Storefront

A Cloudflare Workers full-stack product showcase website (React + Vite + Tailwind CSS + Hono + Cloudflare D1 + R2) with **zero online payment gateway**:

- **Buy / Order Modal**: Clicking **Buy Now** on any product or from the Bag opens two direct options:
  1. **Order on WhatsApp** (auto-fills product name, SKU, option, quantity, price, and customer note into a `wa.me` link).
  2. **Visit Our Shop** (displays full shop address in Jabalpur, opening hours, phone number, email, Copy Address button, and Google Maps directions).
- **Category-wise Admin Panel (`/admin`)**:
  - Create, rename, and delete categories.
  - Filter products by category, upload new items with photos stored in Cloudflare R2, toggle In Stock / Out of Stock, delete individual items, bulk-delete selected items, or clear all items in a category.
  - Update Shop Address, Google Maps link, WhatsApp number, Email, Announcement Bar, and Hero text directly from the Admin Settings tab.

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Local dev admin password is in `.dev.vars` (`admin123` by default — change before deploying).
3. Run locally:
   ```bash
   npm run dev
   ```
   - Storefront: `http://localhost:5173/`
   - Admin Dashboard: `http://localhost:5173/admin`

## Deploy to Cloudflare Workers (`*.workers.dev`)

1. Log in to your Cloudflare account:
   ```bash
   npx wrangler login
   ```
2. Create the D1 database and R2 bucket:
   ```bash
   npx wrangler d1 create shopshowcase-db
   npx wrangler r2 bucket create shopshowcase-images
   ```
   *(If `d1 create` prints a `database_id`, paste it into `d1_databases[0].database_id` inside `wrangler.jsonc`.)*
3. Set your production Admin password & session secret (never stored in code):
   ```bash
   npx wrangler secret put ADMIN_PASSWORD
   npx wrangler secret put SESSION_SECRET
   ```
4. Build & deploy to Cloudflare Workers:
   ```bash
   npm run deploy
   ```
5. *(Optional)* Run schema manually on remote D1 (auto-initializes on first request too):
   ```bash
   npm run db:migrate:remote
   ```
6. Open your live `https://arihant-hosiery.<your-subdomain>.workers.dev/admin`, sign in with your `ADMIN_PASSWORD`, and update your real **WhatsApp Number** & **Phone Number** under **Shop Address & WhatsApp**.
