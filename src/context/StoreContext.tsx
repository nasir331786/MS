import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { LANGUAGE_META, TRANSLATIONS } from "../i18n/translations";
import type {
  BagItem,
  CountryConfig,
  CurrencyConfig,
  Product,
  StorefrontPayload,
  SupportedLanguage,
} from "../types";

const LANG_CODES: SupportedLanguage[] = ["en", "ar", "fr", "es", "it", "de"];

function detectBrowserLanguage(): SupportedLanguage {
  if (typeof navigator === "undefined") return "en";
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const raw of langs) {
    const base = raw?.slice(0, 2).toLowerCase() as SupportedLanguage;
    if (LANG_CODES.includes(base)) return base;
  }
  return "en";
}

function detectTimezoneCountry(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    if (/Kolkata|Calcutta|Mumbai|Delhi/i.test(tz)) return "IN";
    if (/Dubai/i.test(tz)) return "AE";
    if (/Riyadh/i.test(tz)) return "SA";
    if (/Qatar/i.test(tz)) return "QA";
    if (/Kuwait/i.test(tz)) return "KW";
    if (/Bahrain/i.test(tz)) return "BH";
    if (/Muscat/i.test(tz)) return "OM";
    if (/London/i.test(tz)) return "GB";
    if (/Paris/i.test(tz)) return "FR";
    if (/Berlin/i.test(tz)) return "DE";
    if (/Rome/i.test(tz)) return "IT";
    if (/Madrid/i.test(tz)) return "ES";
    if (/Toronto|Vancouver/i.test(tz)) return "CA";
    if (/Sydney|Melbourne/i.test(tz)) return "AU";
    if (/America\//i.test(tz)) return "US";
  } catch {
    // Fallback
  }
  return "IN";
}

export function stripLangPrefix(pathname: string): { lang: SupportedLanguage | null; cleanPath: string } {
  const match = /^\/(ar|fr|es|it|de)(\/.*)?$/.exec(pathname);
  if (match) {
    return { lang: match[1] as SupportedLanguage, cleanPath: match[2] || "/" };
  }
  return { lang: null, cleanPath: pathname || "/" };
}

export function buildLocalizedPath(cleanPath: string, lang: SupportedLanguage): string {
  const normalized = cleanPath.startsWith("/") ? cleanPath : `/${cleanPath}`;
  if (lang === "en") return normalized;
  if (normalized === "/") return `/${lang}`;
  return `/${lang}${normalized}`;
}

interface StoreContextValue {
  storefront: StorefrontPayload | null;
  loading: boolean;
  error: string | null;
  refreshStorefront: () => Promise<void>;
  language: SupportedLanguage;
  dir: "ltr" | "rtl";
  recommendedLanguage: SupportedLanguage | null;
  setLanguage: (lang: SupportedLanguage, options?: { manual?: boolean }) => void;
  dismissLanguageRecommendation: () => void;
  countryCode: string;
  country: CountryConfig | null;
  setCountryCode: (code: string) => void;
  currencyCode: string;
  currency: CurrencyConfig | null;
  setCurrencyCode: (code: string) => void;
  formatPrice: (usdAmount: number) => string;
  convertUsd: (usdAmount: number) => number;
  t: (key: string) => string;
  localize: (map: Record<string, string> | undefined, fallback?: string) => string;
  localizePath: (path: string) => string;
  bag: BagItem[];
  bagCount: number;
  bagSubtotalUsd: number;
  bagWeightKg: number;
  bagDrawerOpen: boolean;
  setBagDrawerOpen: (open: boolean) => void;
  addToBag: (product: Product, opts: { size: string; colour: string; quantity?: number; customNotes?: string }) => void;
  updateBagQty: (key: string, quantity: number) => void;
  removeFromBag: (key: string) => void;
  clearBag: () => void;
  customerToken: string | null;
  setCustomerToken: (token: string | null) => void;
  wholesaleToken: string | null;
  setWholesaleToken: (token: string | null) => void;
  wholesalePartnerName: string | null;
  setWholesalePartnerName: (name: string | null) => void;
  wishlist: string[];
  isWishlisted: (slug: string) => boolean;
  toggleWishlist: (slug: string, selectedColour?: string) => void;
  trackEvent: (
    eventType:
      | "page_view"
      | "product_view"
      | "collection_view"
      | "wishlist_add"
      | "wishlist_remove"
      | "add_to_bag"
      | "checkout_start"
      | "order_complete"
      | "whatsapp_click"
      | "wholesale_lead",
    opts?: { productSlug?: string; collectionSlug?: string; meta?: Record<string, unknown> }
  ) => void;
  sessionId: string;
  preferencesModalOpen: boolean;
  setPreferencesModalOpen: (open: boolean) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function getOrCreateSessionId(): string {
  try {
    const existing = sessionStorage.getItem("ms_sid");
    if (existing) return existing;
    const generated = `ms_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    sessionStorage.setItem("ms_sid", generated);
    return generated;
  } catch {
    return `ms_${Date.now().toString(36)}`;
  }
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const [sessionId] = useState<string>(() => getOrCreateSessionId());
  const [storefront, setStorefront] = useState<StorefrontPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [language, setLanguageState] = useState<SupportedLanguage>(() => {
    const { lang: urlLang } = stripLangPrefix(window.location.pathname);
    if (urlLang) return urlLang;
    const saved = localStorage.getItem("ms_lang") as SupportedLanguage | null;
    if (saved && LANG_CODES.includes(saved)) return saved;
    return detectBrowserLanguage();
  });

  const [recommendedLanguage, setRecommendedLanguage] = useState<SupportedLanguage | null>(() => {
    const manual = localStorage.getItem("ms_lang_manual");
    if (manual === "1") return null;
    const detected = detectBrowserLanguage();
    const { lang: urlLang } = stripLangPrefix(window.location.pathname);
    const active = urlLang || (localStorage.getItem("ms_lang") as SupportedLanguage) || "en";
    return detected !== active ? detected : null;
  });

  const [countryCode, setCountryCodeState] = useState<string>(() => {
    return localStorage.getItem("ms_country") || detectTimezoneCountry();
  });

  const [currencyCode, setCurrencyCodeState] = useState<string>(() => {
    return localStorage.getItem("ms_currency") || "USD";
  });

  const [bag, setBag] = useState<BagItem[]>(() => {
    try {
      const raw = localStorage.getItem("ms_bag");
      return raw ? (JSON.parse(raw) as BagItem[]) : [];
    } catch {
      return [];
    }
  });
  const [bagDrawerOpen, setBagDrawerOpen] = useState(false);
  const [preferencesModalOpen, setPreferencesModalOpen] = useState(false);

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem("ms_wishlist");
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  // Customer and Wholesale partner session tokens held strictly in memory
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [wholesaleToken, setWholesaleToken] = useState<string | null>(null);
  const [wholesalePartnerName, setWholesalePartnerName] = useState<string | null>(null);

  const refreshStorefront = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/storefront", {
        headers: { Accept: "application/json" },
      });
      const contentType = res.headers.get("content-type") || "";
      if (!res.ok) {
        let serverErr = "";
        if (contentType.includes("application/json")) {
          const payload = (await res.json().catch(() => null)) as { error?: string } | null;
          serverErr = payload?.error || "";
        }
        throw new Error(
          serverErr ||
            `Unable to load Maison Shamima catalogue (HTTP ${res.status}).`
        );
      }
      if (!contentType.includes("application/json")) {
        throw new Error(
          "Catalogue endpoint returned an unexpected response instead of JSON."
        );
      }
      const data = (await res.json()) as StorefrontPayload;
      setStorefront(data);

      // Ensure selected country is actually enabled; fallback to first enabled country
      setCountryCodeState((prev) => {
        const valid = data.countries.find((c) => c.code === prev);
        if (valid) return prev;
        const fallback = data.countries[0]?.code || "IN";
        localStorage.setItem("ms_country", fallback);
        return fallback;
      });

      setCurrencyCodeState((prev) => {
        const valid = data.currencies.find((c) => c.code === prev);
        if (valid) return prev;
        const countryDefault = data.countries.find((c) => c.code === (localStorage.getItem("ms_country") || "IN"))?.currencyCode;
        return countryDefault || "USD";
      });
    } catch (e) {
      setError((e as Error).message || "Failed to load Maison Shamima catalogue.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshStorefront();
  }, [refreshStorefront]);

  // Keep URL language prefix synced
  useEffect(() => {
    const { lang: urlLang } = stripLangPrefix(location.pathname);
    if (urlLang && urlLang !== language) {
      setLanguageState(urlLang);
    }
  }, [location.pathname, language]);

  const dir = useMemo(() => (language === "ar" ? "rtl" : "ltr"), [language]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
  }, [language, dir]);

  useEffect(() => {
    localStorage.setItem("ms_bag", JSON.stringify(bag));
  }, [bag]);

  useEffect(() => {
    localStorage.setItem("ms_wishlist", JSON.stringify(wishlist));
  }, [wishlist]);

  const trackEvent = useCallback(
    (
      eventType:
        | "page_view"
        | "product_view"
        | "collection_view"
        | "wishlist_add"
        | "wishlist_remove"
        | "add_to_bag"
        | "checkout_start"
        | "order_complete"
        | "whatsapp_click"
        | "wholesale_lead",
      opts?: { productSlug?: string; collectionSlug?: string; meta?: Record<string, unknown> }
    ) => {
      try {
        void fetch("/api/analytics/event", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId,
            eventType,
            productSlug: opts?.productSlug || "",
            collectionSlug: opts?.collectionSlug || "",
            countryCode,
            meta: opts?.meta || {},
          }),
          keepalive: true,
        });
      } catch {
        // Non-blocking telemetry
      }
    },
    [sessionId, countryCode]
  );

  // Track route page_view cleanly on storefront pages
  useEffect(() => {
    if (!location.pathname.startsWith("/admin")) {
      trackEvent("page_view", { meta: { path: location.pathname } });
    }
  }, [location.pathname, trackEvent]);

  // Sync wishlist with signed-in customer profile
  useEffect(() => {
    if (!customerToken) return;
    fetch("/api/account/wishlist", {
      headers: { Authorization: `Bearer ${customerToken}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((rows: Array<{ productSlug: string }> | null) => {
        if (!Array.isArray(rows)) return;
        const serverSlugs = rows.map((r) => r.productSlug);
        setWishlist((prev) => Array.from(new Set([...serverSlugs, ...prev])));
      })
      .catch(() => undefined);
  }, [customerToken]);

  const isWishlisted = useCallback((slug: string) => wishlist.includes(slug), [wishlist]);

  const toggleWishlist = useCallback(
    (slug: string, selectedColour = "") => {
      const currentlySaved = wishlist.includes(slug);
      setWishlist((prev) =>
        currentlySaved ? prev.filter((s) => s !== slug) : [slug, ...prev]
      );
      trackEvent(currentlySaved ? "wishlist_remove" : "wishlist_add", {
        productSlug: slug,
        meta: { selectedColour },
      });

      if (customerToken) {
        if (currentlySaved) {
          void fetch(`/api/account/wishlist/${encodeURIComponent(slug)}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${customerToken}` },
          });
        } else {
          void fetch("/api/account/wishlist", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${customerToken}`,
            },
            body: JSON.stringify({ productSlug: slug, selectedColour }),
          });
        }
      }
    },
    [wishlist, customerToken, trackEvent]
  );

  const setLanguage = useCallback(
    (nextLang: SupportedLanguage, options?: { manual?: boolean }) => {
      setLanguageState(nextLang);
      localStorage.setItem("ms_lang", nextLang);
      if (options?.manual !== false) {
        localStorage.setItem("ms_lang_manual", "1");
        setRecommendedLanguage(null);
      }
      const { cleanPath } = stripLangPrefix(location.pathname);
      const target = buildLocalizedPath(cleanPath, nextLang) + location.search;
      if (target !== location.pathname + location.search) {
        navigate(target);
      }
    },
    [location.pathname, location.search, navigate]
  );

  const dismissLanguageRecommendation = useCallback(() => {
    localStorage.setItem("ms_lang_manual", "1");
    setRecommendedLanguage(null);
  }, []);

  const setCountryCode = useCallback(
    (code: string) => {
      setCountryCodeState(code);
      localStorage.setItem("ms_country", code);
      const found = storefront?.countries.find((c) => c.code === code);
      if (found) {
        const hasCur = storefront?.currencies.some((cur) => cur.code === found.currencyCode);
        if (hasCur) {
          setCurrencyCodeState(found.currencyCode);
          localStorage.setItem("ms_currency", found.currencyCode);
        }
      }
    },
    [storefront]
  );

  const setCurrencyCode = useCallback((code: string) => {
    setCurrencyCodeState(code);
    localStorage.setItem("ms_currency", code);
  }, []);

  const country = useMemo(
    () => storefront?.countries.find((c) => c.code === countryCode) || storefront?.countries[0] || null,
    [storefront, countryCode]
  );

  const currency = useMemo(
    () => storefront?.currencies.find((c) => c.code === currencyCode) || storefront?.currencies.find((c) => c.code === "USD") || null,
    [storefront, currencyCode]
  );

  const convertUsd = useCallback(
    (usdAmount: number) => {
      if (!currency) return usdAmount;
      const effectiveRate = currency.rateFromUsd * (1 + (currency.adjustmentPercent || 0) / 100);
      const raw = usdAmount * effectiveRate;
      if (currency.roundingMode === "nearest_5") return Math.round(raw / 5) * 5;
      if (currency.decimals === 0) return Math.round(raw);
      return Math.round(raw * Math.pow(10, currency.decimals)) / Math.pow(10, currency.decimals);
    },
    [currency]
  );

  const formatPrice = useCallback(
    (usdAmount: number) => {
      if (!currency) return `$${Math.round(usdAmount).toLocaleString("en-US")}`;
      const val = convertUsd(usdAmount);
      const formatted = val.toLocaleString("en-US", {
        minimumFractionDigits: currency.decimals,
        maximumFractionDigits: currency.decimals,
      });
      return `${currency.symbol}${formatted}`;
    },
    [currency, convertUsd]
  );

  const t = useCallback(
    (key: string) => {
      const override = storefront?.translationsOverrides?.[language]?.[key];
      if (override) return override;
      return TRANSLATIONS[language]?.[key] || TRANSLATIONS.en[key] || key;
    },
    [language, storefront]
  );

  const localize = useCallback(
    (map: Record<string, string> | undefined, fallback = "") => {
      if (!map) return fallback;
      return map[language] || map.en || fallback;
    },
    [language]
  );

  const localizePath = useCallback(
    (cleanPath: string) => {
      const { cleanPath: stripped } = stripLangPrefix(cleanPath);
      return buildLocalizedPath(stripped, language);
    },
    [language]
  );

  const addToBag = useCallback(
    (product: Product, opts: { size: string; colour: string; quantity?: number; customNotes?: string }) => {
      const qty = Math.max(1, opts.quantity || 1);
      const key = `${product.slug}__${opts.size}__${opts.colour}`;
      setBag((prev) => {
        const idx = prev.findIndex((i) => i.key === key);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], quantity: next[idx].quantity + qty, customNotes: opts.customNotes || next[idx].customNotes };
          return next;
        }
        return [
          ...prev,
          {
            key,
            slug: product.slug,
            refCode: product.refCode,
            name: product.name,
            image: product.images[0] || "",
            priceUsd: product.priceUsd,
            weightKg: product.weightKg,
            size: opts.size,
            colour: opts.colour,
            quantity: qty,
            customNotes: opts.customNotes,
          },
        ];
      });
      trackEvent("add_to_bag", {
        productSlug: product.slug,
        meta: { size: opts.size, colour: opts.colour, quantity: qty },
      });
      setBagDrawerOpen(true);
    },
    [trackEvent]
  );

  const updateBagQty = useCallback((key: string, quantity: number) => {
    setBag((prev) =>
      quantity <= 0 ? prev.filter((i) => i.key !== key) : prev.map((i) => (i.key === key ? { ...i, quantity } : i))
    );
  }, []);

  const removeFromBag = useCallback((key: string) => {
    setBag((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const clearBag = useCallback(() => setBag([]), []);

  const bagCount = useMemo(() => bag.reduce((s, i) => s + i.quantity, 0), [bag]);
  const bagSubtotalUsd = useMemo(() => bag.reduce((s, i) => s + i.priceUsd * i.quantity, 0), [bag]);
  const bagWeightKg = useMemo(() => bag.reduce((s, i) => s + i.weightKg * i.quantity, 0), [bag]);

  return (
    <StoreContext.Provider
      value={{
        storefront,
        loading,
        error,
        refreshStorefront,
        language,
        dir,
        recommendedLanguage,
        setLanguage,
        dismissLanguageRecommendation,
        countryCode,
        country,
        setCountryCode,
        currencyCode,
        currency,
        setCurrencyCode,
        formatPrice,
        convertUsd,
        t,
        localize,
        localizePath,
        bag,
        bagCount,
        bagSubtotalUsd,
        bagWeightKg,
        bagDrawerOpen,
        setBagDrawerOpen,
        addToBag,
        updateBagQty,
        removeFromBag,
        clearBag,
        customerToken,
        setCustomerToken,
        wholesaleToken,
        setWholesaleToken,
        wholesalePartnerName,
        setWholesalePartnerName,
        wishlist,
        isWishlisted,
        toggleWishlist,
        trackEvent,
        sessionId,
        preferencesModalOpen,
        setPreferencesModalOpen,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

export { LANGUAGE_META };
