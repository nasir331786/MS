import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useStore } from "../context/StoreContext";
import { SeoManager } from "../components/SeoManager";
import { SafeImage } from "../components/SafeImage";
import { ProductCard } from "../components/ProductCard";
import { CampaignPosterBanner } from "../components/CampaignPosterBanner";
import type { CampaignBanner } from "../types";

interface MotionReel {
  id: string;
  title: string;
  subtitle: string;
  videoUrl: string;
  posterUrl: string;
  productSlug: string;
}

const MOTION_REELS: MotionReel[] = [
  {
    id: "samira",
    title: "Samira Midnight Cowl",
    subtitle: "In The Maison Salon",
    videoUrl: "/assets/aistudio/snapgram.io_66y2n3tca3dk_4268da26.mp4",
    posterUrl: "/assets/video-posters/noir-crystal-spine.jpg",
    productSlug: "samira-midnight-cowl-cape-abaya",
  },
  {
    id: "dhahab",
    title: "Dhahab Gold Luxury Set",
    subtitle: "Hand-Set Bronze & Gold Work",
    videoUrl: "/assets/aistudio/snapgram.io_hu7smehyjy9s_02c5e8f0.mp4",
    posterUrl: "/assets/video-posters/noir-gold-artisanal.jpg",
    productSlug: "dhahab-gold-luxury-abaya-set",
  },
  {
    id: "firdous",
    title: "Firdous Botanical Gold Kaftan",
    subtitle: "Sculpted 3D Ivory Coat",
    videoUrl: "/assets/aistudio/e390e7ecc20eb491cd73358c37c37a30_720w_285533c3.mp4",
    posterUrl: "/assets/video-posters/v1_muse.jpg",
    productSlug: "firdous-ivory-botanical-gold-coat-kaftan",
  },
  {
    id: "tasnim",
    title: "Tasnim Fuchsia Cape Kaftan",
    subtitle: "Fuchsia Crepe & Gold Plastron",
    videoUrl:
      "/assets/aistudio/savefromins.com_Fuchsia_abaya_dress_exuding_elegance_and_sophistication__A_crepe_abaya_in_striking_fuchsia_hue._Elaborate_golden_embroidery_graces_the_neckline_and_chest._Wide_sleeves_enhance_its_flowing_silhouette_8de2483f.mp4",
    posterUrl: "/assets/video-posters/v6_fuchsia.jpg",
    productSlug: "tasnim-fuchsia-kaftan-with-wide-sleeves",
  },
];

export const HomePage: React.FC = () => {
  const { storefront, loading, error, refreshStorefront, t, localize, localizePath, countryCode, language, formatPrice } = useStore();
  const [slideIdx, setSlideIdx] = useState(0);
  const [heroFilmPaused, setHeroFilmPaused] = useState(false);
  const [activeReelId, setActiveReelId] = useState<string | null>(null);
  const [playCraftVideo, setPlayCraftVideo] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Newsletter state
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterDone, setNewsletterDone] = useState(false);
  const [newsletterErr, setNewsletterErr] = useState<string | null>(null);

  // Verified review submission state
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewForm, setReviewForm] = useState({ clientName: "", location: "", orderNumber: "", abayaName: "", quote: "" });
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const hero = storefront?.hero;
  const allProducts = storefront?.products || [];
  const abayaProducts = useMemo(
    () => allProducts.filter((p) => p.collectionType !== "kaftan"),
    [allProducts]
  );
  const kaftanProducts = useMemo(
    () => allProducts.filter((p) => p.collectionType === "kaftan"),
    [allProducts]
  );
  const verifiedReviews = storefront?.verifiedReviews || [];
  const articles = storefront?.articles || [];

  const bannersByKey = useMemo(() => {
    const map = new Map<string, CampaignBanner>();
    (storefront?.banners || []).forEach((b) => map.set(b.key, b));
    return map;
  }, [storefront?.banners]);

  const heroSlides = useMemo(() => {
    const mainBanner = bannersByKey.get("main_campaign");
    const bridalBanner = bannersByKey.get("bridal_evening");
    return [
      {
        id: "maison-main",
        eyebrow: mainBanner?.eyebrow || "MAISON SHAMIMA · شَمِيمَة",
        title: localize(hero?.headline_i18n, "THE ART OF MODEST COUTURE."),
        subtitle: localize(
          hero?.subheadline_i18n,
          "Discover exceptional abayas and kaftans where refined design meets the beauty of artisanal craftsmanship."
        ),
        ctaLabel: localize(hero?.ctaPrimary_i18n, "EXPLORE THE COLLECTION"),
        ctaTo: mainBanner?.ctaTo || "/collection",
        secondaryLabel: localize(hero?.ctaSecondary_i18n, "DISCOVER BESPOKE"),
        secondaryTo: "/bespoke",
        mediaType: "image" as const,
        desktopImage: hero?.desktopImage || mainBanner?.desktopImage || "/src/assets/images/hero_main_desktop_1796655988385.jpg",
        mobileImage: hero?.mobileImage || mainBanner?.mobileImage || "/src/assets/images/hero_main_mobile_1796655988807.jpg",
        alt: mainBanner?.alt || "MAISON SHAMIMA modest couture model beneath sunlit colonnade",
      },
      {
        id: "bridal-evening",
        eyebrow: bridalBanner?.eyebrow || "BRIDAL & EVENING EDIT",
        title: bridalBanner?.title || "Regal Silhouette. Luminous Quiet.",
        subtitle:
          bridalBanner?.subtitle ||
          "Alabaster pearl bridal capelets and obsidian velvet evening kaftans sculpted for milestone celebrations.",
        ctaLabel: bridalBanner?.ctaLabel || "Explore Bridal & Evening",
        ctaTo: bridalBanner?.ctaTo || "/campaigns/bridal-collection",
        secondaryLabel: "Enter Kaftan Collection",
        secondaryTo: "/kaftans",
        mediaType: "image" as const,
        desktopImage: bridalBanner?.desktopImage || "/src/assets/images/banner_bridal_evening_1796655991725.jpg",
        mobileImage: bridalBanner?.mobileImage || "/assets/products/collection-bridal-abayas.png",
        alt: bridalBanner?.alt || "MAISON SHAMIMA bridal and evening couture campaign",
      },
      {
        id: "maison-cinema",
        eyebrow: "ATELIER CAMPAIGN FILM",
        title: "Crafted to Move With Poise.",
        subtitle:
          "Fluid Korean Nidha crepe, mulberry silk satin, and hand-anchored crystals filmed in studio motion.",
        ctaLabel: "View New Arrivals",
        ctaTo: "/new-arrivals",
        secondaryLabel: "Enter Maison Privé",
        secondaryTo: "/prive",
        mediaType: "video" as const,
        desktopImage: hero?.posterUrl || "/assets/videos/hero-campaign-poster.jpg",
        mobileImage: "/assets/products/fairouz-pearl-satin-open-abaya.jpg",
        videoUrl: hero?.videoUrl || "/assets/videos/hero-campaign-desktop.mp4",
        alt: "MAISON SHAMIMA seasonal luxury abaya campaign film",
      },
    ];
  }, [bannersByKey, hero, localize]);

  const activeSlide = heroSlides[slideIdx] || heroSlides[0];

  const newArrivalShowcase = useMemo(() => {
    const arrivals = allProducts.filter((p) => p.isNewArrival);
    return (arrivals.length > 0 ? arrivals : allProducts).slice(0, 6);
  }, [allProducts]);

  const [abayaTab, setAbayaTab] = useState<string>("all");
  const abayaShowcase = useMemo(() => {
    if (abayaTab === "all") return abayaProducts.slice(0, 6);
    return abayaProducts.filter((p) => p.category === abayaTab).slice(0, 6);
  }, [abayaProducts, abayaTab]);

  const kaftanShowcase = useMemo(() => kaftanProducts.slice(0, 6), [kaftanProducts]);

  const signatureShowcase = useMemo(() => {
    const sigCampaign = (storefront?.collectionCampaigns || []).find((c) => c.slug === "signature-collection");
    const bySlug = new Map(allProducts.map((p) => [p.slug, p]));
    const curated = (sigCampaign?.productSlugs || [])
      .map((s) => bySlug.get(s))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
    if (curated.length >= 6) return curated.slice(0, 6);
    const seen = new Set(curated.map((p) => p.slug));
    const fallbackPool = allProducts.filter((p) => !seen.has(p.slug));
    return [...curated, ...fallbackPool].slice(0, 6);
  }, [storefront?.collectionCampaigns, allProducts]);

  const signatureCollections = [
    {
      slug: "handbeaded",
      title: t("colHandbeaded"),
      desc: "Japanese seed beads & hand-anchored crystal work",
      image: "/assets/products/collection-handbeaded-abayas.jpg",
    },
    {
      slug: "crystal-lace",
      title: t("colCrystalLace"),
      desc: "Architectural French lace trimmed with faceted crystals",
      image: "/assets/products/collection-crystal-lace-abayas.png",
    },
    {
      slug: "collar-coat",
      title: t("colCollarCoat"),
      desc: "Tailored lapels & structured evening outerwear",
      image: "/assets/products/collection-collar-coat-abayas.png",
    },
    {
      slug: "bridal",
      title: t("colBridal"),
      desc: "Luminous alabaster capes for sacred milestones",
      image: "/assets/products/collection-bridal-abayas.png",
    },
  ];

  async function handleNewsletter(e: React.FormEvent) {
    e.preventDefault();
    setNewsletterErr(null);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: newsletterEmail, language, countryCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Subscription failed.");
      setNewsletterDone(true);
      setNewsletterEmail("");
    } catch (err) {
      setNewsletterErr((err as Error).message);
    }
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    setReviewMsg(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reviewForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit review.");
      setReviewMsg("Thank you. Your reflection has been submitted for order verification before publication.");
      setReviewForm({ clientName: "", location: "", orderNumber: "", abayaName: "", quote: "" });
    } catch (err) {
      setReviewMsg((err as Error).message);
    }
  }

  return (
    <div className="bg-[#FAF7F2] text-[#141210]">
      <SeoManager />

      {/* 1. CINEMATIC HERO BANNER — PROPORTIONAL ACROSS MOBILE, TABLET & DESKTOP */}
      <section className="relative h-[78svh] min-h-[500px] max-h-[680px] sm:h-[76svh] sm:min-h-[560px] sm:max-h-[780px] lg:h-[min(84vh,840px)] lg:min-h-[540px] w-full bg-[#0F0E0D] text-[#FAF7F2] overflow-hidden">
        <div className="absolute inset-0">
          {activeSlide.mediaType === "video" && activeSlide.videoUrl && !prefersReducedMotion && !heroFilmPaused ? (
            <video
              key={activeSlide.videoUrl}
              src={activeSlide.videoUrl}
              poster={activeSlide.desktopImage}
              autoPlay
              muted
              loop
              playsInline
              className="w-full h-full object-cover object-[center_24%] lg:object-[center_18%]"
            />
          ) : (
            <picture key={activeSlide.id} className="block w-full h-full">
              <source media="(max-width: 1023px)" srcSet={activeSlide.mobileImage} />
              <img
                src={activeSlide.desktopImage}
                alt={activeSlide.alt}
                loading="eager"
                decoding="sync"
                fetchPriority="high"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-[center_26%] lg:object-[center_18%] animate-maison-pan"
              />
            </picture>
          )}

          {/* Measured Editorial Scrim protecting headline & CTAs */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F0E0D]/88 via-[#0F0E0D]/28 to-[#0F0E0D]/20" />
        </div>

        <div className="relative z-10 h-full max-w-[1440px] mx-auto px-5 sm:px-10 flex flex-col justify-end pb-12 sm:pb-16 lg:pb-20 items-center text-center animate-atelier-in">
          <p className="text-[11px] tracking-[0.24em] sm:tracking-[0.28em] uppercase text-[#E7D4B5] mb-2">
            {activeSlide.eyebrow}
          </p>

          <h1 className="font-serif text-3xl sm:text-5xl lg:text-[64px] font-light leading-[1.06] tracking-[0.02em] text-white max-w-4xl">
            {activeSlide.title}
          </h1>

          <p className="mt-3 sm:mt-4 text-xs sm:text-base text-white/85 max-w-xl font-light leading-relaxed">
            {activeSlide.subtitle}
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5 sm:gap-4">
            <Link
              to={localizePath(activeSlide.ctaTo)}
              className="px-8 sm:px-9 py-3.5 text-xs tracking-[0.2em] uppercase bg-[#FAF7F2] text-[#0F0E0D] font-medium hover:bg-[#C2A477] transition-colors whitespace-nowrap"
            >
              {activeSlide.ctaLabel}
            </Link>
            <Link
              to={localizePath(activeSlide.secondaryTo)}
              className="px-8 sm:px-9 py-3.5 text-xs tracking-[0.2em] uppercase border border-white/60 bg-[#0F0E0D]/35 backdrop-blur-xs text-white hover:bg-white hover:text-[#0F0E0D] transition-colors whitespace-nowrap"
            >
              {activeSlide.secondaryLabel}
            </Link>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSlideIdx((i) => (i - 1 + heroSlides.length) % heroSlides.length)}
          aria-label="Previous campaign slide"
          className="hidden sm:inline-flex items-center justify-center w-11 h-11 absolute start-5 top-1/2 -translate-y-1/2 z-20 text-white/80 hover:text-white bg-[#0F0E0D]/35 hover:bg-[#0F0E0D]/65 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => setSlideIdx((i) => (i + 1) % heroSlides.length)}
          aria-label="Next campaign slide"
          className="hidden sm:inline-flex items-center justify-center w-11 h-11 absolute end-5 top-1/2 -translate-y-1/2 z-20 text-white/80 hover:text-white bg-[#0F0E0D]/35 hover:bg-[#0F0E0D]/65 transition-colors cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        <div className="absolute bottom-5 inset-x-0 z-20 flex items-center justify-center gap-3 px-6">
          {heroSlides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSlideIdx(idx)}
              aria-label={`View campaign slide ${idx + 1}`}
              className={`h-0.5 transition-all cursor-pointer ${
                idx === slideIdx ? "w-10 bg-[#C2A477]" : "w-5 bg-white/45 hover:bg-white/85"
              }`}
            />
          ))}
          {activeSlide.mediaType === "video" && (
            <button
              type="button"
              onClick={() => setHeroFilmPaused((p) => !p)}
              aria-label={heroFilmPaused ? "Play campaign film" : "Pause campaign film"}
              className="ms-2 w-7 h-7 inline-flex items-center justify-center border border-white/35 text-white hover:border-[#C2A477] cursor-pointer"
            >
              {heroFilmPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            </button>
          )}
        </div>
      </section>

      {/* 2. NEW ARRIVALS — 3 PRODUCTS PER ROW ON DESKTOP */}
      <section className="bg-white border-b border-[#141210]/10 py-16 lg:py-24">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 pb-5 border-b border-[#141210]/10">
            <div className="space-y-2 max-w-2xl">
              <p className="text-[11px] tracking-[0.24em] uppercase text-[#9C7E52]">
                {bannersByKey.get("new_arrivals")?.eyebrow || "NEW SEASON EDIT"}
              </p>
              <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#141210]">
                {t("newArrivalsTitle")}
              </h2>
              <p className="text-sm leading-relaxed text-[#6B6257]">{t("newArrivalsSubtitle")}</p>
            </div>
            <Link
              to={localizePath("/new-arrivals")}
              className="inline-flex items-center gap-2 text-xs tracking-[0.18em] uppercase text-[#141210] border-b border-[#C2A477] pb-1 hover:text-[#9C7E52] self-start md:self-auto whitespace-nowrap"
            >
              <span>{t("viewAllCollection")}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-12 lg:gap-x-10 lg:gap-y-14">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="space-y-3 animate-pulse">
                  <div className="aspect-[3/4] bg-[#F3EDE2]" />
                  <div className="h-4 bg-[#F3EDE2] w-2/3 mx-auto" />
                  <div className="h-3 bg-[#F3EDE2] w-1/3 mx-auto" />
                </div>
              ))}
            </div>
          ) : error || !storefront ? (
            <div className="py-12 px-6 text-center space-y-4 bg-[#FAF7F2] border border-[#141210]/10 max-w-xl mx-auto">
              <p className="text-[11px] tracking-[0.22em] uppercase text-[#9C7E52]">ATELIER CATALOGUE NOTICE</p>
              <p className="font-serif text-2xl text-[#141210]">Unable to Load Seasonal Creations</p>
              <p className="text-xs sm:text-sm text-[#6B6257]">{error || "The Maison Shamima catalogue could not be reached right now."}</p>
              <button
                type="button"
                onClick={() => void refreshStorefront()}
                className="px-7 py-3 text-xs tracking-[0.18em] uppercase bg-[#0F0E0D] text-[#FAF7F2] hover:bg-[#1C1917] transition-colors cursor-pointer"
              >
                Retry Loading Catalogue
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-12 lg:gap-x-10 lg:gap-y-14">
              {newArrivalShowcase.map((product) => (
                <ProductCard key={product.slug} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. ABAYA COLLECTION — 3 PRODUCTS PER ROW ON DESKTOP */}
      <section className="bg-[#FAF7F2] border-b border-[#141210]/10 py-16 lg:py-24">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-[11px] tracking-[0.24em] uppercase text-[#9C7E52]">ATELIER ARCHIVE</p>
              <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#141210]">
                {t("navCollection")}
              </h2>
              <p className="text-sm leading-relaxed text-[#6B6257]">
                Architectural Korean Nidha, crystal-set French lace, and tailored coat abayas crafted with timeless discipline.
              </p>
            </div>
            <Link
              to={localizePath("/collection")}
              className="inline-flex items-center gap-2 text-xs tracking-[0.18em] uppercase text-[#141210] border-b border-[#C2A477] pb-1 hover:text-[#9C7E52] self-start lg:self-auto whitespace-nowrap"
            >
              <span>{t("viewAllCollection")}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-5 sm:gap-8 text-[11px] tracking-[0.18em] uppercase border-b border-[#141210]/10 pb-3">
            {[
              { id: "all", label: t("allAbayas") },
              { id: "handbeaded", label: t("colHandbeaded") },
              { id: "crystal-lace", label: t("colCrystalLace") },
              { id: "collar-coat", label: t("colCollarCoat") },
              { id: "bridal", label: t("colBridal") },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAbayaTab(tab.id)}
                className={`pb-1 border-b transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  abayaTab === tab.id
                    ? "text-[#141210] border-[#C2A477] font-medium"
                    : "text-[#6B6257] border-transparent hover:text-[#141210]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-12 lg:gap-x-10 lg:gap-y-14">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="space-y-3 animate-pulse">
                  <div className="aspect-[3/4] bg-[#EAE2D3]" />
                  <div className="h-4 bg-[#EAE2D3] w-2/3 mx-auto" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-12 lg:gap-x-10 lg:gap-y-14">
              {abayaShowcase.map((product) => (
                <ProductCard key={product.slug} product={product} variant="abaya" />
              ))}
            </div>
          )}

          {/* House Disciplines Quick Portals */}
          <div className="pt-8 border-t border-[#141210]/10">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {signatureCollections.map((col) => (
                <Link
                  key={col.slug}
                  to={localizePath(`/collections/${col.slug}`)}
                  className="group relative aspect-[3/4] overflow-hidden bg-[#F3EDE2] block"
                >
                  <SafeImage
                    src={col.image}
                    alt={col.title}
                    className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0F0E0D]/85 via-[#0F0E0D]/20 to-transparent flex flex-col justify-end p-4 sm:p-6 text-center text-white">
                    <h3 className="font-serif text-lg sm:text-2xl font-normal tracking-wide">{col.title}</h3>
                    <span className="mt-2 inline-block text-[10px] tracking-[0.2em] uppercase border-b border-[#C2A477] pb-0.5 self-center text-[#E7D4B5] group-hover:text-white transition-colors">
                      Explore Category
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. KAFTAN COLLECTION — 3 PRODUCTS PER ROW ON DESKTOP */}
      {kaftanProducts.length > 0 && (
        <section className="bg-[#0F0E0D] text-[#FAF7F2] border-b border-[#C2A477]/20">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-16 lg:py-24 space-y-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#FAF7F2]/12">
              <div className="space-y-2 max-w-2xl">
                <p className="text-[11px] tracking-[0.26em] uppercase text-[#C2A477]">
                  {bannersByKey.get("kaftan_collection")?.eyebrow || "DISTINCT ATELIER LINE"}
                </p>
                <h2 className="font-serif text-3xl sm:text-5xl font-light text-white tracking-wide">
                  {t("kaftanCollectionTitle")}
                </h2>
                <p className="text-sm sm:text-base text-[#FAF7F2]/80 font-light leading-relaxed">
                  {bannersByKey.get("kaftan_collection")?.subtitle || t("kaftanCollectionSubtitle")}
                </p>
              </div>
              <Link
                to={localizePath(bannersByKey.get("kaftan_collection")?.ctaTo || "/kaftans")}
                className="inline-flex items-center gap-2 text-xs tracking-[0.18em] uppercase text-[#C2A477] border-b border-[#C2A477] pb-1 hover:text-white self-start md:self-auto whitespace-nowrap"
              >
                <span>{t("viewAllCollection")}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-12 lg:gap-x-10 lg:gap-y-14">
              {kaftanShowcase.map((kaftan) => (
                <ProductCard key={kaftan.slug} product={kaftan} variant="kaftan" theme="dark" />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. SIGNATURE COLLECTION — 3 PRODUCTS PER ROW ON DESKTOP */}
      {signatureShowcase.length > 0 && (
        <section className="bg-white border-b border-[#141210]/10 py-16 lg:py-24">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 space-y-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#141210]/10">
              <div className="space-y-2 max-w-2xl">
                <p className="text-[11px] tracking-[0.24em] uppercase text-[#9C7E52]">CURATED HOUSE ARCHIVE</p>
                <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#141210]">
                  {t("signatureDesignsTitle")}
                </h2>
                <p className="text-sm leading-relaxed text-[#6B6257]">{t("signatureDesignsSubtitle")}</p>
              </div>
              <Link
                to={localizePath("/campaigns/signature-collection")}
                className="inline-flex items-center gap-2 text-xs tracking-[0.18em] uppercase text-[#141210] border-b border-[#C2A477] pb-1 hover:text-[#9C7E52] self-start md:self-auto whitespace-nowrap"
              >
                <span>{t("viewAllCollection")}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-12 lg:gap-x-10 lg:gap-y-14">
              {signatureShowcase.map((product) => (
                <ProductCard key={product.slug} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. EDITORIAL CAMPAIGN BANNER */}
      <CampaignPosterBanner
        banner={bannersByKey.get("abaya_collection")}
        fallback={{
          eyebrow: "ATELIER CAMPAIGN",
          title: "SCULPTED IN QUIET DISCIPLINE",
          subtitle: "Every piece transitions seamlessly from architectural studio draping to international evening receptions.",
          ctaLabel: "Explore Abaya Couture",
          ctaTo: "/collection",
          desktopImage: "/src/assets/images/banner_abaya_campaign_1796655988768.jpg",
          mobileImage: "/assets/products/yalwa-luxury-lace-abaya-set.jpg",
          alt: "MAISON SHAMIMA Editorial Campaign",
        }}
        heightClass="min-h-[460px] sm:min-h-[520px] lg:h-[min(68vh,620px)]"
      />

      {/* 7. SIGNATURE CRAFTSMANSHIP CAMPAIGN (50/50 SPLIT WITH GENERATED TAMBOUR MACRO + FILM) */}
      <section className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-2 items-stretch border-b border-[#141210]/10 bg-white">
        <div className="px-8 sm:px-14 lg:px-20 py-16 lg:py-24 flex flex-col justify-center items-center text-center space-y-6 order-2 lg:order-1">
          <p className="text-[11px] tracking-[0.24em] uppercase text-[#9C7E52]">
            {bannersByKey.get("signature_craftsmanship")?.eyebrow || "SAVOIR-FAIRE & HANDWORK"}
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl font-normal leading-[1.1] text-[#141210] max-w-md">
            {t("craftTitle")}
          </h2>
          <p className="text-sm sm:text-base leading-relaxed text-[#6B6257] max-w-md">
            {t("craftSubtitle")} Each tambour-stitched motif anchors Japanese glass seed beads, pearls, and faceted crystals onto natural silk foundations without machine shortcuts.
          </p>

          <div className="grid grid-cols-3 gap-6 pt-2 text-xs tabular-nums border-t border-[#141210]/10 w-full max-w-md">
            <div>
              <p className="text-[#9C7E52] font-medium uppercase tracking-wider">50–120h</p>
              <p className="text-[#6B6257] mt-0.5">Handwork</p>
            </div>
            <div>
              <p className="text-[#9C7E52] font-medium uppercase tracking-wider">39 Shades</p>
              <p className="text-[#6B6257] mt-0.5">Custom Dyes</p>
            </div>
            <div>
              <p className="text-[#9C7E52] font-medium uppercase tracking-wider">45"–65"</p>
              <p className="text-[#6B6257] mt-0.5">Exact Fit</p>
            </div>
          </div>

          <div className="pt-2">
            <Link
              to={localizePath("/campaigns/art-of-hand-beading")}
              className="inline-flex items-center gap-2 text-xs tracking-[0.18em] uppercase text-[#141210] border-b border-[#141210] pb-1 hover:text-[#9C7E52] hover:border-[#9C7E52] transition-colors"
            >
              <span>Discover The Art of Hand-Beading</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="relative bg-[#0F0E0D] aspect-[4/3] lg:aspect-auto lg:min-h-[560px] overflow-hidden order-1 lg:order-2">
          {playCraftVideo ? (
            <video
              src="/assets/videos/craftsmanship-story.mp4"
              poster={
                bannersByKey.get("signature_craftsmanship")?.desktopImage ||
                "/src/assets/images/banner_craftsmanship_1796655992485.jpg"
              }
              controls
              autoPlay
              playsInline
              preload="none"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="relative w-full h-full">
              <SafeImage
                src={
                  bannersByKey.get("signature_craftsmanship")?.desktopImage ||
                  "/src/assets/images/banner_craftsmanship_1796655992485.jpg"
                }
                alt="Artisan hand embroidery hoop with pearls and Japanese seed beads"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-[#0F0E0D]/28 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => setPlayCraftVideo(true)}
                  aria-label="Play craftsmanship atelier film"
                  className="inline-flex items-center gap-3 px-7 py-3.5 bg-white/92 text-[#0F0E0D] hover:bg-[#C2A477] transition-colors text-xs tracking-[0.18em] uppercase cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Watch Craftsmanship Film</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 8. COLLECTION CAMPAIGNS & BRIDAL / EVENING EDIT */}
      {(storefront?.collectionCampaigns || []).length > 0 && (
        <section className="max-w-[1440px] mx-auto px-6 sm:px-10 py-16 lg:py-24 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-[11px] tracking-[0.24em] uppercase text-[#9C7E52]">EDITORIAL CHAPTERS</p>
              <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#141210]">
                Featured Campaigns &amp; Bridal Edit
              </h2>
            </div>
            <Link
              to={localizePath("/campaigns")}
              className="text-xs tracking-[0.18em] uppercase text-[#141210] border-b border-[#C2A477] pb-1 self-start md:self-auto hover:text-[#9C7E52]"
            >
              View All {storefront?.collectionCampaigns?.length || 7} Campaigns →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(storefront?.collectionCampaigns || []).slice(0, 6).map((camp) => (
              <Link
                key={camp.slug}
                to={localizePath(`/campaigns/${camp.slug}`)}
                className="group relative aspect-[4/3] bg-[#0F0E0D] overflow-hidden block"
              >
                <SafeImage
                  src={camp.heroImage || "/src/assets/images/banner_bridal_evening_1796655991725.jpg"}
                  alt={localize(camp.titleI18n, camp.title)}
                  className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F0E0D]/88 via-[#0F0E0D]/22 to-transparent flex flex-col justify-end p-6 text-white">
                  <p className="text-[10px] tracking-[0.2em] uppercase text-[#C2A477]">
                    {camp.isPrivePreview ? "Maison Privé Preview" : `${camp.productSlugs.length} Curated Pieces`}
                  </p>
                  <h3 className="font-serif text-2xl mt-1">{localize(camp.titleI18n, camp.title)}</h3>
                  <p className="text-xs text-white/75 line-clamp-2 mt-1">
                    {localize(camp.subtitleI18n, camp.subtitle)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 9. MAISON PRIVÉ — PRIVATE CLIENT EXPERIENCE */}
      <CampaignPosterBanner
        banner={bannersByKey.get("maison_prive")}
        fallback={{
          eyebrow: "PRIVATE CLIENT EXPERIENCE",
          title: "MAISON PRIVÉ",
          subtitle:
            "Private collection previews, personal styling appointments, saved measurement preferences, wishlist curation, and bespoke bridal consultations.",
          ctaLabel: "ENTER MAISON PRIVÉ",
          ctaTo: "/prive",
          desktopImage: "/src/assets/images/maison_salon_showcase_1796404219340.jpg",
          mobileImage: "/src/assets/images/ivory_pendant_studio_1796487896510.jpg",
          alt: "MAISON PRIVÉ Private Client Salon",
        }}
        heightClass="min-h-[420px] lg:min-h-[500px]"
        align="center"
      />

      {/* 10. BESPOKE COUTURE EXPERIENCE (50/50 ATELIER SPLIT) */}
      <section className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-2 items-stretch border-b border-[#141210]/10 bg-white">
        <div className="aspect-[4/3] lg:aspect-auto lg:min-h-[560px] bg-[#F3EDE2] overflow-hidden">
          <picture className="block w-full h-full">
            <source
              media="(max-width: 767px)"
              srcSet={
                bannersByKey.get("bespoke_couture")?.mobileImage ||
                "/assets/products/nura-crystal-veil-bridal-abaya.jpg"
              }
            />
            <img
              src={
                bannersByKey.get("bespoke_couture")?.desktopImage ||
                "/src/assets/images/banner_bespoke_atelier_1796655992333.jpg"
              }
              alt={bannersByKey.get("bespoke_couture")?.alt || "MAISON SHAMIMA Bespoke Fitting Studio"}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          </picture>
        </div>

        <div className="px-8 sm:px-14 lg:px-20 py-16 lg:py-24 flex flex-col justify-center items-center text-center space-y-6">
          <p className="text-[11px] tracking-[0.24em] uppercase text-[#9C7E52]">
            {bannersByKey.get("bespoke_couture")?.eyebrow || "BESPOKE ATELIER"}
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl font-normal leading-[1.1] text-[#141210] max-w-md">
            Tailored From Pattern to Crystal Placement
          </h2>
          <p className="text-sm sm:text-base leading-relaxed text-[#6B6257] max-w-md">
            {t("bespokeSectionBody")} Choose across 39 custom shade dyes, pure silk or Nidha crepe, bespoke modesty lengths (45" to 65"), and upload inspiration references directly to our patternmakers.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
            <Link
              to={localizePath("/bespoke")}
              className="px-8 py-3.5 text-xs tracking-[0.18em] uppercase bg-[#0F0E0D] text-[#FAF7F2] hover:bg-[#1C1917] transition-colors whitespace-nowrap"
            >
              {t("bespokeSectionCta")}
            </Link>
            <Link
              to={localizePath("/wholesale")}
              className="px-8 py-3.5 text-xs tracking-[0.18em] uppercase border border-[#141210]/30 text-[#141210] hover:border-[#141210] transition-colors whitespace-nowrap"
            >
              Wholesale Portal (B2B)
            </Link>
          </div>
        </div>
      </section>

      {/* 11. EDITORIAL CAMPAIGN GALLERY — COUTURE IN MOTION (9:16 FILMS) */}
      <section className="max-w-[1440px] mx-auto px-6 sm:px-10 py-16 lg:py-24 border-b border-[#141210]/10">
        <div className="text-center max-w-xl mx-auto space-y-2 mb-12">
          <p className="text-[11px] tracking-[0.24em] uppercase text-[#9C7E52]">COUTURE IN MOTION</p>
          <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#141210]">
            Inside The Maison
          </h2>
          <p className="text-sm text-[#6B6257] leading-relaxed">
            Inspect authentic hand-beaded crystal shimmer, capelet silhouettes, and silk movement across Abayas and Kaftans.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {MOTION_REELS.map((reel) => {
            const isPlaying = activeReelId === reel.id;
            const linkedProduct = allProducts.find((p) => p.slug === reel.productSlug);
            return (
              <div key={reel.id} className="space-y-3">
                <div className="aspect-[9/16] bg-[#0F0E0D] relative overflow-hidden">
                  {isPlaying ? (
                    <video
                      src={reel.videoUrl}
                      poster={reel.posterUrl}
                      controls
                      autoPlay
                      loop
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <>
                      <SafeImage
                        src={reel.posterUrl}
                        alt={reel.title}
                        className="w-full h-full object-cover object-top"
                      />
                      <button
                        type="button"
                        onClick={() => setActiveReelId(reel.id)}
                        aria-label={`Play lookbook film for ${reel.title}`}
                        className="absolute inset-0 bg-[#0F0E0D]/20 hover:bg-[#0F0E0D]/35 transition-colors flex items-center justify-center cursor-pointer"
                      >
                        <span className="w-12 h-12 rounded-full bg-white/90 text-[#0F0E0D] flex items-center justify-center shadow-lg hover:scale-105 transition-transform">
                          <Play className="w-4 h-4 fill-current ms-0.5" />
                        </span>
                      </button>
                    </>
                  )}
                </div>

                <div className="text-center space-y-1">
                  <Link
                    to={localizePath(`/product/${reel.productSlug}`)}
                    className="font-serif text-lg text-[#141210] hover:text-[#9C7E52] transition-colors block truncate"
                  >
                    {linkedProduct ? localize(linkedProduct.nameI18n, linkedProduct.name) : reel.title}
                  </Link>
                  <p className="text-xs text-[#6B6257] tabular-nums">
                    {linkedProduct ? formatPrice(linkedProduct.priceUsd) : reel.subtitle}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 12. BRAND STORY JOURNAL, VERIFIED CLIENT EXPERIENCES, SERVICE STANDARDS & NEWSLETTER */}
      <section className="max-w-[1440px] mx-auto px-6 sm:px-10 py-20 space-y-20">
        {articles.length > 0 && (
          <div>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div className="space-y-2">
                <p className="text-[11px] tracking-[0.2em] uppercase text-[#9C7E52]">OUR STORY &amp; JOURNAL</p>
                <h2 className="font-serif text-3xl sm:text-4xl text-[#141210]">{t("ourHouseTitle")}</h2>
                <p className="text-sm text-[#6B6257]">{t("ourHouseSubtitle")}</p>
              </div>
              <Link
                to={localizePath("/our-story")}
                className="text-xs tracking-[0.18em] uppercase text-[#141210] border-b border-[#C2A477] pb-1 hover:text-[#9C7E52]"
              >
                Read Our Story →
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {articles.map((art) => (
                <Link
                  key={art.slug}
                  to={localizePath(`/journal/${art.slug}`)}
                  className="group block text-center"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#F3EDE2]">
                    <SafeImage
                      src={art.image}
                      alt={localize(art.title)}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="pt-5 space-y-2 px-2">
                    <p className="text-[10px] tracking-[0.18em] uppercase text-[#9C7E52]">
                      {localize(art.category)}
                    </p>
                    <h3 className="font-serif text-2xl text-[#141210] group-hover:text-[#9C7E52] transition-colors">
                      {localize(art.title)}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#6B6257]">{localize(art.excerpt)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Verified Client Reflections */}
        <div className="pt-12 border-t border-[#141210]/10">
          <div className="text-center max-w-xl mx-auto space-y-2 mb-10">
            <p className="text-[11px] tracking-[0.22em] uppercase text-[#9C7E52]">CLIENT EXPERIENCES</p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#141210]">{t("verifiedExperienceTitle")}</h2>
          </div>

          {verifiedReviews.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {verifiedReviews.map((rev) => (
                <div key={rev.id} className="bg-white border border-[#141210]/10 p-7 text-center space-y-4">
                  <p className="font-serif text-lg leading-relaxed text-[#141210]">
                    "{localize(rev.quoteI18n)}"
                  </p>
                  <p className="text-[11px] tracking-[0.14em] uppercase text-[#6B6257]">
                    {rev.clientName} · {rev.location}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#6B6257] text-center max-w-2xl mx-auto leading-relaxed">
              {t("verifiedExperienceEmpty")}
            </p>
          )}

          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => setReviewOpen((v) => !v)}
              className="text-xs tracking-[0.16em] uppercase border border-[#141210]/25 px-6 py-2.5 hover:border-[#141210] transition-colors cursor-pointer"
            >
              Share Verified Client Reflection
            </button>
          </div>

          {reviewOpen && (
            <form onSubmit={handleReviewSubmit} className="mt-8 max-w-2xl mx-auto bg-white border border-[#141210]/15 p-6 space-y-4">
              <p className="text-xs text-[#6B6257]">
                To preserve complete authenticity, submissions require a valid MAISON SHAMIMA order reference number.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  required
                  placeholder="Your Name"
                  value={reviewForm.clientName}
                  onChange={(e) => setReviewForm({ ...reviewForm, clientName: e.target.value })}
                  className="px-3 py-2.5 text-sm bg-[#FAF7F2]/50 border border-[#141210]/15"
                />
                <input
                  required
                  placeholder="City & Country"
                  value={reviewForm.location}
                  onChange={(e) => setReviewForm({ ...reviewForm, location: e.target.value })}
                  className="px-3 py-2.5 text-sm bg-[#FAF7F2]/50 border border-[#141210]/15"
                />
                <input
                  required
                  placeholder="Order Reference (e.g. MS-2026-10001)"
                  value={reviewForm.orderNumber}
                  onChange={(e) => setReviewForm({ ...reviewForm, orderNumber: e.target.value })}
                  className="px-3 py-2.5 text-sm bg-[#FAF7F2]/50 border border-[#141210]/15"
                />
                <input
                  placeholder="Creation Name"
                  value={reviewForm.abayaName}
                  onChange={(e) => setReviewForm({ ...reviewForm, abayaName: e.target.value })}
                  className="px-3 py-2.5 text-sm bg-[#FAF7F2]/50 border border-[#141210]/15"
                />
              </div>
              <textarea
                required
                rows={3}
                placeholder="Your experience with craftsmanship, fit, and delivery…"
                value={reviewForm.quote}
                onChange={(e) => setReviewForm({ ...reviewForm, quote: e.target.value })}
                className="w-full px-3 py-2.5 text-sm bg-[#FAF7F2]/50 border border-[#141210]/15"
              />
              <button
                type="submit"
                className="px-6 py-2.5 text-xs tracking-[0.16em] uppercase bg-[#0F0E0D] text-[#FAF7F2] cursor-pointer"
              >
                Submit for Verification
              </button>
              {reviewMsg && <p className="text-xs text-[#9C7E52]">{reviewMsg}</p>}
            </form>
          )}
        </div>

        {/* Worldwide Shopping & Service Standards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pt-10 border-t border-[#141210]/10 text-center">
          <div className="space-y-1.5">
            <p className="text-[10px] tracking-[0.18em] uppercase text-[#9C7E52]">01. Quality Inspection</p>
            <h3 className="font-serif text-xl text-[#141210]">Atelier Steamed &amp; Verified</h3>
            <p className="text-xs leading-relaxed text-[#6B6257]">
              Seam, crystal security, and exact length check before protective packaging.
            </p>
          </div>
          <div className="space-y-1.5">
            <p className="text-[10px] tracking-[0.18em] uppercase text-[#9C7E52]">02. Worldwide Shipping</p>
            <h3 className="font-serif text-xl text-[#141210]">{t("reassuranceShippingTitle")}</h3>
            <p className="text-xs leading-relaxed text-[#6B6257]">{t("reassuranceShippingBody")}</p>
          </div>
          <div className="space-y-1.5">
            <p className="text-[10px] tracking-[0.18em] uppercase text-[#9C7E52]">03. Stylist Concierge</p>
            <h3 className="font-serif text-xl text-[#141210]">{t("reassuranceCareTitle")}</h3>
            <p className="text-xs leading-relaxed text-[#6B6257]">{t("reassuranceCareBody")}</p>
          </div>
          <div className="space-y-1.5">
            <p className="text-[10px] tracking-[0.18em] uppercase text-[#9C7E52]">04. Secure Dispatch</p>
            <h3 className="font-serif text-xl text-[#141210]">{t("reassurancePaymentTitle")}</h3>
            <p className="text-xs leading-relaxed text-[#6B6257]">{t("reassurancePaymentBody")}</p>
          </div>
        </div>

        {/* Private Dispatch Newsletter */}
        <div className="max-w-xl mx-auto text-center space-y-4 pt-10 border-t border-[#141210]/10">
          <p className="text-[11px] tracking-[0.22em] uppercase text-[#9C7E52]">PRIVATE DISPATCH</p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#141210]">{t("newsletterTitle")}</h2>
          <p className="text-sm text-[#6B6257]">{t("newsletterBody")}</p>

          {newsletterDone ? (
            <p className="text-sm text-[#9C7E52] pt-2">{t("newsletterSuccess")}</p>
          ) : (
            <form onSubmit={handleNewsletter} className="pt-3 flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder={t("newsletterPlaceholder")}
                className="flex-1 px-4 py-3 text-sm bg-white border border-[#141210]/20 focus:border-[#C2A477] outline-none"
              />
              <button
                type="submit"
                className="px-8 py-3 text-xs tracking-[0.18em] uppercase bg-[#0F0E0D] text-[#FAF7F2] hover:bg-[#1C1917] transition-colors cursor-pointer whitespace-nowrap"
              >
                {t("newsletterSubscribe")}
              </button>
            </form>
          )}
          {newsletterErr && <p className="text-xs text-red-700">{newsletterErr}</p>}
        </div>
      </section>
    </div>
  );
};
