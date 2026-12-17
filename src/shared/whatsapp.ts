import type { CartItem, Product, ShopSettings } from "./types";

export function formatPrice(amount: number, currencySymbol = "₹"): string {
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(amount);
  return `${currencySymbol}${formatted}`;
}

export function sanitizeWhatsAppNumber(raw: string): string {
  return raw.replace(/[^\d]/g, "");
}

export function buildSingleProductWhatsAppUrl(
  settings: ShopSettings,
  product: Product,
  options?: { variant?: string; quantity?: number; customerNote?: string }
): string {
  const phone = sanitizeWhatsAppNumber(settings.whatsapp_number);
  const qty = options?.quantity ?? 1;
  const priceStr = formatPrice(product.price * qty, settings.currency_symbol);

  const lines = [
    `Hello *${settings.shop_name}*! I would like to buy/enquire about:`,
    ``,
    `• *Product:* ${product.name}`,
    product.sku ? `• *SKU:* ${product.sku}` : null,
    options?.variant ? `• *Option:* ${options.variant}` : null,
    `• *Qty:* ${qty}`,
    `• *Price:* ${priceStr}`,
    options?.customerNote?.trim() ? `• *Note:* ${options.customerNote.trim()}` : null,
    ``,
    `Please share availability and next steps.`,
  ].filter((line): line is string => line !== null);

  return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function buildCartWhatsAppUrl(
  settings: ShopSettings,
  items: CartItem[],
  customerNote?: string
): string {
  const phone = sanitizeWhatsAppNumber(settings.whatsapp_number);
  const total = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const itemLines = items.map((item, idx) => {
    const linePrice = formatPrice(item.product.price * item.quantity, settings.currency_symbol);
    const variantPart = item.variant ? ` (${item.variant})` : "";
    return `${idx + 1}. *${item.product.name}*${variantPart} × ${item.quantity} — ${linePrice}`;
  });

  const lines = [
    `Hello *${settings.shop_name}*! I want to order these items:`,
    ``,
    ...itemLines,
    ``,
    `*Estimated Total:* ${formatPrice(total, settings.currency_symbol)}`,
    customerNote?.trim() ? `*Note:* ${customerNote.trim()}` : null,
    ``,
    `Please confirm availability for pickup or delivery.`,
  ].filter((line): line is string => line !== null);

  return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join("\n"))}`;
}
