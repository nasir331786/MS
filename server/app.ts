import "dotenv/config";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import express from "express";
import { GoogleGenAI, Type } from "@google/genai";
import { createDatabaseBackup, db, initDatabase, IS_EPHEMERAL_DB, IS_VERCEL, logAudit } from "./db.ts";
import {
  commitCsvImport,
  IMPORTED_MEDIA_DIR,
  previewCsvImport,
  validateRemoteHttpUrl,
  type CsvColumnMapping,
} from "./csvImport.ts";
import {
  authenticateAdminPassword,
  hashPassword,
  isAdminConfigured,
  requireAdmin,
  requireCustomer,
  requireWholesaleOrAdmin,
  signToken,
  verifyPassword,
  type AdminPrincipal,
  type CustomerPrincipal,
  type WholesalePrincipal,
} from "./auth.ts";

initDatabase();

export const app = express();
app.set("trust proxy", 1);
app.use(express.json({ limit: "15mb" }));

// 301 URL Redirect middleware for imported/migrated product links
app.use((req, res, next) => {
  if (req.method !== "GET" || req.path.startsWith("/api/") || req.path.startsWith("/assets/")) {
    next();
    return;
  }
  try {
    const row = db
      .prepare("SELECT to_path, status_code FROM url_redirects WHERE from_path = ?")
      .get(req.path) as { to_path: string; status_code: number } | undefined;
    if (row && row.to_path && row.to_path !== req.path) {
      res.redirect(row.status_code || 301, row.to_path);
      return;
    }
  } catch {
    // Continue if redirect table is temporarily unavailable
  }
  next();
});

export const UPLOAD_DIR = IS_EPHEMERAL_DB
  ? "/tmp/maison-shamima-uploads"
  : path.resolve(process.cwd(), "public", "uploads");
try {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
} catch {
  // Read-only filesystem guard
}
app.use("/uploads", express.static(UPLOAD_DIR));
app.use("/assets/imported", express.static(IMPORTED_MEDIA_DIR));
if (!IS_VERCEL) {
  app.use("/assets/aistudio", express.static(path.resolve(process.cwd(), "public", "assets", "aistudio")));
  app.use("/assets/video-posters", express.static(path.resolve(process.cwd(), "public", "assets", "video-posters")));
}

app.get("/api/health", (_req, res) => {
  try {
    const counts = db
      .prepare("SELECT collection_type, published, COUNT(*) as c FROM products GROUP BY collection_type, published")
      .all() as Array<{ collection_type: string; published: number; c: number }>;
    const summary = {
      publishedAbayas: 0,
      publishedKaftans: 0,
      draftProducts: 0,
      totalProducts: 0,
    };
    for (const row of counts) {
      summary.totalProducts += row.c;
      if (row.published === 1) {
        if (row.collection_type === "kaftan") summary.publishedKaftans += row.c;
        else summary.publishedAbayas += row.c;
      } else {
        summary.draftProducts += row.c;
      }
    }
    const campaigns = (
      db.prepare("SELECT COUNT(*) as c FROM collection_campaigns WHERE published = 1").get() as { c: number }
    ).c;
    res.json({
      ok: true,
      ephemeralDb: IS_EPHEMERAL_DB,
      database: { ...summary, publishedCampaigns: campaigns },
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: (err as Error).message || "Database health check failed." });
  }
});

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function resolveLocalImageFile(mediaUrl: string): { buffer: Buffer; mimeType: string } | null {
  if (!mediaUrl || !mediaUrl.startsWith("/") || mediaUrl.startsWith("//")) return null;
  const cleanRel = mediaUrl.replace(/^\/+/, "");
  const candidates = [
    path.resolve(process.cwd(), "public", cleanRel),
    path.resolve(process.cwd(), cleanRel),
  ];
  const publicRoot = path.resolve(process.cwd(), "public");
  const srcAssetsRoot = path.resolve(process.cwd(), "src", "assets");
  for (const cand of candidates) {
    const insideAllowed =
      cand.startsWith(publicRoot + path.sep) || cand.startsWith(srcAssetsRoot + path.sep);
    if (!insideAllowed) continue;
    if (fs.existsSync(cand) && fs.statSync(cand).isFile()) {
      const ext = path.extname(cand).toLowerCase();
      const mimeType =
        ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
      return { buffer: fs.readFileSync(cand), mimeType };
    }
  }
  return null;
}

const ALLOWED_ORDER_STATUSES = new Set([
  "Order Received",
  "Payment Pending",
  "Payment Confirmed",
  "In Production",
  "Quality Check",
  "Ready to Ship",
  "Shipped",
  "Delivered",
  "Cancelled",
]);

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function sanitizeMediaUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") return trimmed;
  } catch {
    return null;
  }
  return null;
}

function parseJsonSafe<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapProductRow(row: Record<string, unknown>, includeAdminFields = false) {
  const base = {
    id: row.id as number,
    slug: row.slug as string,
    refCode: row.ref_code as string,
    collectionType: ((row.collection_type as string) === "kaftan" ? "kaftan" : "abaya") as "abaya" | "kaftan",
    name: row.name as string,
    nameI18n: parseJsonSafe<Record<string, string>>(row.name_i18n as string, {}),
    priceUsd: Number(row.price_usd),
    description: row.description as string,
    descriptionI18n: parseJsonSafe<Record<string, string>>(row.description_i18n as string, {}),
    colour: row.colour as string,
    highlight: row.highlight as string,
    fabric: row.fabric as string,
    fabricI18n: parseJsonSafe<Record<string, string>>(row.fabric_i18n as string, {}),
    embroideryDetails: row.embroidery_details as string,
    beadingDetails: row.beading_details as string,
    careInstructions: row.care_instructions as string,
    details: parseJsonSafe<string[]>(row.details_json as string, []),
    category: row.category as string,
    factualBadge: (row.factual_badge as string | null) || null,
    isNewArrival: Boolean(row.is_new_arrival),
    images: parseJsonSafe<string[]>(row.images_json as string, []),
    angleLabels: parseJsonSafe<string[]>(row.angle_labels_json as string, []),
    imageAlts: parseJsonSafe<string[]>(row.image_alts_json as string, []),
    videoUrl: (row.video_url as string | null) || null,
    videoPoster: (row.video_poster as string | null) || null,
    stockStatus: row.stock_status as string,
    stockQuantity: Number(row.stock_quantity),
    isMadeToOrder: Boolean(row.is_made_to_order),
    productionLeadTime: row.production_lead_time as string,
    weightKg: Number(row.weight_kg),
    availableColours: parseJsonSafe<string[]>(row.available_colours_json as string, []),
    unavailableColours: parseJsonSafe<string[]>(row.unavailable_colours_json as string, []),
    colourImages: parseJsonSafe<Record<string, string>>(row.colour_images_json as string, {}),
    availableSizes: parseJsonSafe<string[]>(row.available_sizes_json as string, []),
    unavailableSizes: parseJsonSafe<string[]>(row.unavailable_sizes_json as string, []),
    customisation: parseJsonSafe<Record<string, unknown>>(row.customisation_json as string, {}),
    seoTitle: row.seo_title as string,
    seoDescription: row.seo_description as string,
    published: Boolean(row.published),
    sortOrder: Number(row.sort_order),
  };

  if (!includeAdminFields) return base;

  return {
    ...base,
    sourceImage: (row.source_image as string | null) || null,
    costUsd: row.cost_usd !== null && row.cost_usd !== undefined ? Number(row.cost_usd) : null,
    suggestedRetailUsd:
      row.suggested_retail_usd !== null && row.suggested_retail_usd !== undefined
        ? Number(row.suggested_retail_usd)
        : null,
    suggestedWholesaleUsd:
      row.suggested_wholesale_usd !== null && row.suggested_wholesale_usd !== undefined
        ? Number(row.suggested_wholesale_usd)
        : null,
    wholesalePriceUsd:
      row.wholesale_price_usd !== null && row.wholesale_price_usd !== undefined
        ? Number(row.wholesale_price_usd)
        : null,
    pricingApproved: Boolean(row.pricing_approved),
    reviewFlags: parseJsonSafe<Record<string, unknown>>(row.review_flags_json as string, {}),
    sourceUrl: String(row.source_url || ""),
    sourceOrderId: String(row.source_order_id || ""),
    importBatchId: row.import_batch_id !== null && row.import_batch_id !== undefined ? Number(row.import_batch_id) : null,
    importCurrency: String(row.import_currency || "USD"),
    reviewReason: String(row.review_reason || ""),
  };
}

function mapCampaignRow(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    title: String(row.title),
    titleI18n: parseJsonSafe<Record<string, string>>(row.title_i18n as string, {}),
    subtitle: String(row.subtitle || ""),
    subtitleI18n: parseJsonSafe<Record<string, string>>(row.subtitle_i18n as string, {}),
    editorialStory: String(row.editorial_story || ""),
    inspirationNote: String(row.inspiration_note || ""),
    craftFocus: String(row.craft_focus || ""),
    heroImage: String(row.hero_image || ""),
    secondaryImage: String(row.secondary_image || ""),
    productSlugs: parseJsonSafe<string[]>(row.product_slugs_json as string, []),
    isPrivePreview: Boolean(row.is_prive_preview),
    earlyAccessDate: String(row.early_access_date || ""),
    published: Boolean(row.published),
    sortOrder: Number(row.sort_order || 0),
  };
}

function getSetting<T>(key: string, fallback: T): T {
  const row = db.prepare("SELECT value_json FROM site_settings WHERE key = ?").get(key) as { value_json: string } | undefined;
  return row ? parseJsonSafe<T>(row.value_json, fallback) : fallback;
}

function computeShippingOptions(countryRow: Record<string, unknown>, subtotalUsd: number, totalWeightKg: number) {
  const methods = parseJsonSafe<Array<{
    id: string;
    name: string;
    carrier: string;
    baseRateUsd: number;
    perKgRateUsd: number;
    freeThresholdUsd: number | null;
    transitMinDays: number;
    transitMaxDays: number;
    trackingIncluded: boolean;
  }>>(countryRow.shipping_methods_json as string, []);

  return methods.map((m) => {
    const rawRate = Number(m.baseRateUsd) + Math.max(0, totalWeightKg - 1) * Number(m.perKgRateUsd);
    const qualifiesFree = m.freeThresholdUsd !== null && m.freeThresholdUsd > 0 && subtotalUsd >= m.freeThresholdUsd;
    const costUsd = qualifiesFree ? 0 : Math.round(rawRate * 100) / 100;
    return {
      ...m,
      costUsd,
      qualifiesFree,
    };
  });
}

// ==========================================
// PUBLIC STOREFRONT & E-COMMERCE ROUTES
// ==========================================

app.get("/api/storefront", (_req, res) => {
  const orderRows = db
    .prepare("SELECT items_json FROM orders WHERE order_status != 'Cancelled'")
    .all() as Array<{ items_json: string }>;
  const salesMap = new Map<string, number>();
  for (const row of orderRows) {
    const items = parseJsonSafe<Array<{ slug?: string; quantity?: number }>>(row.items_json, []);
    for (const item of items) {
      if (!item?.slug) continue;
      salesMap.set(item.slug, (salesMap.get(item.slug) || 0) + Number(item.quantity || 1));
    }
  }
  const hasRealSalesData = salesMap.size > 0;

  const products = db
    .prepare("SELECT * FROM products WHERE published = 1 ORDER BY sort_order ASC, id ASC")
    .all()
    .map((r) => {
      const mapped = mapProductRow(r as Record<string, unknown>);
      return {
        ...mapped,
        soldCount: salesMap.get(mapped.slug) || 0,
      };
    });

  const countries = db
    .prepare("SELECT * FROM countries WHERE shipping_enabled = 1 ORDER BY sort_order ASC")
    .all()
    .map((r) => {
      const row = r as Record<string, unknown>;
      return {
        code: row.code as string,
        nameEn: row.name_en as string,
        nameI18n: parseJsonSafe<Record<string, string>>(row.name_i18n as string, {}),
        flag: row.flag as string,
        currencyCode: row.currency_code as string,
        shippingEnabled: Boolean(row.shipping_enabled),
        shippingMethods: parseJsonSafe(row.shipping_methods_json as string, []),
        processingDaysNote: row.processing_days_note as string,
        customsNote: row.customs_note as string,
        taxRatePercent: Number(row.tax_rate_percent),
        restrictionsNote: row.restrictions_note as string,
      };
    });

  const currencies = db
    .prepare("SELECT * FROM currencies WHERE enabled = 1")
    .all()
    .map((r) => {
      const row = r as Record<string, unknown>;
      return {
        code: row.code as string,
        symbol: row.symbol as string,
        nameI18n: parseJsonSafe<Record<string, string>>(row.name_i18n as string, {}),
        rateFromUsd: Number(row.rate_from_usd),
        adjustmentPercent: Number(row.adjustment_percent),
        roundingMode: row.rounding_mode as string,
        decimals: Number(row.decimals),
        updatedAt: row.updated_at as string,
      };
    });

  const paymentMethods = db
    .prepare("SELECT * FROM payment_methods WHERE enabled = 1 ORDER BY sort_order ASC")
    .all()
    .map((r) => {
      const row = r as Record<string, unknown>;
      const reqEnv = row.requires_env_key as string | null;
      const envConfigured = !reqEnv || Boolean(process.env[reqEnv]?.trim());
      return {
        id: row.id as string,
        code: row.code as string,
        nameI18n: parseJsonSafe<Record<string, string>>(row.name_i18n as string, {}),
        descriptionI18n: parseJsonSafe<Record<string, string>>(row.description_i18n as string, {}),
        supportedCountries: parseJsonSafe<string[]>(row.supported_countries_json as string, ["ALL"]),
        mode: row.mode as string,
        envConfigured,
      };
    })
    .filter((pm) => pm.mode !== "online_gateway" || pm.envConfigured);

  const articles = db
    .prepare("SELECT * FROM articles WHERE published = 1 ORDER BY created_at DESC")
    .all()
    .map((r) => {
      const row = r as Record<string, unknown>;
      return {
        slug: row.slug as string,
        image: row.image as string,
        category: parseJsonSafe<Record<string, string>>(row.category_i18n as string, {}),
        title: parseJsonSafe<Record<string, string>>(row.title_i18n as string, {}),
        excerpt: parseJsonSafe<Record<string, string>>(row.excerpt_i18n as string, {}),
        body: parseJsonSafe<Array<Record<string, string>>>(row.body_i18n as string, []),
      };
    });

  const activeCampaign = db
    .prepare("SELECT id, name, promo_code, discount_percent, banner_text_i18n, start_date, end_date FROM campaigns WHERE active = 1 ORDER BY id DESC LIMIT 1")
    .get() as Record<string, unknown> | undefined;

  const verifiedReviews = db
    .prepare("SELECT id, client_name, location, abaya_name, quote_i18n, created_at FROM verified_reviews WHERE published = 1 ORDER BY id DESC")
    .all()
    .map((r) => {
      const row = r as Record<string, unknown>;
      return {
        id: row.id,
        clientName: row.client_name,
        location: row.location,
        abayaName: row.abaya_name,
        quoteI18n: parseJsonSafe<Record<string, string>>(row.quote_i18n as string, {}),
        createdAt: row.created_at,
      };
    });

  const collectionCampaigns = db
    .prepare("SELECT * FROM collection_campaigns WHERE published = 1 ORDER BY sort_order ASC, id ASC")
    .all()
    .map((r) => mapCampaignRow(r as Record<string, unknown>));

  const priveInvitations = db
    .prepare("SELECT id, title, campaign_slug, invitation_type, event_date, location_or_format, description, active FROM prive_invitations WHERE active = 1 ORDER BY id ASC")
    .all()
    .map((r) => {
      const row = r as Record<string, unknown>;
      return {
        id: Number(row.id),
        title: String(row.title),
        campaignSlug: String(row.campaign_slug || ""),
        invitationType: String(row.invitation_type || ""),
        eventDate: String(row.event_date || ""),
        locationOrFormat: String(row.location_or_format || ""),
        description: String(row.description || ""),
        active: Boolean(row.active),
      };
    });

  const announcement = getSetting("announcement", { visible: true, main_i18n: {}, supporting_i18n: {}, link: "/worldwide-shipping", startDate: "", endDate: "" });
  const nowIso = new Date().toISOString().slice(0, 10);
  const announcementActive =
    Boolean(announcement.visible) &&
    (!announcement.startDate || nowIso >= announcement.startDate) &&
    (!announcement.endDate || nowIso <= announcement.endDate);

  const heroSetting = getSetting<Record<string, unknown>>("hero", {});
  const mergedHero = {
    desktopImage: "/src/assets/images/hero_main_desktop_1796655988385.jpg",
    mobileImage: "/src/assets/images/hero_main_mobile_1796655988807.jpg",
    ...heroSetting,
  };

  res.json({
    products,
    hasRealSalesData,
    collectionCampaigns,
    priveInvitations,
    countries,
    currencies,
    paymentMethods,
    articles,
    announcement: { ...announcement, isCurrentlyActive: announcementActive },
    hero: mergedHero,
    banners: getSetting("banners", []),
    contact: getSetting("contact", {}),
    policies: getSetting("policies", {}),
    films: getSetting("films", []),
    swatches: getSetting("swatches", []),
    translationsOverrides: getSetting("translations_overrides", {}),
    activeCampaign: activeCampaign
      ? {
          id: activeCampaign.id,
          name: activeCampaign.name,
          hasPromoCode: Boolean(activeCampaign.promo_code),
          discountPercent: Number(activeCampaign.discount_percent),
          bannerTextI18n: parseJsonSafe(activeCampaign.banner_text_i18n as string, {}),
        }
      : null,
    verifiedReviews,
  });
});

app.post("/api/shipping/calculate", (req, res) => {
  const { countryCode, items } = req.body as {
    countryCode?: string;
    items?: Array<{ slug: string; quantity: number }>;
  };

  if (!countryCode || typeof countryCode !== "string") {
    res.status(400).json({ error: "Destination country code is required." });
    return;
  }

  const country = db.prepare("SELECT * FROM countries WHERE code = ? AND shipping_enabled = 1").get(countryCode.toUpperCase()) as Record<string, unknown> | undefined;
  if (!country) {
    res.status(404).json({ error: "Shipping is not currently configured for this destination." });
    return;
  }

  let subtotalUsd = 0;
  let totalWeightKg = 0;
  const list = Array.isArray(items) ? items : [];
  const findProduct = db.prepare("SELECT price_usd, weight_kg FROM products WHERE slug = ? AND published = 1");

  for (const item of list) {
    const qty = Math.max(1, Math.min(25, Number(item.quantity) || 1));
    const prod = findProduct.get(String(item.slug)) as { price_usd: number; weight_kg: number } | undefined;
    if (prod) {
      subtotalUsd += Number(prod.price_usd) * qty;
      totalWeightKg += Number(prod.weight_kg) * qty;
    }
  }
  if (totalWeightKg === 0) totalWeightKg = 1.2;

  const options = computeShippingOptions(country, subtotalUsd, totalWeightKg);
  res.json({
    countryCode: country.code,
    subtotalUsd,
    totalWeightKg: Math.round(totalWeightKg * 100) / 100,
    processingDaysNote: country.processing_days_note,
    customsNote: country.customs_note,
    restrictionsNote: country.restrictions_note,
    options,
  });
});

app.post("/api/orders", (req, res) => {
  const body = req.body as Record<string, unknown>;
  const customerName = String(body.customerName || "").trim();
  const customerEmail = String(body.customerEmail || "").trim().toLowerCase();
  const customerPhone = String(body.customerPhone || "").trim();
  const countryCode = String(body.countryCode || "").trim().toUpperCase();
  const addressLine1 = String(body.addressLine1 || "").trim();
  const addressLine2 = String(body.addressLine2 || "").trim();
  const city = String(body.city || "").trim();
  const stateProvince = String(body.stateProvince || "").trim();
  const postalCode = String(body.postalCode || "").trim();
  const language = String(body.language || "en").trim();
  const currencyCode = String(body.currencyCode || "USD").trim().toUpperCase();
  const shippingMethodId = String(body.shippingMethodId || "").trim();
  const paymentMethodCode = String(body.paymentMethodCode || "").trim();
  const customsAcknowledged = Boolean(body.customsAcknowledged);
  const promoCode = String(body.promoCode || "").trim().toUpperCase();
  const giftCardCode = String(body.giftCardCode || "").trim().toUpperCase();
  const packagingOption = body.packagingOption === "signature_atelier" ? "signature_atelier" : "standard";
  const giftMessage = String(body.giftMessage || "").trim().slice(0, 400);
  const notes = String(body.notes || "").trim();
  const rawItems = Array.isArray(body.items) ? body.items : [];

  if (!customerName || !isValidEmail(customerEmail) || !customerPhone || !addressLine1 || !city || !countryCode) {
    res.status(400).json({ error: "Please complete all required recipient and delivery address fields." });
    return;
  }
  if (!customsAcknowledged) {
    res.status(400).json({ error: "Please acknowledge the international customs and import duties disclosure." });
    return;
  }
  if (rawItems.length === 0) {
    res.status(400).json({ error: "Your shopping bag is empty." });
    return;
  }

  const country = db.prepare("SELECT * FROM countries WHERE code = ? AND shipping_enabled = 1").get(countryCode) as Record<string, unknown> | undefined;
  if (!country) {
    res.status(400).json({ error: "Delivery is not enabled for the selected country." });
    return;
  }

  const paymentRow = db.prepare("SELECT * FROM payment_methods WHERE code = ? AND enabled = 1").get(paymentMethodCode) as Record<string, unknown> | undefined;
  if (!paymentRow) {
    res.status(400).json({ error: "Selected payment method is unavailable." });
    return;
  }
  if (paymentRow.mode === "online_gateway" && paymentRow.requires_env_key && !process.env[paymentRow.requires_env_key as string]?.trim()) {
    res.status(400).json({ error: "This online payment gateway is not yet configured with live merchant credentials." });
    return;
  }

  const findProduct = db.prepare("SELECT id, slug, ref_code, name, price_usd, weight_kg, images_json, available_sizes_json, unavailable_sizes_json, available_colours_json, unavailable_colours_json FROM products WHERE slug = ? AND published = 1");
  let subtotalUsd = 0;
  let totalWeightKg = 0;
  const verifiedItems: Array<Record<string, unknown>> = [];

  for (const raw of rawItems) {
    const item = raw as Record<string, unknown>;
    const prod = findProduct.get(String(item.slug || "")) as Record<string, unknown> | undefined;
    if (!prod) {
      res.status(400).json({ error: `Item unavailable: ${String(item.slug || "")}` });
      return;
    }
    const reqSize = String(item.size || "M");
    const reqColour = String(item.colour || "As Photographed");
    const unavailSizes = parseJsonSafe<string[]>(prod.unavailable_sizes_json as string, []);
    const unavailColours = parseJsonSafe<string[]>(prod.unavailable_colours_json as string, []);
    if (unavailSizes.includes(reqSize)) {
      res.status(400).json({ error: `Selected size (${reqSize}) is currently unavailable for ${String(prod.name)}.` });
      return;
    }
    if (unavailColours.includes(reqColour)) {
      res.status(400).json({ error: `Selected colour (${reqColour}) is currently unavailable for ${String(prod.name)}.` });
      return;
    }

    const qty = Math.max(1, Math.min(20, Number(item.quantity) || 1));
    const unitUsd = Number(prod.price_usd);
    subtotalUsd += unitUsd * qty;
    totalWeightKg += Number(prod.weight_kg) * qty;
    const imgs = parseJsonSafe<string[]>(prod.images_json as string, []);
    verifiedItems.push({
      slug: prod.slug,
      refCode: prod.ref_code,
      name: prod.name,
      unitPriceUsd: unitUsd,
      quantity: qty,
      size: reqSize,
      colour: reqColour,
      customNotes: String(item.customNotes || ""),
      image: imgs[0] || "",
    });
  }

  const shippingOptions = computeShippingOptions(country, subtotalUsd, totalWeightKg);
  const chosenShipping = shippingOptions.find((o) => o.id === shippingMethodId) || shippingOptions[0];
  if (!chosenShipping) {
    res.status(400).json({ error: "No valid shipping method available for destination." });
    return;
  }

  let discountUsd = 0;
  if (promoCode) {
    const camp = db.prepare("SELECT promo_code, discount_percent FROM campaigns WHERE active = 1 AND upper(promo_code) = ?").get(promoCode) as
      | { promo_code: string; discount_percent: number }
      | undefined;
    if (camp && camp.discount_percent > 0) {
      discountUsd = Math.round((subtotalUsd * camp.discount_percent) / 100 * 100) / 100;
    }
  }

  let giftCardDiscountUsd = 0;
  let validGiftCard: { id: number; code: string; balance_usd: number } | undefined;
  const preGiftTotalUsd = Math.max(0, Math.round((subtotalUsd - discountUsd + chosenShipping.costUsd) * 100) / 100);
  if (giftCardCode) {
    const gc = db.prepare("SELECT id, code, balance_usd, status FROM gift_cards WHERE upper(code) = ?").get(giftCardCode) as
      | { id: number; code: string; balance_usd: number; status: string }
      | undefined;
    if (!gc || gc.status !== "active" || gc.balance_usd <= 0) {
      res.status(400).json({ error: "Gift card code is invalid, inactive, or has zero remaining balance." });
      return;
    }
    validGiftCard = gc;
    giftCardDiscountUsd = Math.min(preGiftTotalUsd, Math.round(Number(gc.balance_usd) * 100) / 100);
  }

  const totalUsd = Math.max(0, Math.round((preGiftTotalUsd - giftCardDiscountUsd) * 100) / 100);
  const currencyRow = db.prepare("SELECT * FROM currencies WHERE code = ? AND enabled = 1").get(currencyCode) as Record<string, unknown> | undefined;
  const effCurrency = currencyRow || (db.prepare("SELECT * FROM currencies WHERE code = 'USD'").get() as Record<string, unknown>);
  const adjRate = Number(effCurrency.rate_from_usd) * (1 + Number(effCurrency.adjustment_percent || 0) / 100);
  const converted = totalUsd * adjRate;
  const decimals = Number(effCurrency.decimals || 0);
  const rounded = decimals === 0 ? Math.round(converted) : Math.round(converted * 100) / 100;
  const displayCurrencyTotal = `${effCurrency.symbol}${rounded.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })} (${effCurrency.code})`;

  // Upsert customer record
  let customerRow = db.prepare("SELECT id FROM customers WHERE lower(email) = ?").get(customerEmail) as { id: number } | undefined;
  if (!customerRow) {
    const insertCust = db.prepare("INSERT INTO customers (name, email, phone, whatsapp, country_code, preferred_language, addresses_json) VALUES (?, ?, ?, ?, ?, ?, ?)");
    const info = insertCust.run(
      customerName,
      customerEmail,
      customerPhone,
      customerPhone,
      countryCode,
      language,
      JSON.stringify([{ addressLine1, addressLine2, city, stateProvince, postalCode, countryCode }])
    );
    customerRow = { id: Number(info.lastInsertRowid) };
  }

  const orderNumber = `MS-${new Date().getFullYear()}-${crypto.randomInt(10000, 99999)}`;
  const checkoutMode = paymentRow.mode === "online_gateway" ? "gateway" : "order_request";
  const initialHistory = [
    {
      timestamp: new Date().toISOString(),
      status: "Order Received",
      note:
        checkoutMode === "order_request"
          ? "Atelier order request registered. Awaiting concierge confirmation & payment invoice."
          : "Order registered.",
    },
  ];

  db.prepare(`
    INSERT INTO orders (
      order_number, customer_id, customer_name, customer_email, customer_phone,
      country_code, address_line1, address_line2, city, state_province, postal_code,
      language, currency_code, checkout_mode, payment_method, payment_status,
      order_status, production_status, quality_check_status, shipping_method,
      carrier, subtotal_usd, shipping_usd, discount_usd, total_usd,
      display_currency_total, packaging_option, gift_card_code, gift_card_discount_usd, gift_message,
      customs_acknowledged, items_json, notes, history_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    orderNumber,
    customerRow.id,
    customerName,
    customerEmail,
    customerPhone,
    countryCode,
    addressLine1,
    addressLine2,
    city,
    stateProvince,
    postalCode,
    language,
    String(effCurrency.code),
    checkoutMode,
    String(paymentRow.code),
    "Payment Pending",
    "Order Received",
    "Awaiting Atelier Confirmation",
    "Pending",
    chosenShipping.name,
    chosenShipping.carrier,
    subtotalUsd,
    chosenShipping.costUsd,
    discountUsd,
    totalUsd,
    displayCurrencyTotal,
    packagingOption,
    validGiftCard ? validGiftCard.code : "",
    giftCardDiscountUsd,
    giftMessage,
    1,
    JSON.stringify(verifiedItems),
    notes,
    JSON.stringify(initialHistory)
  );

  if (validGiftCard && giftCardDiscountUsd > 0) {
    const nextBalance = Math.max(0, Math.round((validGiftCard.balance_usd - giftCardDiscountUsd) * 100) / 100);
    const nextStatus = nextBalance <= 0 ? "redeemed" : "active";
    db.prepare("UPDATE gift_cards SET balance_usd = ?, status = ?, updated_at = datetime('now') WHERE id = ?")
      .run(nextBalance, nextStatus, validGiftCard.id);
  }

  db.prepare("INSERT INTO analytics_events (session_id, event_type, country_code, meta_json) VALUES (?, 'order_complete', ?, ?)")
    .run(String(body.sessionId || ""), countryCode, JSON.stringify({ orderNumber, totalUsd }));

  res.status(201).json({
    orderNumber,
    checkoutMode,
    paymentStatus: "Payment Pending",
    orderStatus: "Order Received",
    subtotalUsd,
    shippingUsd: chosenShipping.costUsd,
    discountUsd,
    giftCardDiscountUsd,
    packagingOption,
    totalUsd,
    currencyCode: effCurrency.code,
    displayCurrencyTotal,
    carrier: chosenShipping.carrier,
    shippingMethod: chosenShipping.name,
    customsNote: country.customs_note,
    items: verifiedItems,
  });
});

app.get("/api/orders/track", (req, res) => {
  const orderNumber = String(req.query.orderNumber || "").trim().toUpperCase();
  const email = String(req.query.email || "").trim().toLowerCase();
  if (!orderNumber || !email) {
    res.status(400).json({ error: "Order reference and email address are required." });
    return;
  }
  const order = db
    .prepare("SELECT order_number, customer_name, country_code, city, currency_code, display_currency_total, payment_status, order_status, production_status, quality_check_status, shipping_method, carrier, tracking_number, items_json, history_json, created_at FROM orders WHERE upper(order_number) = ? AND lower(customer_email) = ?")
    .get(orderNumber, email) as Record<string, unknown> | undefined;

  if (!order) {
    res.status(404).json({ error: "No matching order found for that reference and email." });
    return;
  }
  res.json({
    orderNumber: order.order_number,
    customerName: order.customer_name,
    countryCode: order.country_code,
    city: order.city,
    currencyCode: order.currency_code,
    displayCurrencyTotal: order.display_currency_total,
    paymentStatus: order.payment_status,
    orderStatus: order.order_status,
    productionStatus: order.production_status,
    qualityCheckStatus: order.quality_check_status,
    shippingMethod: order.shipping_method,
    carrier: order.carrier,
    trackingNumber: order.tracking_number,
    items: parseJsonSafe(order.items_json as string, []),
    history: parseJsonSafe(order.history_json as string, []),
    createdAt: order.created_at,
  });
});

app.post("/api/enquiries/upload", (req, res) => {
  const { filename, dataUrl } = (req.body || {}) as { filename?: string; dataUrl?: string };
  if (!dataUrl || typeof dataUrl !== "string") {
    res.status(400).json({ error: "No inspiration image uploaded." });
    return;
  }
  const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    res.status(400).json({ error: "Unsupported format. Please upload PNG, JPG, or WEBP." });
    return;
  }
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length > 4 * 1024 * 1024) {
    res.status(400).json({ error: "Image must be under 4 MB." });
    return;
  }
  const ext = match[1].includes("png") ? ".png" : match[1].includes("webp") ? ".webp" : ".jpg";
  const base = path.basename(String(filename || "inspiration"), path.extname(String(filename || ""))).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || "design";
  const outName = `bespoke-${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${base}${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, outName), buffer);
  res.status(201).json({ url: `/uploads/${outName}` });
});

app.post("/api/enquiries", (req, res) => {
  const b = req.body as Record<string, unknown>;
  const customerName = String(b.customerName || "").trim();
  const email = String(b.email || "").trim().toLowerCase();
  const whatsapp = String(b.whatsapp || "").trim();
  const country = String(b.country || "").trim();
  const preferredLanguage = String(b.preferredLanguage || "en").trim();
  const enquiryType = String(b.enquiryType || "bespoke").trim();
  const productCategory = String(b.productCategory || "Abaya Couture").trim();
  const desiredDesign = String(b.desiredDesign || "").trim();
  const preferredColour = String(b.preferredColour || "").trim();
  const size = String(b.size || "").trim();
  const fabricPreference = String(b.fabricPreference || "").trim();
  const embellishmentPreference = String(b.embellishmentPreference || "").trim();
  const measurements = b.measurements && typeof b.measurements === "object" ? b.measurements : {};
  const inspirationImageUrl = sanitizeMediaUrl(b.inspirationImageUrl as string | undefined) || "";
  const instructions = String(b.instructions || "").trim();

  if (!customerName || !isValidEmail(email) || !whatsapp || !country) {
    res.status(400).json({ error: "Please complete your name, valid email, WhatsApp number, and country." });
    return;
  }

  const refCode = `BSQ-${crypto.randomInt(10000, 99999)}`;
  db.prepare(`
    INSERT INTO bespoke_enquiries (
      reference_code, enquiry_type, customer_name, email, whatsapp, country,
      preferred_language, product_category, desired_design, preferred_colour, size,
      fabric_preference, embellishment_preference, measurements_json, inspiration_image_url,
      instructions, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Received')
  `).run(
    refCode,
    enquiryType,
    customerName,
    email,
    whatsapp,
    country,
    preferredLanguage,
    productCategory,
    desiredDesign,
    preferredColour,
    size,
    fabricPreference,
    embellishmentPreference,
    JSON.stringify(measurements),
    inspirationImageUrl,
    instructions
  );

  // Link or create customer profile
  const existing = db.prepare("SELECT id FROM customers WHERE lower(email) = ?").get(email);
  if (!existing) {
    db.prepare("INSERT INTO customers (name, email, phone, whatsapp, country_code, preferred_language, is_prive) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .run(customerName, email, whatsapp, whatsapp, country.slice(0, 2).toUpperCase(), preferredLanguage, enquiryType === "prive_appointment" ? 1 : 0);
  }

  res.status(201).json({ referenceCode: refCode, status: "Received" });
});

app.post("/api/newsletter", (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const language = String(req.body?.language || "en").trim();
  const countryCode = String(req.body?.countryCode || "IN").trim();

  if (!isValidEmail(email)) {
    res.status(400).json({ error: "Please enter a valid email address." });
    return;
  }
  db.prepare("INSERT OR REPLACE INTO newsletter_subscribers (email, language, country_code, status) VALUES (?, ?, ?, 'subscribed')")
    .run(email, language, countryCode);
  res.status(201).json({ subscribed: true });
});

app.post("/api/reviews", (req, res) => {
  const clientName = String(req.body?.clientName || "").trim();
  const location = String(req.body?.location || "").trim();
  const abayaName = String(req.body?.abayaName || "").trim();
  const quote = String(req.body?.quote || "").trim();
  const verifiedOrderRef = String(req.body?.orderNumber || "").trim().toUpperCase();

  if (!clientName || !location || !quote || !verifiedOrderRef) {
    res.status(400).json({ error: "Name, city/country, order reference, and review text are required." });
    return;
  }
  const order = db.prepare("SELECT id FROM orders WHERE upper(order_number) = ?").get(verifiedOrderRef);
  if (!order) {
    res.status(400).json({ error: "Only verified client orders may submit a review." });
    return;
  }
  db.prepare("INSERT INTO verified_reviews (client_name, location, abaya_name, quote_i18n, verified_order_ref, published) VALUES (?, ?, ?, ?, ?, 0)")
    .run(clientName, location, abayaName || "Couture Abaya", JSON.stringify({ en: quote }), verifiedOrderRef);
  res.status(201).json({ submitted: true });
});

// ==========================================
// CUSTOMER ACCOUNT ROUTES
// ==========================================

app.post("/api/account/register", (req, res) => {
  const name = String(req.body?.name || "").trim();
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  const phone = String(req.body?.phone || "").trim();
  const countryCode = String(req.body?.countryCode || "IN").trim();

  if (!name || !isValidEmail(email) || password.length < 8) {
    res.status(400).json({ error: "Valid name, email, and password (minimum 8 characters) are required." });
    return;
  }

  const existing = db.prepare("SELECT id, password_hash FROM customers WHERE lower(email) = ?").get(email) as { id: number; password_hash: string | null } | undefined;
  const pwHash = hashPassword(password);
  let customerId: number;

  if (existing && existing.password_hash) {
    res.status(409).json({ error: "An account already exists for this email address." });
    return;
  } else if (existing) {
    db.prepare("UPDATE customers SET name = ?, phone = ?, whatsapp = ?, country_code = ?, password_hash = ? WHERE id = ?")
      .run(name, phone, phone, countryCode, pwHash, existing.id);
    customerId = existing.id;
  } else {
    const info = db.prepare("INSERT INTO customers (name, email, phone, whatsapp, country_code, password_hash) VALUES (?, ?, ?, ?, ?, ?)")
      .run(name, email, phone, phone, countryCode, pwHash);
    customerId = Number(info.lastInsertRowid);
  }

  const token = signToken({ id: customerId, email, name });
  res.status(201).json({ token, customer: { id: customerId, name, email, countryCode } });
});

app.post("/api/account/login", (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  const row = db.prepare("SELECT id, name, email, password_hash, country_code, is_prive FROM customers WHERE lower(email) = ?").get(email) as
    | { id: number; name: string; email: string; password_hash: string | null; country_code: string; is_prive: number }
    | undefined;

  if (!row || !row.password_hash || !verifyPassword(password, row.password_hash)) {
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }
  const token = signToken({ id: row.id, email: row.email, name: row.name });
  res.json({ token, customer: { id: row.id, name: row.name, email: row.email, countryCode: row.country_code, isPrive: Boolean(row.is_prive) } });
});

app.get("/api/account/me", requireCustomer, (req: express.Request & { customer?: CustomerPrincipal }, res) => {
  const c = req.customer!;
  const rawProfile = db.prepare("SELECT id, name, email, phone, whatsapp, country_code, preferred_language, addresses_json, preferences_json, is_prive, prive_tier, early_access_opt_in, created_at FROM customers WHERE id = ?").get(c.id) as Record<string, unknown> | undefined;
  const profile = rawProfile
    ? {
        ...rawProfile,
        isPrive: Boolean(rawProfile.is_prive),
        priveTier: String(rawProfile.prive_tier || "standard"),
        earlyAccessOptIn: Boolean(rawProfile.early_access_opt_in),
        preferences: parseJsonSafe(rawProfile.preferences_json as string, {}),
        addresses: parseJsonSafe(rawProfile.addresses_json as string, []),
      }
    : null;
  const orders = db
    .prepare("SELECT order_number, order_status, payment_status, display_currency_total, packaging_option, gift_card_code, tracking_number, carrier, shipping_method, items_json, created_at FROM orders WHERE lower(customer_email) = ? ORDER BY id DESC")
    .all(c.email.toLowerCase())
    .map((o) => {
      const r = o as Record<string, unknown>;
      return { ...r, items: parseJsonSafe(r.items_json as string, []) };
    });
  const enquiries = db
    .prepare("SELECT reference_code, enquiry_type, desired_design, preferred_colour, status, created_at FROM bespoke_enquiries WHERE lower(email) = ? ORDER BY id DESC")
    .all(c.email.toLowerCase());
  const wishlist = db
    .prepare("SELECT product_slug, selected_colour, created_at FROM wishlists WHERE customer_id = ? ORDER BY created_at DESC")
    .all(c.id)
    .map((w) => {
      const r = w as Record<string, unknown>;
      return {
        productSlug: String(r.product_slug),
        selectedColour: String(r.selected_colour || ""),
        createdAt: String(r.created_at),
      };
    });
  const rsvps = db
    .prepare("SELECT invitation_id, status, created_at FROM prive_rsvps WHERE lower(customer_email) = ?")
    .all(c.email.toLowerCase())
    .map((r) => {
      const row = r as Record<string, unknown>;
      return { invitationId: Number(row.invitation_id), status: String(row.status), createdAt: String(row.created_at) };
    });

  res.json({ profile, orders, enquiries, wishlist, rsvps });
});

app.put("/api/account/preferences", requireCustomer, (req: express.Request & { customer?: CustomerPrincipal }, res) => {
  const c = req.customer!;
  const body = (req.body || {}) as Record<string, unknown>;
  const prefs = {
    preferredLength: String(body.preferredLength || "").slice(0, 40),
    preferredSize: String(body.preferredSize || "").slice(0, 20),
    preferredColourFamily: String(body.preferredColourFamily || "").slice(0, 60),
    preferredFabric: String(body.preferredFabric || "").slice(0, 80),
    preferredCollection: ["abaya", "kaftan", "both"].includes(String(body.preferredCollection)) ? String(body.preferredCollection) : "both",
    stylingNotes: String(body.stylingNotes || "").slice(0, 400),
  };
  const earlyAccess = body.earlyAccessOptIn !== undefined ? (body.earlyAccessOptIn ? 1 : 0) : null;
  const prefLang = body.preferredLanguage ? String(body.preferredLanguage).slice(0, 8) : null;

  db.prepare(`
    UPDATE customers SET
      preferences_json = ?,
      early_access_opt_in = COALESCE(?, early_access_opt_in),
      preferred_language = COALESCE(?, preferred_language)
    WHERE id = ?
  `).run(JSON.stringify(prefs), earlyAccess, prefLang, c.id);

  res.json({ updated: true, preferences: prefs });
});

app.get("/api/account/wishlist", requireCustomer, (req: express.Request & { customer?: CustomerPrincipal }, res) => {
  const rows = db.prepare("SELECT product_slug, selected_colour, created_at FROM wishlists WHERE customer_id = ? ORDER BY created_at DESC").all(req.customer!.id);
  res.json(rows.map((r) => {
    const row = r as Record<string, unknown>;
    return { productSlug: String(row.product_slug), selectedColour: String(row.selected_colour || ""), createdAt: String(row.created_at) };
  }));
});

app.post("/api/account/wishlist", requireCustomer, (req: express.Request & { customer?: CustomerPrincipal }, res) => {
  const productSlug = String(req.body?.productSlug || "").trim();
  const selectedColour = String(req.body?.selectedColour || "").trim();
  const product = db.prepare("SELECT slug FROM products WHERE slug = ? AND published = 1").get(productSlug);
  if (!product) {
    res.status(404).json({ error: "Product not found." });
    return;
  }
  db.prepare("INSERT OR REPLACE INTO wishlists (customer_id, product_slug, selected_colour) VALUES (?, ?, ?)")
    .run(req.customer!.id, productSlug, selectedColour);
  res.status(201).json({ saved: true, productSlug });
});

app.delete("/api/account/wishlist/:slug", requireCustomer, (req: express.Request & { customer?: CustomerPrincipal }, res) => {
  db.prepare("DELETE FROM wishlists WHERE customer_id = ? AND product_slug = ?").run(req.customer!.id, String(req.params.slug));
  res.json({ removed: true });
});

// ==========================================
// MAISON PRIVÉ, GIFT CARDS, ANALYTICS, CONCIERGE & WHOLESALE B2B
// ==========================================

app.post("/api/prive/apply", (req, res) => {
  const b = (req.body || {}) as Record<string, unknown>;
  const name = String(b.name || "").trim();
  const email = String(b.email || "").trim().toLowerCase();
  const whatsapp = String(b.whatsapp || "").trim();
  const country = String(b.country || "IN").trim();
  const interest = String(b.interest || "Private Collection Preview & Styling").trim();
  const preferredSize = String(b.preferredSize || "").trim();
  const preferredLength = String(b.preferredLength || "").trim();
  const notes = String(b.notes || "").trim();

  if (!name || !isValidEmail(email) || !whatsapp) {
    res.status(400).json({ error: "Name, valid email address, and WhatsApp contact are required." });
    return;
  }

  const refCode = `PRV-${crypto.randomInt(10000, 99999)}`;
  db.prepare(`
    INSERT INTO bespoke_enquiries (
      reference_code, enquiry_type, customer_name, email, whatsapp, country,
      desired_design, size, instructions, status
    ) VALUES (?, 'prive_membership', ?, ?, ?, ?, ?, ?, ?, 'Received')
  `).run(refCode, name, email, whatsapp, country, interest, preferredSize || preferredLength, notes);

  const existing = db.prepare("SELECT id, prive_tier FROM customers WHERE lower(email) = ?").get(email) as
    | { id: number; prive_tier: string }
    | undefined;
  const prefsJson = JSON.stringify({
    ...(preferredSize ? { preferredSize } : {}),
    ...(preferredLength ? { preferredLength } : {}),
  });

  if (existing) {
    const nextTier = existing.prive_tier === "prive_approved" ? "prive_approved" : "prive_requested";
    db.prepare("UPDATE customers SET prive_tier = ?, early_access_opt_in = 1, whatsapp = COALESCE(NULLIF(?, ''), whatsapp) WHERE id = ?")
      .run(nextTier, whatsapp, existing.id);
  } else {
    db.prepare("INSERT INTO customers (name, email, phone, whatsapp, country_code, prive_tier, early_access_opt_in, preferences_json) VALUES (?, ?, ?, ?, ?, 'prive_requested', 1, ?)")
      .run(name, email, whatsapp, whatsapp, country.slice(0, 2).toUpperCase(), prefsJson);
  }

  res.status(201).json({
    referenceCode: refCode,
    priveTier: existing?.prive_tier === "prive_approved" ? "prive_approved" : "prive_requested",
  });
});

app.post("/api/prive/rsvp", (req, res) => {
  const invitationId = Number(req.body?.invitationId);
  const email = String(req.body?.email || "").trim().toLowerCase();
  const name = String(req.body?.name || "").trim();
  const whatsapp = String(req.body?.whatsapp || "").trim();
  const notes = String(req.body?.notes || "").trim();

  if (!invitationId || !isValidEmail(email) || !name) {
    res.status(400).json({ error: "Invitation selection, full name, and valid email are required." });
    return;
  }
  const inv = db.prepare("SELECT id, title FROM prive_invitations WHERE id = ? AND active = 1").get(invitationId) as
    | { id: number; title: string }
    | undefined;
  if (!inv) {
    res.status(404).json({ error: "Invitation is no longer active." });
    return;
  }
  db.prepare(`
    INSERT OR REPLACE INTO prive_rsvps (invitation_id, customer_email, customer_name, whatsapp, status, notes)
    VALUES (?, ?, ?, ?, 'Requested', ?)
  `).run(invitationId, email, name, whatsapp, notes);

  res.status(201).json({ registered: true, invitationTitle: inv.title });
});

app.post("/api/gift-cards/validate", (req, res) => {
  const code = String(req.body?.code || "").trim().toUpperCase();
  if (!code) {
    res.status(400).json({ error: "Enter a gift card code." });
    return;
  }
  const row = db.prepare("SELECT code, initial_amount_usd, balance_usd, currency_code, recipient_name, status FROM gift_cards WHERE upper(code) = ?").get(code) as
    | { code: string; initial_amount_usd: number; balance_usd: number; currency_code: string; recipient_name: string; status: string }
    | undefined;
  if (!row) {
    res.status(404).json({ error: "Gift card code not found." });
    return;
  }
  res.json({
    code: row.code,
    initialAmountUsd: Number(row.initial_amount_usd),
    balanceUsd: Number(row.balance_usd),
    currencyCode: row.currency_code,
    recipientName: row.recipient_name,
    status: row.status,
    usable: row.status === "active" && Number(row.balance_usd) > 0,
  });
});

app.post("/api/gift-cards/purchase", (req, res) => {
  const b = (req.body || {}) as Record<string, unknown>;
  const amountUsd = Number(b.amountUsd);
  const recipientName = String(b.recipientName || "").trim();
  const recipientEmail = String(b.recipientEmail || "").trim().toLowerCase();
  const purchaserName = String(b.purchaserName || "").trim();
  const purchaserEmail = String(b.purchaserEmail || "").trim().toLowerCase();
  const message = String(b.message || "").trim().slice(0, 400);
  const currencyCode = String(b.currencyCode || "USD").trim().toUpperCase();

  if (!Number.isFinite(amountUsd) || amountUsd < 50 || amountUsd > 5000) {
    res.status(400).json({ error: "Gift card value must be between $50 and $5,000 USD." });
    return;
  }
  if (!recipientName || !isValidEmail(recipientEmail) || !purchaserName || !isValidEmail(purchaserEmail)) {
    res.status(400).json({ error: "Complete purchaser and recipient names and valid emails." });
    return;
  }

  const code = `MSGC-${crypto.randomBytes(3).toString("hex").toUpperCase()}-${crypto.randomInt(100, 999)}`;
  const orderRef = `MS-GC-${crypto.randomInt(10000, 99999)}`;

  db.prepare(`
    INSERT INTO gift_cards (
      code, initial_amount_usd, balance_usd, currency_code,
      recipient_name, recipient_email, purchaser_name, purchaser_email,
      message, status, order_number
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_payment', ?)
  `).run(code, amountUsd, amountUsd, currencyCode, recipientName, recipientEmail, purchaserName, purchaserEmail, message, orderRef);

  db.prepare(`
    INSERT INTO bespoke_enquiries (
      reference_code, enquiry_type, customer_name, email, whatsapp, country,
      desired_design, instructions, status
    ) VALUES (?, 'gift_card_order', ?, ?, 'Pending', 'INTL', ?, ?, 'Received')
  `).run(orderRef, purchaserName, purchaserEmail, `Maison Gift Card $${amountUsd} USD for ${recipientName} (${code})`, message);

  res.status(201).json({
    code,
    orderReference: orderRef,
    amountUsd,
    status: "pending_payment",
    note: "Gift card request registered. Our concierge will send a payment link and activate your code upon settlement.",
  });
});

const ALLOWED_ANALYTICS_EVENTS = new Set([
  "page_view",
  "product_view",
  "collection_view",
  "wishlist_add",
  "wishlist_remove",
  "add_to_bag",
  "checkout_start",
  "order_complete",
  "whatsapp_click",
  "wholesale_lead",
]);

app.post("/api/analytics/event", (req, res) => {
  const b = (req.body || {}) as Record<string, unknown>;
  const eventType = String(b.eventType || "").trim();
  if (!ALLOWED_ANALYTICS_EVENTS.has(eventType)) {
    res.status(400).json({ error: "Unsupported analytics event type." });
    return;
  }
  const sessionId = String(b.sessionId || "").slice(0, 64);
  const productSlug = String(b.productSlug || "").slice(0, 120);
  const collectionSlug = String(b.collectionSlug || "").slice(0, 120);
  const countryCode = String(b.countryCode || "").slice(0, 8);
  const metaJson = JSON.stringify(b.meta && typeof b.meta === "object" ? b.meta : {}).slice(0, 600);

  db.prepare("INSERT INTO analytics_events (session_id, event_type, product_slug, collection_slug, country_code, meta_json) VALUES (?, ?, ?, ?, ?, ?)")
    .run(sessionId, eventType, productSlug, collectionSlug, countryCode, metaJson);
  res.status(201).json({ recorded: true });
});

app.post("/api/concierge/ask", (req, res) => {
  const query = String(req.body?.query || "").trim();
  const countryCode = String(req.body?.countryCode || "IN").trim().toUpperCase();
  if (!query || query.length < 2) {
    res.status(400).json({ error: "Please enter your styling or order question." });
    return;
  }

  const q = query.toLowerCase();
  const policies = getSetting<Record<string, { title: string; body: string }>>("policies", {});
  const contact = getSetting<Record<string, string>>("contact", {});
  const countryRow = db.prepare("SELECT * FROM countries WHERE code = ?").get(countryCode) as Record<string, unknown> | undefined;
  const products = db.prepare("SELECT * FROM products WHERE published = 1 ORDER BY sort_order ASC").all().map((r) => mapProductRow(r as Record<string, unknown>));

  const answerParts: string[] = [];
  let needsHumanEscalation = false;

  if (/ship|deliver|dispatch|transit|dhl|fedex|courier|customs|duty|tax|time/.test(q)) {
    if (countryRow) {
      answerParts.push(
        `For ${String(countryRow.name_en)}: ${String(countryRow.processing_days_note)}. ${String(countryRow.customs_note)}`
      );
    }
    if (policies.worldwide_shipping?.body) {
      answerParts.push(policies.worldwide_shipping.body);
    }
  }

  if (/size|length|height|fit|xs|xl|xxl|petite|tall|measure/.test(q)) {
    if (policies.size_guide?.body) {
      answerParts.push(policies.size_guide.body);
    }
  }

  if (/wash|care|clean|iron|steam|fabric|silk|nidha|pearl|crystal|bead/.test(q)) {
    if (policies.product_care?.body) {
      answerParts.push(policies.product_care.body);
    }
  }

  if (/return|exchange|refund/.test(q)) {
    if (policies.returns?.body) {
      answerParts.push(policies.returns.body);
    }
  }

  if (/wholesale|b2b|boutique|bulk|stockist|distributor|retailer/.test(q)) {
    answerParts.push("Our International Wholesale & Boutique Portal (/wholesale) accepts boutique, retailer, and distributor enquiries and provides approved partners access to digital line sheets and wholesale pricing.");
  }

  // Score published products cleanly from verified product database fields
  const tokens = q.split(/\s+/).filter((t) => t.length >= 3);
  const scored = products
    .map((p) => {
      const hay = `${p.name} ${p.collectionType} ${p.category} ${p.colour} ${p.fabric} ${p.embroideryDetails} ${p.beadingDetails} ${p.highlight} ${p.description}`.toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += 2;
      }
      if (/kaftan/.test(q) && p.collectionType === "kaftan") score += 4;
      if (/abaya/.test(q) && p.collectionType === "abaya") score += 3;
      if (/bridal|wedding|nikkah|white|ivory|alabaster/.test(q) && (String(p.category).includes("bridal") || /ivory|alabaster|pearl|white/i.test(p.colour))) score += 4;
      if (/crystal|swarovski|sparkl/.test(q) && (String(p.category).includes("crystal") || /crystal|swarovski/i.test(p.beadingDetails + p.name))) score += 4;
      if (/black|noir|obsidian|evening|gala/.test(q) && (/noir|black|obsidian|evening/i.test(p.colour + p.category + p.name))) score += 4;
      return { product: p, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((s) => s.product);

  if (scored.length > 0 && answerParts.length === 0) {
    answerParts.push(
      `Here are ${scored.length} verified ${scored[0].collectionType === "kaftan" ? "Kaftan & Couture" : "Maison Shamima"} pieces matching your criteria, showing exact current availability and lead times:`
    );
  }

  if (answerParts.length === 0 && scored.length === 0) {
    needsHumanEscalation = true;
    answerParts.push(
      "We only answer using verified atelier specifications, stock status, and house policies. Because this request requires custom sizing, unverified textile details, or bespoke styling judgement, you may escalate directly below to our senior concierge team or connect on WhatsApp."
    );
  }

  res.json({
    answer: answerParts.join("\n\n"),
    matchedProducts: scored.map((p) => ({
      slug: p.slug,
      refCode: p.refCode,
      collectionType: p.collectionType,
      name: p.name,
      priceUsd: p.priceUsd,
      colour: p.colour,
      availableColours: p.availableColours,
      availableSizes: p.availableSizes,
      stockStatus: p.stockStatus,
      productionLeadTime: p.productionLeadTime,
      image: p.images[0] || "",
    })),
    needsHumanEscalation,
    whatsappNumber: contact.whatsappNumber || "",
  });
});

app.post("/api/concierge/escalate", (req, res) => {
  const b = (req.body || {}) as Record<string, unknown>;
  const customerName = String(b.customerName || "").trim();
  const email = String(b.email || "").trim().toLowerCase();
  const whatsapp = String(b.whatsapp || "").trim();
  const country = String(b.country || "IN").trim();
  const question = String(b.question || "").trim();

  if (!customerName || !isValidEmail(email) || !whatsapp || !question) {
    res.status(400).json({ error: "Name, valid email, WhatsApp contact, and your question are required." });
    return;
  }

  const refCode = `CON-${crypto.randomInt(10000, 99999)}`;
  db.prepare(`
    INSERT INTO bespoke_enquiries (
      reference_code, enquiry_type, customer_name, email, whatsapp, country,
      desired_design, instructions, status
    ) VALUES (?, 'concierge_escalation', ?, ?, ?, ?, 'Personal Shopper Escalation', ?, 'Received')
  `).run(refCode, customerName, email, whatsapp, country, question);

  res.status(201).json({ referenceCode: refCode, status: "Received" });
});

app.post("/api/wholesale/enquire", (req, res) => {
  const b = (req.body || {}) as Record<string, unknown>;
  const companyName = String(b.companyName || "").trim();
  const contactName = String(b.contactName || "").trim();
  const email = String(b.email || "").trim().toLowerCase();
  const whatsapp = String(b.whatsapp || "").trim();
  const country = String(b.country || "").trim();
  const businessType = String(b.businessType || "Luxury Boutique").trim();
  const websiteOrIg = String(b.websiteOrIg || "").trim();
  const productInterests = Array.isArray(b.productInterests) ? b.productInterests.map((x) => String(x)) : [];
  const estimatedQty = String(b.estimatedQty || "").trim();
  const requestCatalogue = b.requestCatalogue !== false ? 1 : 0;
  const privateLabelInterest = Boolean(b.privateLabelInterest) ? 1 : 0;
  const notes = String(b.notes || "").trim();

  if (!companyName || !contactName || !isValidEmail(email) || !whatsapp || !country) {
    res.status(400).json({ error: "Company name, contact person, valid business email, WhatsApp, and country are required." });
    return;
  }

  const refCode = `WHL-${crypto.randomInt(10000, 99999)}`;
  db.prepare(`
    INSERT INTO wholesale_leads (
      reference_code, company_name, contact_name, email, whatsapp, country,
      business_type, website_or_ig, product_interests_json, estimated_qty,
      request_catalogue, private_label_interest, notes, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New')
  `).run(
    refCode,
    companyName,
    contactName,
    email,
    whatsapp,
    country,
    businessType,
    websiteOrIg,
    JSON.stringify(productInterests),
    estimatedQty,
    requestCatalogue,
    privateLabelInterest,
    notes
  );

  db.prepare("INSERT INTO analytics_events (event_type, country_code, meta_json) VALUES ('wholesale_lead', ?, ?)")
    .run(country.slice(0, 8), JSON.stringify({ companyName, refCode }));

  res.status(201).json({ referenceCode: refCode, status: "New" });
});

app.post("/api/wholesale/partner/login", (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  if (!isValidEmail(email) || !password) {
    res.status(400).json({ error: "Partner email and passcode are required." });
    return;
  }
  const lead = db.prepare("SELECT id, company_name, contact_name, email, status, partner_password_hash FROM wholesale_leads WHERE lower(email) = ? ORDER BY id DESC LIMIT 1").get(email) as
    | { id: number; company_name: string; contact_name: string; email: string; status: string; partner_password_hash: string | null }
    | undefined;

  if (!lead || lead.status !== "Approved Partner" || !lead.partner_password_hash || !verifyPassword(password, lead.partner_password_hash)) {
    res.status(401).json({ error: "Invalid credentials or account not yet approved for B2B Trade Portal." });
    return;
  }

  const token = signToken({
    leadId: lead.id,
    email: lead.email,
    companyName: lead.company_name,
    scope: "wholesale_partner",
  });
  res.json({
    token,
    partner: {
      id: lead.id,
      companyName: lead.company_name,
      contactName: lead.contact_name,
      email: lead.email,
    },
  });
});

app.get("/api/wholesale/catalog", requireWholesaleOrAdmin, (_req, res) => {
  const rows = db.prepare("SELECT * FROM products WHERE published = 1 ORDER BY collection_type ASC, sort_order ASC, id ASC").all();
  const products = rows.map((r) => {
    const row = r as Record<string, unknown>;
    const retailUsd = Number(row.price_usd);
    const wholesaleUsd =
      row.wholesale_price_usd !== null && row.wholesale_price_usd !== undefined
        ? Number(row.wholesale_price_usd)
        : Math.round(retailUsd * 0.55);
    return {
      id: Number(row.id),
      slug: String(row.slug),
      refCode: String(row.ref_code),
      collectionType: String(row.collection_type),
      category: String(row.category),
      name: String(row.name),
      colour: String(row.colour),
      fabric: String(row.fabric),
      embroideryDetails: String(row.embroidery_details),
      productionLeadTime: String(row.production_lead_time),
      availableColours: parseJsonSafe<string[]>(row.available_colours_json as string, []),
      availableSizes: parseJsonSafe<string[]>(row.available_sizes_json as string, []),
      images: parseJsonSafe<string[]>(row.images_json as string, []),
      retailReferenceUsd: retailUsd,
      wholesalePriceUsd: wholesaleUsd,
      moqNote: row.collection_type === "kaftan" ? "Min. 4 pcs assorted sizes per style" : "Min. 5 pcs assorted sizes per style",
    };
  });
  res.json({ products });
});

// ==========================================
// ADMIN AUTH & DASHBOARD ROUTES
// ==========================================

app.get("/api/admin/auth/status", (_req, res) => {
  const { hasEnvPassword, hasClaimedPassword } = isAdminConfigured();
  res.json({ configured: hasEnvPassword || hasClaimedPassword, hasEnvPassword, hasClaimedPassword });
});

app.post("/api/admin/auth/setup", (req, res) => {
  const { hasEnvPassword, hasClaimedPassword } = isAdminConfigured();
  if (hasEnvPassword || hasClaimedPassword) {
    res.status(403).json({ error: "Administrator access is already configured." });
    return;
  }
  const email = String(req.body?.email || "concierge@maisonshamima.com").trim().toLowerCase();
  const password = String(req.body?.password || "");
  if (!isValidEmail(email) || password.length < 10) {
    res.status(400).json({ error: "Provide a valid admin email and password of at least 10 characters." });
    return;
  }
  const hash = hashPassword(password);
  db.prepare("INSERT INTO admin_credentials (id, email, role, password_hash) VALUES (1, ?, 'super_admin', ?)").run(email, hash);
  logAudit(email, "super_admin", "ADMIN_INITIAL_SETUP", "admin_credentials", "1", "Primary super_admin account claimed.");
  const token = signToken({ email, role: "super_admin" });
  res.status(201).json({ token, admin: { email, role: "super_admin" } });
});

app.post("/api/admin/auth/login", (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  const principal = authenticateAdminPassword(email, password);
  if (!principal) {
    res.status(401).json({ error: "Invalid administrator credentials." });
    return;
  }
  logAudit(principal.email, principal.role, "ADMIN_LOGIN", "session", "", "Authenticated session issued.");
  const token = signToken({ email: principal.email, role: principal.role });
  res.json({ token, admin: { email: principal.email, role: principal.role } });
});

app.get("/api/admin/overview", requireAdmin(), (_req, res) => {
  const orders = db.prepare("SELECT * FROM orders ORDER BY id DESC").all() as Array<Record<string, unknown>>;
  const enquiries = db.prepare("SELECT * FROM bespoke_enquiries ORDER BY id DESC").all() as Array<Record<string, unknown>>;
  const customers = db.prepare("SELECT id, email, prive_tier, is_prive FROM customers").all() as Array<Record<string, unknown>>;
  const allProducts = db.prepare("SELECT slug, ref_code, name, collection_type, category, price_usd, cost_usd, wholesale_price_usd, published FROM products").all() as Array<Record<string, unknown>>;
  const subscribersCount = (db.prepare("SELECT COUNT(*) as c FROM newsletter_subscribers WHERE status = 'subscribed'").get() as { c: number }).c;
  const wholesaleLeadsCount = (db.prepare("SELECT COUNT(*) as c FROM wholesale_leads").get() as { c: number }).c;
  const giftCardsCount = (db.prepare("SELECT COUNT(*) as c FROM gift_cards WHERE status = 'active'").get() as { c: number }).c;
  const campaigns = db.prepare("SELECT slug, title, product_slugs_json FROM collection_campaigns WHERE published = 1").all() as Array<Record<string, unknown>>;

  let totalRevenueUsd = 0;
  let pendingOrders = 0;
  let completedOrders = 0;
  const countrySales: Record<string, { orders: number; revenueUsd: number }> = {};
  const currencyBreakdown: Record<string, { orders: number; revenueUsd: number }> = {};
  const productPerf: Record<string, { name: string; units: number; revenueUsd: number }> = {};
  const monthlySales: Record<string, { orders: number; revenueUsd: number }> = {};
  const orderCountByEmail: Record<string, number> = {};

  for (const o of orders) {
    const status = String(o.order_status);
    const total = Number(o.total_usd || 0);
    const custEmail = String(o.customer_email || "").toLowerCase();
    if (custEmail) orderCountByEmail[custEmail] = (orderCountByEmail[custEmail] || 0) + 1;

    if (status !== "Cancelled") totalRevenueUsd += total;
    if (["Order Received", "Payment Pending", "Payment Confirmed", "In Production", "Quality Check", "Ready to Ship", "Shipped"].includes(status)) {
      pendingOrders++;
    }
    if (status === "Delivered") completedOrders++;

    const cc = String(o.country_code || "IN");
    countrySales[cc] = countrySales[cc] || { orders: 0, revenueUsd: 0 };
    countrySales[cc].orders++;
    countrySales[cc].revenueUsd += total;

    const cur = String(o.currency_code || "USD");
    currencyBreakdown[cur] = currencyBreakdown[cur] || { orders: 0, revenueUsd: 0 };
    currencyBreakdown[cur].orders++;
    currencyBreakdown[cur].revenueUsd += total;

    const month = String(o.created_at || "").slice(0, 7) || "2026-12";
    monthlySales[month] = monthlySales[month] || { orders: 0, revenueUsd: 0 };
    monthlySales[month].orders++;
    monthlySales[month].revenueUsd += total;

    const items = parseJsonSafe<Array<{ slug: string; name: string; quantity: number; unitPriceUsd: number }>>(o.items_json as string, []);
    for (const item of items) {
      productPerf[item.slug] = productPerf[item.slug] || { name: item.name, units: 0, revenueUsd: 0 };
      productPerf[item.slug].units += item.quantity;
      productPerf[item.slug].revenueUsd += item.quantity * item.unitPriceUsd;
    }
  }

  const enquiryStats: Record<string, number> = {};
  for (const e of enquiries) {
    const st = String(e.status || "Received");
    enquiryStats[st] = (enquiryStats[st] || 0) + 1;
  }

  // Real behavioral analytics directly from analytics_events + wishlists
  const eventCountsRows = db.prepare("SELECT event_type, COUNT(*) as c FROM analytics_events GROUP BY event_type").all() as Array<{ event_type: string; c: number }>;
  const eventCounts: Record<string, number> = {};
  for (const r of eventCountsRows) eventCounts[r.event_type] = Number(r.c);

  const uniqueSessions = (db.prepare("SELECT COUNT(DISTINCT NULLIF(session_id, '')) as c FROM analytics_events").get() as { c: number }).c;
  const pageViewsCount = eventCounts.page_view || 0;
  const productViewsCount = eventCounts.product_view || 0;
  const addToBagCount = eventCounts.add_to_bag || 0;
  const checkoutStartCount = eventCounts.checkout_start || 0;
  const whatsappClicksCount = eventCounts.whatsapp_click || 0;

  const topViewedProducts = db
    .prepare(`
      SELECT ae.product_slug as slug, COALESCE(p.name, ae.product_slug) as name, COUNT(*) as views
      FROM analytics_events ae
      LEFT JOIN products p ON p.slug = ae.product_slug
      WHERE ae.event_type = 'product_view' AND ae.product_slug != ''
      GROUP BY ae.product_slug
      ORDER BY views DESC LIMIT 10
    `)
    .all() as Array<{ slug: string; name: string; views: number }>;

  const wishlistTotalSaved = (db.prepare("SELECT COUNT(*) as c FROM wishlists").get() as { c: number }).c;
  const wishlistTopProducts = db
    .prepare(`
      SELECT w.product_slug as slug, COALESCE(p.name, w.product_slug) as name, COUNT(*) as saves
      FROM wishlists w
      LEFT JOIN products p ON p.slug = w.product_slug
      GROUP BY w.product_slug
      ORDER BY saves DESC LIMIT 8
    `)
    .all() as Array<{ slug: string; name: string; saves: number }>;

  const collectionViewsRows = db
    .prepare("SELECT collection_slug as slug, COUNT(*) as views FROM analytics_events WHERE event_type = 'collection_view' AND collection_slug != '' GROUP BY collection_slug ORDER BY views DESC")
    .all() as Array<{ slug: string; views: number }>;
  const campViewMap: Record<string, number> = {};
  for (const cv of collectionViewsRows) campViewMap[cv.slug] = Number(cv.views);

  const collectionPerformance = campaigns.map((c) => {
    const slugs = parseJsonSafe<string[]>(c.product_slugs_json as string, []);
    let ordersUnits = 0;
    let revenueUsd = 0;
    for (const s of slugs) {
      if (productPerf[s]) {
        ordersUnits += productPerf[s].units;
        revenueUsd += productPerf[s].revenueUsd;
      }
    }
    return {
      slug: String(c.slug),
      title: String(c.title),
      skuCount: slugs.length,
      views: campViewMap[String(c.slug)] || 0,
      unitsSold: ordersUnits,
      revenueUsd: Math.round(revenueUsd * 100) / 100,
    };
  });

  const uniqueOrderingEmails = Object.keys(orderCountByEmail).length;
  const returningCustomersCount = Object.values(orderCountByEmail).filter((cnt) => cnt > 1).length;
  const returningCustomerRatePct = uniqueOrderingEmails > 0 ? Math.round((returningCustomersCount / uniqueOrderingEmails) * 1000) / 10 : 0;

  const addToBagRatePct = productViewsCount > 0 ? Math.round((addToBagCount / productViewsCount) * 1000) / 10 : 0;
  const checkoutCompletionRatePct = checkoutStartCount > 0 ? Math.round((orders.length / checkoutStartCount) * 1000) / 10 : 0;
  const salesConversionRatePct = uniqueSessions > 0 ? Math.round((orders.length / uniqueSessions) * 1000) / 10 : 0;

  // Product Profitability Matrix from actual published SKUs with cost configured
  const publishedSkus = allProducts.filter((p) => Boolean(p.published));
  const skusWithCost = publishedSkus.filter((p) => p.cost_usd !== null && Number(p.cost_usd) > 0);
  const avgRetailMarginPct = skusWithCost.length
    ? Math.round(
        (skusWithCost.reduce((sum, p) => {
          const r = Number(p.price_usd);
          const c = Number(p.cost_usd);
          return sum + (r > 0 ? ((r - c) / r) * 100 : 0);
        }, 0) / skusWithCost.length) * 10
      ) / 10
    : null;

  const profitabilityRows = publishedSkus.slice(0, 40).map((p) => {
    const retailUsd = Number(p.price_usd);
    const costUsd = p.cost_usd !== null && p.cost_usd !== undefined ? Number(p.cost_usd) : null;
    const wholesaleUsd = p.wholesale_price_usd !== null && p.wholesale_price_usd !== undefined ? Number(p.wholesale_price_usd) : null;
    const retailMarginPct = costUsd !== null && retailUsd > 0 ? Math.round(((retailUsd - costUsd) / retailUsd) * 1000) / 10 : null;
    const wholesaleMarginPct = costUsd !== null && wholesaleUsd && wholesaleUsd > 0 ? Math.round(((wholesaleUsd - costUsd) / wholesaleUsd) * 1000) / 10 : null;
    return {
      slug: String(p.slug),
      refCode: String(p.ref_code),
      name: String(p.name),
      collectionType: String(p.collection_type),
      retailUsd,
      wholesaleUsd,
      costUsd,
      retailMarginPct,
      wholesaleMarginPct,
    };
  });

  // Data-driven actionable recommendations derived STRICTLY from real observed SQLite data
  const recommendations: Array<{ area: string; observation: string; action: string }> = [];
  const skusMissingCost = publishedSkus.length - skusWithCost.length;
  if (skusMissingCost > 0) {
    recommendations.push({
      area: "Margin Governance",
      observation: `${skusMissingCost} of ${publishedSkus.length} published pieces do not yet have atelier unit cost entered.`,
      action: "Enter verified unit production costs in Abaya/Kaftan editors to compute real gross margin across the entire catalog.",
    });
  }
  const escalatedCount = enquiries.filter((e) => e.enquiry_type === "concierge_escalation" && e.status === "Received").length;
  if (escalatedCount > 0) {
    recommendations.push({
      area: "Personal Shopping Desk",
      observation: `${escalatedCount} personal shopping question(s) are waiting for a concierge response.`,
      action: "Review escalated tickets in Enquiries and reply via WhatsApp or email to convert styling intent.",
    });
  }
  const pendingWholesale = (db.prepare("SELECT COUNT(*) as c FROM wholesale_leads WHERE status = 'New'").get() as { c: number }).c;
  if (pendingWholesale > 0) {
    recommendations.push({
      area: "Wholesale B2B Pipeline",
      observation: `${pendingWholesale} new boutique or distributor enquiry is awaiting B2B review.`,
      action: "Open the Wholesale B2B tab to qualify partners and issue trade portal credentials.",
    });
  }
  const priveRequests = customers.filter((c) => c.prive_tier === "prive_requested").length;
  if (priveRequests > 0) {
    recommendations.push({
      area: "Maison Privé Clients",
      observation: `${priveRequests} client registration(s) requested Maison Privé elevation.`,
      action: "Inspect client profiles under Customers & Privé to approve private salon access.",
    });
  }
  if (recommendations.length === 0) {
    recommendations.push({
      area: "Live Funnel Monitoring",
      observation: `${uniqueSessions} tracked browsing session(s), ${productViewsCount} product view(s), and ${orders.length} registered order(s) recorded.`,
      action: "Continue monitoring collection views and WhatsApp concierge touches as customer traffic accumulates.",
    });
  }

  const auditLogs = db.prepare("SELECT * FROM audit_logs ORDER BY id DESC LIMIT 40").all();

  res.json({
    metrics: {
      totalOrders: orders.length,
      totalRevenueUsd: Math.round(totalRevenueUsd * 100) / 100,
      averageOrderValueUsd: orders.length ? Math.round((totalRevenueUsd / orders.length) * 100) / 100 : 0,
      pendingOrders,
      completedOrders,
      customerCount: customers.length,
      productsCount: allProducts.length,
      publishedProductsCount: publishedSkus.length,
      subscribersCount,
      enquiriesCount: enquiries.length,
      wholesaleLeadsCount,
      activeGiftCardsCount: giftCardsCount,
      uniqueSessions,
      pageViewsCount,
      productViewsCount,
      addToBagCount,
      addToBagRatePct,
      checkoutStartCount,
      checkoutCompletionRatePct,
      salesConversionRatePct,
      wishlistTotalSaved,
      wishlistAddEvents: eventCounts.wishlist_add || 0,
      whatsappClicksCount,
      returningCustomersCount,
      returningCustomerRatePct,
      avgRetailMarginPct,
    },
    countrySales,
    currencyBreakdown,
    monthlySales,
    bestSellingAbayas: Object.entries(productPerf)
      .map(([slug, data]) => ({ slug, ...data }))
      .sort((a, b) => b.units - a.units)
      .slice(0, 10),
    topViewedProducts,
    wishlistTopProducts,
    collectionPerformance,
    profitabilityRows,
    recommendations,
    enquiryStats,
    auditLogs,
  });
});

app.post("/api/admin/upload", requireAdmin(["super_admin", "atelier_manager"]), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const { filename, dataUrl } = req.body as { filename?: string; dataUrl?: string };
  if (!filename || !dataUrl || typeof dataUrl !== "string") {
    res.status(400).json({ error: "File name and base64 data payload are required." });
    return;
  }
  const match = /^data:(image\/(?:jpeg|png|webp)|video\/(?:mp4|webm));base64,(.+)$/.exec(dataUrl);
  if (!match) {
    res.status(400).json({ error: "Only JPG, PNG, WEBP images and MP4/WEBM videos are supported." });
    return;
  }
  const ext = match[1].split("/")[1].replace("jpeg", "jpg");
  const safeBase = path.basename(filename).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 48);
  const outName = `${safeBase}-${Date.now()}.${ext}`;
  const resolved = path.resolve(UPLOAD_DIR, outName);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) {
    res.status(400).json({ error: "Invalid upload path." });
    return;
  }
  fs.writeFileSync(resolved, Buffer.from(match[2], "base64"));
  logAudit(req.admin!.email, req.admin!.role, "UPLOAD_MEDIA", "media", outName, `Uploaded ${match[1]}`);
  res.status(201).json({ url: `/uploads/${outName}` });
});

app.get("/api/admin/products", requireAdmin(), (_req, res) => {
  const rows = db.prepare("SELECT * FROM products ORDER BY published ASC, sort_order ASC, id ASC").all();
  res.json(rows.map((r) => mapProductRow(r as Record<string, unknown>, true)));
});

const ABAYA_CATEGORIES = new Set(["handbeaded", "crystal-lace", "collar-coat", "bridal", "contemporary-luxury-abayas"]);
const KAFTAN_CATEGORIES = new Set([
  "hand-beaded-kaftans",
  "crystal-embellished-kaftans",
  "luxury-evening-kaftans",
  "bridal-kaftans",
  "minimalist-kaftans",
]);

app.post("/api/admin/products", requireAdmin(["super_admin", "atelier_manager"]), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const p = req.body as Record<string, unknown>;
  const name = String(p.name || "").trim();
  const slug = String(p.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")).trim();
  const collectionType = p.collectionType === "kaftan" ? "kaftan" : "abaya";
  const refPrefix = collectionType === "kaftan" ? "MS-KFT" : "MS";
  const refCode = String(p.refCode || `${refPrefix}-${crypto.randomInt(1000, 9999)}`).trim();
  const category = String(p.category || (collectionType === "kaftan" ? "hand-beaded-kaftans" : "handbeaded"));
  const validCat = collectionType === "kaftan" ? KAFTAN_CATEGORIES.has(category) : ABAYA_CATEGORIES.has(category);
  const priceUsd = Number(p.priceUsd);

  if (!name || !slug || !validCat || !Number.isFinite(priceUsd) || priceUsd <= 0) {
    res.status(400).json({ error: "Valid name, collection category, and positive USD price are required." });
    return;
  }

  const images = (Array.isArray(p.images) ? p.images : []).map((u) => sanitizeMediaUrl(String(u))).filter(Boolean) as string[];
  const info = db.prepare(`
    INSERT INTO products (
      slug, ref_code, collection_type, name, name_i18n, price_usd, cost_usd, suggested_retail_usd, suggested_wholesale_usd, wholesale_price_usd, pricing_approved,
      description, description_i18n, colour, highlight, fabric, embroidery_details, beading_details, care_instructions,
      details_json, category, factual_badge, is_new_arrival, source_image, images_json, angle_labels_json, image_alts_json,
      video_url, video_poster, stock_status, stock_quantity, is_made_to_order, production_lead_time,
      weight_kg, available_colours_json, unavailable_colours_json, colour_images_json, available_sizes_json, unavailable_sizes_json,
      seo_title, seo_description, review_flags_json, published, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    slug,
    refCode,
    collectionType,
    name,
    JSON.stringify(p.nameI18n || { en: name }),
    priceUsd,
    p.costUsd !== undefined && p.costUsd !== null ? Number(p.costUsd) : null,
    p.suggestedRetailUsd !== undefined && p.suggestedRetailUsd !== null ? Number(p.suggestedRetailUsd) : priceUsd,
    p.suggestedWholesaleUsd !== undefined && p.suggestedWholesaleUsd !== null ? Number(p.suggestedWholesaleUsd) : Math.round(priceUsd * 0.5),
    p.wholesalePriceUsd !== undefined && p.wholesalePriceUsd !== null ? Number(p.wholesalePriceUsd) : Math.round(priceUsd * 0.5),
    p.pricingApproved ? 1 : 0,
    String(p.description || ""),
    JSON.stringify(p.descriptionI18n || { en: String(p.description || "") }),
    String(p.colour || "Noir"),
    String(p.highlight || ""),
    String(p.fabric || "Pending Admin Verification"),
    String(p.embroideryDetails || ""),
    String(p.beadingDetails || ""),
    String(p.careInstructions || "Specialist luxury dry clean only."),
    JSON.stringify(Array.isArray(p.details) ? p.details : []),
    category,
    p.factualBadge ? String(p.factualBadge) : null,
    p.isNewArrival ? 1 : 0,
    p.sourceImage ? sanitizeMediaUrl(String(p.sourceImage)) : images[0] || null,
    JSON.stringify(images),
    JSON.stringify(Array.isArray(p.angleLabels) ? p.angleLabels : []),
    JSON.stringify(Array.isArray(p.imageAlts) ? p.imageAlts : []),
    sanitizeMediaUrl(p.videoUrl as string),
    sanitizeMediaUrl(p.videoPoster as string),
    String(p.stockStatus || "made_to_order"),
    Number(p.stockQuantity || 0),
    p.isMadeToOrder !== false ? 1 : 0,
    String(p.productionLeadTime || "Pending Admin Verification"),
    Number(p.weightKg || 1.2),
    JSON.stringify(Array.isArray(p.availableColours) ? p.availableColours : ["Noir"]),
    JSON.stringify(Array.isArray(p.unavailableColours) ? p.unavailableColours : []),
    JSON.stringify(p.colourImages && typeof p.colourImages === "object" ? p.colourImages : {}),
    JSON.stringify(Array.isArray(p.availableSizes) ? p.availableSizes : ["XS", "S", "M", "L", "XL", "XXL"]),
    JSON.stringify(Array.isArray(p.unavailableSizes) ? p.unavailableSizes : []),
    String(p.seoTitle || `${name} | MAISON SHAMIMA`),
    String(p.seoDescription || String(p.description || "").slice(0, 158)),
    JSON.stringify(p.reviewFlags || {}),
    p.published === true ? 1 : 0,
    Number(p.sortOrder || (collectionType === "kaftan" ? 250 : 99))
  );
  logAudit(req.admin!.email, req.admin!.role, "CREATE_PRODUCT", "product", String(info.lastInsertRowid), `${collectionType}: ${name}`);
  res.status(201).json({ id: info.lastInsertRowid, slug });
});

app.put("/api/admin/products/:id", requireAdmin(["super_admin", "atelier_manager"]), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const id = Number(req.params.id);
  const p = req.body as Record<string, unknown>;
  const existing = db.prepare("SELECT * FROM products WHERE id = ?").get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: "Product not found." });
    return;
  }
  const images = Array.isArray(p.images) ? (p.images.map((u) => sanitizeMediaUrl(String(u))).filter(Boolean) as string[]) : parseJsonSafe(existing.images_json as string, []);
  const nextCollectionType = p.collectionType ? (p.collectionType === "kaftan" ? "kaftan" : "abaya") : ((existing.collection_type as string) === "kaftan" ? "kaftan" : "abaya");
  const nextCategory = String(p.category ?? existing.category);
  const validCat = nextCollectionType === "kaftan" ? KAFTAN_CATEGORIES.has(nextCategory) : ABAYA_CATEGORIES.has(nextCategory);
  if (!validCat) {
    res.status(400).json({ error: `Category '${nextCategory}' does not belong to the ${nextCollectionType} collection.` });
    return;
  }

  db.prepare(`
    UPDATE products SET
      collection_type = ?, name = ?, name_i18n = ?, price_usd = ?, cost_usd = ?, suggested_retail_usd = ?, suggested_wholesale_usd = ?, wholesale_price_usd = ?, pricing_approved = ?,
      description = ?, description_i18n = ?,
      colour = ?, highlight = ?, fabric = ?, embroidery_details = ?, beading_details = ?,
      care_instructions = ?, details_json = ?, category = ?, factual_badge = ?,
      is_new_arrival = ?, source_image = ?, images_json = ?, angle_labels_json = ?, image_alts_json = ?,
      video_url = ?, video_poster = ?,
      stock_status = ?, stock_quantity = ?, is_made_to_order = ?, production_lead_time = ?,
      weight_kg = ?, available_colours_json = ?, unavailable_colours_json = ?, colour_images_json = ?,
      available_sizes_json = ?, unavailable_sizes_json = ?,
      seo_title = ?, seo_description = ?, review_flags_json = ?, published = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    nextCollectionType,
    String(p.name ?? existing.name),
    JSON.stringify(p.nameI18n ?? parseJsonSafe(existing.name_i18n as string, {})),
    Number(p.priceUsd ?? existing.price_usd),
    p.costUsd !== undefined ? (p.costUsd === null ? null : Number(p.costUsd)) : (existing.cost_usd !== null ? Number(existing.cost_usd) : null),
    p.suggestedRetailUsd !== undefined ? (p.suggestedRetailUsd === null ? null : Number(p.suggestedRetailUsd)) : (existing.suggested_retail_usd !== null ? Number(existing.suggested_retail_usd) : null),
    p.suggestedWholesaleUsd !== undefined ? (p.suggestedWholesaleUsd === null ? null : Number(p.suggestedWholesaleUsd)) : (existing.suggested_wholesale_usd !== null ? Number(existing.suggested_wholesale_usd) : null),
    p.wholesalePriceUsd !== undefined ? (p.wholesalePriceUsd === null ? null : Number(p.wholesalePriceUsd)) : (existing.wholesale_price_usd !== null ? Number(existing.wholesale_price_usd) : null),
    p.pricingApproved !== undefined ? (p.pricingApproved ? 1 : 0) : Number(existing.pricing_approved || 0),
    String(p.description ?? existing.description),
    JSON.stringify(p.descriptionI18n ?? parseJsonSafe(existing.description_i18n as string, {})),
    String(p.colour ?? existing.colour),
    String(p.highlight ?? existing.highlight),
    String(p.fabric ?? existing.fabric),
    String(p.embroideryDetails ?? existing.embroidery_details),
    String(p.beadingDetails ?? existing.beading_details),
    String(p.careInstructions ?? existing.care_instructions),
    JSON.stringify(p.details ?? parseJsonSafe(existing.details_json as string, [])),
    String(p.category ?? existing.category),
    p.factualBadge !== undefined ? (p.factualBadge ? String(p.factualBadge) : null) : ((existing.factual_badge as string | null) ?? null),
    p.isNewArrival !== undefined ? (p.isNewArrival ? 1 : 0) : Number(existing.is_new_arrival || 0),
    p.sourceImage !== undefined ? sanitizeMediaUrl(p.sourceImage as string) : ((existing.source_image as string | null) ?? null),
    JSON.stringify(images),
    JSON.stringify(p.angleLabels ?? parseJsonSafe(existing.angle_labels_json as string, [])),
    JSON.stringify(p.imageAlts ?? parseJsonSafe(existing.image_alts_json as string, [])),
    p.videoUrl !== undefined ? sanitizeMediaUrl(p.videoUrl as string) : ((existing.video_url as string | null) ?? null),
    p.videoPoster !== undefined ? sanitizeMediaUrl(p.videoPoster as string) : ((existing.video_poster as string | null) ?? null),
    String(p.stockStatus ?? existing.stock_status),
    Number(p.stockQuantity ?? existing.stock_quantity),
    p.isMadeToOrder !== undefined ? (p.isMadeToOrder ? 1 : 0) : Number(existing.is_made_to_order ?? 1),
    String(p.productionLeadTime ?? existing.production_lead_time),
    Number(p.weightKg ?? existing.weight_kg),
    JSON.stringify(p.availableColours ?? parseJsonSafe(existing.available_colours_json as string, [])),
    JSON.stringify(p.unavailableColours ?? parseJsonSafe(existing.unavailable_colours_json as string, [])),
    JSON.stringify(p.colourImages ?? parseJsonSafe(existing.colour_images_json as string, {})),
    JSON.stringify(p.availableSizes ?? parseJsonSafe(existing.available_sizes_json as string, [])),
    JSON.stringify(p.unavailableSizes ?? parseJsonSafe(existing.unavailable_sizes_json as string, [])),
    String(p.seoTitle ?? existing.seo_title),
    String(p.seoDescription ?? existing.seo_description),
    JSON.stringify(p.reviewFlags ?? parseJsonSafe(existing.review_flags_json as string, {})),
    p.published !== undefined ? (p.published ? 1 : 0) : Number(existing.published ?? 1),
    id
  );

  logAudit(req.admin!.email, req.admin!.role, "UPDATE_PRODUCT", "product", String(id), String(p.name ?? existing.name));
  res.json({ updated: true });
});

app.post("/api/admin/products/:id/audit-copy", requireAdmin(["super_admin", "atelier_manager"]), async (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare("SELECT * FROM products WHERE id = ?").get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: "Product not found." });
    return;
  }
  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({ error: "GEMINI_API_KEY is not configured in the server environment." });
    return;
  }

  const images = parseJsonSafe<string[]>(existing.images_json as string, []);
  const refUrl = String(existing.source_image || images[0] || "");
  const fileData = resolveLocalImageFile(refUrl);
  if (!fileData) {
    res.status(400).json({ error: "Reference product image not found on server for inspection." });
    return;
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: {
        parts: [
          {
            inlineData: {
              data: fileData.buffer.toString("base64"),
              mimeType: fileData.mimeType,
            },
          },
          {
            text:
              "You are the Creative Director and Couture Merchandiser for MAISON SHAMIMA (THE ART OF MODEST COUTURE.). Inspect ONLY what is visually present in this garment photograph. Never invent textile percentages, stock quantities, production times, or certifications; explicitly write 'Pending Admin Verification' for unknown specs. Produce refined quiet-luxury English copy, accurate colour identification, SEO title (under 62 chars), SEO meta description (under 155 chars), suggested retail USD and wholesale USD draft recommendations based on craftsmanship complexity.",
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            primaryColour: { type: Type.STRING },
            highlight: { type: Type.STRING },
            embroideryDetails: { type: Type.STRING },
            beadingDetails: { type: Type.STRING },
            visualFabricNote: { type: Type.STRING },
            seoTitle: { type: Type.STRING },
            seoDescription: { type: Type.STRING },
            suggestedRetailUsd: { type: Type.NUMBER },
            suggestedWholesaleUsd: { type: Type.NUMBER },
          },
          required: ["title", "description", "primaryColour", "highlight", "embroideryDetails", "seoTitle", "seoDescription", "suggestedRetailUsd", "suggestedWholesaleUsd"],
        },
      },
    });
    const parsed = JSON.parse(response.text || "{}");
    logAudit(req.admin!.email, req.admin!.role, "AI_AUDIT_PRODUCT", "product", String(id), String(parsed.title || ""));
    res.json({ audit: parsed });
  } catch (err) {
    res.status(502).json({ error: (err as Error).message || "Atelier merchandising inspection failed." });
  }
});

app.delete("/api/admin/products/:id", requireAdmin(["super_admin"]), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const id = Number(req.params.id);
  db.prepare("DELETE FROM products WHERE id = ?").run(id);
  logAudit(req.admin!.email, req.admin!.role, "DELETE_PRODUCT", "product", String(id));
  res.json({ deleted: true });
});

app.get("/api/admin/orders", requireAdmin(), (_req, res) => {
  const rows = db.prepare("SELECT * FROM orders ORDER BY id DESC").all().map((r) => {
    const row = r as Record<string, unknown>;
    return {
      ...row,
      items: parseJsonSafe(row.items_json as string, []),
      history: parseJsonSafe(row.history_json as string, []),
    };
  });
  res.json(rows);
});

app.patch("/api/admin/orders/:id", requireAdmin(), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const id = Number(req.params.id);
  const b = req.body as Record<string, unknown>;
  const existing = db.prepare("SELECT * FROM orders WHERE id = ?").get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: "Order not found." });
    return;
  }

  const nextStatus = b.orderStatus ? String(b.orderStatus) : String(existing.order_status);
  if (!ALLOWED_ORDER_STATUSES.has(nextStatus)) {
    res.status(400).json({ error: "Invalid order status value." });
    return;
  }

  const history = parseJsonSafe<Array<{ timestamp: string; status: string; note: string }>>(existing.history_json as string, []);
  if (b.orderStatus || b.historyNote) {
    history.push({
      timestamp: new Date().toISOString(),
      status: nextStatus,
      note: String(b.historyNote || `Status updated by ${req.admin!.email}`),
    });
  }

  db.prepare(`
    UPDATE orders SET
      order_status = ?, payment_status = ?, production_status = ?, quality_check_status = ?,
      tracking_number = ?, carrier = ?, history_json = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    nextStatus,
    String(b.paymentStatus ?? existing.payment_status),
    String(b.productionStatus ?? existing.production_status),
    String(b.qualityCheckStatus ?? existing.quality_check_status),
    String(b.trackingNumber ?? existing.tracking_number),
    String(b.carrier ?? existing.carrier),
    JSON.stringify(history),
    id
  );

  logAudit(req.admin!.email, req.admin!.role, "UPDATE_ORDER", "order", String(existing.order_number), `${nextStatus}`);
  res.json({ updated: true });
});

app.get("/api/admin/customers", requireAdmin(), (_req, res) => {
  const customers = db.prepare("SELECT id, name, email, phone, whatsapp, country_code, preferred_language, addresses_json, preferences_json, notes, is_prive, prive_tier, early_access_opt_in, created_at FROM customers ORDER BY id DESC").all();
  res.json(customers.map((c) => {
    const r = c as Record<string, unknown>;
    const orderCount = (db.prepare("SELECT COUNT(*) as c FROM orders WHERE lower(customer_email) = ?").get(String(r.email).toLowerCase()) as { c: number }).c;
    const enquiryCount = (db.prepare("SELECT COUNT(*) as c FROM bespoke_enquiries WHERE lower(email) = ?").get(String(r.email).toLowerCase()) as { c: number }).c;
    const wishlistCount = (db.prepare("SELECT COUNT(*) as c FROM wishlists WHERE customer_id = ?").get(Number(r.id)) as { c: number }).c;
    return {
      ...r,
      addresses: parseJsonSafe(r.addresses_json as string, []),
      preferences: parseJsonSafe(r.preferences_json as string, {}),
      isPrive: Boolean(r.is_prive),
      priveTier: String(r.prive_tier || "standard"),
      earlyAccessOptIn: Boolean(r.early_access_opt_in),
      orderCount,
      enquiryCount,
      wishlistCount,
    };
  }));
});

app.patch("/api/admin/customers/:id", requireAdmin(), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const id = Number(req.params.id);
  const b = req.body as Record<string, unknown>;
  const priveTier = b.priveTier && ["standard", "prive_requested", "prive_approved"].includes(String(b.priveTier)) ? String(b.priveTier) : null;
  const nextIsPrive = priveTier ? (priveTier === "prive_approved" ? 1 : 0) : (b.isPrive !== undefined ? (b.isPrive ? 1 : 0) : null);

  db.prepare(`
    UPDATE customers SET
      notes = COALESCE(?, notes),
      is_prive = COALESCE(?, is_prive),
      prive_tier = COALESCE(?, prive_tier)
    WHERE id = ?
  `).run(b.notes !== undefined ? String(b.notes) : null, nextIsPrive, priveTier, id);
  logAudit(req.admin!.email, req.admin!.role, "UPDATE_CUSTOMER", "customer", String(id), priveTier || "");
  res.json({ updated: true });
});

app.get("/api/admin/enquiries", requireAdmin(), (_req, res) => {
  const rows = db.prepare("SELECT * FROM bespoke_enquiries ORDER BY id DESC").all().map((r) => {
    const row = r as Record<string, unknown>;
    return { ...row, followUpNotes: parseJsonSafe(row.follow_up_notes_json as string, []) };
  });
  res.json(rows);
});

app.patch("/api/admin/enquiries/:id", requireAdmin(), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare("SELECT * FROM bespoke_enquiries WHERE id = ?").get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: "Enquiry not found." });
    return;
  }
  const notes = parseJsonSafe<Array<{ timestamp: string; author: string; note: string }>>(existing.follow_up_notes_json as string, []);
  if (req.body?.followUpNote) {
    notes.push({ timestamp: new Date().toISOString(), author: req.admin!.email, note: String(req.body.followUpNote) });
  }
  db.prepare("UPDATE bespoke_enquiries SET status = ?, follow_up_notes_json = ?, updated_at = datetime('now') WHERE id = ?")
    .run(String(req.body?.status ?? existing.status), JSON.stringify(notes), id);
  logAudit(req.admin!.email, req.admin!.role, "UPDATE_ENQUIRY", "enquiry", String(existing.reference_code));
  res.json({ updated: true });
});

app.get("/api/admin/international", requireAdmin(), (_req, res) => {
  const countries = db.prepare("SELECT * FROM countries ORDER BY sort_order ASC").all().map((r) => {
    const row = r as Record<string, unknown>;
    return { ...row, nameI18n: parseJsonSafe(row.name_i18n as string, {}), shippingMethods: parseJsonSafe(row.shipping_methods_json as string, []), shippingEnabled: Boolean(row.shipping_enabled) };
  });
  const currencies = db.prepare("SELECT * FROM currencies").all().map((r) => {
    const row = r as Record<string, unknown>;
    return { ...row, nameI18n: parseJsonSafe(row.name_i18n as string, {}), enabled: Boolean(row.enabled) };
  });
  const paymentMethods = db.prepare("SELECT * FROM payment_methods ORDER BY sort_order ASC").all().map((r) => {
    const row = r as Record<string, unknown>;
    const reqEnv = row.requires_env_key as string | null;
    return {
      ...row,
      nameI18n: parseJsonSafe(row.name_i18n as string, {}),
      descriptionI18n: parseJsonSafe(row.description_i18n as string, {}),
      enabled: Boolean(row.enabled),
      envConfigured: !reqEnv || Boolean(process.env[reqEnv]?.trim()),
    };
  });
  res.json({ countries, currencies, paymentMethods });
});

app.put("/api/admin/countries/:code", requireAdmin(["super_admin", "atelier_manager"]), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const code = String(req.params.code).toUpperCase();
  const b = req.body as Record<string, unknown>;
  db.prepare(`
    UPDATE countries SET
      shipping_enabled = ?, currency_code = ?, shipping_methods_json = ?,
      processing_days_note = ?, customs_note = ?, tax_rate_percent = ?, restrictions_note = ?
    WHERE code = ?
  `).run(
    b.shippingEnabled ? 1 : 0,
    String(b.currencyCode || "USD"),
    JSON.stringify(b.shippingMethods || []),
    String(b.processingDaysNote || ""),
    String(b.customsNote || ""),
    Number(b.taxRatePercent || 0),
    String(b.restrictionsNote || ""),
    code
  );
  logAudit(req.admin!.email, req.admin!.role, "UPDATE_COUNTRY_SHIPPING", "country", code);
  res.json({ updated: true });
});

app.put("/api/admin/currencies/:code", requireAdmin(["super_admin", "atelier_manager"]), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const code = String(req.params.code).toUpperCase();
  const b = req.body as Record<string, unknown>;
  db.prepare(`
    UPDATE currencies SET
      rate_from_usd = ?, adjustment_percent = ?, rounding_mode = ?, decimals = ?, enabled = ?, updated_at = datetime('now')
    WHERE code = ?
  `).run(
    Number(b.rateFromUsd || 1),
    Number(b.adjustmentPercent || 0),
    String(b.roundingMode || "nearest_1"),
    Number(b.decimals || 0),
    b.enabled ? 1 : 0,
    code
  );
  logAudit(req.admin!.email, req.admin!.role, "UPDATE_CURRENCY", "currency", code);
  res.json({ updated: true });
});

app.post("/api/admin/exchange-rates/refresh", requireAdmin(["super_admin", "atelier_manager"]), async (req: express.Request & { admin?: AdminPrincipal }, res) => {
  try {
    const apiKey = process.env.EXCHANGE_RATE_API_KEY?.trim();
    const url = apiKey
      ? `https://v6.exchangerate-api.com/v6/${encodeURIComponent(apiKey)}/latest/USD`
      : "https://open.er-api.com/v6/latest/USD";
    const resp = await fetch(url);
    if (!resp.ok) throw new Error("Exchange rate provider unreachable");
    const data = (await resp.json()) as { rates?: Record<string, number>; conversion_rates?: Record<string, number> };
    const rates = data.rates || data.conversion_rates;
    if (!rates) throw new Error("Invalid exchange rate payload");

    const updateStmt = db.prepare("UPDATE currencies SET rate_from_usd = ?, updated_at = datetime('now') WHERE code = ?");
    const allCurrencies = db.prepare("SELECT code FROM currencies").all() as Array<{ code: string }>;
    let updatedCount = 0;
    for (const c of allCurrencies) {
      if (typeof rates[c.code] === "number" && rates[c.code] > 0) {
        updateStmt.run(rates[c.code], c.code);
        updatedCount++;
      }
    }
    logAudit(req.admin!.email, req.admin!.role, "REFRESH_EXCHANGE_RATES", "currency", "ALL", `Synced ${updatedCount} currencies`);
    res.json({ refreshed: true, updatedCount });
  } catch (err) {
    res.status(502).json({ error: (err as Error).message || "Unable to fetch live exchange rates." });
  }
});

app.put("/api/admin/payment-methods/:id", requireAdmin(["super_admin"]), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const id = String(req.params.id);
  const enabled = Boolean(req.body?.enabled);
  db.prepare("UPDATE payment_methods SET enabled = ? WHERE id = ?").run(enabled ? 1 : 0, id);
  logAudit(req.admin!.email, req.admin!.role, "UPDATE_PAYMENT_METHOD", "payment_method", id, enabled ? "Enabled" : "Disabled");
  res.json({ updated: true });
});

app.get("/api/admin/website", requireAdmin(), (_req, res) => {
  const heroSetting = getSetting<Record<string, unknown>>("hero", {});
  res.json({
    announcement: getSetting("announcement", {}),
    hero: {
      desktopImage: "/src/assets/images/hero_main_desktop_1796655988385.jpg",
      mobileImage: "/src/assets/images/hero_main_mobile_1796655988807.jpg",
      ...heroSetting,
    },
    banners: getSetting("banners", []),
    contact: getSetting("contact", {}),
    policies: getSetting("policies", {}),
    translationsOverrides: getSetting("translations_overrides", {}),
    articles: db.prepare("SELECT * FROM articles").all(),
  });
});

app.put("/api/admin/website/:key", requireAdmin(["super_admin", "atelier_manager"]), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const key = String(req.params.key);
  if (!["announcement", "hero", "banners", "contact", "policies", "translations_overrides", "films"].includes(key)) {
    res.status(400).json({ error: "Unsupported setting key." });
    return;
  }
  const valueToSave = key === "banners" && Array.isArray(req.body) ? req.body : req.body || {};
  db.prepare("INSERT OR REPLACE INTO site_settings (key, value_json, updated_at) VALUES (?, ?, datetime('now'))")
    .run(key, JSON.stringify(valueToSave));
  logAudit(req.admin!.email, req.admin!.role, "UPDATE_WEBSITE_CONTENT", "site_settings", key);
  res.json({ updated: true });
});

app.get("/api/admin/marketing", requireAdmin(), (_req, res) => {
  const subscribers = db.prepare("SELECT * FROM newsletter_subscribers ORDER BY id DESC").all();
  const campaigns = db.prepare("SELECT * FROM campaigns ORDER BY id DESC").all();
  const reviews = db.prepare("SELECT * FROM verified_reviews ORDER BY id DESC").all();
  res.json({ subscribers, campaigns, reviews });
});

app.post("/api/admin/campaigns", requireAdmin(["super_admin", "atelier_manager"]), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const { name, promoCode, discountPercent, bannerTextI18n, active } = req.body as Record<string, unknown>;
  if (!name) {
    res.status(400).json({ error: "Campaign name is required." });
    return;
  }
  if (active) db.prepare("UPDATE campaigns SET active = 0").run();
  const info = db.prepare("INSERT INTO campaigns (name, promo_code, discount_percent, banner_text_i18n, active) VALUES (?, ?, ?, ?, ?)")
    .run(String(name), promoCode ? String(promoCode).toUpperCase() : null, Number(discountPercent || 0), JSON.stringify(bannerTextI18n || {}), active ? 1 : 0);
  logAudit(req.admin!.email, req.admin!.role, "CREATE_CAMPAIGN", "campaign", String(info.lastInsertRowid), String(name));
  res.status(201).json({ id: info.lastInsertRowid });
});

app.patch("/api/admin/campaigns/:id", requireAdmin(["super_admin", "atelier_manager"]), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const id = Number(req.params.id);
  const active = Boolean(req.body?.active);
  if (active) db.prepare("UPDATE campaigns SET active = 0").run();
  db.prepare("UPDATE campaigns SET active = ? WHERE id = ?").run(active ? 1 : 0, id);
  res.json({ updated: true });
});

app.patch("/api/admin/reviews/:id", requireAdmin(["super_admin", "atelier_manager"]), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const id = Number(req.params.id);
  db.prepare("UPDATE verified_reviews SET published = ? WHERE id = ?").run(req.body?.published ? 1 : 0, id);
  res.json({ updated: true });
});

app.get("/api/admin/collection-campaigns", requireAdmin(), (_req, res) => {
  const rows = db.prepare("SELECT * FROM collection_campaigns ORDER BY sort_order ASC, id ASC").all();
  res.json(rows.map((r) => mapCampaignRow(r as Record<string, unknown>)));
});

app.post("/api/admin/collection-campaigns", requireAdmin(["super_admin", "atelier_manager"]), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const b = (req.body || {}) as Record<string, unknown>;
  const title = String(b.title || "").trim();
  const slug = String(b.slug || title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")).trim();
  if (!title || !slug) {
    res.status(400).json({ error: "Campaign title and slug are required." });
    return;
  }
  const productSlugs = Array.isArray(b.productSlugs) ? b.productSlugs.map((s) => String(s)) : [];
  const info = db.prepare(`
    INSERT INTO collection_campaigns (
      slug, title, title_i18n, subtitle, subtitle_i18n, editorial_story,
      inspiration_note, craft_focus, hero_image, secondary_image,
      product_slugs_json, is_prive_preview, early_access_date, published, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    slug,
    title,
    JSON.stringify(b.titleI18n || { en: title }),
    String(b.subtitle || ""),
    JSON.stringify(b.subtitleI18n || { en: String(b.subtitle || "") }),
    String(b.editorialStory || ""),
    String(b.inspirationNote || ""),
    String(b.craftFocus || ""),
    sanitizeMediaUrl(b.heroImage as string) || "",
    sanitizeMediaUrl(b.secondaryImage as string) || "",
    JSON.stringify(productSlugs),
    b.isPrivePreview ? 1 : 0,
    String(b.earlyAccessDate || ""),
    b.published !== false ? 1 : 0,
    Number(b.sortOrder || 10)
  );
  logAudit(req.admin!.email, req.admin!.role, "CREATE_COLLECTION_CAMPAIGN", "collection_campaign", String(info.lastInsertRowid), title);
  res.status(201).json({ id: info.lastInsertRowid, slug });
});

app.put("/api/admin/collection-campaigns/:id", requireAdmin(["super_admin", "atelier_manager"]), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const id = Number(req.params.id);
  const b = (req.body || {}) as Record<string, unknown>;
  const existing = db.prepare("SELECT * FROM collection_campaigns WHERE id = ?").get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: "Collection campaign not found." });
    return;
  }
  db.prepare(`
    UPDATE collection_campaigns SET
      title = ?, title_i18n = ?, subtitle = ?, subtitle_i18n = ?,
      editorial_story = ?, inspiration_note = ?, craft_focus = ?,
      hero_image = ?, secondary_image = ?, product_slugs_json = ?,
      is_prive_preview = ?, early_access_date = ?, published = ?, sort_order = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    String(b.title ?? existing.title),
    JSON.stringify(b.titleI18n ?? parseJsonSafe(existing.title_i18n as string, {})),
    String(b.subtitle ?? existing.subtitle),
    JSON.stringify(b.subtitleI18n ?? parseJsonSafe(existing.subtitle_i18n as string, {})),
    String(b.editorialStory ?? existing.editorial_story),
    String(b.inspirationNote ?? existing.inspiration_note),
    String(b.craftFocus ?? existing.craft_focus),
    b.heroImage !== undefined ? (sanitizeMediaUrl(b.heroImage as string) || "") : String(existing.hero_image || ""),
    b.secondaryImage !== undefined ? (sanitizeMediaUrl(b.secondaryImage as string) || "") : String(existing.secondary_image || ""),
    JSON.stringify(Array.isArray(b.productSlugs) ? b.productSlugs.map((s) => String(s)) : parseJsonSafe(existing.product_slugs_json as string, [])),
    b.isPrivePreview !== undefined ? (b.isPrivePreview ? 1 : 0) : Number(existing.is_prive_preview || 0),
    String(b.earlyAccessDate ?? existing.early_access_date),
    b.published !== undefined ? (b.published ? 1 : 0) : Number(existing.published ?? 1),
    Number(b.sortOrder ?? existing.sort_order),
    id
  );
  logAudit(req.admin!.email, req.admin!.role, "UPDATE_COLLECTION_CAMPAIGN", "collection_campaign", String(id), String(b.title ?? existing.title));
  res.json({ updated: true });
});

app.get("/api/admin/prive-invitations", requireAdmin(), (_req, res) => {
  const invitations = db.prepare("SELECT * FROM prive_invitations ORDER BY id DESC").all();
  const rsvps = db.prepare("SELECT * FROM prive_rsvps ORDER BY id DESC").all();
  res.json({ invitations, rsvps });
});

app.post("/api/admin/prive-invitations", requireAdmin(["super_admin", "atelier_manager"]), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const b = (req.body || {}) as Record<string, unknown>;
  const title = String(b.title || "").trim();
  if (!title) {
    res.status(400).json({ error: "Invitation title is required." });
    return;
  }
  const info = db.prepare(`
    INSERT INTO prive_invitations (title, campaign_slug, invitation_type, event_date, location_or_format, description, active)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    title,
    String(b.campaignSlug || ""),
    String(b.invitationType || "Private Salon Preview"),
    String(b.eventDate || "By Confirmed Appointment"),
    String(b.locationOrFormat || "Private Atelier Preview"),
    String(b.description || ""),
    b.active !== false ? 1 : 0
  );
  logAudit(req.admin!.email, req.admin!.role, "CREATE_PRIVE_INVITATION", "prive_invitation", String(info.lastInsertRowid), title);
  res.status(201).json({ id: info.lastInsertRowid });
});

app.patch("/api/admin/prive-invitations/:id", requireAdmin(["super_admin", "atelier_manager"]), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const id = Number(req.params.id);
  db.prepare("UPDATE prive_invitations SET active = ? WHERE id = ?").run(req.body?.active ? 1 : 0, id);
  res.json({ updated: true });
});

app.get("/api/admin/gift-cards", requireAdmin(), (_req, res) => {
  const rows = db.prepare("SELECT * FROM gift_cards ORDER BY id DESC").all();
  res.json(rows.map((r) => {
    const row = r as Record<string, unknown>;
    return {
      id: Number(row.id),
      code: String(row.code),
      initialAmountUsd: Number(row.initial_amount_usd),
      balanceUsd: Number(row.balance_usd),
      currencyCode: String(row.currency_code),
      recipientName: String(row.recipient_name),
      recipientEmail: String(row.recipient_email),
      purchaserName: String(row.purchaser_name),
      purchaserEmail: String(row.purchaser_email),
      message: String(row.message),
      status: String(row.status),
      orderNumber: String(row.order_number),
      createdAt: String(row.created_at),
    };
  }));
});

app.post("/api/admin/gift-cards", requireAdmin(["super_admin", "atelier_manager"]), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const b = (req.body || {}) as Record<string, unknown>;
  const amountUsd = Number(b.amountUsd);
  const recipientName = String(b.recipientName || "").trim();
  const recipientEmail = String(b.recipientEmail || "").trim().toLowerCase();
  const message = String(b.message || "").trim();
  if (!Number.isFinite(amountUsd) || amountUsd <= 0 || !recipientName || !isValidEmail(recipientEmail)) {
    res.status(400).json({ error: "Positive USD value, recipient name, and valid recipient email required." });
    return;
  }
  const code = `MSGC-${crypto.randomBytes(3).toString("hex").toUpperCase()}-${crypto.randomInt(100, 999)}`;
  const info = db.prepare(`
    INSERT INTO gift_cards (
      code, initial_amount_usd, balance_usd, currency_code,
      recipient_name, recipient_email, purchaser_name, purchaser_email,
      message, status, order_number
    ) VALUES (?, ?, ?, 'USD', ?, ?, ?, ?, ?, 'active', ?)
  `).run(code, amountUsd, amountUsd, recipientName, recipientEmail, req.admin!.email, req.admin!.email, message, `ADMIN-${Date.now()}`);
  logAudit(req.admin!.email, req.admin!.role, "ISSUE_GIFT_CARD", "gift_card", code, `$${amountUsd} USD`);
  res.status(201).json({ id: info.lastInsertRowid, code });
});

app.patch("/api/admin/gift-cards/:id", requireAdmin(["super_admin", "atelier_manager"]), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const id = Number(req.params.id);
  const status = String(req.body?.status || "");
  if (!["pending_payment", "active", "redeemed", "cancelled"].includes(status)) {
    res.status(400).json({ error: "Invalid gift card status." });
    return;
  }
  db.prepare("UPDATE gift_cards SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
  logAudit(req.admin!.email, req.admin!.role, "UPDATE_GIFT_CARD", "gift_card", String(id), status);
  res.json({ updated: true });
});

app.get("/api/admin/wholesale-leads", requireAdmin(), (_req, res) => {
  const rows = db.prepare("SELECT * FROM wholesale_leads ORDER BY id DESC").all();
  res.json(rows.map((r) => {
    const row = r as Record<string, unknown>;
    return {
      id: Number(row.id),
      referenceCode: String(row.reference_code),
      companyName: String(row.company_name),
      contactName: String(row.contact_name),
      email: String(row.email),
      whatsapp: String(row.whatsapp),
      country: String(row.country),
      businessType: String(row.business_type),
      websiteOrIg: String(row.website_or_ig),
      productInterests: parseJsonSafe<string[]>(row.product_interests_json as string, []),
      estimatedQty: String(row.estimated_qty),
      requestCatalogue: Boolean(row.request_catalogue),
      privateLabelInterest: Boolean(row.private_label_interest),
      notes: String(row.notes),
      status: String(row.status),
      hasPartnerAccess: Boolean(row.partner_password_hash),
      approvedAt: row.approved_at ? String(row.approved_at) : null,
      adminNotes: String(row.admin_notes || ""),
      createdAt: String(row.created_at),
    };
  }));
});

app.patch("/api/admin/wholesale-leads/:id", requireAdmin(["super_admin", "atelier_manager"]), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const id = Number(req.params.id);
  const b = (req.body || {}) as Record<string, unknown>;
  const existing = db.prepare("SELECT * FROM wholesale_leads WHERE id = ?").get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: "Wholesale lead not found." });
    return;
  }
  const nextStatus = b.status ? String(b.status) : String(existing.status);
  if (!["New", "Under Review", "Approved Partner", "Declined", "Archived"].includes(nextStatus)) {
    res.status(400).json({ error: "Invalid wholesale lead status." });
    return;
  }
  const partnerPasscode = b.partnerPasscode ? String(b.partnerPasscode).trim() : "";
  if (partnerPasscode && partnerPasscode.length < 8) {
    res.status(400).json({ error: "Partner trade passcode must be at least 8 characters." });
    return;
  }
  const pwHash: string | null = partnerPasscode
    ? hashPassword(partnerPasscode)
    : existing.partner_password_hash
    ? String(existing.partner_password_hash)
    : null;
  const approvedAt: string | null =
    nextStatus === "Approved Partner"
      ? existing.approved_at
        ? String(existing.approved_at)
        : new Date().toISOString()
      : existing.approved_at
      ? String(existing.approved_at)
      : null;

  db.prepare(`
    UPDATE wholesale_leads SET
      status = ?, partner_password_hash = ?, approved_at = ?, admin_notes = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(nextStatus, pwHash, approvedAt, String(b.adminNotes ?? existing.admin_notes ?? ""), id);

  logAudit(req.admin!.email, req.admin!.role, "UPDATE_WHOLESALE_LEAD", "wholesale_lead", String(existing.reference_code), nextStatus);
  res.json({ updated: true });
});

app.get("/api/admin/staff", requireAdmin(["super_admin"]), (_req, res) => {
  const staff = db.prepare("SELECT id, name, email, role, active, created_at FROM admin_staff ORDER BY id DESC").all();
  res.json(staff);
});

app.post("/api/admin/staff", requireAdmin(["super_admin"]), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const { name, email, role, password } = req.body as Record<string, string>;
  if (!name || !isValidEmail(email || "") || !["super_admin", "atelier_manager", "client_concierge"].includes(role || "") || (password || "").length < 10) {
    res.status(400).json({ error: "Name, valid email, valid role, and 10+ char password required." });
    return;
  }
  const hash = hashPassword(password);
  const info = db.prepare("INSERT INTO admin_staff (name, email, role, password_hash, active) VALUES (?, ?, ?, ?, 1)")
    .run(name.trim(), email.trim().toLowerCase(), role, hash);
  logAudit(req.admin!.email, req.admin!.role, "CREATE_STAFF", "admin_staff", String(info.lastInsertRowid), `${email} (${role})`);
  res.status(201).json({ id: info.lastInsertRowid });
});

// ==========================================
// ADMIN CSV CATALOGUE IMPORTER, MEDIA & REDIRECTS
// ==========================================

app.get("/api/admin/import/server-csv", requireAdmin(), (_req, res) => {
  const aistudioDir = path.resolve(process.cwd(), "public", "assets", "aistudio");
  if (!fs.existsSync(aistudioDir)) {
    res.status(404).json({ error: "No uploaded CSV directory found on server." });
    return;
  }
  const csvFiles = fs.readdirSync(aistudioDir).filter((f) => f.toLowerCase().endsWith(".csv"));
  if (csvFiles.length === 0) {
    res.status(404).json({ error: "No server-side CSV file found." });
    return;
  }
  const filename = csvFiles[0];
  const rawCsv = fs.readFileSync(path.join(aistudioDir, filename), "utf8");
  res.json({ filename, rawCsv });
});

app.post("/api/admin/import/preview", requireAdmin(["super_admin", "atelier_manager"]), (req, res) => {
  const { rawCsv, filename, columnMapping } = req.body as {
    rawCsv?: string;
    filename?: string;
    columnMapping?: CsvColumnMapping;
  };
  if (!rawCsv || typeof rawCsv !== "string") {
    res.status(400).json({ error: "CSV content is required for preview." });
    return;
  }
  const report = previewCsvImport(rawCsv, filename || "uploaded.csv", columnMapping);
  res.json(report);
});

app.post("/api/admin/import/commit", requireAdmin(["super_admin", "atelier_manager"]), async (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const {
    rawCsv,
    filename,
    columnMapping,
    duplicateStrategy,
    publishValidRows,
    downloadImages,
    confirmed,
  } = req.body as {
    rawCsv?: string;
    filename?: string;
    columnMapping?: CsvColumnMapping;
    duplicateStrategy?: "update" | "skip";
    publishValidRows?: boolean;
    downloadImages?: boolean;
    confirmed?: boolean;
  };
  if (!rawCsv || typeof rawCsv !== "string") {
    res.status(400).json({ error: "CSV content is required." });
    return;
  }
  if (confirmed !== true) {
    res.status(400).json({ error: "Explicit preview confirmation checkbox (confirmed: true) is required before writing to the database." });
    return;
  }
  try {
    const result = await commitCsvImport({
      rawCsv,
      filename: filename || "uploaded.csv",
      columnMapping,
      duplicateStrategy: duplicateStrategy === "skip" ? "skip" : "update",
      publishValidRows: publishValidRows !== false,
      downloadImages: downloadImages !== false,
      actorEmail: req.admin!.email,
      actorRole: req.admin!.role,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message || "CSV import commit failed." });
  }
});

app.post("/api/admin/import/:batchId/retry", requireAdmin(["super_admin", "atelier_manager"]), async (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const batchId = Number(req.params.batchId);
  const { rawCsv, columnMapping, publishValidRows } = req.body as {
    rawCsv?: string;
    columnMapping?: CsvColumnMapping;
    publishValidRows?: boolean;
  };
  const batch = db.prepare("SELECT * FROM import_batches WHERE id = ?").get(batchId) as Record<string, unknown> | undefined;
  if (!batch) {
    res.status(404).json({ error: "Import batch not found." });
    return;
  }
  if (!rawCsv || typeof rawCsv !== "string") {
    res.status(400).json({ error: "Provide the CSV payload to retry failed rows." });
    return;
  }
  try {
    const result = await commitCsvImport({
      rawCsv,
      filename: `${String(batch.filename)}-retry`,
      columnMapping,
      duplicateStrategy: "update",
      publishValidRows: publishValidRows !== false,
      downloadImages: true,
      actorEmail: req.admin!.email,
      actorRole: req.admin!.role,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message || "Retry failed." });
  }
});

app.get("/api/admin/import/history", requireAdmin(), (_req, res) => {
  const batches = db.prepare("SELECT * FROM import_batches ORDER BY id DESC LIMIT 30").all().map((b) => {
    const row = b as Record<string, unknown>;
    return {
      id: Number(row.id),
      filename: String(row.filename),
      totalRows: Number(row.total_rows),
      validRows: Number(row.valid_rows),
      createdCount: Number(row.created_count),
      updatedCount: Number(row.updated_count),
      skippedCount: Number(row.skipped_count),
      flaggedCount: Number(row.flagged_count),
      failedCount: Number(row.failed_count),
      backupFilename: String(row.backup_filename || ""),
      summary: parseJsonSafe(row.summary_json as string, {}),
      errors: parseJsonSafe(row.errors_json as string, []),
      status: String(row.status),
      createdBy: String(row.created_by),
      createdAt: String(row.created_at),
    };
  });
  res.json(batches);
});

app.post("/api/admin/import/backup", requireAdmin(["super_admin", "atelier_manager"]), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const backup = createDatabaseBackup("admin_manual");
  logAudit(req.admin!.email, req.admin!.role, "CREATE_DB_BACKUP", "database", backup.filename, `${backup.sizeBytes} bytes`);
  res.json(backup);
});

app.post("/api/admin/import/validate-media", requireAdmin(), async (req, res) => {
  const { urls } = req.body as { urls?: string[] };
  if (!Array.isArray(urls) || urls.length === 0) {
    res.status(400).json({ error: "Provide an array of URLs to validate." });
    return;
  }
  const results = await Promise.all(
    urls.slice(0, 60).map(async (url) => {
      const check = validateRemoteHttpUrl(url);
      if (!check.valid) return { url, ok: false, status: 0, reason: check.reason || "Invalid URL" };
      if (url.startsWith("/")) {
        const localFound = Boolean(resolveLocalImageFile(url) || fs.existsSync(path.resolve(process.cwd(), "public", url.replace(/^\/+/, ""))));
        return { url, ok: localFound, status: localFound ? 200 : 404, reason: localFound ? "Local asset present" : "Missing local file" };
      }
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8000);
        const resp = await fetch(url, { method: "HEAD", signal: controller.signal });
        clearTimeout(timer);
        return {
          url,
          ok: resp.ok,
          status: resp.status,
          contentType: resp.headers.get("content-type") || "",
          reason: resp.ok ? "Reachable" : `HTTP ${resp.status}`,
        };
      } catch (err) {
        return { url, ok: false, status: 0, reason: (err as Error).message || "Network error" };
      }
    })
  );
  res.json({ results });
});

app.get("/api/admin/media-library", requireAdmin(), (_req, res) => {
  const aistudioDir = path.resolve(process.cwd(), "public", "assets", "aistudio");
  const videos: Array<{ url: string; posterUrl: string; filename: string; label: string }> = [];
  const posterMap: Record<string, { posterUrl: string; label: string }> = {
    "e390e7ecc20eb491cd73358c37c37a30_720w_285533c3.mp4": {
      posterUrl: "/assets/video-posters/v1_muse.jpg",
      label: "Firdous Ivory Botanical Coat Kaftan (The Muse)",
    },
    "savefromins.com_Fuchsia_abaya_dress_exuding_elegance_and_sophistication__A_crepe_abaya_in_striking_fuchsia_hue._Elaborate_golden_embroidery_graces_the_neckline_and_chest._Wide_sleeves_enhance_its_flowing_silhouette_8de2483f.mp4": {
      posterUrl: "/assets/video-posters/v6_fuchsia.jpg",
      label: "Tasnim / Gulbahar Fuchsia Gold-Tassel Kaftan",
    },
    "snapgram.io_1o62h5clu4jo_f3a3396c.mp4": {
      posterUrl: "/assets/video-posters/v2_1o62.jpg",
      label: "White Crystal-Yoke Butterfly Kaftan Film",
    },
    "snapgram.io_vkwx09iazj74_fb00ebe4.mp4": {
      posterUrl: "/assets/video-posters/v3_vkwx.jpg",
      label: "Powder-Blue Cape over Belted Ivory Gown Film",
    },
    "snapgram.io_9drruc516v6t_0fba3ac3.mp4": {
      posterUrl: "/assets/video-posters/v4_9drr.jpg",
      label: "Blush Mauve Chandelier Crystal Cape Kaftan Film",
    },
    "snapgram.io_1cg6k5do0j0p_5a24ff96.mp4": {
      posterUrl: "/assets/video-posters/v5_1cg6.jpg",
      label: "Crimson Ruby Crystal Y-Tassel Kaftan Film",
    },
  };
  if (fs.existsSync(aistudioDir)) {
    for (const f of fs.readdirSync(aistudioDir)) {
      if (f.toLowerCase().endsWith(".mp4")) {
        const meta = posterMap[f];
        videos.push({
          url: `/assets/aistudio/${f}`,
          posterUrl: meta?.posterUrl || "/assets/video-posters/v1_muse.jpg",
          filename: f,
          label: meta?.label || f,
        });
      }
    }
  } else {
    for (const [f, meta] of Object.entries(posterMap)) {
      videos.push({
        url: `/assets/aistudio/${f}`,
        posterUrl: meta.posterUrl,
        filename: f,
        label: meta.label,
      });
    }
  }
  res.json({ videos });
});

app.get("/api/admin/redirects", requireAdmin(), (_req, res) => {
  const rows = db.prepare("SELECT * FROM url_redirects ORDER BY id DESC").all();
  res.json(rows);
});

app.post("/api/admin/redirects", requireAdmin(["super_admin", "atelier_manager"]), (req: express.Request & { admin?: AdminPrincipal }, res) => {
  const { fromPath, toPath, statusCode } = req.body as { fromPath?: string; toPath?: string; statusCode?: number };
  const from = String(fromPath || "").trim();
  const to = String(toPath || "").trim();
  if (!from.startsWith("/") || !to.startsWith("/")) {
    res.status(400).json({ error: "Both fromPath and toPath must start with '/'." });
    return;
  }
  db.prepare("INSERT OR REPLACE INTO url_redirects (from_path, to_path, status_code) VALUES (?, ?, ?)").run(
    from,
    to,
    statusCode === 302 ? 302 : 301
  );
  logAudit(req.admin!.email, req.admin!.role, "UPSERT_REDIRECT", "url_redirect", from, `-> ${to}`);
  res.status(201).json({ saved: true });
});

app.delete("/api/admin/redirects/:id", requireAdmin(["super_admin", "atelier_manager"]), (req, res) => {
  db.prepare("DELETE FROM url_redirects WHERE id = ?").run(Number(req.params.id));
  res.json({ deleted: true });
});

// ==========================================
// SEO ROUTES: SITEMAP.XML & ROBOTS.TXT
// ==========================================

app.get("/robots.txt", (req, res) => {
  const base = process.env.APP_URL || `${req.protocol}://${req.get("host")}`;
  res.type("text/plain").send(
    `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${base}/sitemap.xml\n`
  );
});

app.get("/sitemap.xml", (req, res) => {
  const base = (process.env.APP_URL || `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
  const langs = ["en", "ar", "fr", "es", "it", "de"];
  const staticPaths = [
    "",
    "/collection",
    "/new-arrivals",
    "/campaigns",
    "/campaigns/signature-collection",
    "/campaigns/crystal-collection",
    "/campaigns/evening-collection",
    "/campaigns/bridal-collection",
    "/campaigns/kaftan-edit",
    "/campaigns/art-of-hand-beading",
    "/campaigns/exclusive-limited-editions",
    "/prive",
    "/wholesale",
    "/collections/handbeaded",
    "/collections/crystal-lace",
    "/collections/collar-coat",
    "/collections/bridal",
    "/collections/contemporary-luxury-abayas",
    "/kaftans",
    "/kaftans/hand-beaded-kaftans",
    "/kaftans/crystal-embellished-kaftans",
    "/kaftans/luxury-evening-kaftans",
    "/kaftans/bridal-kaftans",
    "/kaftans/minimalist-kaftans",
    "/bespoke",
    "/our-house",
    "/contact",
    "/worldwide-shipping",
    "/returns",
    "/privacy",
    "/terms",
    "/payment-information",
    "/size-guide",
    "/product-care",
  ];
  const products = db.prepare("SELECT slug, updated_at FROM products WHERE published = 1").all() as Array<{ slug: string; updated_at: string }>;
  const articles = db.prepare("SELECT slug FROM articles WHERE published = 1").all() as Array<{ slug: string }>;

  const allPaths = [
    ...staticPaths,
    ...products.map((p) => `/product/${p.slug}`),
    ...articles.map((a) => `/journal/${a.slug}`),
  ];

  const urls = allPaths.flatMap((p) =>
    langs.map((lang) => {
      const prefix = lang === "en" ? "" : `/${lang}`;
      const loc = `${base}${prefix}${p || "/"}`;
      const alternates = langs
        .map((alt) => {
          const altPrefix = alt === "en" ? "" : `/${alt}`;
          return `    <xhtml:link rel="alternate" hreflang="${alt}" href="${base}${altPrefix}${p || "/"}" />`;
        })
        .join("\n");
      return `  <url>\n    <loc>${loc}</loc>\n${alternates}\n    <changefreq>weekly</changefreq>\n  </url>`;
    })
  );

  res.type("application/xml").send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>`
  );
});

// JSON 404 & Error handlers for API endpoints (prevents HTML 404s or silent hangs)
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API endpoint not found." });
});

app.use((err: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  console.error("[Atelier Server Error]", req.method, req.path, err);
  if (req.path.startsWith("/api/")) {
    res.status(500).json({ error: "Internal atelier server error." });
    return;
  }
  next(err);
});

export default app;
