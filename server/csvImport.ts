import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import net from "node:net";
import { createDatabaseBackup, db, logAudit } from "./db.ts";

const IS_VERCEL = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
export const IMPORTED_MEDIA_DIR = IS_VERCEL
  ? "/tmp/maison-shamima-imported"
  : path.resolve(process.cwd(), "public", "assets", "imported");
try {
  fs.mkdirSync(IMPORTED_MEDIA_DIR, { recursive: true });
} catch {
  // Read-only filesystem guard
}

export interface CsvColumnMapping {
  orderId?: string;
  sourceUrl?: string;
  name?: string;
  description?: string;
  price?: string;
  currency?: string;
  category?: string;
  collectionType?: string;
  colours?: string;
  sizes?: string;
  fabric?: string;
  embellishment?: string;
  image?: string;
  video?: string;
  sku?: string;
  stockStatus?: string;
  stockQuantity?: string;
}

export interface ParsedCsvResult {
  headers: string[];
  rows: Array<Record<string, string>>;
  detectedMapping: CsvColumnMapping;
}

export interface PreviewRowItem {
  rowIndex: number;
  orderId: string;
  sourceUrl: string;
  sku: string;
  slug: string;
  name: string;
  title: string;
  description: string;
  collectionType: "abaya" | "kaftan";
  category: string;
  priceUsd: number;
  originalPriceText: string;
  currency: string;
  colour: string;
  availableColours: string[];
  availableSizes: string[];
  fabric: string;
  embellishmentDetails: string;
  stockStatus: "in_stock" | "made_to_order" | "limited_edition" | "out_of_stock";
  stockQuantity: number;
  productionLeadTime: string;
  imageUrls: string[];
  videoUrl: string | null;
  videoPoster: string | null;
  action: "create" | "update" | "skip" | "flagged" | "error";
  flaggedForReview: boolean;
  reviewReason: string;
  errors: string[];
  duplicateOf?: { id: number; slug: string; refCode: string; name: string; matchedBy: string } | null;
  pendingNotes: string[];
}

export interface ImportPreviewReport {
  filename: string;
  headers: string[];
  mapping: CsvColumnMapping;
  totalRows: number;
  counts: {
    valid: number;
    created: number;
    updated: number;
    skipped: number;
    flagged: number;
    errors: number;
  };
  issues: {
    missingPriceRows: number[];
    missingImageRows: number[];
    unclearCategoryRows: number[];
    duplicateOrderIds: string[];
    invalidUrls: Array<{ rowIndex: number; url: string; reason: string }>;
  };
  rows: PreviewRowItem[];
}

const VALID_ABAYA_CATS = new Set([
  "handbeaded",
  "crystal-lace",
  "collar-coat",
  "bridal",
  "contemporary-luxury-abayas",
]);

const VALID_KAFTAN_CATS = new Set([
  "hand-beaded-kaftans",
  "crystal-embellished-kaftans",
  "luxury-evening-kaftans",
  "bridal-kaftans",
  "minimalist-kaftans",
]);

const FUCHSIA_VIDEO_URL =
  "/assets/aistudio/savefromins.com_Fuchsia_abaya_dress_exuding_elegance_and_sophistication__A_crepe_abaya_in_striking_fuchsia_hue._Elaborate_golden_embroidery_graces_the_neckline_and_chest._Wide_sleeves_enhance_its_flowing_silhouette_8de2483f.mp4";
const FUCHSIA_VIDEO_POSTER = "/assets/video-posters/v6_fuchsia.jpg";

// RFC-4180 compliant CSV parser handling BOM, CRLF, quoted fields, and NBSP
export function parseCsvContent(rawCsv: string): { headers: string[]; rows: Array<Record<string, string>> } {
  const cleaned = rawCsv.replace(/^\uFEFF/, "");
  const matrix: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        currentRow.push(currentField.replace(/\u00a0/g, " ").trim());
        currentField = "";
      } else if (ch === "\r" && next === "\n") {
        currentRow.push(currentField.replace(/\u00a0/g, " ").trim());
        matrix.push(currentRow);
        currentRow = [];
        currentField = "";
        i++;
      } else if (ch === "\n" || ch === "\r") {
        currentRow.push(currentField.replace(/\u00a0/g, " ").trim());
        matrix.push(currentRow);
        currentRow = [];
        currentField = "";
      } else {
        currentField += ch;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.replace(/\u00a0/g, " ").trim());
    matrix.push(currentRow);
  }

  const nonEmptyRows = matrix.filter((r) => r.some((cell) => cell.length > 0));
  if (nonEmptyRows.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = nonEmptyRows[0].map((h) => h.trim());
  const rows = nonEmptyRows.slice(1).map((cells) => {
    const rec: Record<string, string> = {};
    headers.forEach((header, idx) => {
      rec[header] = (cells[idx] ?? "").trim();
    });
    return rec;
  });

  return { headers, rows };
}

export function detectColumnMapping(headers: string[], sampleRows: Array<Record<string, string>>): CsvColumnMapping {
  const lowerMap = new Map(headers.map((h) => [h.toLowerCase(), h]));
  const pick = (...candidates: string[]) => {
    for (const c of candidates) {
      const hit = lowerMap.get(c.toLowerCase());
      if (hit) return hit;
    }
    return undefined;
  };

  // Detect WebScraper pattern (price="$" while formatted "$ 4,150.00" is in `data`)
  const hasWebScraperPrice =
    lowerMap.has("data") &&
    lowerMap.has("price") &&
    sampleRows.some((r) => /\d/.test(r[lowerMap.get("data")!] || "") && (r[lowerMap.get("price")!] || "").length <= 3);

  const dataSizeCols = headers.filter((h) => /^data\d+$/i.test(h));

  return {
    orderId: pick("web_scraper_order", "order_id", "id"),
    sourceUrl: pick("web_scraper_start_url", "product_url", "url", "link"),
    name: pick("name", "title", "product_name", "product_title"),
    description: pick("description", "subtitle", "summary", "product_description"),
    price: hasWebScraperPrice ? lowerMap.get("data") : pick("price", "price_usd", "amount", "data"),
    currency: pick("currency", "price"),
    category: pick("category", "collection_category", "product_category"),
    collectionType: pick("collection_type", "collection", "type"),
    colours: pick("colours", "colors", "colour", "color", "shade"),
    sizes: pick("sizes", "size") || (dataSizeCols.length ? dataSizeCols.join(",") : undefined),
    fabric: pick("fabric", "material", "fabric_details"),
    embellishment: pick("embellishment", "embroidery", "details"),
    image: pick("image", "image_url", "images", "image_urls", "photo"),
    video: pick("video", "video_url", "videos"),
    sku: pick("sku", "ref_code", "product_code", "code"),
    stockStatus: pick("stock_status", "availability", "status"),
    stockQuantity: pick("stock_quantity", "stock", "qty"),
  };
}

export function validateRemoteHttpUrl(rawUrl: string): { valid: boolean; parsed?: URL; reason?: string } {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return { valid: false, reason: "Empty URL" };
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return { valid: true };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: "Malformed URL" };
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { valid: false, reason: `Unsupported protocol: ${parsed.protocol}` };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return { valid: false, reason: "Blocked local/internal hostname" };
  }
  if (net.isIP(host)) {
    const parts = host.split(".").map(Number);
    if (
      host.startsWith("10.") ||
      host.startsWith("127.") ||
      host.startsWith("169.254.") ||
      host.startsWith("192.168.") ||
      (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
      host.startsWith("fc") ||
      host.startsWith("fd") ||
      host.startsWith("fe80")
    ) {
      return { valid: false, reason: "Blocked private/metadata IP range" };
    }
  }
  return { valid: true, parsed };
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function parsePriceAndCurrency(rawPrice: string, rawCurrencyHint: string): { amountUsd: number; currency: string } {
  const cleaned = (rawPrice || "").replace(/\u00a0/g, " ").trim();
  const numericStr = cleaned.replace(/[^0-9.,]/g, "").replace(/,/g, "");
  const amount = Number.parseFloat(numericStr);
  let currency = "USD";
  const hint = `${cleaned} ${rawCurrencyHint || ""}`.toUpperCase();
  if (hint.includes("AED")) currency = "AED";
  else if (hint.includes("SAR")) currency = "SAR";
  else if (hint.includes("GBP") || hint.includes("£")) currency = "GBP";
  else if (hint.includes("EUR") || hint.includes("€")) currency = "EUR";
  else if (hint.includes("INR") || hint.includes("₹")) currency = "INR";
  return {
    amountUsd: Number.isFinite(amount) && amount > 0 ? amount : 0,
    currency,
  };
}

function extractColourFromText(description: string, explicitColour: string): { primary: string; list: string[] } {
  if (explicitColour.trim()) {
    const parts = explicitColour
      .split(/[,|/;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    return { primary: parts[0] || "Pearl Ivory", list: parts };
  }

  const d = description.trim();
  // Match known multi-word and single colour phrases cleanly without inventing unlisted shades
  const orderedPhrases = [
    "Mustard and Aqua",
    "Pastel Green and White",
    "Blue and White",
    "Black and White",
    "Lavender and Off-White",
    "Fuchsia and White",
    "Pink and Silver",
    "White and Pink",
    "White and Teal",
    "Blush Satin",
    "Blush Mauve",
    "Saffron Yellow",
    "Dusky Blue",
    "Powder Blue",
    "Pastel Blue",
    "Pastel Green",
    "Light Blue",
    "Soft Pink",
    "Nude Pink",
    "Off-White",
    "Aubergine",
    "Lavender",
    "Fuchsia",
    "Blush Pink",
    "Pink",
    "White",
    "Black",
    "Blue",
    "Nude",
  ];
  const lower = d.toLowerCase();
  for (const phrase of orderedPhrases) {
    if (lower.includes(phrase.toLowerCase())) {
      const normalized = phrase.replace(/\band\b/gi, "&");
      const subParts = normalized.split("&").map((s) => s.trim()).filter(Boolean);
      const list = subParts.length > 1 ? [normalized, ...subParts] : [normalized];
      return { primary: normalized, list };
    }
  }
  return { primary: "Pending Admin Review", list: [] };
}

function classifyProduct(
  name: string,
  description: string,
  sourceUrl: string,
  explicitCollection: string,
  explicitCategory: string
): {
  collectionType: "abaya" | "kaftan";
  category: string;
  flaggedForReview: boolean;
  reviewReason: string;
} {
  const combined = `${name} ${description} ${sourceUrl} ${explicitCollection} ${explicitCategory}`.toLowerCase();

  // Honour valid explicit categories first
  if (VALID_KAFTAN_CATS.has(explicitCategory.trim())) {
    return { collectionType: "kaftan", category: explicitCategory.trim(), flaggedForReview: false, reviewReason: "" };
  }
  if (VALID_ABAYA_CATS.has(explicitCategory.trim())) {
    return { collectionType: "abaya", category: explicitCategory.trim(), flaggedForReview: false, reviewReason: "" };
  }

  const isKaftan = /\bkaftan\b|\bcaftan\b/.test(combined);
  const isAbaya = /\babaya\b/.test(combined);

  if (!isKaftan && !isAbaya) {
    return {
      collectionType: "abaya",
      category: "contemporary-luxury-abayas",
      flaggedForReview: true,
      reviewReason: "Collection type unclear (neither abaya nor kaftan specified) — flagged for admin classification.",
    };
  }

  if (isAbaya && !isKaftan) {
    if (/bridal|nikkah|walimah/.test(combined)) {
      return { collectionType: "abaya", category: "bridal", flaggedForReview: false, reviewReason: "" };
    }
    if (/crystal|lace|swarovski/.test(combined)) {
      return { collectionType: "abaya", category: "crystal-lace", flaggedForReview: false, reviewReason: "" };
    }
    if (/collar|coat|trench|lapel|pliss/.test(combined)) {
      return { collectionType: "abaya", category: "collar-coat", flaggedForReview: false, reviewReason: "" };
    }
    if (/bead|pearl|embroid/.test(combined)) {
      return { collectionType: "abaya", category: "handbeaded", flaggedForReview: false, reviewReason: "" };
    }
    return {
      collectionType: "abaya",
      category: "contemporary-luxury-abayas",
      flaggedForReview: false,
      reviewReason: "",
    };
  }

  // Classify Kaftans accurately using garment description & verified visual cues
  if (/bridal|nikkah|walimah/.test(combined)) {
    return { collectionType: "kaftan", category: "bridal-kaftans", flaggedForReview: false, reviewReason: "" };
  }
  if (/crystal|hooded|silver embroidery|layered embroidered|dusky blue embroidered|off-white kaftan with butterfly sleeves|razan/.test(combined)) {
    return { collectionType: "kaftan", category: "crystal-embellished-kaftans", flaggedForReview: false, reviewReason: "" };
  }
  if (/embroid|beaded|bow|tassel|chest cut-out|bishop sleeves|tasnim/.test(combined)) {
    return { collectionType: "kaftan", category: "hand-beaded-kaftans", flaggedForReview: false, reviewReason: "" };
  }
  if (/draped|ruffled|front slit|minimal/.test(combined)) {
    return { collectionType: "kaftan", category: "minimalist-kaftans", flaggedForReview: false, reviewReason: "" };
  }
  if (/cape|satin|high-neck|off-shoulder|geometric|butterfly/.test(combined)) {
    return { collectionType: "kaftan", category: "luxury-evening-kaftans", flaggedForReview: false, reviewReason: "" };
  }

  return {
    collectionType: "kaftan",
    category: "luxury-evening-kaftans",
    flaggedForReview: false,
    reviewReason: "",
  };
}

function buildCoutureDescription(name: string, shortTitle: string, sourceUrl: string, colour: string, sizes: string[]): string {
  const collectionCue = sourceUrl.includes("/sehr") ? "from the Sehr Couture archive" : "for the MAISON SHAMIMA couture wardrobe";
  const sizeNote = sizes.length > 0 ? ` Offered in tailoring sizes ${sizes.join(", ")}.` : "";
  return `${name} — ${shortTitle}, tailored ${collectionCue} in a ${colour.toLowerCase()} palette.${sizeNote} Preserved directly from supplied catalogue details; unverified textile composition and atelier stock remain marked for review.`;
}

function extractEmbellishmentFromTitle(shortTitle: string, explicit: string): string {
  if (explicit.trim()) return explicit.trim();
  const s = shortTitle.toLowerCase();
  if (s.includes("silver embroidery")) return "Architectural silver-toned hand embroidery across collar and cuffs";
  if (s.includes("gold embroidery")) return "Hand-worked gold metallic embroidery across bodice and sleeves";
  if (s.includes("pink embroidery")) return "Delicate blush-pink tonal embroidery accents";
  if (s.includes("embroid")) return "Hand-finished tonal & metallic embroidery framing the silhouette";
  if (s.includes("bow")) return "Sculptural satin bow neckline & bodice detailing";
  if (s.includes("chest cut-out")) return "Contoured neckline framing with dimensional chest cut-out detailing";
  if (s.includes("cut-out cape")) return "Architectural cut-out cape drape construction";
  if (s.includes("fringe")) return "Kinetic beaded fringe edging along cape hem";
  if (s.includes("hooded")) return "Integrated sculpted couture hood with radial collar framing";
  if (s.includes("ruffled")) return "Tiered sculptural ruffle drape";
  return "Signature couture construction per supplied catalogue photography";
}

export function previewCsvImport(
  rawCsv: string,
  filename = "import.csv",
  customMapping?: CsvColumnMapping
): ImportPreviewReport {
  const { headers, rows } = parseCsvContent(rawCsv);
  const autoMapping = detectColumnMapping(headers, rows.slice(0, 10));
  const mapping: CsvColumnMapping = { ...autoMapping, ...(customMapping || {}) };

  const existingProducts = db
    .prepare("SELECT id, slug, ref_code, name, source_url, source_order_id, price_usd FROM products")
    .all() as Array<{
      id: number;
      slug: string;
      ref_code: string;
      name: string;
      source_url: string;
      source_order_id: string;
      price_usd: number;
    }>;

  const byOrderId = new Map(existingProducts.filter((p) => p.source_order_id).map((p) => [p.source_order_id, p]));
  const byRef = new Map(existingProducts.map((p) => [p.ref_code.toLowerCase(), p]));
  const bySlug = new Map(existingProducts.map((p) => [p.slug.toLowerCase(), p]));
  const byNameLower = new Map(existingProducts.map((p) => [p.name.toLowerCase(), p]));

  const seenOrderIds = new Set<string>();
  const duplicateOrderIds: string[] = [];
  const missingPriceRows: number[] = [];
  const missingImageRows: number[] = [];
  const unclearCategoryRows: number[] = [];
  const invalidUrls: Array<{ rowIndex: number; url: string; reason: string }> = [];

  const previewRows: PreviewRowItem[] = rows.map((row, idx) => {
    const rowIndex = idx + 1;
    const errors: string[] = [];
    const pendingNotes: string[] = [];

    const orderId = (mapping.orderId ? row[mapping.orderId] : "") || `CSV-${rowIndex}`;
    const sourceUrl = mapping.sourceUrl ? row[mapping.sourceUrl] || "" : "";
    const rawName = mapping.name ? row[mapping.name] || "" : "";
    const rawDesc = mapping.description ? row[mapping.description] || "" : "";
    const rawPrice = mapping.price ? row[mapping.price] || "" : "";
    const rawCurrencyHint = mapping.currency ? row[mapping.currency] || "" : "";
    const explicitCat = mapping.category ? row[mapping.category] || "" : "";
    const explicitColType = mapping.collectionType ? row[mapping.collectionType] || "" : "";
    const explicitColours = mapping.colours ? row[mapping.colours] || "" : "";
    const explicitFabric = mapping.fabric ? row[mapping.fabric] || "" : "";
    const explicitEmbellish = mapping.embellishment ? row[mapping.embellishment] || "" : "";
    const explicitSku = mapping.sku ? row[mapping.sku] || "" : "";
    const rawStockStatus = mapping.stockStatus ? row[mapping.stockStatus] || "" : "";
    const rawStockQty = mapping.stockQuantity ? row[mapping.stockQuantity] || "" : "";

    // Gather sizes across either a single sizes column or comma-joined multi-columns (data3..data10)
    let sizes: string[] = [];
    if (mapping.sizes) {
      const sizeCols = mapping.sizes.split(",").map((s) => s.trim()).filter(Boolean);
      for (const col of sizeCols) {
        const val = row[col] || "";
        if (!val) continue;
        const parts = val.split(/[|,/;]+/).map((s) => s.trim()).filter(Boolean);
        sizes.push(...parts);
      }
      sizes = Array.from(new Set(sizes));
    }

    // Gather image URLs
    const rawImageCell = mapping.image ? row[mapping.image] || "" : "";
    const imageUrls = rawImageCell
      .split(/[|,\n]+/)
      .map((u) => u.trim())
      .filter(Boolean);

    const rawVideoUrl = mapping.video ? (row[mapping.video] || "").trim() : "";

    if (!rawName && !rawDesc) {
      errors.push("Missing both product name and description.");
    }

    const { amountUsd, currency } = parsePriceAndCurrency(rawPrice, rawCurrencyHint);
    if (amountUsd <= 0) {
      missingPriceRows.push(rowIndex);
      errors.push("Missing or non-positive price.");
    }

    if (imageUrls.length === 0) {
      missingImageRows.push(rowIndex);
    } else {
      for (const u of imageUrls) {
        const v = validateRemoteHttpUrl(u);
        if (!v.valid) {
          invalidUrls.push({ rowIndex, url: u, reason: v.reason || "Invalid image URL" });
          errors.push(`Invalid image URL (${v.reason})`);
        }
      }
    }

    if (rawVideoUrl) {
      const vv = validateRemoteHttpUrl(rawVideoUrl);
      if (!vv.valid) {
        invalidUrls.push({ rowIndex, url: rawVideoUrl, reason: vv.reason || "Invalid video URL" });
      }
    }

    if (orderId && seenOrderIds.has(orderId)) {
      duplicateOrderIds.push(orderId);
      errors.push(`Duplicate CSV order ID within file: ${orderId}`);
    }
    seenOrderIds.add(orderId);

    const classification = classifyProduct(rawName, rawDesc, sourceUrl, explicitColType, explicitCat);
    if (classification.flaggedForReview) {
      unclearCategoryRows.push(rowIndex);
    }

    const { primary: colour, list: availableColours } = extractColourFromText(`${rawName} ${rawDesc}`, explicitColours);

    const displayTitle = rawName && rawDesc && rawName !== rawDesc && rawDesc.length < 72
      ? `${rawName} — ${rawDesc}`
      : rawName || rawDesc;
    const baseSlug = slugify(displayTitle) || slugify(`${rawName}-${orderId}`) || `couture-${rowIndex}`;

    const seqNum = orderId.includes("-") ? orderId.split("-").pop() : String(rowIndex);
    const defaultSku =
      explicitSku ||
      (classification.collectionType === "kaftan" && sourceUrl.includes("/sehr")
        ? `MS-SEHR-${String(seqNum || rowIndex).padStart(3, "0")}`
        : `MS-IMP-${String(rowIndex).padStart(3, "0")}`);

    const duplicate =
      (orderId && byOrderId.get(orderId)) ||
      byRef.get(defaultSku.toLowerCase()) ||
      bySlug.get(baseSlug.toLowerCase()) ||
      byNameLower.get(displayTitle.toLowerCase()) ||
      null;

    let matchedBy = "";
    if (duplicate) {
      if (orderId && duplicate.source_order_id === orderId) matchedBy = "source_order_id";
      else if (duplicate.ref_code.toLowerCase() === defaultSku.toLowerCase()) matchedBy = "SKU";
      else if (duplicate.slug.toLowerCase() === baseSlug.toLowerCase()) matchedBy = "slug";
      else matchedBy = "name";
    }

    const fabric = explicitFabric || "Pending Admin Verification";
    if (!explicitFabric) pendingNotes.push("Fabric composition not supplied in CSV");
    if (!rawStockQty && !rawStockStatus) {
      pendingNotes.push("Stock count & production lead time pending atelier verification");
    }
    if (imageUrls.length <= 1) {
      pendingNotes.push("Single photograph supplied in CSV (multi-angle gallery pending upload)");
    }

    // Match verified uploaded Fuchsia Tasnim film when confirmed (Row 21: Tasnim Fuchsia Kaftan with Wide Sleeves)
    const isVerifiedFuchsiaTasnim =
      rawName.toLowerCase() === "tasnim" && rawDesc.toLowerCase().includes("fuchsia");
    const matchedVideo = rawVideoUrl || (isVerifiedFuchsiaTasnim ? FUCHSIA_VIDEO_URL : null);
    const matchedPoster = isVerifiedFuchsiaTasnim ? FUCHSIA_VIDEO_POSTER : null;

    let action: PreviewRowItem["action"] = "create";
    let reviewReason = classification.reviewReason;
    let flaggedForReview = classification.flaggedForReview;

    if (errors.length > 0) {
      action = "error";
    } else if (duplicate) {
      action = "update";
    } else if (flaggedForReview || imageUrls.length === 0) {
      action = "flagged";
      if (!reviewReason && imageUrls.length === 0) {
        flaggedForReview = true;
        reviewReason = "Missing image URL — awaiting admin review.";
      }
    }

    const stockQty = Number.parseInt(rawStockQty, 10);
    const stockStatus: PreviewRowItem["stockStatus"] =
      rawStockStatus === "in_stock" || stockQty > 0 ? "in_stock" : "made_to_order";

    return {
      rowIndex,
      orderId,
      sourceUrl,
      sku: defaultSku,
      slug: baseSlug,
      name: displayTitle,
      title: rawName,
      description:
        rawDesc.length > 80
          ? rawDesc
          : buildCoutureDescription(rawName || displayTitle, rawDesc || displayTitle, sourceUrl, colour, sizes),
      collectionType: classification.collectionType,
      category: classification.category,
      priceUsd: amountUsd,
      originalPriceText: rawPrice,
      currency,
      colour,
      availableColours: availableColours.length > 0 ? availableColours : ["Pending Admin Review"],
      availableSizes: sizes.length > 0 ? sizes : ["34", "36", "38", "40", "42", "44", "46", "48"],
      fabric,
      embellishmentDetails: extractEmbellishmentFromTitle(rawDesc || displayTitle, explicitEmbellish),
      stockStatus,
      stockQuantity: Number.isFinite(stockQty) && stockQty > 0 ? stockQty : 0,
      productionLeadTime: "Pending Admin Verification",
      imageUrls,
      videoUrl: matchedVideo,
      videoPoster: matchedPoster,
      action,
      flaggedForReview,
      reviewReason,
      errors,
      duplicateOf: duplicate
        ? { id: duplicate.id, slug: duplicate.slug, refCode: duplicate.ref_code, name: duplicate.name, matchedBy }
        : null,
      pendingNotes,
    };
  });

  return {
    filename,
    headers,
    mapping,
    totalRows: previewRows.length,
    counts: {
      valid: previewRows.filter((r) => r.action !== "error").length,
      created: previewRows.filter((r) => r.action === "create").length,
      updated: previewRows.filter((r) => r.action === "update").length,
      skipped: previewRows.filter((r) => r.action === "skip").length,
      flagged: previewRows.filter((r) => r.action === "flagged").length,
      errors: previewRows.filter((r) => r.action === "error").length,
    },
    issues: {
      missingPriceRows,
      missingImageRows,
      unclearCategoryRows,
      duplicateOrderIds,
      invalidUrls,
    },
    rows: previewRows,
  };
}

function buildCandidateImageUrls(rawUrl: string): string[] {
  const candidates: string[] = [];
  // Prefer full-resolution original before WordPress 500x750 crop when applicable
  const fullRes = rawUrl.replace(/-\d+x\d+(?=\.(jpe?g|png|webp)$)/i, "");
  if (fullRes !== rawUrl) candidates.push(fullRes);
  candidates.push(rawUrl);
  return candidates;
}

export async function downloadRemoteImage(
  rawUrl: string,
  slug: string,
  suffix: string
): Promise<{ localUrl: string; sourceUrlUsed: string; bytes: number }> {
  const candidates = buildCandidateImageUrls(rawUrl);
  let lastError = "Failed to download image";

  for (const cand of candidates) {
    const check = validateRemoteHttpUrl(cand);
    if (!check.valid) {
      lastError = check.reason || "Invalid URL";
      continue;
    }
    if (cand.startsWith("/")) {
      return { localUrl: cand, sourceUrlUsed: cand, bytes: 0 };
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      const resp = await fetch(cand, {
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; MaisonShamimaCatalogueSync/1.0)",
          Accept: "image/avif,image/webp,image/png,image/jpeg,*/*;q=0.8",
        },
        redirect: "follow",
      });
      clearTimeout(timer);

      if (!resp.ok) {
        lastError = `HTTP ${resp.status}`;
        continue;
      }

      const contentType = (resp.headers.get("content-type") || "").toLowerCase();
      if (!contentType.startsWith("image/")) {
        lastError = `Unexpected MIME ${contentType}`;
        continue;
      }

      const arrayBuf = await resp.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);
      if (buffer.length === 0 || buffer.length > 15 * 1024 * 1024) {
        lastError = `Invalid image size (${buffer.length} bytes)`;
        continue;
      }

      // Check magic bytes (JPEG, PNG, WEBP)
      const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
      const isPng = buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
      const isWebp =
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP";
      if (!isJpeg && !isPng && !isWebp) {
        lastError = "Unrecognized binary image header";
        continue;
      }

      const ext = isPng ? "png" : isWebp ? "webp" : "jpg";
      const safeName = `${slug.slice(0, 48)}-${suffix.replace(/[^a-zA-Z0-9_-]/g, "")}.${ext}`;
      const targetPath = path.resolve(IMPORTED_MEDIA_DIR, safeName);
      if (!targetPath.startsWith(IMPORTED_MEDIA_DIR + path.sep)) {
        lastError = "Resolved path outside imported media directory";
        continue;
      }

      fs.writeFileSync(targetPath, buffer);
      return {
        localUrl: `/assets/imported/${safeName}`,
        sourceUrlUsed: cand,
        bytes: buffer.length,
      };
    } catch (err) {
      lastError = (err as Error).message || "Network fetch error";
    }
  }

  throw new Error(lastError);
}

export interface CommitImportOptions {
  rawCsv: string;
  filename: string;
  columnMapping?: CsvColumnMapping;
  duplicateStrategy?: "update" | "skip";
  publishValidRows?: boolean;
  downloadImages?: boolean;
  actorEmail: string;
  actorRole: string;
}

export async function commitCsvImport(options: CommitImportOptions) {
  const {
    rawCsv,
    filename,
    columnMapping,
    duplicateStrategy = "update",
    publishValidRows = true,
    downloadImages = true,
    actorEmail,
    actorRole,
  } = options;

  const preview = previewCsvImport(rawCsv, filename, columnMapping);
  const backup = createDatabaseBackup("pre_csv_import");

  // Step 1: Download images concurrently in batches BEFORE opening SQLite write transaction
  const resolvedMedia = new Map<
    number,
    { localImages: string[]; imageError?: string; sourceUrlUsed?: string }
  >();

  const rowsWithImages = preview.rows.filter((r) => r.action !== "error" && r.imageUrls.length > 0);
  const CONCURRENCY = 6;
  for (let i = 0; i < rowsWithImages.length; i += CONCURRENCY) {
    const chunk = rowsWithImages.slice(i, i + CONCURRENCY);
    await Promise.all(
      chunk.map(async (item) => {
        if (!downloadImages) {
          resolvedMedia.set(item.rowIndex, { localImages: item.imageUrls });
          return;
        }
        const downloaded: string[] = [];
        let firstErr: string | undefined;
        let firstSource: string | undefined;
        for (let imgIdx = 0; imgIdx < item.imageUrls.length; imgIdx++) {
          const url = item.imageUrls[imgIdx];
          try {
            const dl = await downloadRemoteImage(
              url,
              item.slug,
              `${item.orderId}-${imgIdx + 1}`
            );
            downloaded.push(dl.localUrl);
            if (!firstSource) firstSource = dl.sourceUrlUsed;
          } catch (err) {
            firstErr = (err as Error).message;
          }
        }
        resolvedMedia.set(item.rowIndex, {
          localImages: downloaded.length > 0 ? downloaded : item.imageUrls,
          imageError: downloaded.length === 0 ? firstErr : undefined,
          sourceUrlUsed: firstSource,
        });
      })
    );
  }

  let createdCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  let flaggedCount = 0;
  let failedCount = 0;
  const rowErrors: Array<{ rowIndex: number; orderId: string; name: string; error: string }> = [];
  const processedSlugs: string[] = [];

  db.exec("BEGIN TRANSACTION;");
  try {
    const batchInsert = db.prepare(`
      INSERT INTO import_batches (
        filename, total_rows, valid_rows, created_count, updated_count, skipped_count,
        flagged_count, failed_count, backup_filename, summary_json, errors_json, status, created_by
      ) VALUES (?, ?, ?, 0, 0, 0, 0, 0, ?, '{}', '[]', 'in_progress', ?)
    `);
    const batchInfo = batchInsert.run(
      filename,
      preview.totalRows,
      preview.counts.valid,
      backup.filename,
      actorEmail
    );
    const batchId = Number(batchInfo.lastInsertRowid);

    const insertStmt = db.prepare(`
      INSERT INTO products (
        slug, ref_code, collection_type, name, name_i18n, price_usd, suggested_retail_usd,
        suggested_wholesale_usd, wholesale_price_usd, pricing_approved, description, description_i18n,
        colour, highlight, fabric, fabric_i18n, embroidery_details, beading_details, care_instructions,
        details_json, category, factual_badge, is_new_arrival, source_image, images_json,
        angle_labels_json, image_alts_json, video_url, video_poster, stock_status, stock_quantity,
        is_made_to_order, production_lead_time, weight_kg, available_colours_json,
        unavailable_colours_json, colour_images_json, available_sizes_json, unavailable_sizes_json,
        customisation_json, seo_title, seo_description, review_flags_json,
        source_url, source_order_id, import_batch_id, import_currency, review_reason, published, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const updateStmt = db.prepare(`
      UPDATE products SET
        collection_type = ?, name = ?, name_i18n = ?, price_usd = ?, description = ?, description_i18n = ?,
        colour = ?, highlight = ?, fabric = ?, embroidery_details = ?, beading_details = ?,
        category = ?, source_image = ?, images_json = ?, angle_labels_json = ?, image_alts_json = ?,
        video_url = COALESCE(NULLIF(video_url, ''), ?),
        video_poster = COALESCE(NULLIF(video_poster, ''), ?),
        available_colours_json = ?, available_sizes_json = ?,
        seo_title = ?, seo_description = ?, review_flags_json = ?,
        source_url = ?, source_order_id = ?, import_batch_id = ?, import_currency = ?,
        review_reason = ?, published = ?, updated_at = datetime('now')
      WHERE id = ?
    `);

    for (const item of preview.rows) {
      if (item.action === "error") {
        failedCount++;
        rowErrors.push({
          rowIndex: item.rowIndex,
          orderId: item.orderId,
          name: item.name,
          error: item.errors.join("; "),
        });
        continue;
      }

      const media = resolvedMedia.get(item.rowIndex);
      if (media?.imageError) {
        item.pendingNotes.push(`Image download failed (${media.imageError}) — retained source URL for review`);
      }
      const images = media?.localImages || item.imageUrls;
      const shouldPublish =
        publishValidRows && !item.flaggedForReview && images.length > 0 && item.priceUsd > 0;

      if (item.flaggedForReview || images.length === 0) {
        flaggedCount++;
      }

      const reviewFlags = {
        fabricVerified: item.fabric !== "Pending Admin Verification",
        measurementsConfirmed: item.availableSizes.length > 0,
        stockConfirmed: item.stockQuantity > 0,
        leadTimeConfirmed: item.productionLeadTime !== "Pending Admin Verification",
        pricingApproved: item.priceUsd > 0,
        pendingNotes: item.pendingNotes,
      };
      const angleLabels = images.map((_, idx) =>
        idx === 0 ? "Catalogue Editorial — Primary" : `Atelier View ${idx + 1}`
      );
      const imageAlts = images.map(
        (_, idx) => `${item.name} in ${item.colour} — MAISON SHAMIMA view ${idx + 1}`
      );
      const seoTitle = `${item.name} | MAISON SHAMIMA`.slice(0, 68);
      const seoDescription = item.description.slice(0, 158);
      const highlight = `${item.colour} · ${item.embellishmentDetails}`.slice(0, 140);

      if (item.duplicateOf) {
        if (duplicateStrategy === "skip") {
          skippedCount++;
          continue;
        }
        updateStmt.run(
          item.collectionType,
          item.name,
          JSON.stringify({ en: item.name }),
          item.priceUsd,
          item.description,
          JSON.stringify({ en: item.description }),
          item.colour,
          highlight,
          item.fabric,
          item.embellishmentDetails,
          item.embellishmentDetails,
          item.category,
          images[0] || null,
          JSON.stringify(images),
          JSON.stringify(angleLabels),
          JSON.stringify(imageAlts),
          item.videoUrl,
          item.videoPoster,
          JSON.stringify(item.availableColours),
          JSON.stringify(item.availableSizes),
          seoTitle,
          seoDescription,
          JSON.stringify(reviewFlags),
          item.sourceUrl,
          item.orderId,
          batchId,
          item.currency,
          item.reviewReason,
          shouldPublish ? 1 : 0,
          item.duplicateOf.id
        );
        updatedCount++;
        processedSlugs.push(item.duplicateOf.slug);
        continue;
      }

      const uniqueSlug = ensureUniqueSlug(item.slug);
      const uniqueRef = ensureUniqueRefCode(item.sku);
      insertStmt.run(
        uniqueSlug,
        uniqueRef,
        item.collectionType,
        item.name,
        JSON.stringify({ en: item.name }),
        item.priceUsd,
        item.priceUsd,
        Math.round(item.priceUsd * 0.5),
        Math.round(item.priceUsd * 0.5),
        item.description,
        JSON.stringify({ en: item.description }),
        item.colour,
        highlight,
        item.fabric,
        JSON.stringify({ en: item.fabric }),
        item.embellishmentDetails,
        item.embellishmentDetails,
        "Specialist luxury dry clean only. Store suspended inside breathable cotton garment bag.",
        JSON.stringify([
          item.embellishmentDetails,
          `Imported Reference: ${item.orderId}`,
          `Available Sizing: ${item.availableSizes.join(", ")}`,
        ]),
        item.category,
        item.sourceUrl.includes("/sehr") ? "Sehr Couture" : "Atelier Import",
        images[0] || null,
        JSON.stringify(images),
        JSON.stringify(angleLabels),
        JSON.stringify(imageAlts),
        item.videoUrl,
        item.videoPoster,
        item.stockStatus,
        item.stockQuantity,
        1,
        item.productionLeadTime,
        1.5,
        JSON.stringify(item.availableColours),
        JSON.stringify([]),
        JSON.stringify({}),
        JSON.stringify(item.availableSizes),
        JSON.stringify([]),
        JSON.stringify({
          supportsCustomColour: true,
          embellishmentOptions: ["Original Couture Placement"],
          sleeveOptions: ["Original Couture Silhouette"],
          lengthOptions: item.availableSizes,
        }),
        seoTitle,
        seoDescription,
        JSON.stringify(reviewFlags),
        item.sourceUrl,
        item.orderId,
        batchId,
        item.currency,
        item.reviewReason,
        shouldPublish ? 1 : 0,
        300 + item.rowIndex
      );
      createdCount++;
      processedSlugs.push(uniqueSlug);
    }

    db.prepare(`
      UPDATE import_batches SET
        created_count = ?, updated_count = ?, skipped_count = ?,
        flagged_count = ?, failed_count = ?, summary_json = ?, errors_json = ?, status = ?
      WHERE id = ?
    `).run(
      createdCount,
      updatedCount,
      skippedCount,
      flaggedCount,
      failedCount,
      JSON.stringify({ processedSlugs, backupFilename: backup.filename }),
      JSON.stringify(rowErrors),
      failedCount > 0 ? "completed_with_errors" : "completed",
      batchId
    );

    db.exec("COMMIT;");
    logAudit(
      actorEmail,
      actorRole,
      "CSV_CATALOG_IMPORT",
      "import_batch",
      String(batchId),
      `${filename}: created ${createdCount}, updated ${updatedCount}, skipped ${skippedCount}, flagged ${flaggedCount}, failed ${failedCount}`
    );

    return {
      batchId,
      filename,
      backupFilename: backup.filename,
      backupSizeBytes: backup.sizeBytes,
      createdCount,
      updatedCount,
      skippedCount,
      flaggedCount,
      failedCount,
      errors: rowErrors,
      processedSlugs,
    };
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

function ensureUniqueSlug(candidate: string): string {
  const exists = db.prepare("SELECT 1 FROM products WHERE slug = ?").get(candidate);
  if (!exists) return candidate;
  return `${candidate}-${crypto.randomInt(100, 999)}`;
}

function ensureUniqueRefCode(candidate: string): string {
  const exists = db.prepare("SELECT 1 FROM products WHERE ref_code = ?").get(candidate);
  if (!exists) return candidate;
  return `${candidate}-${crypto.randomInt(10, 99)}`;
}
