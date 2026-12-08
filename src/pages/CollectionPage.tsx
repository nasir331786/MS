import React, { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { Search, X } from "lucide-react";
import { useStore } from "../context/StoreContext";
import { SeoManager } from "../components/SeoManager";
import { ProductCard } from "../components/ProductCard";
import { CampaignPosterBanner } from "../components/CampaignPosterBanner";
import type { AbayaCategory } from "../types";

const PAGE_SIZE = 12;

export const CollectionPage: React.FC<{ mode?: "all" | "new" | "category" }> = ({ mode = "all" }) => {
  const { slug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { storefront, loading, error, refreshStorefront, t } = useStore();

  const initialCat = (mode === "category" && slug ? slug : searchParams.get("category") || "all") as string;
  const [categoryFilter, setCategoryFilter] = useState<string>(initialCat);
  const [availabilityFilter, setAvailabilityFilter] = useState<string>("all");
  const [colourFilter, setColourFilter] = useState<string>("all");
  const [priceBand, setPriceBand] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<string>("curated");
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);

  useEffect(() => {
    if (mode === "category" && slug) {
      setCategoryFilter(slug);
    } else {
      setCategoryFilter(searchParams.get("category") || "all");
    }
  }, [mode, slug, searchParams]);

  const activeCategory = (mode === "category" && slug ? slug : categoryFilter).toLowerCase();
  const hasRealSalesData = Boolean(storefront?.hasRealSalesData);

  const abayaCatalog = useMemo(
    () => (storefront?.products || []).filter((p) => (p.collectionType || "abaya").toLowerCase() !== "kaftan"),
    [storefront]
  );

  const products = useMemo(() => {
    let list = [...abayaCatalog];
    if (mode === "new") {
      list = list.filter((p) => p.isNewArrival);
    }
    if (activeCategory !== "all") {
      list = list.filter((p) => (p.category || "").toLowerCase() === (activeCategory as AbayaCategory));
    }
    if (availabilityFilter === "in_stock") {
      list = list.filter((p) => !p.isMadeToOrder);
    } else if (availabilityFilter === "made_to_order") {
      list = list.filter((p) => p.isMadeToOrder);
    }
    if (colourFilter !== "all") {
      list = list.filter((p) => p.colour.toLowerCase() === colourFilter.toLowerCase());
    }
    if (priceBand === "under_500") {
      list = list.filter((p) => p.priceUsd < 500);
    } else if (priceBand === "500_1000") {
      list = list.filter((p) => p.priceUsd >= 500 && p.priceUsd <= 1000);
    } else if (priceBand === "over_1000") {
      list = list.filter((p) => p.priceUsd > 1000);
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.refCode.toLowerCase().includes(q) ||
          p.colour.toLowerCase().includes(q) ||
          p.fabric.toLowerCase().includes(q)
      );
    }
    if (sortBy === "newest") {
      list.sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival) || b.id - a.id);
    }
    if (sortBy === "price_asc") list.sort((a, b) => a.priceUsd - b.priceUsd);
    if (sortBy === "price_desc") list.sort((a, b) => b.priceUsd - a.priceUsd);
    if (sortBy === "bestsellers" && hasRealSalesData) {
      list.sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0));
    }
    return list;
  }, [
    abayaCatalog,
    mode,
    activeCategory,
    availabilityFilter,
    colourFilter,
    priceBand,
    searchQuery,
    sortBy,
    hasRealSalesData,
  ]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [mode, activeCategory, availabilityFilter, colourFilter, priceBand, searchQuery, sortBy]);

  const visibleProducts = useMemo(() => products.slice(0, visibleCount), [products, visibleCount]);

  const availablePrimaryColours = useMemo(() => {
    const set = new Set<string>();
    abayaCatalog.forEach((p) => set.add(p.colour));
    return Array.from(set);
  }, [abayaCatalog]);

  const swatches = storefront?.swatches || [];

  const pageTitle =
    mode === "new"
      ? t("newArrivalsTitle")
      : activeCategory === "handbeaded"
      ? t("colHandbeaded")
      : activeCategory === "crystal-lace"
      ? t("colCrystalLace")
      : activeCategory === "collar-coat"
      ? t("colCollarCoat")
      : activeCategory === "bridal"
      ? t("colBridal")
      : activeCategory === "contemporary-luxury-abayas"
      ? t("colContemporaryAbayas")
      : t("navCollection");

  const hasContemporary = abayaCatalog.some((p) => p.category === "contemporary-luxury-abayas");
  const categoryTabs = [
    { id: "all", label: t("allAbayas") },
    { id: "handbeaded", label: t("colHandbeaded") },
    { id: "crystal-lace", label: t("colCrystalLace") },
    { id: "collar-coat", label: t("colCollarCoat") },
    { id: "bridal", label: t("colBridal") },
    ...(hasContemporary ? [{ id: "contemporary-luxury-abayas", label: t("colContemporaryAbayas") }] : []),
  ];

  const bannerKey = mode === "new" ? "new_arrivals" : "abaya_collection";
  const matchedBanner = (storefront?.banners || []).find((b) => b.key === bannerKey);

  const sortOptions = [
    { id: "curated", label: t("sortCurated") },
    { id: "newest", label: t("sortNewest") },
    ...(hasRealSalesData ? [{ id: "bestsellers", label: "Bestsellers" }] : []),
    { id: "price_asc", label: t("sortPriceAsc") },
    { id: "price_desc", label: t("sortPriceDesc") },
  ];

  const resetAllFilters = () => {
    setCategoryFilter("all");
    setAvailabilityFilter("all");
    setColourFilter("all");
    setPriceBand("all");
    setSearchQuery("");
    setSortBy("curated");
    searchParams.delete("category");
    setSearchParams(searchParams);
  };

  return (
    <div className="bg-[#FAF7F2] text-[#141210]">
      <SeoManager
        title={`${pageTitle} | MAISON SHAMIMA`}
        description={`Explore ${pageTitle} from MAISON SHAMIMA — international luxury abaya couture.`}
        breadcrumbs={[
          { name: t("navHome"), path: "/" },
          { name: pageTitle, path: mode === "new" ? "/new-arrivals" : "/collection" },
        ]}
      />

      <CampaignPosterBanner
        as="h1"
        priority
        layout="editorial-split"
        banner={
          matchedBanner
            ? {
                ...matchedBanner,
                title: mode === "category" ? pageTitle : matchedBanner.title,
                ctaLabel: "",
              }
            : undefined
        }
        fallback={{
          eyebrow: mode === "new" ? "SEASONAL ATELIER RELEASE" : "MAISON SHAMIMA COUTURE",
          title: pageTitle,
          subtitle:
            mode === "new"
              ? "The newest sculptural silhouettes and hand-embellished editions released from our Mumbai studio."
              : "Every MAISON SHAMIMA abaya creation is tailored with couture-grade drape and hand-worked detail—available ready to dispatch or in your custom measurements.",
          ctaLabel: "",
          ctaTo: "",
          desktopImage: "/src/assets/images/banner_abaya_campaign_1796655988768.jpg",
          mobileImage: "/src/assets/images/hero_main_mobile_1796655988807.jpg",
          alt: `${pageTitle} by MAISON SHAMIMA`,
        }}
      />

      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 py-10 lg:py-16">
        {/* Open-Mode Editorial Filter Ribbon */}
        <div className="space-y-5 pb-8 mb-10 border-b border-[#141210]/10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {mode !== "category" ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  {categoryTabs.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setCategoryFilter(tab.id);
                        if (tab.id === "all") searchParams.delete("category");
                        else searchParams.set("category", tab.id);
                        setSearchParams(searchParams);
                      }}
                      className={`min-h-[40px] px-4 py-2 text-xs tracking-[0.12em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
                        activeCategory === tab.id
                          ? "bg-[#0F0E0D] text-[#FAF7F2]"
                          : "bg-[#F3EDE2] text-[#1C1917] hover:bg-[#E7DEC9]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <p className="text-xs tracking-[0.14em] uppercase text-[#6B6257] tabular-nums">
                  Showing {visibleProducts.length} of {products.length} {products.length === 1 ? "Creation" : "Creations"}
                </p>
              </div>
            ) : (
              <p className="text-xs tracking-[0.14em] uppercase text-[#6B6257] tabular-nums">
                Showing {visibleProducts.length} of {products.length} {products.length === 1 ? "Creation" : "Creations"}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-4">
              <div className="relative w-full sm:w-[240px]">
                <Search className="w-3.5 h-3.5 text-[#6B6257] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search abayas, fabric, shade..."
                  aria-label="Search abaya collection"
                  className="w-full min-h-[40px] ps-9 pe-8 py-2 text-xs bg-white border border-[#141210]/15 focus:border-[#C2A477] outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute end-2 top-1/2 -translate-y-1/2 p-1 text-[#6B6257] hover:text-[#141210] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Inline Sort Links */}
              <div className="flex flex-wrap items-center gap-4 text-[11px] tracking-[0.14em] uppercase">
                {sortOptions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSortBy(s.id)}
                    className={`min-h-[36px] pb-0.5 border-b transition-colors cursor-pointer whitespace-nowrap ${
                      sortBy === s.id
                        ? "text-[#141210] border-[#C2A477] font-medium"
                        : "text-[#6B6257] border-transparent hover:text-[#141210]"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Availability + Price Tiers + Tactile Swatch Filters */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] tracking-[0.14em] uppercase">
              {[
                { id: "all", label: t("allAvailability") },
                { id: "in_stock", label: t("readyToDispatch") },
                { id: "made_to_order", label: t("madeToOrder") },
              ].map((av) => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => setAvailabilityFilter(av.id)}
                  className={`pb-0.5 border-b transition-colors cursor-pointer whitespace-nowrap ${
                    availabilityFilter === av.id
                      ? "text-[#9C7E52] border-[#9C7E52] font-medium"
                      : "text-[#6B6257] border-transparent hover:text-[#141210]"
                  }`}
                >
                  {av.label}
                </button>
              ))}

              <span className="text-[#141210]/20 hidden sm:inline">|</span>

              {[
                { id: "all", label: "All Prices" },
                { id: "under_500", label: "Under $500" },
                { id: "500_1000", label: "$500 – $1,000" },
                { id: "over_1000", label: "$1,000+" },
              ].map((pb) => (
                <button
                  key={pb.id}
                  type="button"
                  onClick={() => setPriceBand(pb.id)}
                  className={`pb-0.5 border-b transition-colors cursor-pointer whitespace-nowrap ${
                    priceBand === pb.id
                      ? "text-[#141210] border-[#C2A477] font-medium"
                      : "text-[#6B6257] border-transparent hover:text-[#141210]"
                  }`}
                >
                  {pb.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setColourFilter("all")}
                className={`px-3 py-1.5 text-[11px] tracking-[0.12em] uppercase border cursor-pointer transition-colors ${
                  colourFilter === "all"
                    ? "bg-[#0F0E0D] text-[#FAF7F2] border-[#0F0E0D]"
                    : "bg-white text-[#6B6257] border-[#141210]/15 hover:text-[#141210]"
                }`}
              >
                {t("allShades")}
              </button>
              {availablePrimaryColours.map((col) => {
                const sw = swatches.find((s) => s.name.toLowerCase() === col.toLowerCase());
                const active = colourFilter.toLowerCase() === col.toLowerCase();
                return (
                  <button
                    key={col}
                    type="button"
                    title={col}
                    aria-label={col}
                    onClick={() => setColourFilter(active ? "all" : col)}
                    className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                      active ? "border-[#141210] scale-110 ring-2 ring-[#C2A477]" : "border-[#141210]/20 hover:scale-105"
                    }`}
                    style={{ background: sw?.gradient || sw?.hex || "#14120F" }}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-12 lg:gap-x-10 lg:gap-y-14">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="space-y-3 animate-pulse">
                <div className="aspect-[3/4] bg-[#F3EDE2]" />
                <div className="h-4 bg-[#F3EDE2] w-3/4 mx-auto" />
                <div className="h-3 bg-[#F3EDE2] w-1/3 mx-auto" />
              </div>
            ))}
          </div>
        ) : error || !storefront ? (
          <div className="py-16 px-6 text-center space-y-4 bg-white border border-[#141210]/10 max-w-xl mx-auto">
            <p className="text-[11px] tracking-[0.22em] uppercase text-[#9C7E52]">ATELIER CATALOGUE NOTICE</p>
            <h2 className="font-serif text-2xl sm:text-3xl text-[#141210]">
              Unable to Load Abaya Collection
            </h2>
            <p className="text-xs sm:text-sm text-[#6B6257] leading-relaxed">
              {error || "The Maison Shamima catalogue could not be reached right now."}
            </p>
            <button
              type="button"
              onClick={() => void refreshStorefront()}
              className="px-7 py-3 text-xs tracking-[0.18em] uppercase bg-[#0F0E0D] text-[#FAF7F2] hover:bg-[#1C1917] transition-colors cursor-pointer"
            >
              Retry Loading Collection
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <p className="font-serif text-2xl text-[#141210]">{t("noMatchingAbayas")}</p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="px-6 py-2.5 text-xs tracking-[0.16em] uppercase border border-[#141210]/30 cursor-pointer"
            >
              {t("resetFilters")}
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-12 lg:gap-x-10 lg:gap-y-14">
              {visibleProducts.map((product) => (
                <ProductCard key={product.slug} product={product} />
              ))}
            </div>

            {products.length > visibleCount && (
              <div className="mt-14 pt-8 border-t border-[#141210]/10 flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  className="px-8 py-3.5 text-xs tracking-[0.18em] uppercase bg-[#0F0E0D] text-[#FAF7F2] hover:bg-[#1C1917] transition-colors cursor-pointer"
                >
                  Load More Creations ({products.length - visibleCount} Remaining)
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCount(products.length)}
                  className="px-7 py-3.5 text-xs tracking-[0.18em] uppercase border border-[#141210]/25 text-[#141210] hover:border-[#141210] transition-colors cursor-pointer"
                >
                  View All ({products.length})
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
