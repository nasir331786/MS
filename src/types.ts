export type SupportedLanguage = "en" | "ar" | "fr" | "es" | "it" | "de";

export type CollectionType = "abaya" | "kaftan";

export type AbayaCategory =
  | "handbeaded"
  | "crystal-lace"
  | "collar-coat"
  | "bridal"
  | "contemporary-luxury-abayas";

export type KaftanCategory =
  | "hand-beaded-kaftans"
  | "crystal-embellished-kaftans"
  | "luxury-evening-kaftans"
  | "bridal-kaftans"
  | "minimalist-kaftans";

export type ProductCategory = AbayaCategory | KaftanCategory;

export interface ProductReviewFlags {
  fabricVerified?: boolean;
  measurementsConfirmed?: boolean;
  stockConfirmed?: boolean;
  leadTimeConfirmed?: boolean;
  pricingApproved?: boolean;
  pendingNotes?: string[];
}

export interface Product {
  id: number;
  slug: string;
  refCode: string;
  collectionType: CollectionType;
  name: string;
  nameI18n: Record<string, string>;
  priceUsd: number;
  description: string;
  descriptionI18n: Record<string, string>;
  colour: string;
  highlight: string;
  fabric: string;
  fabricI18n: Record<string, string>;
  embroideryDetails: string;
  beadingDetails: string;
  careInstructions: string;
  details: string[];
  category: ProductCategory;
  factualBadge: string | null;
  isNewArrival: boolean;
  images: string[];
  angleLabels?: string[];
  sourceImage?: string | null;
  videoUrl: string | null;
  videoPoster: string | null;
  stockStatus: "in_stock" | "made_to_order" | "limited_edition" | "out_of_stock";
  stockQuantity: number;
  isMadeToOrder: boolean;
  productionLeadTime: string;
  weightKg: number;
  availableColours: string[];
  unavailableColours?: string[];
  colourImages?: Record<string, string>;
  availableSizes: string[];
  unavailableSizes?: string[];
  customisation: {
    supportsCustomColour?: boolean;
    embellishmentOptions?: string[];
    sleeveOptions?: string[];
    lengthOptions?: string[];
  };
  seoTitle: string;
  seoDescription: string;
  imageAlts?: string[];
  published: boolean;
  sortOrder: number;
  soldCount?: number;
  // Admin-only merchandising & margin fields (stripped from public storefront payload)
  costUsd?: number | null;
  suggestedRetailUsd?: number | null;
  suggestedWholesaleUsd?: number | null;
  wholesalePriceUsd?: number | null;
  pricingApproved?: boolean;
  reviewFlags?: ProductReviewFlags;
}

export interface ShippingMethod {
  id: string;
  name: string;
  carrier: string;
  baseRateUsd: number;
  perKgRateUsd: number;
  freeThresholdUsd: number | null;
  transitMinDays: number;
  transitMaxDays: number;
  trackingIncluded: boolean;
}

export interface CountryConfig {
  code: string;
  nameEn: string;
  nameI18n: Record<string, string>;
  flag: string;
  currencyCode: string;
  shippingEnabled: boolean;
  shippingMethods: ShippingMethod[];
  processingDaysNote: string;
  customsNote: string;
  taxRatePercent: number;
  restrictionsNote: string;
}

export interface CurrencyConfig {
  code: string;
  symbol: string;
  nameI18n: Record<string, string>;
  rateFromUsd: number;
  adjustmentPercent: number;
  roundingMode: string;
  decimals: number;
  updatedAt: string;
}

export interface PaymentMethodConfig {
  id: string;
  code: string;
  nameI18n: Record<string, string>;
  descriptionI18n: Record<string, string>;
  supportedCountries: string[];
  mode: string;
  envConfigured: boolean;
}

export interface EditorialArticle {
  slug: string;
  image: string;
  category: Record<string, string>;
  title: Record<string, string>;
  excerpt: Record<string, string>;
  body: Array<Record<string, string>>;
}

export interface AtelierFilm {
  id: string;
  number: string;
  title: Record<string, string>;
  shade: Record<string, string>;
  note: Record<string, string>;
  duration: string;
  category: string;
  videoUrl: string;
  posterUrl: string;
  to: string;
}

export interface FabricSwatch {
  name: string;
  hex: string;
  family: string;
  gradient?: string;
}

export interface VerifiedReview {
  id: number;
  clientName: string;
  location: string;
  abayaName: string;
  quoteI18n: Record<string, string>;
  createdAt: string;
}

export interface CollectionCampaign {
  id: number;
  slug: string;
  title: string;
  titleI18n: Record<string, string>;
  subtitle: string;
  subtitleI18n: Record<string, string>;
  editorialStory: string;
  inspirationNote: string;
  craftFocus: string;
  heroImage: string;
  secondaryImage: string;
  productSlugs: string[];
  isPrivePreview: boolean;
  earlyAccessDate: string;
  published: boolean;
  sortOrder: number;
}

export interface PriveInvitation {
  id: number;
  title: string;
  campaignSlug: string;
  invitationType: string;
  eventDate: string;
  locationOrFormat: string;
  description: string;
  active: boolean;
}

export interface CustomerPreferences {
  preferredLength?: string;
  preferredSize?: string;
  preferredColourFamily?: string;
  preferredFabric?: string;
  preferredCollection?: "abaya" | "kaftan" | "both";
  stylingNotes?: string;
}

export interface GiftCard {
  id: number;
  code: string;
  initialAmountUsd: number;
  balanceUsd: number;
  currencyCode: string;
  recipientName: string;
  recipientEmail: string;
  purchaserName: string;
  purchaserEmail: string;
  message: string;
  status: "pending_payment" | "active" | "redeemed" | "cancelled";
  orderNumber: string;
  createdAt: string;
}

export interface WholesaleLead {
  id: number;
  referenceCode: string;
  companyName: string;
  contactName: string;
  email: string;
  whatsapp: string;
  country: string;
  businessType: string;
  websiteOrIg: string;
  productInterests: string[];
  estimatedQty: string;
  requestCatalogue: boolean;
  privateLabelInterest: boolean;
  notes: string;
  status: "New" | "Under Review" | "Approved Partner" | "Declined" | "Archived";
  approvedAt: string | null;
  adminNotes: string;
  createdAt: string;
}

export interface CampaignBanner {
  key: string;
  code: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaTo: string;
  desktopImage: string;
  mobileImage: string;
  alt: string;
}

export interface StorefrontPayload {
  products: Product[];
  hasRealSalesData?: boolean;
  collectionCampaigns: CollectionCampaign[];
  priveInvitations: PriveInvitation[];
  countries: CountryConfig[];
  currencies: CurrencyConfig[];
  paymentMethods: PaymentMethodConfig[];
  articles: EditorialArticle[];
  announcement: {
    visible: boolean;
    isCurrentlyActive: boolean;
    main_i18n: Record<string, string>;
    supporting_i18n: Record<string, string>;
    link: string;
    startDate: string;
    endDate: string;
  };
  hero: {
    headline_i18n: Record<string, string>;
    subheadline_i18n: Record<string, string>;
    ctaPrimary_i18n: Record<string, string>;
    ctaSecondary_i18n: Record<string, string>;
    posterUrl: string;
    videoUrl: string;
    desktopImage?: string;
    mobileImage?: string;
  };
  banners?: CampaignBanner[];
  contact: {
    brandName: string;
    arabicName: string;
    tagline: string;
    email: string;
    phone: string;
    whatsappNumber: string;
    atelierLocation: string;
    businessHours: string;
    instagramUrl: string;
    tiktokUrl: string;
  };
  policies: Record<string, { title: string; body: string }>;
  films: AtelierFilm[];
  swatches: FabricSwatch[];
  translationsOverrides: Record<string, Record<string, string>>;
  activeCampaign: {
    id: number;
    name: string;
    hasPromoCode: boolean;
    discountPercent: number;
    bannerTextI18n: Record<string, string>;
  } | null;
  verifiedReviews: VerifiedReview[];
}

export interface BagItem {
  key: string;
  slug: string;
  refCode: string;
  name: string;
  image: string;
  priceUsd: number;
  weightKg: number;
  size: string;
  colour: string;
  quantity: number;
  customNotes?: string;
}
