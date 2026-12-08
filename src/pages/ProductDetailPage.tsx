import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  Pause,
  Play,
  Ruler,
  Truck,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
} from "lucide-react";
import { useStore } from "../context/StoreContext";
import { SeoManager } from "../components/SeoManager";
import { SafeImage } from "../components/SafeImage";
import { ProductCard } from "../components/ProductCard";

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const {
    storefront,
    loading,
    error,
    refreshStorefront,
    formatPrice,
    country,
    t,
    localize,
    localizePath,
    addToBag,
    isWishlisted,
    toggleWishlist,
    trackEvent,
  } = useStore();

  const product = useMemo(
    () => (storefront?.products || []).find((p) => p.slug === slug) || null,
    [storefront, slug]
  );

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [macroZoom, setMacroZoom] = useState(false);
  const [selectedColour, setSelectedColour] = useState("");
  const [selectedSize, setSelectedSize] = useState("M / 56");
  const [customNotes, setCustomNotes] = useState("");
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [helperHeightCm, setHelperHeightCm] = useState(165);
  const [justAdded, setJustAdded] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [videoMuted, setVideoMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const touchStartX = useRef<number | null>(null);

  const [shippingQuote, setShippingQuote] = useState<{
    costUsd: number;
    carrier: string;
    transitMinDays: number;
    transitMaxDays: number;
    customsNote: string;
    processingDaysNote: string;
  } | null>(null);

  useEffect(() => {
    if (product) {
      setActiveImageIdx(0);
      setZoomOpen(false);
      setMacroZoom(false);
      const availCols = product.availableColours.filter(
        (c) => !(product.unavailableColours || []).includes(c)
      );
      setSelectedColour(availCols.includes(product.colour) ? product.colour : availCols[0] || product.colour);
      const availSzs = product.availableSizes.filter(
        (s) => !(product.unavailableSizes || []).includes(s)
      );
      setSelectedSize(availSzs[2] || availSzs[0] || product.availableSizes[0] || "M");
      trackEvent("product_view", { productSlug: product.slug });
    }
  }, [product, trackEvent]);

  useEffect(() => {
    if (!product || !country) return;
    fetch("/api/shipping/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ countryCode: country.code, items: [{ slug: product.slug, quantity: 1 }] }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.options?.[0]) {
          const opt = data.options[0];
          setShippingQuote({
            costUsd: opt.costUsd,
            carrier: opt.carrier,
            transitMinDays: opt.transitMinDays,
            transitMaxDays: opt.transitMaxDays,
            customsNote: data.customsNote,
            processingDaysNote: data.processingDaysNote,
          });
        }
      })
      .catch(() => {});
  }, [product, country]);

  const isKaftan = product?.collectionType === "kaftan";

  const relatedProducts = useMemo(() => {
    if (!product || !storefront) return [];
    const sameType = storefront.products.filter(
      (p) => p.slug !== product.slug && p.collectionType === product.collectionType
    );
    const sameCat = sameType.filter((p) => p.category === product.category);
    if (sameCat.length >= 3) return sameCat.slice(0, 3);
    const rest = sameType.filter((p) => p.category !== product.category);
    return [...sameCat, ...rest].slice(0, 3);
  }, [product, storefront]);

  if (loading && !storefront) {
    return (
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 animate-pulse">
        <div className="lg:col-span-7 aspect-[3/4] bg-[#F3EDE2]" />
        <div className="lg:col-span-5 space-y-5">
          <div className="h-4 w-1/3 bg-[#F3EDE2]" />
          <div className="h-10 w-3/4 bg-[#F3EDE2]" />
          <div className="h-6 w-1/4 bg-[#F3EDE2]" />
          <div className="h-28 bg-[#F3EDE2]" />
        </div>
      </div>
    );
  }

  if (error || !storefront) {
    return (
      <div className="max-w-[1440px] mx-auto px-6 py-24 text-center space-y-4">
        <p className="text-[11px] tracking-[0.22em] uppercase text-[#9C7E52]">ATELIER CATALOGUE NOTICE</p>
        <h1 className="font-serif text-3xl text-[#141210]">Unable to Load Couture Creation</h1>
        <p className="text-sm text-[#6B6257] max-w-md mx-auto">
          {error || "The Maison Shamima catalogue could not be reached right now."}
        </p>
        <button
          type="button"
          onClick={() => void refreshStorefront()}
          className="inline-block px-7 py-3 text-xs tracking-[0.16em] uppercase bg-[#0F0E0D] text-[#FAF7F2] cursor-pointer"
        >
          Retry Loading Creation
        </button>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-[1440px] mx-auto px-6 py-24 text-center space-y-4">
        <h1 className="font-serif text-3xl">Couture Creation Not Found</h1>
        <Link to={localizePath("/collection")} className="inline-block px-6 py-3 text-xs tracking-[0.16em] uppercase bg-[#0F0E0D] text-[#FAF7F2]">
          {t("exploreCollection")}
        </Link>
      </div>
    );
  }

  const categoryLabel =
    product.category === "handbeaded"
      ? t("colHandbeaded")
      : product.category === "crystal-lace"
      ? t("colCrystalLace")
      : product.category === "collar-coat"
      ? t("colCollarCoat")
      : product.category === "bridal"
      ? t("colBridal")
      : product.category === "contemporary-luxury-abayas"
      ? t("colContemporaryAbayas")
      : product.category === "hand-beaded-kaftans"
      ? t("colKaftanHandBeaded")
      : product.category === "crystal-embellished-kaftans"
      ? t("colKaftanCrystal")
      : product.category === "luxury-evening-kaftans"
      ? t("colKaftanEvening")
      : product.category === "bridal-kaftans"
      ? t("colKaftanBridal")
      : product.category === "minimalist-kaftans"
      ? t("colKaftanMinimalist")
      : String(product.category).replace(/-/g, " ");

  const collectionRootPath = isKaftan ? "/kaftans" : "/collection";
  const collectionRootLabel = isKaftan ? t("navKaftanCollection") : t("navCollection");
  const categoryPath = isKaftan ? `/kaftans/${product.category}` : `/collections/${product.category}`;

  const swatches = storefront?.swatches || [];
  const unavailableSizes = product.unavailableSizes || [];
  const unavailableColours = product.unavailableColours || [];
  const selectedVariantUnavailable =
    unavailableSizes.includes(selectedSize) || unavailableColours.includes(selectedColour);

  const whatsappNumber = storefront?.contact?.whatsappNumber || "918828154785";
  const whatsappMsg = encodeURIComponent(
    `Hello MAISON SHAMIMA Concierge, I would like to enquire about ${product.name} (${product.refCode}) in ${selectedColour}, size ${selectedSize}.`
  );

  const handleAddToBag = () => {
    if (selectedVariantUnavailable) return;
    addToBag(product, { size: selectedSize, colour: selectedColour || product.colour, quantity: 1, customNotes });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 2000);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 py-10 lg:py-16 pb-24 lg:pb-16">
      <SeoManager
        title={product.seoTitle || product.name}
        description={product.seoDescription || product.description}
        image={product.images[0]}
        breadcrumbs={[
          { name: t("navHome"), path: "/" },
          { name: collectionRootLabel, path: collectionRootPath },
          { name: categoryLabel, path: categoryPath },
          { name: product.name, path: `/product/${product.slug}` },
        ]}
        productJsonLd={{
          "@type": "Product",
          name: product.name,
          sku: product.refCode,
          description: product.description,
          image: product.images.map((img) => `${window.location.origin}${img}`),
          brand: { "@type": "Brand", name: "MAISON SHAMIMA" },
          offers: {
            "@type": "Offer",
            priceCurrency: "USD",
            price: product.priceUsd,
            availability: product.isMadeToOrder
              ? "https://schema.org/MadeToOrder"
              : "https://schema.org/InStock",
          },
        }}
      />

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#6B6257] mb-8 flex flex-wrap items-center gap-2">
        <Link to={localizePath("/")} className="hover:text-[#141210]">{t("navHome")}</Link>
        <span>/</span>
        <Link to={localizePath(collectionRootPath)} className="hover:text-[#141210]">
          {collectionRootLabel}
        </Link>
        <span>/</span>
        <Link to={localizePath(categoryPath)} className="hover:text-[#141210]">
          {categoryLabel}
        </Link>
        <span>/</span>
        <span className="text-[#141210]">{product.name}</span>
      </nav>

      {/* Main Two-Column PDP Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left: 1. Premium Gallery (Zoomable) & 2. Product Video */}
        <div className="lg:col-span-7 space-y-4">
          <div
            className="relative aspect-[3/4] w-full bg-[#F3EDE2] overflow-hidden group"
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null || product.images.length <= 1) return;
              const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
              const delta = endX - touchStartX.current;
              if (Math.abs(delta) > 40) {
                setActiveImageIdx((prev) =>
                  delta < 0
                    ? (prev + 1) % product.images.length
                    : (prev - 1 + product.images.length) % product.images.length
                );
              }
              touchStartX.current = null;
            }}
          >
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Inspect garment in zoom lightbox"
              className="block w-full h-full cursor-zoom-in"
            >
              <SafeImage
                src={product.images[activeImageIdx] || product.images[0]}
                alt={product.imageAlts?.[activeImageIdx] || `${product.name} — ${product.angleLabels?.[activeImageIdx] || `view ${activeImageIdx + 1}`}`}
                loading="eager"
                className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
              />
            </button>
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Zoom garment photography"
              className="absolute top-4 end-4 bg-[#0F0E0D]/80 text-[#FAF7F2] px-3 py-2 text-[10px] tracking-[0.16em] uppercase inline-flex items-center gap-1.5 hover:bg-[#9C7E52] transition-colors cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
              <span>Zoom</span>
            </button>
            {product.images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImageIdx((prev) => (prev - 1 + product.images.length) % product.images.length)
                  }
                  aria-label="Previous view"
                  className="absolute start-3 top-1/2 -translate-y-1/2 w-11 h-11 bg-[#0F0E0D]/65 text-[#FAF7F2] flex items-center justify-center hover:bg-[#0F0E0D] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImageIdx((prev) => (prev + 1) % product.images.length)}
                  aria-label="Next view"
                  className="absolute end-3 top-1/2 -translate-y-1/2 w-11 h-11 bg-[#0F0E0D]/65 text-[#FAF7F2] flex items-center justify-center hover:bg-[#0F0E0D] transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <span className="absolute bottom-3 end-3 px-2.5 py-1 bg-[#0F0E0D]/75 text-[#FAF7F2] text-[10px] tracking-[0.14em] tabular-nums">
                  {activeImageIdx + 1} / {product.images.length}
                </span>
              </>
            )}
            {product.angleLabels?.[activeImageIdx] && (
              <span className="absolute bottom-3 start-3 px-3 py-1 bg-[#0F0E0D]/75 text-[#FAF7F2] text-[10px] tracking-[0.14em] uppercase">
                {product.angleLabels[activeImageIdx]}
              </span>
            )}
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
              {product.images.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => setActiveImageIdx(i)}
                  className={`group text-start bg-[#F3EDE2] overflow-hidden border transition-colors cursor-pointer ${
                    i === activeImageIdx ? "border-[#141210]" : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  <div className="aspect-[3/4] overflow-hidden">
                    <SafeImage
                      src={img}
                      alt={product.imageAlts?.[i] || `${product.name} thumbnail ${i + 1}`}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  {product.angleLabels?.[i] && (
                    <span className="block px-1.5 py-1 text-[9px] uppercase tracking-[0.08em] text-[#6B6257] truncate bg-white/90">
                      {product.angleLabels[i]}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Product Video where available (poster thumbnail, accessible play/pause + mute, lazy preload) */}
          {product.videoUrl && (
            <div className="pt-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] tracking-[0.18em] uppercase text-[#9C7E52]">
                  ATELIER MOVEMENT STUDY
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const vid = videoRef.current;
                      if (!vid) return;
                      if (vid.paused) {
                        void vid.play();
                        setVideoPlaying(true);
                      } else {
                        vid.pause();
                        setVideoPlaying(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1 border border-[#141210]/20 text-[10px] uppercase tracking-[0.14em] hover:border-[#141210] cursor-pointer"
                  >
                    {videoPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    <span>{videoPlaying ? "Pause" : "Play Film"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const vid = videoRef.current;
                      if (!vid) return;
                      vid.muted = !videoMuted;
                      setVideoMuted(!videoMuted);
                    }}
                    aria-label={videoMuted ? "Unmute garment film" : "Mute garment film"}
                    className="p-1.5 border border-[#141210]/20 hover:border-[#141210] cursor-pointer"
                  >
                    {videoMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              <div className="relative bg-[#0F0E0D] aspect-video overflow-hidden">
                <video
                  ref={videoRef}
                  src={product.videoUrl}
                  poster={product.videoPoster || product.images[0]}
                  muted={videoMuted}
                  controls
                  playsInline
                  preload="metadata"
                  onPlay={() => setVideoPlaying(true)}
                  onPause={() => setVideoPlaying(false)}
                  onEnded={() => setVideoPlaying(false)}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase & Specification Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-6">
          <div className="space-y-2 border-b border-[#141210]/10 pb-5">
            <div className="flex items-center justify-between text-xs tracking-[0.14em] uppercase text-[#6B6257]">
              <span>{t("referenceNumber")}: {product.refCode}</span>
              <span className="text-[#9C7E52]">
                {product.isMadeToOrder ? t("madeToOrder") : t("readyToDispatch")}
              </span>
            </div>

            {/* 3. Product Name */}
            <h1 className="font-serif text-3xl sm:text-4xl text-[#141210]">
              {localize(product.nameI18n, product.name)}
            </h1>

            {/* 4. Price */}
            <div className="pt-1 flex items-baseline gap-3">
              <span className="text-2xl font-medium tabular-nums text-[#141210]">
                {formatPrice(product.priceUsd)}
              </span>
              <span className="text-xs text-[#6B6257]">
                Base: ${product.priceUsd.toLocaleString("en-US")} USD
              </span>
            </div>

            {/* 5. Production Lead Time */}
            <p className="text-xs text-[#6B6257] pt-1">
              {product.productionLeadTime}
            </p>
          </div>

          <p className="text-sm leading-relaxed text-[#1C1917]">
            {localize(product.descriptionI18n, product.description)}
          </p>

          <div className="grid grid-cols-2 gap-3 p-4 bg-[#F3EDE2]/55 border border-[#141210]/10 text-xs">
            <div>
              <span className="block text-[10px] uppercase tracking-[0.14em] text-[#9C7E52]">{t("fabricInfo")}</span>
              <span className="text-[#141210] mt-0.5 block">{product.fabric}</span>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-[0.14em] text-[#9C7E52]">Dispatch Origin</span>
              <span className="text-[#141210] mt-0.5 block">Mumbai Atelier · Insured Courier</span>
            </div>
          </div>

          {/* 6. Colour Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="uppercase tracking-[0.14em] text-[#6B6257]">
                {t("colour")}: <strong className="text-[#141210] font-medium">{selectedColour}</strong>
              </span>
              <span className="text-[#9C7E52]">
                {selectedColour === product.colour ? "Photographed Edition" : "Made-to-Order Shade"}
              </span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {product.availableColours.map((colName) => {
                const sw = swatches.find((s) => s.name === colName);
                const active = selectedColour === colName;
                const isUnavail = unavailableColours.includes(colName);
                return (
                  <button
                    key={colName}
                    type="button"
                    disabled={isUnavail}
                    title={isUnavail ? `${colName} (Currently Unavailable)` : colName}
                    onClick={() => {
                      if (isUnavail) return;
                      setSelectedColour(colName);
                      const mapped = product.colourImages?.[colName];
                      if (mapped) {
                        const idx = product.images.indexOf(mapped);
                        if (idx >= 0) setActiveImageIdx(idx);
                      }
                    }}
                    className={`relative w-8 h-8 rounded-full border transition-transform flex items-center justify-center ${
                      isUnavail
                        ? "opacity-35 cursor-not-allowed border-[#141210]/15"
                        : active
                        ? "border-[#141210] scale-110 ring-2 ring-[#C2A477]/50 cursor-pointer"
                        : "border-[#141210]/20 cursor-pointer"
                    }`}
                    style={{ background: sw?.gradient || sw?.hex || "#14120F" }}
                  >
                    <span className="sr-only">{colName}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 7. Size Selector + 8. Size Guide + 9. Fit Consultation */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="uppercase tracking-[0.14em] text-[#6B6257]">
                {t("size")}: <strong className="text-[#141210] font-medium">{selectedSize}</strong>
              </span>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1 text-[#9C7E52] hover:underline cursor-pointer"
                >
                  <Ruler className="w-3.5 h-3.5" />
                  <span>{t("sizeGuide")}</span>
                </button>
                <Link
                  to={localizePath(`/bespoke?type=fit_consultation&design=${encodeURIComponent(product.name)}`)}
                  className="text-[#6B6257] hover:text-[#141210] underline"
                >
                  {t("fitConsultation")}
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {product.availableSizes.map((sz) => {
                const isUnavail = unavailableSizes.includes(sz);
                return (
                  <button
                    key={sz}
                    type="button"
                    disabled={isUnavail}
                    onClick={() => !isUnavail && setSelectedSize(sz)}
                    className={`py-2.5 px-3 text-xs border transition-colors ${
                      isUnavail
                        ? "bg-stone-100 text-[#6B6257]/50 border-[#141210]/10 line-through cursor-not-allowed"
                        : selectedSize === sz
                        ? "bg-[#0F0E0D] text-[#FAF7F2] border-[#0F0E0D] cursor-pointer"
                        : "bg-white text-[#141210] border-[#141210]/15 hover:border-[#141210] cursor-pointer"
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Custom Note */}
          <div>
            <input
              type="text"
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              placeholder="Optional length, sleeve, or styling notes…"
              className="w-full px-3.5 py-2.5 text-xs bg-white border border-[#141210]/15 focus:border-[#C2A477] outline-none"
            />
          </div>

          {/* 10. Add to Bag, Wishlist & 11. WhatsApp Enquiry */}
          <div className="space-y-3 pt-1">
            <div className="flex gap-2.5">
              <button
                type="button"
                disabled={selectedVariantUnavailable}
                onClick={handleAddToBag}
                className="flex-1 py-4 text-xs tracking-[0.18em] uppercase bg-[#0F0E0D] text-[#FAF7F2] hover:bg-[#1C1917] disabled:bg-stone-300 disabled:text-stone-600 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                {selectedVariantUnavailable ? (
                  <span>Variant Currently Unavailable</span>
                ) : justAdded ? (
                  <>
                    <Check className="w-4 h-4 text-[#C2A477]" />
                    <span>{t("addedToBag")}</span>
                  </>
                ) : (
                  <span>{t("addToBag")}</span>
                )}
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(product.slug, selectedColour)}
                aria-label="Toggle saved wishlist"
                className={`px-4 border transition-colors flex items-center justify-center cursor-pointer ${
                  isWishlisted(product.slug)
                    ? "bg-[#F3EDE2] border-[#9C7E52] text-[#9C7E52]"
                    : "bg-white border-[#141210]/20 text-[#141210] hover:border-[#9C7E52]"
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted(product.slug) ? "fill-[#9C7E52]" : ""}`} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a
                href={`https://wa.me/${whatsappNumber}?text=${whatsappMsg}`}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackEvent("whatsapp_click", { productSlug: product.slug })}
                className="py-3 px-4 text-xs tracking-[0.14em] uppercase border border-[#141210]/20 text-[#141210] hover:border-[#141210] transition-colors flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4 text-[#9C7E52]" />
                <span>{t("enquireWhatsapp")}</span>
              </a>

              {/* 18. Bespoke Enquiry */}
              <Link
                to={localizePath(`/bespoke?design=${encodeURIComponent(product.name)}&colour=${encodeURIComponent(selectedColour)}`)}
                className="py-3 px-4 text-xs tracking-[0.14em] uppercase border border-[#C2A477] text-[#9C7E52] hover:bg-[#C2A477] hover:text-[#0F0E0D] transition-colors text-center"
              >
                {t("bespokeEnquiry")}
              </Link>
            </div>

            {(storefront?.collectionCampaigns || []).some((c) => c.productSlugs.includes(product.slug)) && (
              <div className="pt-2 border-t border-[#141210]/10 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#6B6257]">
                <span className="uppercase tracking-[0.14em] text-[#9C7E52]">Featured Campaign:</span>
                {(storefront?.collectionCampaigns || [])
                  .filter((c) => c.productSlugs.includes(product.slug))
                  .map((c) => (
                    <Link key={c.slug} to={localizePath(`/campaigns/${c.slug}`)} className="underline hover:text-[#141210]">
                      {localize(c.titleI18n, c.title)}
                    </Link>
                  ))}
              </div>
            )}
          </div>

          {/* Detailed Information Accordions / Structured Sections (Items 12–17) */}
          <div className="border-t border-[#141210]/10 pt-6 space-y-5 text-sm">
            {/* 12. Craftsmanship & Beading */}
            <div>
              <h2 className="text-xs tracking-[0.16em] uppercase text-[#9C7E52] mb-1.5">{t("craftsmanshipDetails")}</h2>
              {product.embroideryDetails && (
                <p className="text-xs leading-relaxed text-[#1C1917] mb-1">{product.embroideryDetails}</p>
              )}
              {product.beadingDetails && (
                <p className="text-xs leading-relaxed text-[#1C1917]">{product.beadingDetails}</p>
              )}
              <ul className="mt-2 space-y-1 text-xs text-[#6B6257] list-disc ps-4">
                {product.details.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            </div>

            {/* 13. Fabric Information */}
            <div className="border-t border-[#141210]/10 pt-4">
              <h2 className="text-xs tracking-[0.16em] uppercase text-[#9C7E52] mb-1">{t("fabricInfo")}</h2>
              <p className="text-xs leading-relaxed text-[#1C1917]">{product.fabric}</p>
            </div>

            {/* 14. Delivery Estimate & 15. Shipping Summary */}
            <div className="border-t border-[#141210]/10 pt-4 space-y-1.5">
              <h2 className="text-xs tracking-[0.16em] uppercase text-[#9C7E52] flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5" />
                <span>{t("deliveryEstimate")} ({country?.flag} {country?.nameEn})</span>
              </h2>
              {shippingQuote ? (
                <div className="text-xs leading-relaxed text-[#1C1917] space-y-1">
                  <p>
                    <strong>{shippingQuote.carrier}:</strong> {formatPrice(shippingQuote.costUsd)} · Estimated transit{" "}
                    {shippingQuote.transitMinDays}–{shippingQuote.transitMaxDays} business days after atelier dispatch.
                  </p>
                  <p className="text-[#6B6257]">{shippingQuote.processingDaysNote}</p>
                </div>
              ) : (
                <p className="text-xs text-[#6B6257]">{product.productionLeadTime}</p>
              )}
              <div className="pt-1 flex gap-4 text-xs">
                <Link to={localizePath("/worldwide-shipping")} className="text-[#9C7E52] underline">
                  {t("footerShipping")}
                </Link>
                <Link to={localizePath("/returns")} className="text-[#6B6257] underline">
                  {t("footerReturns")}
                </Link>
              </div>
            </div>

            {/* 16. Customs and Duties Explanation */}
            <div className="border-t border-[#141210]/10 pt-4">
              <h2 className="text-xs tracking-[0.16em] uppercase text-[#9C7E52] mb-1">{t("customsDisclosure")}</h2>
              <p className="text-xs leading-relaxed text-[#6B6257]">
                {shippingQuote?.customsNote || country?.customsNote}
              </p>
            </div>

            {/* 17. Care Instructions & Returns */}
            <div className="border-t border-[#141210]/10 pt-4 space-y-2">
              <h2 className="text-xs tracking-[0.16em] uppercase text-[#9C7E52]">{t("careInstructions")}</h2>
              <p className="text-xs leading-relaxed text-[#6B6257]">{product.careInstructions}</p>
              <p className="text-xs leading-relaxed text-[#6B6257]">
                Ready-to-dispatch pieces qualify for return authorization within 7 days of delivery; custom-length and
                bespoke commissions are tailored exclusively for you.{" "}
                <Link to={localizePath("/returns")} className="text-[#9C7E52] underline">
                  Read Returns Policy
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 19. Related Pieces */}
      {relatedProducts.length > 0 && (
        <section className="mt-24 pt-16 border-t border-[#141210]/10">
          <h2 className="font-serif text-3xl text-[#141210] mb-8">
            {isKaftan ? t("relatedKaftans") : t("relatedAbayas")}
          </h2>
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-12 lg:gap-x-10 lg:gap-y-14">
            {relatedProducts.map((rp) => (
              <ProductCard key={rp.slug} product={rp} variant={isKaftan ? "kaftan" : "abaya"} />
            ))}
          </div>
        </section>
      )}

      {/* Size Guide & Interactive Height Helper Modal */}
      {sizeGuideOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F0E0D]/70 flex items-center justify-center p-4">
          <div className="bg-[#FAF7F2] border border-[#141210]/15 max-w-xl w-full p-6 sm:p-8 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#141210]/10 pb-3">
              <h3 className="font-serif text-2xl text-[#141210]">{t("sizeGuide")}</h3>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                className="p-2 text-[#6B6257] hover:text-[#141210] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Interactive Height Recommendation */}
            <div className="bg-white border border-[#141210]/10 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="uppercase tracking-[0.14em] text-[#9C7E52]">Length Calibration Helper</span>
                <span className="font-medium tabular-nums">{helperHeightCm} cm</span>
              </div>
              <input
                type="range"
                min={148}
                max={185}
                value={helperHeightCm}
                onChange={(e) => setHelperHeightCm(Number(e.target.value))}
                className="w-full accent-[#9C7E52]"
              />
              {(() => {
                const rec =
                  helperHeightCm <= 156 ? "XS" :
                  helperHeightCm <= 162 ? "S" :
                  helperHeightCm <= 168 ? "M" :
                  helperHeightCm <= 174 ? "L" :
                  helperHeightCm <= 180 ? "XL" : "XXL";
                const euMap: Record<string, string[]> = {
                  XS: ["34", "36"],
                  S: ["36", "38"],
                  M: ["38", "40"],
                  L: ["42", "44"],
                  XL: ["46"],
                  XXL: ["48", "50"],
                };
                const matchingAvailable =
                  product.availableSizes.find(
                    (s) => s.toUpperCase().startsWith(rec) || (euMap[rec] || []).includes(s.trim())
                  ) || product.availableSizes[0];
                return (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[#6B6257]">
                      Recommended atelier length: <strong className="text-[#141210]">{matchingAvailable || rec}</strong>
                    </span>
                    {matchingAvailable && !unavailableSizes.includes(matchingAvailable) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSize(matchingAvailable);
                          setSizeGuideOpen(false);
                        }}
                        className="px-3 py-1.5 bg-[#0F0E0D] text-[#FAF7F2] text-[10px] uppercase tracking-[0.14em] cursor-pointer"
                      >
                        Select {matchingAvailable}
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>

            <p className="text-xs text-[#6B6257] leading-relaxed">
              Measure straight from the highest shoulder point down to your preferred hem length with footwear.
            </p>
            <table className="w-full text-xs border-collapse tabular-nums">
              <thead>
                <tr className="border-b border-[#141210]/15 text-start text-[#6B6257]">
                  <th className="py-2 text-start">Size</th>
                  <th className="py-2 text-start">Length (Inches)</th>
                  <th className="py-2 text-start">Length (cm)</th>
                  <th className="py-2 text-start">UK / EU Ref</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141210]/10">
                <tr><td className="py-2.5 font-medium">XS / 52</td><td>52–53"</td><td>132–135 cm</td><td>UK 6–8 / EU 34–36</td></tr>
                <tr><td className="py-2.5 font-medium">S / 54</td><td>53.5–54.5"</td><td>136–138 cm</td><td>UK 8–10 / EU 36–38</td></tr>
                <tr><td className="py-2.5 font-medium">M / 56</td><td>54.5–56"</td><td>139–142 cm</td><td>UK 10–12 / EU 38–40</td></tr>
                <tr><td className="py-2.5 font-medium">L / 58</td><td>56–57.5"</td><td>142–146 cm</td><td>UK 14–16 / EU 42–44</td></tr>
                <tr><td className="py-2.5 font-medium">XL / 60</td><td>57.5–59"</td><td>146–150 cm</td><td>UK 18–20 / EU 46–48</td></tr>
                <tr><td className="py-2.5 font-medium">XXL / 62</td><td>59.5–61"</td><td>151–155 cm</td><td>UK 20–22 / EU 48–50</td></tr>
              </tbody>
            </table>
            <div className="pt-2 flex justify-end">
              <Link
                to={localizePath("/size-guide")}
                onClick={() => setSizeGuideOpen(false)}
                className="text-xs uppercase tracking-[0.14em] text-[#9C7E52] underline"
              >
                View Full Measurement Guide
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* High-Resolution Macro Zoom Inspection Lightbox */}
      {zoomOpen && (
        <div
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-50 bg-[#0F0E0D]/92 flex flex-col items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl flex items-center justify-between text-[#FAF7F2] pb-3"
          >
            <p className="text-xs uppercase tracking-[0.18em] text-[#C2A477]">
              {product.name} · {product.angleLabels?.[activeImageIdx] || `View ${activeImageIdx + 1}`}
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMacroZoom((m) => !m)}
                className="px-3 py-1.5 border border-[#C2A477]/50 text-[11px] uppercase tracking-[0.16em] text-[#C2A477] cursor-pointer"
              >
                {macroZoom ? "1× Fit Screen" : "1.8× Beadwork Zoom"}
              </button>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                aria-label="Close zoom lightbox"
                className="p-2 text-white hover:text-[#C2A477] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
          <div
            onClick={(e) => {
              e.stopPropagation();
              setMacroZoom((m) => !m);
            }}
            className="w-full max-w-4xl max-h-[78vh] overflow-auto bg-[#141210] flex items-center justify-center cursor-zoom-in"
          >
            <SafeImage
              src={product.images[activeImageIdx] || product.images[0]}
              alt={product.name}
              className={`transition-transform duration-300 ${
                macroZoom ? "scale-[1.8] origin-center" : "max-h-[76vh] w-auto object-contain"
              }`}
            />
          </div>
          {product.images.length > 1 && (
            <div onClick={(e) => e.stopPropagation()} className="flex gap-2 mt-3">
              {product.images.map((img, i) => (
                <button
                  key={`${img}-zoom-${i}`}
                  type="button"
                  onClick={() => setActiveImageIdx(i)}
                  className={`w-12 h-16 overflow-hidden border cursor-pointer ${
                    i === activeImageIdx ? "border-[#C2A477]" : "border-white/20 opacity-60"
                  }`}
                >
                  <SafeImage src={img} alt={`Angle ${i + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {/* Mobile-Only Sticky Add to Bag Bar (compact <= 56px) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 px-4 bg-[#0F0E0D]/95 backdrop-blur-md border-t border-[#C2A477]/30 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#FAF7F2] tabular-nums truncate">{formatPrice(product.priceUsd)}</p>
          <p className="text-[10px] text-[#FAF7F2]/65 uppercase tracking-[0.08em] truncate">
            {selectedColour} · {selectedSize}
          </p>
        </div>
        <button
          type="button"
          disabled={selectedVariantUnavailable}
          onClick={handleAddToBag}
          className="min-h-[40px] px-5 py-2 bg-[#C2A477] text-[#0F0E0D] text-[11px] font-medium uppercase tracking-[0.16em] hover:bg-[#FAF7F2] disabled:bg-stone-500 disabled:text-stone-900 transition-colors cursor-pointer whitespace-nowrap"
        >
          {selectedVariantUnavailable ? "Unavailable" : justAdded ? t("addedToBag") : t("addToBag")}
        </button>
      </div>
    </div>
  );
};
