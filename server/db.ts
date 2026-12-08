import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { GENUINE_ARTICLES, GENUINE_FILMS, GENUINE_PRODUCTS, GENUINE_SWATCHES } from "./seedData.ts";
import { EXTRA_COUTURE_SWATCHES, UPLOADED_DRAFT_PRODUCTS } from "./uploadedDrafts.ts";
import { EXTRA_KAFTAN_SWATCHES, KAFTAN_COLLECTION_PRODUCTS } from "./kaftanCatalog.ts";
import { INITIAL_COLLECTION_CAMPAIGNS } from "./campaignsData.ts";

export const IS_VERCEL = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
const SOURCE_DATA_DIR = path.resolve(process.cwd(), "data");
export const SOURCE_DB_PATH = path.join(SOURCE_DATA_DIR, "maison_shamima.sqlite");

function isDirectoryWritable(dir: string): boolean {
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.accessSync(dir, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

export const IS_EPHEMERAL_DB = IS_VERCEL || !isDirectoryWritable(SOURCE_DATA_DIR);
const DATA_DIR = IS_EPHEMERAL_DB ? "/tmp/maison-shamima-data" : SOURCE_DATA_DIR;
const BACKUPS_DIR = path.join(DATA_DIR, "backups");
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(BACKUPS_DIR, { recursive: true });
export const DB_PATH = path.join(DATA_DIR, "maison_shamima.sqlite");

// Seed /tmp database from the checkpointed bundled SQLite file on serverless cold start
if (IS_EPHEMERAL_DB && !fs.existsSync(DB_PATH) && fs.existsSync(SOURCE_DB_PATH)) {
  fs.copyFileSync(SOURCE_DB_PATH, DB_PATH);
}

export const db = new DatabaseSync(DB_PATH);
try {
  db.exec("PRAGMA journal_mode = WAL;");
} catch {
  // Fallback if environment disallows WAL sidecars
}
db.exec("PRAGMA foreign_keys = ON;");

export function createDatabaseBackup(reason = "manual"): {
  backupPath: string;
  filename: string;
  sizeBytes: number;
} {
  db.exec("PRAGMA wal_checkpoint(TRUNCATE);");
  const safeReason = reason.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 32) || "backup";
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const filename = `maison_shamima-${safeReason}-${stamp}.sqlite`;
  const backupPath = path.join(BACKUPS_DIR, filename);
  fs.copyFileSync(DB_PATH, backupPath);
  const stat = fs.statSync(backupPath);
  return { backupPath, filename, sizeBytes: stat.size };
}

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      ref_code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      name_i18n TEXT NOT NULL DEFAULT '{}',
      price_usd REAL NOT NULL,
      description TEXT NOT NULL,
      description_i18n TEXT NOT NULL DEFAULT '{}',
      colour TEXT NOT NULL,
      highlight TEXT NOT NULL DEFAULT '',
      fabric TEXT NOT NULL DEFAULT '',
      fabric_i18n TEXT NOT NULL DEFAULT '{}',
      embroidery_details TEXT NOT NULL DEFAULT '',
      beading_details TEXT NOT NULL DEFAULT '',
      care_instructions TEXT NOT NULL DEFAULT '',
      details_json TEXT NOT NULL DEFAULT '[]',
      collection_type TEXT NOT NULL DEFAULT 'abaya' CHECK(collection_type IN ('abaya', 'kaftan')),
      category TEXT NOT NULL CHECK(category IN (
        'handbeaded', 'crystal-lace', 'collar-coat', 'bridal', 'contemporary-luxury-abayas',
        'hand-beaded-kaftans', 'crystal-embellished-kaftans', 'luxury-evening-kaftans', 'bridal-kaftans', 'minimalist-kaftans'
      )),
      factual_badge TEXT,
      is_new_arrival INTEGER NOT NULL DEFAULT 0,
      images_json TEXT NOT NULL DEFAULT '[]',
      video_url TEXT,
      video_poster TEXT,
      stock_status TEXT NOT NULL DEFAULT 'made_to_order',
      stock_quantity INTEGER NOT NULL DEFAULT 0,
      is_made_to_order INTEGER NOT NULL DEFAULT 1,
      production_lead_time TEXT NOT NULL DEFAULT '7-10 business days',
      weight_kg REAL NOT NULL DEFAULT 1.2,
      available_colours_json TEXT NOT NULL DEFAULT '[]',
      available_sizes_json TEXT NOT NULL DEFAULT '[]',
      customisation_json TEXT NOT NULL DEFAULT '{}',
      seo_title TEXT NOT NULL DEFAULT '',
      seo_description TEXT NOT NULL DEFAULT '',
      source_url TEXT NOT NULL DEFAULT '',
      source_order_id TEXT NOT NULL DEFAULT '',
      import_batch_id INTEGER,
      import_currency TEXT NOT NULL DEFAULT 'USD',
      review_reason TEXT NOT NULL DEFAULT '',
      published INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS import_batches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      total_rows INTEGER NOT NULL DEFAULT 0,
      valid_rows INTEGER NOT NULL DEFAULT 0,
      created_count INTEGER NOT NULL DEFAULT 0,
      updated_count INTEGER NOT NULL DEFAULT 0,
      skipped_count INTEGER NOT NULL DEFAULT 0,
      flagged_count INTEGER NOT NULL DEFAULT 0,
      failed_count INTEGER NOT NULL DEFAULT 0,
      backup_filename TEXT NOT NULL DEFAULT '',
      summary_json TEXT NOT NULL DEFAULT '{}',
      errors_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'completed',
      created_by TEXT NOT NULL DEFAULT 'admin',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS url_redirects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      from_path TEXT UNIQUE NOT NULL,
      to_path TEXT NOT NULL,
      status_code INTEGER NOT NULL DEFAULT 301,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS collection_campaigns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      title_i18n TEXT NOT NULL DEFAULT '{}',
      subtitle TEXT NOT NULL DEFAULT '',
      subtitle_i18n TEXT NOT NULL DEFAULT '{}',
      editorial_story TEXT NOT NULL DEFAULT '',
      inspiration_note TEXT NOT NULL DEFAULT '',
      craft_focus TEXT NOT NULL DEFAULT '',
      hero_image TEXT NOT NULL DEFAULT '',
      secondary_image TEXT NOT NULL DEFAULT '',
      product_slugs_json TEXT NOT NULL DEFAULT '[]',
      is_prive_preview INTEGER NOT NULL DEFAULT 0,
      early_access_date TEXT NOT NULL DEFAULT '',
      published INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS countries (
      code TEXT PRIMARY KEY,
      name_en TEXT NOT NULL,
      name_i18n TEXT NOT NULL DEFAULT '{}',
      flag TEXT NOT NULL,
      currency_code TEXT NOT NULL,
      shipping_enabled INTEGER NOT NULL DEFAULT 1,
      shipping_methods_json TEXT NOT NULL DEFAULT '[]',
      processing_days_note TEXT NOT NULL DEFAULT '3-10 business days atelier preparation',
      customs_note TEXT NOT NULL DEFAULT 'Import duties and local VAT/GST are assessed by destination customs and settled by the recipient upon delivery.',
      tax_rate_percent REAL NOT NULL DEFAULT 0,
      restrictions_note TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS currencies (
      code TEXT PRIMARY KEY,
      symbol TEXT NOT NULL,
      name_i18n TEXT NOT NULL DEFAULT '{}',
      rate_from_usd REAL NOT NULL,
      adjustment_percent REAL NOT NULL DEFAULT 0,
      rounding_mode TEXT NOT NULL DEFAULT 'nearest_1',
      decimals INTEGER NOT NULL DEFAULT 0,
      enabled INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS payment_methods (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      name_i18n TEXT NOT NULL DEFAULT '{}',
      description_i18n TEXT NOT NULL DEFAULT '{}',
      supported_countries_json TEXT NOT NULL DEFAULT '["ALL"]',
      mode TEXT NOT NULL DEFAULT 'order_request',
      requires_env_key TEXT,
      enabled INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS articles (
      slug TEXT PRIMARY KEY,
      image TEXT NOT NULL,
      category_i18n TEXT NOT NULL,
      title_i18n TEXT NOT NULL,
      excerpt_i18n TEXT NOT NULL,
      body_i18n TEXT NOT NULL,
      published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      whatsapp TEXT NOT NULL DEFAULT '',
      country_code TEXT NOT NULL DEFAULT 'IN',
      preferred_language TEXT NOT NULL DEFAULT 'en',
      password_hash TEXT,
      addresses_json TEXT NOT NULL DEFAULT '[]',
      preferences_json TEXT NOT NULL DEFAULT '{}',
      notes TEXT NOT NULL DEFAULT '',
      is_prive INTEGER NOT NULL DEFAULT 0,
      prive_tier TEXT NOT NULL DEFAULT 'standard',
      early_access_opt_in INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS wishlists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      product_slug TEXT NOT NULL,
      selected_colour TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(customer_id, product_slug)
    );

    CREATE TABLE IF NOT EXISTS prive_invitations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      campaign_slug TEXT NOT NULL DEFAULT '',
      invitation_type TEXT NOT NULL DEFAULT 'Private Salon Preview',
      event_date TEXT NOT NULL DEFAULT 'By Confirmed Appointment',
      location_or_format TEXT NOT NULL DEFAULT 'Private Video Styling & Atelier Preview',
      description TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS prive_rsvps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invitation_id INTEGER NOT NULL,
      customer_email TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      whatsapp TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Requested',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(invitation_id, customer_email)
    );

    CREATE TABLE IF NOT EXISTS gift_cards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      initial_amount_usd REAL NOT NULL,
      balance_usd REAL NOT NULL,
      currency_code TEXT NOT NULL DEFAULT 'USD',
      recipient_name TEXT NOT NULL,
      recipient_email TEXT NOT NULL,
      purchaser_name TEXT NOT NULL,
      purchaser_email TEXT NOT NULL,
      message TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending_payment' CHECK(status IN ('pending_payment', 'active', 'redeemed', 'cancelled')),
      order_number TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS wholesale_leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_code TEXT UNIQUE NOT NULL,
      company_name TEXT NOT NULL,
      contact_name TEXT NOT NULL,
      email TEXT NOT NULL,
      whatsapp TEXT NOT NULL,
      country TEXT NOT NULL,
      business_type TEXT NOT NULL DEFAULT 'Boutique',
      website_or_ig TEXT NOT NULL DEFAULT '',
      product_interests_json TEXT NOT NULL DEFAULT '[]',
      estimated_qty TEXT NOT NULL DEFAULT '',
      request_catalogue INTEGER NOT NULL DEFAULT 1,
      private_label_interest INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'New' CHECK(status IN ('New', 'Under Review', 'Approved Partner', 'Declined', 'Archived')),
      partner_password_hash TEXT,
      approved_at TEXT,
      admin_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS analytics_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL DEFAULT '',
      event_type TEXT NOT NULL,
      product_slug TEXT NOT NULL DEFAULT '',
      collection_slug TEXT NOT NULL DEFAULT '',
      country_code TEXT NOT NULL DEFAULT '',
      meta_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE NOT NULL,
      customer_id INTEGER,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      country_code TEXT NOT NULL,
      address_line1 TEXT NOT NULL,
      address_line2 TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL,
      state_province TEXT NOT NULL DEFAULT '',
      postal_code TEXT NOT NULL DEFAULT '',
      language TEXT NOT NULL DEFAULT 'en',
      currency_code TEXT NOT NULL DEFAULT 'USD',
      checkout_mode TEXT NOT NULL DEFAULT 'order_request',
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'Payment Pending',
      order_status TEXT NOT NULL DEFAULT 'Order Received',
      production_status TEXT NOT NULL DEFAULT 'Awaiting Atelier Confirmation',
      quality_check_status TEXT NOT NULL DEFAULT 'Pending',
      shipping_method TEXT NOT NULL,
      carrier TEXT NOT NULL DEFAULT 'International Priority Courier',
      tracking_number TEXT NOT NULL DEFAULT '',
      subtotal_usd REAL NOT NULL,
      shipping_usd REAL NOT NULL,
      discount_usd REAL NOT NULL DEFAULT 0,
      total_usd REAL NOT NULL,
      display_currency_total TEXT NOT NULL DEFAULT '',
      packaging_option TEXT NOT NULL DEFAULT 'standard',
      gift_card_code TEXT NOT NULL DEFAULT '',
      gift_card_discount_usd REAL NOT NULL DEFAULT 0,
      gift_message TEXT NOT NULL DEFAULT '',
      customs_acknowledged INTEGER NOT NULL DEFAULT 1,
      items_json TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      history_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS bespoke_enquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_code TEXT UNIQUE NOT NULL,
      enquiry_type TEXT NOT NULL DEFAULT 'bespoke',
      customer_name TEXT NOT NULL,
      email TEXT NOT NULL,
      whatsapp TEXT NOT NULL,
      country TEXT NOT NULL,
      preferred_language TEXT NOT NULL DEFAULT 'en',
      desired_design TEXT NOT NULL DEFAULT '',
      preferred_colour TEXT NOT NULL DEFAULT '',
      size TEXT NOT NULL DEFAULT '',
      fabric_preference TEXT NOT NULL DEFAULT '',
      embellishment_preference TEXT NOT NULL DEFAULT '',
      instructions TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Received',
      follow_up_notes_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      language TEXT NOT NULL DEFAULT 'en',
      country_code TEXT NOT NULL DEFAULT 'IN',
      status TEXT NOT NULL DEFAULT 'subscribed',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS campaigns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      promo_code TEXT,
      discount_percent REAL NOT NULL DEFAULT 0,
      banner_text_i18n TEXT NOT NULL DEFAULT '{}',
      active INTEGER NOT NULL DEFAULT 0,
      start_date TEXT,
      end_date TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS verified_reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_name TEXT NOT NULL,
      location TEXT NOT NULL,
      abaya_name TEXT NOT NULL,
      quote_i18n TEXT NOT NULL,
      verified_order_ref TEXT,
      published INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_credentials (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      email TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'super_admin',
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_staff (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('super_admin', 'atelier_manager', 'client_concierge')),
      password_hash TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_email TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL DEFAULT '',
      details TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Safe idempotent schema migrations for existing SQLite databases
  const existingCols = new Set(
    (db.prepare("PRAGMA table_info(products)").all() as Array<{ name: string }>).map((c) => c.name)
  );
  const migrations: Array<[string, string]> = [
    ["collection_type", "ALTER TABLE products ADD COLUMN collection_type TEXT NOT NULL DEFAULT 'abaya'"],
    ["source_image", "ALTER TABLE products ADD COLUMN source_image TEXT"],
    ["angle_labels_json", "ALTER TABLE products ADD COLUMN angle_labels_json TEXT NOT NULL DEFAULT '[]'"],
    ["image_alts_json", "ALTER TABLE products ADD COLUMN image_alts_json TEXT NOT NULL DEFAULT '[]'"],
    ["cost_usd", "ALTER TABLE products ADD COLUMN cost_usd REAL"],
    ["suggested_retail_usd", "ALTER TABLE products ADD COLUMN suggested_retail_usd REAL"],
    ["suggested_wholesale_usd", "ALTER TABLE products ADD COLUMN suggested_wholesale_usd REAL"],
    ["wholesale_price_usd", "ALTER TABLE products ADD COLUMN wholesale_price_usd REAL"],
    ["pricing_approved", "ALTER TABLE products ADD COLUMN pricing_approved INTEGER NOT NULL DEFAULT 0"],
    ["unavailable_colours_json", "ALTER TABLE products ADD COLUMN unavailable_colours_json TEXT NOT NULL DEFAULT '[]'"],
    ["colour_images_json", "ALTER TABLE products ADD COLUMN colour_images_json TEXT NOT NULL DEFAULT '{}'"],
    ["unavailable_sizes_json", "ALTER TABLE products ADD COLUMN unavailable_sizes_json TEXT NOT NULL DEFAULT '[]'"],
    ["review_flags_json", "ALTER TABLE products ADD COLUMN review_flags_json TEXT NOT NULL DEFAULT '{}'"],
    ["source_url", "ALTER TABLE products ADD COLUMN source_url TEXT NOT NULL DEFAULT ''"],
    ["source_order_id", "ALTER TABLE products ADD COLUMN source_order_id TEXT NOT NULL DEFAULT ''"],
    ["import_batch_id", "ALTER TABLE products ADD COLUMN import_batch_id INTEGER"],
    ["import_currency", "ALTER TABLE products ADD COLUMN import_currency TEXT NOT NULL DEFAULT 'USD'"],
    ["review_reason", "ALTER TABLE products ADD COLUMN review_reason TEXT NOT NULL DEFAULT ''"],
  ];
  for (const [col, sql] of migrations) {
    if (!existingCols.has(col)) db.exec(sql);
  }

  const custCols = new Set(
    (db.prepare("PRAGMA table_info(customers)").all() as Array<{ name: string }>).map((c) => c.name)
  );
  const custMigrations: Array<[string, string]> = [
    ["preferences_json", "ALTER TABLE customers ADD COLUMN preferences_json TEXT NOT NULL DEFAULT '{}'"],
    ["prive_tier", "ALTER TABLE customers ADD COLUMN prive_tier TEXT NOT NULL DEFAULT 'standard'"],
    ["early_access_opt_in", "ALTER TABLE customers ADD COLUMN early_access_opt_in INTEGER NOT NULL DEFAULT 0"],
  ];
  for (const [col, sql] of custMigrations) {
    if (!custCols.has(col)) db.exec(sql);
  }

  const orderCols = new Set(
    (db.prepare("PRAGMA table_info(orders)").all() as Array<{ name: string }>).map((c) => c.name)
  );
  const orderMigrations: Array<[string, string]> = [
    ["packaging_option", "ALTER TABLE orders ADD COLUMN packaging_option TEXT NOT NULL DEFAULT 'standard'"],
    ["gift_card_code", "ALTER TABLE orders ADD COLUMN gift_card_code TEXT NOT NULL DEFAULT ''"],
    ["gift_card_discount_usd", "ALTER TABLE orders ADD COLUMN gift_card_discount_usd REAL NOT NULL DEFAULT 0"],
    ["gift_message", "ALTER TABLE orders ADD COLUMN gift_message TEXT NOT NULL DEFAULT ''"],
  ];
  for (const [col, sql] of orderMigrations) {
    if (!orderCols.has(col)) db.exec(sql);
  }

  const enqCols = new Set(
    (db.prepare("PRAGMA table_info(bespoke_enquiries)").all() as Array<{ name: string }>).map((c) => c.name)
  );
  const enqMigrations: Array<[string, string]> = [
    ["product_category", "ALTER TABLE bespoke_enquiries ADD COLUMN product_category TEXT NOT NULL DEFAULT 'Abaya Couture'"],
    ["measurements_json", "ALTER TABLE bespoke_enquiries ADD COLUMN measurements_json TEXT NOT NULL DEFAULT '{}'"],
    ["inspiration_image_url", "ALTER TABLE bespoke_enquiries ADD COLUMN inspiration_image_url TEXT NOT NULL DEFAULT ''"],
  ];
  for (const [col, sql] of enqMigrations) {
    if (!enqCols.has(col)) db.exec(sql);
  }

  // Upgrade older products table CHECK constraint to allow kaftan + contemporary-luxury-abayas categories
  const tableDef = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'products'").get() as
    | { sql: string }
    | undefined;
  if (tableDef?.sql && (!tableDef.sql.includes("hand-beaded-kaftans") || !tableDef.sql.includes("contemporary-luxury-abayas"))) {
    db.exec("PRAGMA foreign_keys = OFF;");
    db.exec("BEGIN TRANSACTION;");
    try {
      db.exec(`
        CREATE TABLE products_upgraded (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          slug TEXT UNIQUE NOT NULL,
          ref_code TEXT UNIQUE NOT NULL,
          name TEXT NOT NULL,
          name_i18n TEXT NOT NULL DEFAULT '{}',
          price_usd REAL NOT NULL,
          description TEXT NOT NULL,
          description_i18n TEXT NOT NULL DEFAULT '{}',
          colour TEXT NOT NULL,
          highlight TEXT NOT NULL DEFAULT '',
          fabric TEXT NOT NULL DEFAULT '',
          fabric_i18n TEXT NOT NULL DEFAULT '{}',
          embroidery_details TEXT NOT NULL DEFAULT '',
          beading_details TEXT NOT NULL DEFAULT '',
          care_instructions TEXT NOT NULL DEFAULT '',
          details_json TEXT NOT NULL DEFAULT '[]',
          collection_type TEXT NOT NULL DEFAULT 'abaya' CHECK(collection_type IN ('abaya', 'kaftan')),
          category TEXT NOT NULL CHECK(category IN (
            'handbeaded', 'crystal-lace', 'collar-coat', 'bridal', 'contemporary-luxury-abayas',
            'hand-beaded-kaftans', 'crystal-embellished-kaftans', 'luxury-evening-kaftans', 'bridal-kaftans', 'minimalist-kaftans'
          )),
          factual_badge TEXT,
          is_new_arrival INTEGER NOT NULL DEFAULT 0,
          images_json TEXT NOT NULL DEFAULT '[]',
          video_url TEXT,
          video_poster TEXT,
          stock_status TEXT NOT NULL DEFAULT 'made_to_order',
          stock_quantity INTEGER NOT NULL DEFAULT 0,
          is_made_to_order INTEGER NOT NULL DEFAULT 1,
          production_lead_time TEXT NOT NULL DEFAULT '7-10 business days',
          weight_kg REAL NOT NULL DEFAULT 1.2,
          available_colours_json TEXT NOT NULL DEFAULT '[]',
          available_sizes_json TEXT NOT NULL DEFAULT '[]',
          customisation_json TEXT NOT NULL DEFAULT '{}',
          seo_title TEXT NOT NULL DEFAULT '',
          seo_description TEXT NOT NULL DEFAULT '',
          published INTEGER NOT NULL DEFAULT 1,
          sort_order INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now')),
          source_image TEXT,
          angle_labels_json TEXT NOT NULL DEFAULT '[]',
          image_alts_json TEXT NOT NULL DEFAULT '[]',
          unavailable_colours_json TEXT NOT NULL DEFAULT '[]',
          colour_images_json TEXT NOT NULL DEFAULT '{}',
          unavailable_sizes_json TEXT NOT NULL DEFAULT '[]',
          cost_usd REAL,
          suggested_retail_usd REAL,
          suggested_wholesale_usd REAL,
          wholesale_price_usd REAL,
          pricing_approved INTEGER NOT NULL DEFAULT 0,
          review_flags_json TEXT NOT NULL DEFAULT '{}',
          source_url TEXT NOT NULL DEFAULT '',
          source_order_id TEXT NOT NULL DEFAULT '',
          import_batch_id INTEGER,
          import_currency TEXT NOT NULL DEFAULT 'USD',
          review_reason TEXT NOT NULL DEFAULT ''
        );
        INSERT INTO products_upgraded (
          id, slug, ref_code, name, name_i18n, price_usd, description, description_i18n,
          colour, highlight, fabric, fabric_i18n, embroidery_details, beading_details,
          care_instructions, details_json, collection_type, category, factual_badge, is_new_arrival,
          images_json, video_url, video_poster, stock_status, stock_quantity, is_made_to_order,
          production_lead_time, weight_kg, available_colours_json, available_sizes_json,
          customisation_json, seo_title, seo_description, published, sort_order, created_at, updated_at,
          source_image, angle_labels_json, image_alts_json, unavailable_colours_json, colour_images_json,
          unavailable_sizes_json, cost_usd, suggested_retail_usd, suggested_wholesale_usd,
          wholesale_price_usd, pricing_approved, review_flags_json,
          source_url, source_order_id, import_batch_id, import_currency, review_reason
        )
        SELECT
          id, slug, ref_code, name, name_i18n, price_usd, description, description_i18n,
          colour, highlight, fabric, fabric_i18n, embroidery_details, beading_details,
          care_instructions, details_json, COALESCE(collection_type, 'abaya'), category, factual_badge, is_new_arrival,
          images_json, video_url, video_poster, stock_status, stock_quantity, is_made_to_order,
          production_lead_time, weight_kg, available_colours_json, available_sizes_json,
          customisation_json, seo_title, seo_description, published, sort_order, created_at, updated_at,
          source_image, angle_labels_json, image_alts_json, unavailable_colours_json, colour_images_json,
          unavailable_sizes_json, cost_usd, suggested_retail_usd, suggested_wholesale_usd,
          wholesale_price_usd, pricing_approved, review_flags_json,
          COALESCE(source_url, ''), COALESCE(source_order_id, ''), import_batch_id, COALESCE(import_currency, 'USD'), COALESCE(review_reason, '')
        FROM products;
        DROP TABLE products;
        ALTER TABLE products_upgraded RENAME TO products;
      `);
      db.exec("COMMIT;");
    } catch (err) {
      db.exec("ROLLBACK;");
      throw err;
    } finally {
      db.exec("PRAGMA foreign_keys = ON;");
    }
  }

  seedInitialData();
}

function seedInitialData() {
  const productCount = (db.prepare("SELECT COUNT(*) as c FROM products").get() as { c: number }).c;
  if (productCount === 0) {
    const insertProduct = db.prepare(`
      INSERT INTO products (
        slug, ref_code, name, name_i18n, price_usd, description, description_i18n,
        colour, highlight, fabric, fabric_i18n, embroidery_details, beading_details,
        care_instructions, details_json, category, factual_badge, is_new_arrival,
        images_json, video_url, video_poster, stock_status, stock_quantity,
        is_made_to_order, production_lead_time, weight_kg, available_colours_json,
        available_sizes_json, customisation_json, seo_title, seo_description,
        published, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const p of GENUINE_PRODUCTS) {
      insertProduct.run(
        p.slug,
        p.refCode,
        p.name,
        JSON.stringify({ en: p.name }),
        p.priceUsd,
        p.description,
        JSON.stringify({ en: p.description }),
        p.colour,
        p.highlight,
        p.fabric,
        JSON.stringify({ en: p.fabric }),
        p.embroideryDetails,
        p.beadingDetails,
        p.careInstructions,
        JSON.stringify(p.details),
        p.category,
        p.factualBadge,
        p.isNewArrival ? 1 : 0,
        JSON.stringify(p.images),
        p.videoUrl,
        p.videoPoster,
        p.stockStatus,
        p.stockQuantity,
        p.isMadeToOrder ? 1 : 0,
        p.productionLeadTime,
        p.weightKg,
        JSON.stringify(p.availableColours),
        JSON.stringify(p.availableSizes),
        JSON.stringify(p.customisation),
        `${p.name} | MAISON SHAMIMA`,
        p.description.slice(0, 158),
        p.published ? 1 : 0,
        p.sortOrder
      );
    }
  }

  const currencyCount = (db.prepare("SELECT COUNT(*) as c FROM currencies").get() as { c: number }).c;
  if (currencyCount === 0) {
    const currencies = [
      { code: "INR", symbol: "₹", name: { en: "Indian Rupee", ar: "الروبية الهندية", fr: "Roupie indienne", es: "Rupia india", it: "Rupia indiana", de: "Indische Rupie" }, rate: 84.5, decimals: 0 },
      { code: "USD", symbol: "$", name: { en: "US Dollar", ar: "الدولار الأمريكي", fr: "Dollar américain", es: "Dólar estadounidense", it: "Dollaro statunitense", de: "US-Dollar" }, rate: 1.0, decimals: 0 },
      { code: "AED", symbol: "د.إ ", name: { en: "UAE Dirham", ar: "الدرهم الإماراتي", fr: "Dirham des Émirats", es: "Dírham EAU", it: "Dirham EAU", de: "VAE-Dirham" }, rate: 3.6725, decimals: 0 },
      { code: "SAR", symbol: "ر.س ", name: { en: "Saudi Riyal", ar: "الريال السعودي", fr: "Riyal saoudien", es: "Riyal saudí", it: "Riyal saudita", de: "Saudi-Riyal" }, rate: 3.75, decimals: 0 },
      { code: "QAR", symbol: "ر.ق ", name: { en: "Qatari Riyal", ar: "الريال القطري", fr: "Riyal qatarien", es: "Riyal catarí", it: "Riyal del Qatar", de: "Katar-Riyal" }, rate: 3.64, decimals: 0 },
      { code: "KWD", symbol: "د.ك ", name: { en: "Kuwaiti Dinar", ar: "الدينار الكويتي", fr: "Dinar koweïtien", es: "Dinar kuwaití", it: "Dinaro kuwaitiano", de: "Kuwait-Dinar" }, rate: 0.307, decimals: 2 },
      { code: "BHD", symbol: ".د.ب ", name: { en: "Bahraini Dinar", ar: "الدينار البحريني", fr: "Dinar bahreïni", es: "Dinar bareiní", it: "Dinaro del Bahrain", de: "Bahrain-Dinar" }, rate: 0.376, decimals: 2 },
      { code: "OMR", symbol: "ر.ع. ", name: { en: "Omani Rial", ar: "الريال العماني", fr: "Rial omanais", es: "Rial omaní", it: "Rial dell'Oman", de: "Oman-Rial" }, rate: 0.385, decimals: 2 },
      { code: "GBP", symbol: "£", name: { en: "British Pound", ar: "الجنيه الإسترليني", fr: "Livre sterling", es: "Libra esterlina", it: "Sterlina britannica", de: "Britisches Pfund" }, rate: 0.785, decimals: 0 },
      { code: "EUR", symbol: "€", name: { en: "Euro", ar: "اليورو", fr: "Euro", es: "Euro", it: "Euro", de: "Euro" }, rate: 0.925, decimals: 0 },
      { code: "CAD", symbol: "CA$", name: { en: "Canadian Dollar", ar: "الدولار الكندي", fr: "Dollar canadien", es: "Dólar canadiense", it: "Dollaro canadese", de: "Kanadischer Dollar" }, rate: 1.40, decimals: 0 },
      { code: "AUD", symbol: "A$", name: { en: "Australian Dollar", ar: "الدولار الأسترالي", fr: "Dollar australien", es: "Dólar australiano", it: "Dollaro australiano", de: "Australischer Dollar" }, rate: 1.54, decimals: 0 },
    ];
    const stmt = db.prepare("INSERT INTO currencies (code, symbol, name_i18n, rate_from_usd, adjustment_percent, rounding_mode, decimals, enabled) VALUES (?, ?, ?, ?, 0, ?, ?, 1)");
    for (const c of currencies) {
      stmt.run(c.code, c.symbol, JSON.stringify(c.name), c.rate, c.decimals > 0 ? "two_decimals" : "nearest_1", c.decimals);
    }
  }

  const countryCount = (db.prepare("SELECT COUNT(*) as c FROM countries").get() as { c: number }).c;
  if (countryCount === 0) {
    const countries = [
      { code: "IN", name: "India", flag: "🇮🇳", currency: "INR", enabled: 1, base: 12, perKg: 4, minDays: 3, maxDays: 6, carrier: "Insured Domestic Air Courier", customs: "Domestic dispatch within India; GST is included in applicable domestic invoices." },
      { code: "AE", name: "United Arab Emirates", flag: "🇦🇪", currency: "AED", enabled: 1, base: 28, perKg: 10, minDays: 4, maxDays: 7, carrier: "DHL Express Worldwide", customs: "UAE customs clearance & 5% VAT assessed on import if applicable; billed to recipient by carrier." },
      { code: "SA", name: "Saudi Arabia", flag: "🇸🇦", currency: "SAR", enabled: 1, base: 32, perKg: 12, minDays: 5, maxDays: 8, carrier: "DHL Express Worldwide", customs: "Saudi customs duties and 15% VAT are collected upon clearance by the courier." },
      { code: "QA", name: "Qatar", flag: "🇶🇦", currency: "QAR", enabled: 1, base: 32, perKg: 12, minDays: 5, maxDays: 8, carrier: "DHL Express Worldwide", customs: "Qatar import duties, where applicable, are collected by courier on arrival." },
      { code: "KW", name: "Kuwait", flag: "🇰🇼", currency: "KWD", enabled: 1, base: 32, perKg: 12, minDays: 5, maxDays: 8, carrier: "DHL Express Worldwide", customs: "Kuwait customs duties, where applicable, are settled by the recipient." },
      { code: "BH", name: "Bahrain", flag: "🇧🇭", currency: "BHD", enabled: 1, base: 32, perKg: 12, minDays: 5, maxDays: 8, carrier: "DHL Express Worldwide", customs: "Bahrain VAT & customs clearance fees are payable by the recipient if levied." },
      { code: "OM", name: "Oman", flag: "🇴🇲", currency: "OMR", enabled: 1, base: 32, perKg: 12, minDays: 5, maxDays: 8, carrier: "DHL Express Worldwide", customs: "Oman customs duties and VAT, if assessed, are payable upon delivery." },
      { code: "GB", name: "United Kingdom", flag: "🇬🇧", currency: "GBP", enabled: 1, base: 38, perKg: 14, minDays: 5, maxDays: 9, carrier: "DHL Express / FedEx International Priority", customs: "UK import VAT and customs duties are billed directly by the carrier prior to delivery." },
      { code: "US", name: "United States", flag: "🇺🇸", currency: "USD", enabled: 1, base: 42, perKg: 15, minDays: 5, maxDays: 9, carrier: "DHL Express / FedEx International Priority", customs: "US import regulations and any applicable duties depend on total shipment value." },
      { code: "CA", name: "Canada", flag: "🇨🇦", currency: "CAD", enabled: 1, base: 44, perKg: 15, minDays: 6, maxDays: 10, carrier: "DHL Express Worldwide", customs: "Canadian GST/HST and provincial import duties are collected by courier upon entry." },
      { code: "AU", name: "Australia", flag: "🇦🇺", currency: "AUD", enabled: 1, base: 45, perKg: 16, minDays: 6, maxDays: 10, carrier: "DHL Express Worldwide", customs: "Australian customs & GST rules apply according to current import thresholds." },
      { code: "FR", name: "France", flag: "🇫🇷", currency: "EUR", enabled: 1, base: 40, perKg: 14, minDays: 5, maxDays: 9, carrier: "DHL Express Worldwide", customs: "EU VAT and customs duties are levied upon entry into France by the carrier." },
      { code: "DE", name: "Germany", flag: "🇩🇪", currency: "EUR", enabled: 1, base: 40, perKg: 14, minDays: 5, maxDays: 9, carrier: "DHL Express Worldwide", customs: "German import VAT (Einfuhrumsatzsteuer) and duties are settled via the courier." },
      { code: "IT", name: "Italy", flag: "🇮🇹", currency: "EUR", enabled: 1, base: 40, perKg: 14, minDays: 5, maxDays: 9, carrier: "DHL Express Worldwide", customs: "Italian customs duties and VAT are billed by the carrier on arrival." },
      { code: "ES", name: "Spain", flag: "🇪🇸", currency: "EUR", enabled: 1, base: 40, perKg: 14, minDays: 5, maxDays: 9, carrier: "DHL Express Worldwide", customs: "Spanish import IVA and customs charges are collected by the courier." },
      { code: "ROW", name: "Other International Destinations", flag: "🌍", currency: "USD", enabled: 1, base: 48, perKg: 18, minDays: 7, maxDays: 14, carrier: "DHL Express / Specialist Courier (Subject to Coverage)", customs: "Delivered Duties Unpaid (DDU). Destination customs duties and taxes are the responsibility of the recipient." },
    ];
    const stmt = db.prepare(`
      INSERT INTO countries (
        code, name_en, name_i18n, flag, currency_code, shipping_enabled,
        shipping_methods_json, processing_days_note, customs_note, tax_rate_percent, restrictions_note, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    countries.forEach((c, idx) => {
      const methods = [
        {
          id: `${c.code.toLowerCase()}-express`,
          name: c.code === "IN" ? "Insured Domestic Air Courier" : "International Express Air Courier",
          carrier: c.carrier,
          baseRateUsd: c.base,
          perKgRateUsd: c.perKg,
          freeThresholdUsd: null, // Never advertise complimentary shipping unless explicitly configured by admin
          transitMinDays: c.minDays,
          transitMaxDays: c.maxDays,
          trackingIncluded: true,
        },
      ];
      stmt.run(
        c.code,
        c.name,
        JSON.stringify({ en: c.name }),
        c.flag,
        c.currency,
        c.enabled,
        JSON.stringify(methods),
        "Ready-to-dispatch pieces: 3-5 business days · Made-to-order couture: 7-14 business days (Bridal: 3-4 weeks)",
        c.customs,
        0,
        "Courier coverage excludes PO Boxes and embargoed territories.",
        idx + 1
      );
    });
  }

  const paymentCount = (db.prepare("SELECT COUNT(*) as c FROM payment_methods").get() as { c: number }).c;
  if (paymentCount === 0) {
    const methods = [
      {
        id: "atelier-order-request",
        code: "atelier_order_request",
        name: {
          en: "Direct Atelier Order Request & Invoice",
          ar: "طلب مباشر وفاتورة رسمية من الدار",
          fr: "Demande de Commande Directe & Facture Atelier",
          es: "Solicitud de Pedido Directo y Factura",
          it: "Richiesta d'Ordine Diretta e Fattura Atelier",
          de: "Direkte Atelier-Bestellanfrage & Rechnung",
        },
        desc: {
          en: "Submit your order now; our concierge confirms garment availability, final shipping rate, and issues a secure payment invoice before charge.",
          ar: "أرسلي طلبكِ الآن؛ يؤكد فريق الدار التوفر وقيمة الشحن النهائية ويرسل رابط فاتورة آمن قبل السداد.",
          fr: "Soumettez votre commande ; notre conciergerie confirme la disponibilité et les frais d'expédition avant l'envoi d'une facture sécurisée.",
          es: "Envíe su pedido; nuestro equipo confirma disponibilidad y envío antes de emitir una factura de pago segura.",
          it: "Invia la richiesta; il nostro team conferma disponibilità e spedizione prima di emettere la fattura sicura.",
          de: "Senden Sie Ihre Bestellung; unser Atelier bestätigt Verfügbarkeit und Versandkosten vor Rechnungsstellung.",
        },
        mode: "order_request",
        requiresEnv: null,
        enabled: 1,
      },
      {
        id: "bank-wire",
        code: "bank_wire",
        name: {
          en: "International Bank Wire / NEFT / IBAN",
          ar: "تحويل بنكي دولي / محلي",
          fr: "Virement Bancaire International",
          es: "Transferencia Bancaria Internacional",
          it: "Bonifico Bancario Internazionale",
          de: "Internationale Banküberweisung",
        },
        desc: {
          en: "Settled via formal MAISON SHAMIMA proforma invoice with international SWIFT or domestic Indian bank details.",
          ar: "يُسدّد عبر فاتورة رسمية من ميزون شميمة مع تفاصيل التحويل البنكي الدولي أو المحلي.",
          fr: "Règlement par facture proforma officielle avec coordonnées bancaires SWIFT.",
          es: "Liquidación mediante factura proforma oficial y datos bancarios SWIFT.",
          it: "Regolamento tramite fattura proforma ufficiale con coordinate SWIFT.",
          de: "Begleichung per offizieller Proforma-Rechnung via SWIFT-Überweisung.",
        },
        mode: "bank_transfer",
        requiresEnv: null,
        enabled: 1,
      },
      {
        id: "stripe-card",
        code: "stripe",
        name: {
          en: "Credit & Debit Cards (Stripe)",
          ar: "بطاقات الائتمان والخصم (Stripe)",
          fr: "Carte Bancaire (Stripe)",
          es: "Tarjeta de Crédito y Débito (Stripe)",
          it: "Carta di Credito e Debito (Stripe)",
          de: "Kredit- & Debitkarte (Stripe)",
        },
        desc: {
          en: "Online card gateway — requires STRIPE_SECRET_KEY environment configuration.",
          ar: "بوابة الدفع بالبطاقات — تتطلب تفعيل مفتاح Stripe.",
          fr: "Paiement par carte — nécessite la configuration STRIPE_SECRET_KEY.",
          es: "Pasarela de tarjetas — requiere configuración STRIPE_SECRET_KEY.",
          it: "Gateway carte — richiede configurazione STRIPE_SECRET_KEY.",
          de: "Kartenzahlung — erfordert STRIPE_SECRET_KEY Konfiguration.",
        },
        mode: "online_gateway",
        requiresEnv: "STRIPE_SECRET_KEY",
        enabled: 0,
      },
      {
        id: "razorpay",
        code: "razorpay",
        name: {
          en: "UPI, NetBanking & Indian Cards (Razorpay)",
          ar: "الدفع الهندي عبر Razorpay",
          fr: "Paiement Razorpay (Inde)",
          es: "Pagos Razorpay (India)",
          it: "Pagamenti Razorpay (India)",
          de: "Razorpay (Indien)",
        },
        desc: {
          en: "Online Indian gateway — requires RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET configuration.",
          ar: "بوابة الدفع في الهند — تتطلب إعداد مفاتيح Razorpay.",
          fr: "Passerelle indienne — nécessite les clés Razorpay.",
          es: "Pasarela para India — requiere claves Razorpay.",
          it: "Gateway per l'India — richiede chiavi Razorpay.",
          de: "Indisches Gateway — erfordert Razorpay-Schlüssel.",
        },
        mode: "online_gateway",
        requiresEnv: "RAZORPAY_KEY_ID",
        enabled: 0,
      },
    ];
    const stmt = db.prepare("INSERT INTO payment_methods (id, code, name_i18n, description_i18n, supported_countries_json, mode, requires_env_key, enabled, sort_order) VALUES (?, ?, ?, ?, '[\"ALL\"]', ?, ?, ?, ?)");
    methods.forEach((m, i) => stmt.run(m.id, m.code, JSON.stringify(m.name), JSON.stringify(m.desc), m.mode, m.requiresEnv, m.enabled, i + 1));
  }

  const articlesCount = (db.prepare("SELECT COUNT(*) as c FROM articles").get() as { c: number }).c;
  if (articlesCount === 0) {
    const stmt = db.prepare("INSERT INTO articles (slug, image, category_i18n, title_i18n, excerpt_i18n, body_i18n, published) VALUES (?, ?, ?, ?, ?, ?, 1)");
    for (const a of GENUINE_ARTICLES) {
      stmt.run(a.slug, a.image, JSON.stringify(a.category), JSON.stringify(a.title), JSON.stringify(a.excerpt), JSON.stringify(a.body));
    }
  }

  const upsertSetting = db.prepare("INSERT OR IGNORE INTO site_settings (key, value_json) VALUES (?, ?)");
  upsertSetting.run("announcement", JSON.stringify({
    visible: true,
    main_i18n: {
      en: "MAISON SHAMIMA — A WORLD OF ELEGANCE, DELIVERED TO YOUR DOOR.",
      ar: "ميزون شميمة — عالمٌ من الأناقة يصل إلى باب داركِ.",
      fr: "MAISON SHAMIMA — UN MONDE D'ÉLÉGANCE, LIVRÉ À VOTRE PORTE.",
      es: "MAISON SHAMIMA — UN MUNDO DE ELEGANCIA, ENTREGADO EN SU PUERTA.",
      it: "MAISON SHAMIMA — UN MONDO DI ELEGANZA, CONSEGNATO A CASA TUA.",
      de: "MAISON SHAMIMA — EINE WELT VOLLER ELEGANZ, AN IHRE TÜR GELIEFERT.",
    },
    supporting_i18n: {
      en: "WORLDWIDE SHIPPING | EXCLUSIVE ABAYA COUTURE | EXCEPTIONAL CRAFTSMANSHIP",
      ar: "شحن دولي متاح | عبايات أزياء راقية حصرية | حِرفية استثنائية",
      fr: "EXPÉDITION MONDIALE | HAUTE COUTURE ABAYA EXCLUSIVE | SAVOIR-FAIRE EXCEPTIONNEL",
      es: "ENVÍO INTERNACIONAL | ALTA COSTURA ABAYA EXCLUSIVA | ARTESANÍA EXCEPCIONAL",
      it: "SPEDIZIONE INTERNAZIONALE | ALTA MODA ABAYA ESCLUSIVA | MAESTRIA ARTIGIANALE",
      de: "WELTWEITER VERSAND | EXKLUSIVE ABAYA-COUTURE | AUSSERGEWÖHNLICHE HANDWERKSKUNST",
    },
    link: "/worldwide-shipping",
    startDate: "",
    endDate: "",
  }));

  upsertSetting.run("hero", JSON.stringify({
    headline_i18n: {
      en: "THE ART OF MODEST COUTURE.",
      ar: "فنّ الأزياء المحتشمة الراقية.",
      fr: "L'ART DE LA COUTURE MODESTE.",
      es: "EL ARTE DE LA ALTA COSTURA MODESTA.",
      it: "L'ARTE DELL'ALTA MODA MODESTA.",
      de: "DIE KUNST GEHOBENER MODEST COUTURE.",
    },
    subheadline_i18n: {
      en: "Discover exceptional abaya couture where timeless design meets the beauty of artisanal craftsmanship.",
      ar: "اكتشفي عبايات راقية استثنائية يلتقي فيها التصميم الخالد بجمال الحِرفة اليدوية.",
      fr: "Découvrez une couture abaya d'exception où le design intemporel rencontre la beauté du savoir-faire artisanal.",
      es: "Descubra la alta costura en abayas donde el diseño atemporal se une a la belleza de la artesanía.",
      it: "Scopri l'alta moda abaya dove il design senza tempo incontra la bellezza dell'artigianato.",
      de: "Entdecken Sie außergewöhnliche Abaya-Couture, in der zeitloses Design auf kunstvolle Handarbeit trifft.",
    },
    ctaPrimary_i18n: {
      en: "EXPLORE THE COLLECTION",
      ar: "استكشفي المجموعة",
      fr: "EXPLORER LA COLLECTION",
      es: "EXPLORAR LA COLECCIÓN",
      it: "ESPLORA LA COLLEZIONE",
      de: "KOLLEKTION ENTDECKEN",
    },
    ctaSecondary_i18n: {
      en: "DISCOVER BESPOKE",
      ar: "اكتشفي التفصيل الخاص",
      fr: "DÉCOUVRIR LE SUR-MESURE",
      es: "DESCUBRIR A MEDIDA",
      it: "SCOPRI IL SU MISURA",
      de: "MAẞANFERTIGUNG ENTDECKEN",
    },
    posterUrl: "/assets/videos/hero-campaign-poster.jpg",
    videoUrl: "/assets/videos/hero-campaign-desktop.mp4",
    desktopImage: "/src/assets/images/hero_main_desktop_1796655988385.jpg",
    mobileImage: "/src/assets/images/hero_main_mobile_1796655988807.jpg",
  }));

  upsertSetting.run("banners", JSON.stringify([
    {
      key: "main_campaign",
      code: "A",
      eyebrow: "MAISON SHAMIMA · شَمِيمَة",
      title: "THE ART OF MODEST COUTURE.",
      subtitle: "Discover exceptional abayas and kaftans where refined design meets the beauty of artisanal craftsmanship.",
      ctaLabel: "EXPLORE THE COLLECTION",
      ctaTo: "/collection",
      desktopImage: "/src/assets/images/hero_main_desktop_1796655988385.jpg",
      mobileImage: "/src/assets/images/hero_main_mobile_1796655988807.jpg",
      alt: "MAISON SHAMIMA main brand campaign beneath monumental stone colonnade",
    },
    {
      key: "abaya_collection",
      code: "B",
      eyebrow: "ATELIER ARCHIVE",
      title: "THE ABAYA COLLECTION",
      subtitle: "Architectural Korean Nidha, crystal-set French lace, and tailored coats conceived with timeless discipline.",
      ctaLabel: "Explore Abayas",
      ctaTo: "/collection",
      desktopImage: "/src/assets/images/banner_abaya_campaign_1796655988768.jpg",
      mobileImage: "/assets/products/yalwa-luxury-lace-abaya-set.jpg",
      alt: "MAISON SHAMIMA Abaya Collection editorial study in travertine gallery",
    },
    {
      key: "kaftan_collection",
      code: "C",
      eyebrow: "DISTINCT COUTURE LINE",
      title: "THE KAFTAN COLLECTION",
      subtitle: "An expression of elegance, artistry and timeless craftsmanship across flowing silks and mineral hues.",
      ctaLabel: "Explore Kaftans",
      ctaTo: "/kaftans",
      desktopImage: "/src/assets/images/kaftan_collection_hero_1796631338591.jpg",
      mobileImage: "/assets/imported/tasnim-fuchsia-kaftan-with-wide-sleeves-1796632916-21-1.jpg",
      alt: "MAISON SHAMIMA Kaftan Collection luxury campaign editorial",
    },
    {
      key: "new_arrivals",
      code: "D",
      eyebrow: "NEW SEASON EDIT",
      title: "NEW ARRIVALS",
      subtitle: "Newly released atelier editions with hand-placed pearl embroidery and luminous capelet movement.",
      ctaLabel: "View New Arrivals",
      ctaTo: "/new-arrivals",
      desktopImage: "/src/assets/images/maison_model_banner_1796404218737.jpg",
      mobileImage: "/assets/products/fairouz-pearl-satin-open-abaya.jpg",
      alt: "MAISON SHAMIMA New Arrivals editorial lookbook",
    },
    {
      key: "signature_craftsmanship",
      code: "E",
      eyebrow: "SAVOIR-FAIRE",
      title: "SIGNATURE CRAFTSMANSHIP",
      subtitle: "Tambour needlework, Japanese glass seed beads, and crystal motifs stitched by hand on natural silk foundations.",
      ctaLabel: "Discover Craftsmanship",
      ctaTo: "/campaigns/art-of-hand-beading",
      desktopImage: "/src/assets/images/banner_craftsmanship_1796655992485.jpg",
      mobileImage: "/assets/products/fairouz-pearl-satin-detail.jpg",
      alt: "Hand-embroidered Japanese glass beads and pearls on couture tambour frame",
    },
    {
      key: "maison_prive",
      code: "F",
      eyebrow: "BY APPOINTMENT",
      title: "MAISON PRIVÉ",
      subtitle: "Private collection previews, personal styling guidance, saved preferences, and bespoke consultations.",
      ctaLabel: "ENTER MAISON PRIVÉ",
      ctaTo: "/prive",
      desktopImage: "/src/assets/images/maison_salon_showcase_1796404219340.jpg",
      mobileImage: "/src/assets/images/ivory_pendant_studio_1796487896510.jpg",
      alt: "MAISON PRIVÉ private couture salon and brass garment rails",
    },
    {
      key: "bespoke_couture",
      code: "G",
      eyebrow: "PRIVATE COMMISSION",
      title: "BESPOKE COUTURE",
      subtitle: "Commission an individual silhouette tailored to your exact proportions, shade preference, and crystal density.",
      ctaLabel: "DISCOVER BESPOKE",
      ctaTo: "/bespoke",
      desktopImage: "/src/assets/images/banner_bespoke_atelier_1796655992333.jpg",
      mobileImage: "/assets/products/nura-crystal-veil-bridal-abaya.jpg",
      alt: "Bespoke Couture private fitting studio with draped silk and fabric swatches",
    },
    {
      key: "bridal_evening",
      code: "H",
      eyebrow: "CEREMONIAL & NOCTURNAL",
      title: "BRIDAL & EVENING EDIT",
      subtitle: "Luminous alabaster bridal capes and obsidian pearl reception silhouettes crafted for sacred milestones.",
      ctaLabel: "Explore Bridal & Evening",
      ctaTo: "/campaigns/bridal-collection",
      desktopImage: "/src/assets/images/banner_bridal_evening_1796655991725.jpg",
      mobileImage: "/assets/products/collection-bridal-abayas.png",
      alt: "Bridal & Evening Couture inside candlelit travertine and black marble salon",
    },
  ]));

  upsertSetting.run("contact", JSON.stringify({
    brandName: "MAISON SHAMIMA",
    arabicName: "شَمِيمَة",
    tagline: "THE ART OF MODEST COUTURE.",
    email: "concierge@maisonshamima.com",
    phone: "+91 88281 54785",
    whatsappNumber: "918828154785",
    atelierLocation: "Mumbai Atelier, India · Serving Clients Worldwide",
    businessHours: "Monday – Saturday, 10:00 – 19:00 IST",
    instagramUrl: "https://instagram.com/maisonshamima",
    tiktokUrl: "https://tiktok.com/@maisonshamima",
  }));

  upsertSetting.run("policies", JSON.stringify({
    about: {
      title: "About MAISON SHAMIMA",
      body: "MAISON SHAMIMA (شَمِيمَة) is an international luxury modest couture house dedicated exclusively to the art of the abaya. From our Mumbai atelier, master embroiderers and tailors work with Japanese glass beads, faceted crystals, silk-crepe, and premium Nidha fabrics to craft four distinct collections: Hand-Beaded Abayas, Crystal Lace Abayas, Collar & Coat Abayas, and Bridal Abayas. Every garment is produced with measured restraint, architectural drape, and bespoke personalisation for discerning clients worldwide.",
    },
    worldwide_shipping: {
      title: "Worldwide Shipping",
      body: "MAISON SHAMIMA dispatches to enabled destinations across Asia, the Middle East, Europe, North America, and Oceania via insured international express couriers and domestic air freight. Processing takes 3–5 business days for ready-to-dispatch pieces, 7–14 business days for made-to-order couture, and 3–4 weeks for bridal creations. Every shipment includes full tracking. All international orders ship Delivered Duties Unpaid (DDU); destination customs duties and VAT/GST are assessed locally upon import.",
    },
    returns_exchanges: {
      title: "Returns & Exchanges",
      body: "Unworn, unaltered standard-size pieces may be requested for return or exchange within 14 days of delivery in their original MAISON SHAMIMA garment packaging with tags intact. Because bespoke sizing, custom colourways, and custom crystal placements are crafted specifically to your commission, bespoke and custom-length abayas are final sale unless an atelier defect is present. Return courier charges depend on destination and reason for return.",
    },
    privacy: {
      title: "Privacy Policy",
      body: "MAISON SHAMIMA collects only the personal information required to fulfil your couture orders, bespoke consultations, and private-client communications. Customer addresses, measurement profiles, and contact details are stored securely and never sold or shared with unauthorised third parties. Payment card processing, where enabled, is handled exclusively by certified payment processors; raw card numbers are never stored on our servers.",
    },
    terms: {
      title: "Terms & Conditions",
      body: "All creations presented by MAISON SHAMIMA are subject to fabric and embellishment availability. Displayed currency conversions are calculated from our base pricing for convenience; the final payable currency and total are confirmed transparently at checkout and on your official invoice. Custom orders enter production once measurements and order confirmation are approved.",
    },
    payment_info: {
      title: "Payment Information",
      body: "Depending on your selected destination and current gateway activation, orders may be placed via Direct Atelier Order Request & Invoice, International Bank Wire / SWIFT transfer, or enabled online card gateways. Where Direct Atelier Order Request is selected, no charge occurs until our concierge confirms garment availability, final shipping charges, and issues an official payment link or invoice.",
    },
    size_guide: {
      title: "Abaya Size Guide",
      body: "MAISON SHAMIMA abayas are tailored by garment length in inches (52 to 60) paired with relaxed, flowing couture proportions (XS/52, S/54, M/56, L/58, XL/60). Measure vertically from the highest shoulder point down to your preferred hem allowance with shoes. Custom lengths, petite/tall proportions, and sleeve tailoring are available on every creation.",
    },
    product_care: {
      title: "Product Care",
      body: "Due to delicate hand-beading, faceted crystals, and fine silk or Nidha weaves, all MAISON SHAMIMA abayas require specialist luxury dry cleaning only. Never machine wash, wring, or tumble dry. Steam lightly from the inside on low temperature with a protective cloth, and store suspended inside the supplied breathable cotton garment bag.",
    },
  }));

  upsertSetting.run("films", JSON.stringify(GENUINE_FILMS));
  upsertSetting.run("swatches", JSON.stringify(GENUINE_SWATCHES));
  upsertSetting.run("translations_overrides", JSON.stringify({}));

  // Ensure new swatch shades exist even on pre-existing databases
  const extraImportedSwatches = [
    { name: "Pink", hex: "#E5A5B2", family: "Pink Collection" },
    { name: "Soft Pink", hex: "#F0C5CF", family: "Pink Collection" },
    { name: "Nude Pink", hex: "#DFB8B4", family: "Pink Collection" },
    { name: "Fuchsia", hex: "#D81B60", family: "Pink Collection" },
    { name: "Fuchsia & White", hex: "#D81B60", family: "Pink Collection", gradient: "linear-gradient(135deg, #D81B60 55%, #FFFFFF 55%)" },
    { name: "White & Pink", hex: "#F7D9E0", family: "Pink Collection", gradient: "linear-gradient(135deg, #FFFFFF 55%, #E5A5B2 55%)" },
    { name: "Blush Satin", hex: "#EBD0CD", family: "Pink Collection" },
    { name: "Blush Mauve", hex: "#D1A9B3", family: "Purple Collection" },
    { name: "Aubergine", hex: "#472137", family: "Purple Collection" },
    { name: "Lavender & Off-White", hex: "#C2B4D6", family: "Purple Collection", gradient: "linear-gradient(135deg, #C2B4D6 55%, #FAF7F2 55%)" },
    { name: "Saffron Yellow", hex: "#F3D152", family: "Jewel & Atelier Tones" },
    { name: "Mustard & Aqua", hex: "#C99A2E", family: "Jewel & Atelier Tones", gradient: "linear-gradient(135deg, #C99A2E 55%, #4FB5B8 55%)" },
    { name: "Dusky Blue", hex: "#6B86A3", family: "Blue Collection" },
    { name: "Light Blue", hex: "#A3C2DC", family: "Blue Collection" },
    { name: "Pastel Blue", hex: "#9EC3DE", family: "Blue Collection" },
    { name: "Powder Blue", hex: "#9CB7CE", family: "Blue Collection" },
    { name: "Blue & White", hex: "#4D7DA8", family: "Blue Collection", gradient: "linear-gradient(135deg, #4D7DA8 55%, #FFFFFF 55%)" },
    { name: "White & Teal", hex: "#2A7A7E", family: "Blue Collection", gradient: "linear-gradient(135deg, #FFFFFF 55%, #2A7A7E 55%)" },
    { name: "Pastel Green", hex: "#B7D5C4", family: "Green Collection" },
    { name: "Pastel Green & White", hex: "#B7D5C4", family: "Green Collection", gradient: "linear-gradient(135deg, #B7D5C4 55%, #FFFFFF 55%)" },
    { name: "Nude", hex: "#D7B9A4", family: "Classic Neutrals" },
    { name: "Off-White", hex: "#F7F4EB", family: "Classic Neutrals" },
    { name: "Black & White", hex: "#14120F", family: "Classic Neutrals", gradient: "linear-gradient(135deg, #14120F 55%, #FFFFFF 55%)" },
  ];
  const swatchesRow = db.prepare("SELECT value_json FROM site_settings WHERE key = 'swatches'").get() as { value_json: string } | undefined;
  if (swatchesRow) {
    try {
      const currentSwatches = JSON.parse(swatchesRow.value_json) as Array<{ name: string; hex: string; family: string; gradient?: string }>;
      const existingNames = new Set(currentSwatches.map((s) => s.name.toLowerCase()));
      let added = false;
      for (const sw of [...EXTRA_COUTURE_SWATCHES, ...EXTRA_KAFTAN_SWATCHES, ...extraImportedSwatches]) {
        if (!existingNames.has(sw.name.toLowerCase())) {
          currentSwatches.push(sw);
          added = true;
        }
      }
      if (added) {
        db.prepare("UPDATE site_settings SET value_json = ?, updated_at = datetime('now') WHERE key = 'swatches'")
          .run(JSON.stringify(currentSwatches));
      }
    } catch {
      // Ignore parse fallback
    }
  }

  // Idempotently seed all 14 uploaded couture designs strictly as UNPUBLISHED DRAFTS (published = 0)
  const insertDraft = db.prepare(`
    INSERT OR IGNORE INTO products (
      slug, ref_code, name, name_i18n, price_usd, suggested_retail_usd, suggested_wholesale_usd,
      wholesale_price_usd, cost_usd, pricing_approved, description, description_i18n,
      colour, highlight, fabric, fabric_i18n, embroidery_details, beading_details,
      care_instructions, details_json, category, factual_badge, is_new_arrival,
      source_image, images_json, angle_labels_json, image_alts_json,
      stock_status, stock_quantity, is_made_to_order, production_lead_time, weight_kg,
      available_colours_json, unavailable_colours_json, colour_images_json,
      available_sizes_json, unavailable_sizes_json, customisation_json,
      seo_title, seo_description, review_flags_json, published, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
  `);

  for (const d of UPLOADED_DRAFT_PRODUCTS) {
    insertDraft.run(
      d.slug,
      d.refCode,
      d.name,
      JSON.stringify(d.nameI18n),
      d.priceUsd,
      d.suggestedRetailUsd,
      d.suggestedWholesaleUsd,
      d.wholesalePriceUsd,
      d.costUsd,
      d.description,
      JSON.stringify(d.descriptionI18n),
      d.colour,
      d.highlight,
      d.fabric,
      JSON.stringify({ en: d.fabric }),
      d.embroideryDetails,
      d.beadingDetails,
      d.careInstructions,
      JSON.stringify(d.details),
      d.category,
      d.factualBadge,
      d.isNewArrival ? 1 : 0,
      d.sourceImage,
      JSON.stringify(d.images),
      JSON.stringify(d.angleLabels),
      JSON.stringify(d.imageAlts),
      d.stockStatus,
      d.stockQuantity,
      d.isMadeToOrder ? 1 : 0,
      d.productionLeadTime,
      d.weightKg,
      JSON.stringify(d.availableColours),
      JSON.stringify(d.unavailableColours),
      JSON.stringify({}),
      JSON.stringify(d.availableSizes),
      JSON.stringify(d.unavailableSizes),
      JSON.stringify({
        supportsCustomColour: true,
        embellishmentOptions: ["Original Atelier Placement"],
        sleeveOptions: ["Original Couture Silhouette"],
        lengthOptions: ["Standard Atelier Length", "Custom Petite / Tall"],
      }),
      d.seoTitle,
      d.seoDescription,
      JSON.stringify(d.reviewFlags),
      d.sortOrder
    );
  }

  // Idempotently seed all 12 uploaded luxury Kaftan Collection creations (published = 1)
  const insertKaftan = db.prepare(`
    INSERT OR IGNORE INTO products (
      slug, ref_code, collection_type, name, name_i18n, price_usd, suggested_retail_usd, suggested_wholesale_usd,
      wholesale_price_usd, cost_usd, pricing_approved, description, description_i18n,
      colour, highlight, fabric, fabric_i18n, embroidery_details, beading_details,
      care_instructions, details_json, category, factual_badge, is_new_arrival,
      source_image, images_json, angle_labels_json, image_alts_json,
      stock_status, stock_quantity, is_made_to_order, production_lead_time, weight_kg,
      available_colours_json, unavailable_colours_json, colour_images_json,
      available_sizes_json, unavailable_sizes_json, customisation_json,
      seo_title, seo_description, review_flags_json, published, sort_order
    ) VALUES (?, ?, 'kaftan', ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);

  for (const k of KAFTAN_COLLECTION_PRODUCTS) {
    insertKaftan.run(
      k.slug,
      k.refCode,
      k.name,
      JSON.stringify(k.nameI18n),
      k.priceUsd,
      k.suggestedRetailUsd,
      k.suggestedWholesaleUsd,
      k.wholesalePriceUsd,
      k.costUsd,
      k.description,
      JSON.stringify(k.descriptionI18n),
      k.colour,
      k.highlight,
      k.fabric,
      JSON.stringify({ en: k.fabric }),
      k.embroideryDetails,
      k.beadingDetails,
      k.careInstructions,
      JSON.stringify(k.details),
      k.category,
      k.factualBadge,
      k.isNewArrival ? 1 : 0,
      k.sourceImage,
      JSON.stringify(k.images),
      JSON.stringify(k.angleLabels),
      JSON.stringify(k.imageAlts),
      k.stockStatus,
      k.stockQuantity,
      k.isMadeToOrder ? 1 : 0,
      k.productionLeadTime,
      k.weightKg,
      JSON.stringify(k.availableColours),
      JSON.stringify(k.unavailableColours),
      JSON.stringify({}),
      JSON.stringify(k.availableSizes),
      JSON.stringify(k.unavailableSizes),
      JSON.stringify({
        supportsCustomColour: true,
        embellishmentOptions: ["Original Atelier Placement"],
        sleeveOptions: ["Original Couture Silhouette"],
        lengthOptions: ["Standard Atelier Length", "Custom Petite / Tall"],
      }),
      k.seoTitle,
      k.seoDescription,
      JSON.stringify(k.reviewFlags),
      k.sortOrder
    );
  }

  // Idempotently seed the 7 Curated Collection Campaigns
  const insertCampaign = db.prepare(`
    INSERT OR IGNORE INTO collection_campaigns (
      slug, title, title_i18n, subtitle, subtitle_i18n, editorial_story,
      inspiration_note, craft_focus, hero_image, secondary_image,
      product_slugs_json, is_prive_preview, early_access_date, published, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const camp of INITIAL_COLLECTION_CAMPAIGNS) {
    insertCampaign.run(
      camp.slug,
      camp.title,
      JSON.stringify(camp.titleI18n),
      camp.subtitle,
      JSON.stringify(camp.subtitleI18n),
      camp.editorialStory,
      camp.inspirationNote,
      camp.craftFocus,
      camp.heroImage,
      camp.secondaryImage,
      JSON.stringify(camp.productSlugs),
      camp.isPrivePreview ? 1 : 0,
      camp.earlyAccessDate,
      camp.published ? 1 : 0,
      camp.sortOrder
    );
  }

  // Seed Privé Salon preview options only if table is empty (admin-editable)
  const existingInvites = (db.prepare("SELECT COUNT(*) as c FROM prive_invitations").get() as { c: number }).c;
  if (existingInvites === 0) {
    const insertInvite = db.prepare(`
      INSERT INTO prive_invitations (title, campaign_slug, invitation_type, event_date, location_or_format, description, active)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `);
    insertInvite.run(
      "Exclusive Limited Editions — Private Salon Walkthrough",
      "exclusive-limited-editions",
      "Private Video & Salon Consultation",
      "By Confirmed Appointment",
      "Private Virtual Fitting or Delhi NCR Atelier",
      "Dedicated styling walkthrough of small-batch silk and crystal-embellished creations with length, sleeve, and shade-dyeing consultation."
    );
    insertInvite.run(
      "Bridal Trousseau & Ceremonial Styling Desk",
      "bridal-collection",
      "Bespoke Bridal Consultation",
      "By Confirmed Appointment",
      "One-to-One Couture Desk",
      "Private preview of alabaster, pearl-capelet, and bridal kaftan silhouettes with custom veil and train calibration."
    );
  }

  // Attach verified matching product videos cleanly (non-destructive if already set)
  db.prepare(`
    UPDATE products SET
      video_url = '/assets/aistudio/e390e7ecc20eb491cd73358c37c37a30_720w_285533c3.mp4',
      video_poster = COALESCE(NULLIF(video_poster, ''), '/assets/video-posters/v1_muse.jpg')
    WHERE slug = 'firdous-ivory-botanical-gold-coat-kaftan' AND (video_url IS NULL OR video_url = '')
  `).run();
  db.prepare(`
    UPDATE products SET
      video_url = '/assets/aistudio/savefromins.com_Fuchsia_abaya_dress_exuding_elegance_and_sophistication__A_crepe_abaya_in_striking_fuchsia_hue._Elaborate_golden_embroidery_graces_the_neckline_and_chest._Wide_sleeves_enhance_its_flowing_silhouette_8de2483f.mp4',
      video_poster = COALESCE(NULLIF(video_poster, ''), '/assets/video-posters/v6_fuchsia.jpg')
    WHERE slug IN ('gulbahar-fuchsia-gold-tassel-kaftan', 'tasnim-fuchsia-kaftan-with-wide-sleeves') AND (video_url IS NULL OR video_url = '')
  `).run();
}

export function logAudit(actorEmail: string, actorRole: string, action: string, entityType: string, entityId = "", details = "") {
  try {
    db.prepare("INSERT INTO audit_logs (actor_email, actor_role, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?, ?)")
      .run(actorEmail, actorRole, action, entityType, String(entityId), details);
  } catch {
    // Non-blocking audit log fallback
  }
}
