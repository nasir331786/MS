import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Globe, Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { LANGUAGE_META } from "../i18n/translations";
import { stripLangPrefix, useStore } from "../context/StoreContext";
import { SafeImage } from "./SafeImage";

export const SiteHeader: React.FC = () => {
  const {
    storefront,
    language,
    setLanguage,
    country,
    currencyCode,
    t,
    localize,
    localizePath,
    bagCount,
    wishlist,
    setBagDrawerOpen,
    setPreferencesModalOpen,
    formatPrice,
  } = useStore();

  const location = useLocation();
  const { cleanPath } = stripLangPrefix(location.pathname);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !storefront) return [];
    return storefront.products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.refCode.toLowerCase().includes(q) ||
          p.fabric.toLowerCase().includes(q) ||
          p.colour.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.collectionType.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [searchQuery, storefront]);

  const navItems = [
    { label: t("navHome"), to: "/" },
    { label: t("navCollection"), to: "/collection" },
    { label: t("navKaftanCollection"), to: "/kaftans" },
    { label: t("navNewArrivals"), to: "/new-arrivals" },
    { label: t("navBespoke"), to: "/bespoke" },
    { label: t("navOurHouse"), to: "/our-story" },
    { label: t("navContact"), to: "/contact" },
  ];

  const activeLangMeta = LANGUAGE_META.find((l) => l.code === language) || LANGUAGE_META[0];

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#141210]/10">
        {/* Top Utility & Brand Wordmark Row (Collision-proof grid across 320px–1920px) */}
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 lg:h-[68px] grid grid-cols-[auto_minmax(0,1fr)_auto] lg:grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
          {/* Left Zone: Mobile Hamburger (+ Tablet Search) OR Desktop Search & Region/Language */}
          <div className="flex items-center gap-1 sm:gap-2 lg:gap-5 shrink-0 lg:min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 -ms-1 text-[#141210] hover:text-[#9C7E52] cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={t("searchTitle")}
              className="hidden md:inline-flex lg:hidden items-center justify-center w-10 h-10 text-[#1C1917] hover:text-[#9C7E52] transition-colors cursor-pointer shrink-0"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={t("searchTitle")}
              className="hidden lg:inline-flex items-center gap-2 text-[11px] tracking-[0.16em] uppercase text-[#1C1917] hover:text-[#9C7E52] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4 text-[#9C7E52]" />
              <span>Search</span>
            </button>

            <button
              type="button"
              onClick={() => setPreferencesModalOpen(true)}
              aria-label="Select country, currency, and language"
              className="hidden lg:inline-flex items-center gap-1.5 text-[11px] tracking-[0.14em] uppercase text-[#6B6257] hover:text-[#141210] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-[#9C7E52]" />
              <span>
                {activeLangMeta.shortCode} · {country?.code || "IN"} · {currencyCode}
              </span>
            </button>
          </div>

          {/* Center Brand Wordmark */}
          <Link
            to={localizePath("/")}
            className="justify-self-center flex flex-col items-center justify-center text-center min-w-0 max-w-full px-1 group"
          >
            <span className="font-serif text-[15px] min-[380px]:text-[17px] sm:text-xl md:text-2xl lg:text-[26px] tracking-[0.13em] min-[380px]:tracking-[0.18em] sm:tracking-[0.22em] lg:tracking-[0.26em] font-medium text-[#141210] whitespace-nowrap leading-none">
              MAISON SHAMIMA
            </span>
            <span className="text-[10px] sm:text-[11px] tracking-[0.12em] text-[#9C7E52] leading-none mt-1">
              شَمِيمَة
            </span>
          </Link>

          {/* Right Zone: Search (< md), Wishlist (md+), Account (md+), Shopping Bag */}
          <div className="flex items-center justify-end gap-0.5 sm:gap-2 lg:gap-5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={t("searchTitle")}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 text-[#1C1917] hover:text-[#9C7E52] transition-colors cursor-pointer shrink-0"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            <Link
              to={localizePath("/prive#wishlist")}
              aria-label="Wishlist"
              className="hidden md:inline-flex items-center justify-center gap-1.5 min-w-[40px] min-h-[40px] text-[11px] tracking-[0.16em] uppercase text-[#1C1917] hover:text-[#9C7E52] transition-colors whitespace-nowrap shrink-0"
            >
              <Heart className={`w-4 h-4 text-[#9C7E52] ${wishlist.length > 0 ? "fill-[#9C7E52]" : ""}`} />
              <span className="hidden xl:inline">Wishlist</span>
              {wishlist.length > 0 && <span className="tabular-nums">({wishlist.length})</span>}
            </Link>

            <Link
              to={localizePath("/account")}
              aria-label={t("account")}
              className="hidden md:inline-flex items-center justify-center gap-1.5 min-w-[40px] min-h-[40px] text-[11px] tracking-[0.16em] uppercase text-[#1C1917] hover:text-[#9C7E52] transition-colors whitespace-nowrap shrink-0"
            >
              <User className="w-4 h-4 text-[#9C7E52]" />
              <span className="hidden xl:inline">{t("account")}</span>
            </Link>

            <button
              type="button"
              onClick={() => setBagDrawerOpen(true)}
              aria-label={t("bag")}
              className="inline-flex items-center justify-center gap-1.5 lg:gap-2 min-h-[40px] sm:min-h-[44px] px-1.5 text-[11px] tracking-[0.14em] lg:tracking-[0.16em] uppercase text-[#141210] hover:text-[#9C7E52] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#9C7E52] shrink-0" />
              <span className="hidden lg:inline">{t("bag")}</span>
              <span className="tabular-nums font-medium">({bagCount})</span>
            </button>
          </div>
        </div>

        {/* Desktop Editorial Navigation Row */}
        <nav
          aria-label="Primary"
          className="hidden lg:flex items-center justify-center gap-6 xl:gap-8 border-t border-[#141210]/8 py-2.5 px-6 bg-white/90"
        >
          {navItems.map((item) => {
            const isActive =
              item.to === "/"
                ? cleanPath === "/"
                : item.to === "/collection"
                ? cleanPath === "/collection" || cleanPath.startsWith("/collections/")
                : item.to === "/our-story"
                ? cleanPath === "/our-story" || cleanPath === "/our-house"
                : cleanPath === item.to || cleanPath.startsWith(`${item.to}/`);
            return (
              <Link
                key={item.to}
                to={localizePath(item.to)}
                className={`text-[11px] tracking-[0.18em] uppercase pb-0.5 border-b transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? "text-[#141210] border-[#C2A477] font-medium"
                    : "text-[#1C1917]/80 border-transparent hover:text-[#9C7E52] hover:border-[#C2A477]/60"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            to={localizePath("/prive")}
            className={`text-[11px] tracking-[0.18em] uppercase pb-0.5 border-b transition-colors whitespace-nowrap shrink-0 ${
              cleanPath === "/prive"
                ? "text-[#9C7E52] border-[#C2A477] font-medium"
                : "text-[#9C7E52] border-transparent hover:border-[#C2A477]"
            }`}
          >
            MAISON PRIVÉ
          </Link>
        </nav>
      </header>

      {/* Search Overlay */}
      {searchOpen && (
        <div
          onClick={() => setSearchOpen(false)}
          className="fixed inset-0 h-dvh z-50 bg-[#0F0E0D]/80 backdrop-blur-sm flex items-start justify-center pt-16 sm:pt-20 px-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[#FAF7F2] border border-[#141210]/15 p-6 shadow-2xl animate-atelier-in"
          >
            <div className="flex items-center justify-between gap-4 border-b border-[#141210]/15 pb-3">
              <div className="flex items-center gap-3 flex-1">
                <Search className="w-4 h-4 text-[#9C7E52]" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("searchPlaceholder")}
                  className="w-full bg-transparent text-sm text-[#141210] outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="w-10 h-10 inline-flex items-center justify-center text-[#6B6257] hover:text-[#141210] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!searchQuery.trim() && (
              <div className="pt-4 flex flex-wrap gap-2">
                {[
                  { label: "Hand-Beaded Abayas", to: "/collections/handbeaded" },
                  { label: "Crystal Lace Abayas", to: "/collections/crystal-lace" },
                  { label: "Luxury Evening Kaftans", to: "/kaftans/luxury-evening-kaftans" },
                  { label: "Bridal Edit", to: "/campaigns/bridal-collection" },
                ].map((qLink) => (
                  <Link
                    key={qLink.to}
                    to={localizePath(qLink.to)}
                    onClick={() => setSearchOpen(false)}
                    className="px-3 py-1.5 bg-white border border-[#141210]/15 text-[11px] uppercase tracking-[0.12em] hover:border-[#C2A477]"
                  >
                    {qLink.label}
                  </Link>
                ))}
              </div>
            )}

            <div className="mt-4 space-y-2.5 max-h-[60vh] overflow-y-auto">
              {searchQuery.trim() && searchResults.length === 0 && (
                <p className="text-sm text-[#6B6257] py-4 text-center">No couture pieces matched "{searchQuery}".</p>
              )}
              {searchResults.map((p) => (
                <Link
                  key={p.slug}
                  to={localizePath(`/product/${p.slug}`)}
                  onClick={() => setSearchOpen(false)}
                  className="flex items-center gap-4 p-2 hover:bg-[#F3EDE2] transition-colors"
                >
                  <div className="w-14 h-16 shrink-0 bg-[#F3EDE2] overflow-hidden">
                    <SafeImage src={p.images[0]} alt={localize(p.nameI18n, p.name)} className="w-full h-full object-cover object-top" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#141210] truncate">{localize(p.nameI18n, p.name)}</p>
                    <p className="text-xs text-[#6B6257] truncate">
                      {p.collectionType === "kaftan" ? "Kaftan" : "Abaya"} · {p.refCode} · {p.colour}
                    </p>
                  </div>
                  <span className="text-sm tabular-nums text-[#141210] shrink-0">
                    {formatPrice(p.priceUsd)}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Full-Height Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 h-dvh z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0F0E0D]/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-full max-w-sm bg-[#FAF7F2] h-full overflow-y-auto p-6 flex flex-col justify-between shadow-2xl">
            <div>
              <div className="flex items-center justify-between border-b border-[#141210]/10 pb-4">
                <div>
                  <p className="font-serif text-lg tracking-[0.2em]">MAISON SHAMIMA</p>
                  <p className="text-xs text-[#9C7E52]">شَمِيمَة</p>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="w-11 h-11 inline-flex items-center justify-center text-[#141210] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="py-3 flex flex-col divide-y divide-[#141210]/10">
                {navItems.map((item) => (
                  <Link
                    key={item.to}
                    to={localizePath(item.to)}
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-3.5 min-h-[44px] flex items-center text-xs tracking-[0.18em] uppercase text-[#141210] hover:text-[#9C7E52]"
                  >
                    {item.label}
                  </Link>
                ))}
                <Link
                  to={localizePath("/campaigns")}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-3.5 min-h-[44px] flex items-center text-xs tracking-[0.18em] uppercase text-[#141210] hover:text-[#9C7E52]"
                >
                  Collection Campaigns
                </Link>
                <Link
                  to={localizePath("/prive")}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-3.5 min-h-[44px] flex items-center justify-between text-xs tracking-[0.18em] uppercase text-[#9C7E52]"
                >
                  <span>Maison Privé &amp; Wishlist</span>
                  {wishlist.length > 0 && <span className="tabular-nums">({wishlist.length})</span>}
                </Link>
                <Link
                  to={localizePath("/wholesale")}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-3.5 min-h-[44px] flex items-center text-xs tracking-[0.18em] uppercase text-[#141210] hover:text-[#9C7E52]"
                >
                  Wholesale Portal
                </Link>
                <Link
                  to={localizePath("/account")}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-3.5 min-h-[44px] flex items-center text-xs tracking-[0.18em] uppercase text-[#141210]"
                >
                  {t("account")}
                </Link>
                <Link
                  to={localizePath("/worldwide-shipping")}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-3.5 min-h-[44px] flex items-center text-xs tracking-[0.18em] uppercase text-[#9C7E52]"
                >
                  {t("worldwideShippingLink")}
                </Link>
              </div>

              <div className="mt-4 pt-5 border-t border-[#141210]/10 space-y-4">
                <div>
                  <p className="text-[10px] tracking-[0.16em] uppercase text-[#6B6257] mb-2">
                    {t("languageLabel")}
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {LANGUAGE_META.map((l) => (
                      <button
                        key={l.code}
                        type="button"
                        onClick={() => {
                          setLanguage(l.code, { manual: true });
                          setMobileMenuOpen(false);
                        }}
                        className={`py-2.5 px-2 text-xs border transition-colors cursor-pointer ${
                          l.code === language
                            ? "bg-[#0F0E0D] text-[#FAF7F2] border-[#0F0E0D]"
                            : "bg-white text-[#141210] border-[#141210]/15"
                        }`}
                      >
                        {l.nativeName}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setPreferencesModalOpen(true);
                  }}
                  className="w-full py-3.5 px-4 border border-[#141210]/20 bg-white flex items-center justify-between text-xs uppercase tracking-[0.14em] text-[#141210] cursor-pointer"
                >
                  <span>
                    {country?.flag} {country?.nameEn || country?.code}
                  </span>
                  <span className="text-[#9C7E52] font-medium">{currencyCode}</span>
                </button>
              </div>
            </div>

            <p className="mt-6 text-[11px] tracking-[0.14em] text-[#6B6257] uppercase">
              {t("tagline")}
            </p>
          </div>
        </div>
      )}
    </>
  );
};
