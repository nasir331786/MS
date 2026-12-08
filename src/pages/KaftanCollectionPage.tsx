import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Pause, Play, Search, X } from "lucide-react";
import { useStore } from "../context/StoreContext";
import { SeoManager } from "../components/SeoManager";
import { SafeImage } from "../components/SafeImage";
import { ProductCard } from "../components/ProductCard";
import { CampaignPosterBanner } from "../components/CampaignPosterBanner";
import type { KaftanCategory } from "../types";

const KAFTAN_MOTION_STUDIES = [
  {
    id: "muse-firdous",
    title: "Firdous Ivory Botanical Coat Kaftan",
    subtitle: "3D Antique Gold & Bronze Botanical Work",
    videoUrl: "/assets/aistudio/e390e7ecc20eb491cd73358c37c37a30_720w_285533c3.mp4",
    posterUrl: "/assets/video-posters/v1_muse.jpg",
    productSlug: "firdous-ivory-botanical-gold-coat-kaftan",
  },
  {
    id: "fuchsia-tasnim",
    title: "Tasnim & Gulbahar Fuchsia Cape Kaftan",
    subtitle: "Geometric Gold Plastron & Hand-Strung Tassel",
    videoUrl:
      "/assets/aistudio/savefromins.com_Fuchsia_abaya_dress_exuding_elegance_and_sophistication__A_crepe_abaya_in_striking_fuchsia_hue._Elaborate_golden_embroidery_graces_the_neckline_and_chest._Wide_sleeves_enhance_its_flowing_silhouette_8de2483f.mp4",
    posterUrl: "/assets/video-posters/v6_fuchsia.jpg",
    productSlug: "tasnim-fuchsia-kaftan-with-wide-sleeves",
  },
  {
    id: "white-crystal-yoke",
    title: "White Crystal-Yoke Butterfly Couture",
    subtitle: "Silver-Bevelled V-Yoke & Embellished Cuffs",
    videoUrl: "/assets/aistudio/snapgram.io_1o62h5clu4jo_f3a3396c.mp4",
    posterUrl: "/assets/video-posters/v2_1o62.jpg",
    productSlug: "lamia-white-kaftan-with-silver-embroidery",
  },
  {
    id: "powder-blue-cape",
    title: "Powder-Blue Cape & Crystal Collar Study",
    subtitle: "Sculpted Shoulder Cape Over Belted Ivory Gown",
    videoUrl: "/assets/aistudio/snapgram.io_vkwx09iazj74_fb00ebe4.mp4",
    posterUrl: "/assets/video-posters/v3_vkwx.jpg",
    productSlug: "dania-powder-blue-cape-kaftan",
  },
  {
    id: "blush-chandelier",
    title: "Blush Mauve Chandelier Crystal Cape",
    subtitle: "Rose Quartz Drop Beading & Flowing Silhouette",
    videoUrl: "/assets/aistudio/snapgram.io_9drruc516v6t_0fba3ac3.mp4",
    posterUrl: "/assets/video-posters/v4_9drr.jpg",
    productSlug: "iman-blush-mauve-cape-kaftan",
  },
  {
    id: "crimson-ruby-tassel",
    title: "Crimson Crepe Ruby Y-Tassel Kaftan",
    subtitle: "Fluid Kimono Sleeves & Crimson Gemstone Neckline",
    videoUrl: "/assets/aistudio/snapgram.io_1cg6k5do0j0p_5a24ff96.mp4",
    posterUrl: "/assets/video-posters/v5_1cg6.jpg",
    productSlug: "qirmiz-crimson-silk-plisse-kaftan",
  },
];

const PAGE_SIZE = 12;

export const KaftanCollectionPage: React.FC<{ mode?: "all" | "category" }> = ({ mode = "all" }) => {
  const { slug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { storefront, loading, error, refreshStorefront, t, localizePath } = useStore();
  const [activeFilmId, setActiveFilmId] = useState<string | null>(null);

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

  const kaftanCatalog = useMemo(
    () => (storefront?.products || []).filter((p) => (p.collectionType || "").toLowerCase() === "kaftan"),
    [storefront]
  );

  const populatedCategoryTabs = useMemo(() => {
    const defs: Array<{ id: KaftanCategory; label: string }> = [
      { id: "hand-beaded-kaftans", label: t("colKaftanHandBeaded") },
      { id: "crystal-embellished-kaftans", label: t("colKaftanCrystal") },
      { id: "luxury-evening-kaftans", label: t("colKaftanEvening") },
      { id: "bridal-kaftans", label: t("colKaftanBridal") },
      { id: "minimalist-kaftans", label: t("colKaftanMinimalist") },
    ];
    return defs.filter((def) => kaftanCatalog.some((p) => (p.category || "").toLowerCase() === def.id));
  }, [kaftanCatalog, t]);

  const products = useMemo(() => {
    let list = [...kaftanCatalog];
    if (activeCategory !== "all") {
      list = list.filter((p) => (p.category || "").toLowerCase() === (activeCategory as KaftanCategory));
    }
    if (availabilityFilter === "in_stock") {
      list = list.filter((p) => !p.isMadeToOrder);
    } else if (availabilityFilter === "made_to_order") {
      list = list.filter((p) => p.isMadeToOrder);
    }
    if (colourFilter !== "all") {
      list = list.filter((p) => p.colour.toLowerCase() === colourFilter.toLowerCase());
    }
    if (priceBand === "under_2500") {
      list = list.filter((p) => p.priceUsd < 2500);
    } else if (priceBand === "2500_3500") {
      list = list.filter((p) => p.priceUsd >= 2500 && p.priceUsd <= 3500);
    } else if (priceBand === "over_3500") {
      list = list.filter((p) => p.priceUsd > 3500);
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
    kaftanCatalog,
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
    kaftanCatalog.forEach((p) => set.add(p.colour));
    return Array.from(set);
  }, [kaftanCatalog]);

  const swatches = storefront?.swatches || [];

  const activeCategoryLabel =
    populatedCategoryTabs.find((c) => c.id === activeCategory)?.label || t("kaftanCollectionTitle");

  const pageTitle = mode === "category" && activeCategory !== "all" ? activeCategoryLabel : t("kaftanCollectionTitle");
  const kaftanBanner = (storefront?.banners || []).find((b) => b.key === "kaftan_collection");

  const sortOptions = [
    { id: "curated", label: t("sortCurated") },
    { id: "newest", label: t("sortNewest") },
    ...(hasRealSalesData ? [{ id: "bestsellers", label: "Bestsellers" }] : []),
    { id: "price_asc", label: t("sortPriceAsc") },
    { id: "price_desc", label: t("sortPriceDesc") },
  ];

  return (
    <div className="bg-[#FAF7F2] text-[#141210]">
      <SeoManager
        title={`${pageTitle} | MAISON SHAMIMA`}
        description="KAFTAN COLLECTION — An expression of elegance, artistry and timeless craftsmanship by MAISON SHAMIMA."
        breadcrumbs={[
          { name: t("navHome"), path: "/" },
          { name: t("navKaftanCollection"), path: "/kaftans" },
          ...(mode === "category" && activeCategory !== "all"
            ? [{ name: activeCategoryLabel, path: `/kaftans/${activeCategory}` }]
            : []),
        ]}
      />

      <CampaignPosterBanner
        as="h1"
        priority
        layout="editorial-split"
        banner={
          kaftanBanner
            ? {
                ...kaftanBanner,
                title: pageTitle,
                subtitle: t("kaftanCollectionSubtitle"),
                ctaLabel: "",
              }
            : undefined
        }
        fallback={{
          eyebrow: `MAISON SHAMIMA · ${t("tagline")}`,
          title: pageTitle,
          subtitle: t("kaftanCollectionSubtitle"),
          ctaLabel: "",
          ctaTo: "",
          desktopImage: "/src/assets/images/kaftan_collection_hero_1796631338591.jpg",
          mobileImage: "/assets/imported/tasnim-fuchsia-kaftan-with-wide-sleeves-1796632916-21-1.jpg",
          alt: "MAISON SHAMIMA Kaftan Collection luxury campaign inside the atelier studio",
        }}
      />

      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 py-12 lg:py-16">
        {/* Category & Refinement Ribbon (Dynamic: Only Non-Empty Categories Shown) */}
        <div className="space-y-5 pb-8 mb-10 border-b border-[#141210]/10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {mode !== "category" ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter("all");
                      searchParams.delete("category");
                      setSearchParams(searchParams);
                    }}
                    className={`min-h-[40px] px-4 py-2 text-xs tracking-[0.12em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
                      activeCategory === "all"
                        ? "bg-[#0F0E0D] text-[#FAF7F2]"
                        : "bg-[#F3EDE2] text-[#1C1917] hover:bg-[#E7DEC9]"
                    }`}
                  >
                    {t("allKaftans")}
                  </button>
                  {populatedCategoryTabs.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setCategoryFilter(tab.id);
                        searchParams.set("category", tab.id);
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
                  Showing {visibleProducts.length} of {products.length} {products.length === 1 ? "Kaftan Creation" : "Kaftan Creations"}
                </p>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  to={localizePath("/kaftans")}
                  className="text-xs tracking-[0.14em] uppercase text-[#9C7E52] border-b border-[#9C7E52] pb-0.5 hover:text-[#141210]"
                >
                  ← {t("allKaftans")}
                </Link>
                <p className="text-xs tracking-[0.14em] uppercase text-[#6B6257] tabular-nums">
                  Showing {visibleProducts.length} of {products.length} {products.length === 1 ? "Kaftan Creation" : "Kaftan Creations"}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4">
              <div className="relative w-full sm:w-[240px]">
                <Search className="w-3.5 h-3.5 text-[#6B6257] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search kaftans, silk, shade..."
                  aria-label="Search kaftan collection"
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

          {/* Availability + Price Tiers + Primary Shade Filters */}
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
                { id: "under_2500", label: "Under $2,500" },
                { id: "2500_3500", label: "$2,500 – $3,500" },
                { id: "over_3500", label: "$3,500+" },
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

            {availablePrimaryColours.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setColourFilter("all")}
                  className={`px-2.5 py-1 text-[11px] tracking-[0.12em] uppercase border cursor-pointer transition-colors ${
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
            )}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-12 lg:gap-x-10 lg:gap-y-14">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="space-y-3 animate-pulse">
                <div className="aspect-[3/4] bg-[#EAE2D3]" />
                <div className="h-4 bg-[#EAE2D3] w-3/4 mx-auto" />
                <div className="h-3 bg-[#EAE2D3] w-1/2 mx-auto" />
              </div>
            ))}
          </div>
        ) : error || !storefront ? (
          <div className="py-16 px-6 text-center space-y-4 bg-white border border-[#141210]/10 max-w-xl mx-auto">
            <p className="text-[11px] tracking-[0.22em] uppercase text-[#9C7E52]">ATELIER CATALOGUE NOTICE</p>
            <h2 className="font-serif text-2xl sm:text-3xl text-[#141210]">
              Unable to Load Kaftan Collection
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
          <div className="py-16 text-center space-y-4">
            <p className="font-serif text-2xl text-[#141210]">{t("noMatchingKaftans")}</p>
            <button
              type="button"
              onClick={() => {
                setCategoryFilter("all");
                setAvailabilityFilter("all");
                setColourFilter("all");
                setPriceBand("all");
                setSearchQuery("");
                setSortBy("curated");
                searchParams.delete("category");
                setSearchParams(searchParams);
              }}
              className="px-6 py-2.5 text-xs tracking-[0.16em] uppercase border border-[#141210]/30 cursor-pointer"
            >
              {t("resetFilters")}
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-12 lg:gap-x-10 lg:gap-y-14">
              {visibleProducts.map((product) => (
                <ProductCard key={product.slug} product={product} variant="kaftan" />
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

        {/* Kaftan Atelier Films Showcase (Uploaded Motion Studies with Lazy Poster Thumbnails) */}
        <section className="mt-20 pt-16 border-t border-[#141210]/10 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-[11px] tracking-[0.22em] uppercase text-[#9C7E52]">
                MOTION ARCHIVE · ATELIER STUDIES
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#141210]">
                The Kaftan Edit in Motion
              </h2>
              <p className="text-xs text-[#6B6257] max-w-xl">
                Observe cape movement, crystal refraction, and hand-embroidered collars captured on model inside the
                atelier. Select any film to play individually.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {KAFTAN_MOTION_STUDIES.map((film) => {
              const isPlaying = activeFilmId === film.id;
              return (
                <div key={film.id} className="bg-white border border-[#141210]/10 overflow-hidden flex flex-col">
                  <div className="relative aspect-[9/14] max-h-[420px] bg-[#0F0E0D] overflow-hidden">
                    {isPlaying ? (
                      <video
                        src={film.videoUrl}
                        poster={film.posterUrl}
                        autoPlay
                        controls
                        playsInline
                        preload="metadata"
                        onEnded={() => setActiveFilmId(null)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <>
                        <SafeImage
                          src={film.posterUrl}
                          alt={film.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-[#0F0E0D]/25 flex items-center justify-center">
                          <button
                            type="button"
                            onClick={() => setActiveFilmId(film.id)}
                            aria-label={`Play film: ${film.title}`}
                            className="w-14 h-14 rounded-full bg-[#0F0E0D]/85 border border-[#C2A477] text-[#FAF7F2] flex items-center justify-center hover:bg-[#9C7E52] hover:text-[#0F0E0D] transition-colors cursor-pointer"
                          >
                            <Play className="w-5 h-5 ms-0.5" />
                          </button>
                        </div>
                      </>
                    )}
                    {isPlaying && (
                      <button
                        type="button"
                        onClick={() => setActiveFilmId(null)}
                        aria-label="Pause film"
                        className="absolute top-3 end-3 px-2.5 py-1 bg-[#0F0E0D]/80 text-[#FAF7F2] text-[10px] uppercase tracking-[0.14em] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Pause className="w-3 h-3" />
                        <span>Close</span>
                      </button>
                    )}
                  </div>
                  <div className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-serif text-lg text-[#141210] truncate">{film.title}</h3>
                      <p className="text-[11px] text-[#6B6257] truncate">{film.subtitle}</p>
                    </div>
                    <Link
                      to={localizePath(`/product/${film.productSlug}`)}
                      className="shrink-0 px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] border border-[#141210]/20 hover:bg-[#0F0E0D] hover:text-[#FAF7F2] transition-colors"
                    >
                      {t("viewProduct")}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
