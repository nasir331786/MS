import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Eye, Film, Heart, X } from "lucide-react";
import type { Product } from "../types";
import { useStore } from "../context/StoreContext";
import { SafeImage } from "./SafeImage";

interface ProductCardProps {
  product: Product;
  variant?: "abaya" | "kaftan";
  theme?: "light" | "dark";
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  variant,
  theme = "light",
}) => {
  const { formatPrice, localize, localizePath, t, addToBag, storefront, isWishlisted, toggleWishlist } = useStore();
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [quickViewImgIdx, setQuickViewImgIdx] = useState(0);
  const [previewColour, setPreviewColour] = useState<string | null>(null);

  const unavailableColours = product.unavailableColours || [];
  const unavailableSizes = product.unavailableSizes || [];
  const firstAvailableColour =
    product.availableColours.find((c) => !unavailableColours.includes(c)) || product.colour;
  const firstAvailableSize =
    product.availableSizes.find((s) => !unavailableSizes.includes(s)) || product.availableSizes[0] || "M";
  const [selectedSize, setSelectedSize] = useState(firstAvailableSize);
  const [selectedColour, setSelectedColour] = useState(firstAvailableColour);
  const [added, setAdded] = useState(false);

  const isKaftanCard = variant === "kaftan" || product.collectionType === "kaftan";
  const isDark = theme === "dark";

  useEffect(() => {
    if (!quickViewOpen) return;
    setQuickViewImgIdx(0);
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setQuickViewOpen(false);
    };
    document.addEventListener("keydown", onEsc);
    return () => document.removeEventListener("keydown", onEsc);
  }, [quickViewOpen]);

  const colourOverrideImg = previewColour ? product.colourImages?.[previewColour] : undefined;
  const primaryImg = colourOverrideImg || product.images[0] || "";
  const secondaryImg =
    !colourOverrideImg && product.images[1] && product.images[1] !== primaryImg
      ? product.images[1]
      : "";

  const localizedName = localize(product.nameI18n, product.name);
  const localizedDesc = localize(product.descriptionI18n, product.description);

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

  const swatches = storefront?.swatches || [];
  const visibleShades = product.availableColours.slice(0, 5);
  const extraShadeCount = Math.max(0, product.availableColours.length - visibleShades.length);
  const savedInWishlist = isWishlisted(product.slug);

  return (
    <>
      <article className="group flex flex-col justify-between transition-transform duration-200 md:hover:-translate-y-0.5 min-w-0">
        <div>
          <div
            className={`aspect-[3/4] w-full overflow-hidden relative ${
              isDark ? "bg-[#171513]" : "bg-[#F3EDE2]"
            }`}
          >
            <Link to={localizePath(`/product/${product.slug}`)} className="block w-full h-full relative">
              <SafeImage
                src={primaryImg}
                alt={product.imageAlts?.[0] || `${localizedName} — ${product.colour} ${categoryLabel}`}
                className="w-full h-full object-cover object-top transition-transform duration-700 md:group-hover:scale-[1.03]"
              />
              {secondaryImg && (
                <SafeImage
                  src={secondaryImg}
                  alt={product.imageAlts?.[1] || `${localizedName} — alternate studio angle`}
                  className="hidden md:block absolute inset-0 w-full h-full object-cover object-top opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                />
              )}
            </Link>

            {/* Genuine Editorial Status Tags (New Arrival / Motion Film) */}
            {(product.isNewArrival || product.videoUrl) && (
              <div className="absolute top-2.5 start-2.5 sm:top-3 sm:start-3 flex flex-col items-start gap-1.5 pointer-events-none">
                {product.isNewArrival && (
                  <span className="px-2.5 py-1 bg-[#0F0E0D]/85 text-[#FAF7F2] border border-[#C2A477]/35 text-[9px] tracking-[0.18em] uppercase">
                    New Arrival
                  </span>
                )}
                {product.videoUrl && (
                  <span
                    title="Includes Atelier Motion Film"
                    className="px-2 py-1 bg-[#0F0E0D]/75 text-[#FAF7F2] text-[9px] uppercase tracking-[0.14em] inline-flex items-center gap-1"
                  >
                    <Film className="w-3 h-3 text-[#C2A477]" />
                    <span>Film</span>
                  </span>
                )}
              </div>
            )}

            {/* Wishlist Toggle */}
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                toggleWishlist(product.slug, selectedColour);
              }}
              aria-label={
                savedInWishlist ? `Remove ${localizedName} from wishlist` : `Save ${localizedName} to wishlist`
              }
              className={`absolute top-2.5 end-2.5 sm:top-3 sm:end-3 w-10 h-10 sm:w-9 sm:h-9 flex items-center justify-center transition-colors cursor-pointer ${
                isDark
                  ? "bg-[#0F0E0D]/80 text-[#FAF7F2] border border-[#C2A477]/30 hover:text-[#C2A477]"
                  : "bg-white/90 text-[#141210] border border-[#141210]/10 hover:text-[#9C7E52]"
              }`}
            >
              <Heart className={`w-4 h-4 ${savedInWishlist ? "fill-[#9C7E52] text-[#9C7E52]" : ""}`} />
            </button>

            {/* Desktop Quick View Bar */}
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setQuickViewOpen(true);
              }}
              aria-label={`${t("quickView")} ${localizedName}`}
              className="hidden md:flex opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity duration-200 absolute bottom-3 inset-x-3 py-2.5 bg-[#0F0E0D]/90 backdrop-blur-sm text-[#FAF7F2] border border-[#C2A477]/45 text-[10px] tracking-[0.18em] uppercase items-center justify-center gap-2 hover:bg-[#0F0E0D] cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-[#C2A477]" />
              <span>{t("quickView")}</span>
            </button>

            {/* Mobile Touch Quick View Trigger (Corner icon so garment photo stays unobstructed) */}
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setQuickViewOpen(true);
              }}
              aria-label={`${t("quickView")} ${localizedName}`}
              className="md:hidden absolute bottom-2.5 end-2.5 w-10 h-10 bg-[#0F0E0D]/80 text-[#FAF7F2] border border-[#C2A477]/40 flex items-center justify-center cursor-pointer"
            >
              <Eye className="w-4 h-4 text-[#C2A477]" />
            </button>
          </div>

          <div className="pt-3.5 sm:pt-4 text-center space-y-1.5 px-1">
            <p
              className={`text-[10px] tracking-[0.16em] uppercase truncate ${
                isDark ? "text-[#C2A477]" : "text-[#9C7E52]"
              }`}
            >
              {categoryLabel}
            </p>

            <Link to={localizePath(`/product/${product.slug}`)} className="block">
              <h3
                className={`font-serif text-base sm:text-xl leading-snug transition-colors line-clamp-1 ${
                  isDark
                    ? "text-[#FAF7F2] group-hover:text-[#C2A477]"
                    : "text-[#141210] group-hover:text-[#9C7E52]"
                }`}
              >
                {localizedName}
              </h3>
            </Link>

            {isKaftanCard && localizedDesc && (
              <p
                className={`hidden sm:line-clamp-2 text-xs leading-relaxed pt-0.5 ${
                  isDark ? "text-[#FAF7F2]/65" : "text-[#6B6257]"
                }`}
              >
                {localizedDesc}
              </p>
            )}

            <p
              className={`text-xs sm:text-sm font-medium tabular-nums pt-0.5 ${
                isDark ? "text-[#FAF7F2]/90" : "text-[#141210]"
              }`}
            >
              {formatPrice(product.priceUsd)}
            </p>

            {/* Interactive Shade Swatches Preview */}
            {visibleShades.length > 0 && (
              <div className="flex items-center justify-center gap-1.5 pt-1 min-w-0">
                {visibleShades.map((colName) => {
                  const sw = swatches.find((s) => s.name === colName);
                  const activePreview = (previewColour || product.colour) === colName;
                  return (
                    <button
                      key={colName}
                      type="button"
                      title={colName}
                      aria-label={`Preview ${colName} for ${localizedName}`}
                      onClick={(e) => {
                        e.preventDefault();
                        setPreviewColour(colName);
                        setSelectedColour(colName);
                      }}
                      className={`w-3.5 h-3.5 rounded-full border shrink-0 cursor-pointer transition-transform ${
                        activePreview
                          ? isDark
                            ? "border-[#FAF7F2] scale-110 ring-1 ring-[#C2A477]"
                            : "border-[#141210] scale-110 ring-1 ring-[#C2A477]"
                          : isDark
                          ? "border-[#FAF7F2]/30"
                          : "border-[#141210]/20"
                      }`}
                      style={{ background: sw?.gradient || sw?.hex || "#14120F" }}
                    />
                  );
                })}
                {extraShadeCount > 0 && (
                  <span
                    className={`text-[10px] ps-0.5 tabular-nums ${
                      isDark ? "text-[#FAF7F2]/65" : "text-[#6B6257]"
                    }`}
                  >
                    +{extraShadeCount}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="pt-3 px-1">
          <Link
            to={localizePath(`/product/${product.slug}`)}
            className={`min-h-[38px] sm:min-h-[40px] px-3 py-2 flex items-center justify-center text-center text-[10px] sm:text-[11px] tracking-[0.18em] uppercase border transition-colors whitespace-nowrap ${
              isDark
                ? "border-[#C2A477]/40 text-[#FAF7F2] hover:bg-[#C2A477] hover:text-[#0F0E0D] hover:border-[#C2A477]"
                : "border-[#141210]/22 text-[#141210] hover:bg-[#0F0E0D] hover:text-[#FAF7F2] hover:border-[#0F0E0D]"
            }`}
          >
            {t("viewProduct")}
          </Link>
        </div>
      </article>

      {/* VIP Quick View Modal */}
      {quickViewOpen && (
        <div
          onClick={() => setQuickViewOpen(false)}
          className="fixed inset-0 z-50 bg-[#0F0E0D]/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FAF7F2] border border-[#C2A477]/30 max-w-3xl w-full max-h-[90vh] overflow-y-auto grid grid-cols-1 md:grid-cols-2 shadow-2xl animate-atelier-in text-[#141210]"
          >
            <div className="bg-[#F3EDE2] flex flex-col">
              <div className="aspect-[3/4] overflow-hidden relative">
                <SafeImage
                  src={product.images[quickViewImgIdx] || product.images[0]}
                  alt={localizedName}
                  className="w-full h-full object-cover object-top"
                />
                {product.isNewArrival && (
                  <span className="absolute top-3 start-3 px-2.5 py-1 bg-[#0F0E0D]/85 text-[#FAF7F2] text-[9px] tracking-[0.18em] uppercase">
                    New Arrival
                  </span>
                )}
              </div>
              {product.images.length > 1 && (
                <div className="grid grid-cols-5 gap-1.5 p-2 bg-white border-t border-[#141210]/10">
                  {product.images.slice(0, 5).map((img, idx) => (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => setQuickViewImgIdx(idx)}
                      className={`aspect-[3/4] overflow-hidden border cursor-pointer ${
                        quickViewImgIdx === idx ? "border-[#141210]" : "border-transparent opacity-65 hover:opacity-100"
                      }`}
                    >
                      <SafeImage src={img} alt={`${localizedName} view ${idx + 1}`} className="w-full h-full object-cover object-top" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="p-6 sm:p-8 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] tracking-[0.16em] uppercase text-[#9C7E52]">
                      {product.refCode} · {categoryLabel}
                    </p>
                    <h2 className="font-serif text-2xl sm:text-3xl text-[#141210] mt-1">{localizedName}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuickViewOpen(false)}
                    aria-label="Close quick view"
                    className="p-2 text-[#6B6257] hover:text-[#141210] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex items-baseline justify-between border-b border-[#141210]/10 pb-3">
                  <p className="text-xl font-medium tabular-nums text-[#141210]">
                    {formatPrice(product.priceUsd)}
                  </p>
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#9C7E52]">
                    {product.isMadeToOrder ? t("madeToOrder") : t("readyToDispatch")}
                  </p>
                </div>

                <p className="text-xs leading-relaxed text-[#6B6257]">{localizedDesc}</p>

                <p className="text-[11px] text-[#1C1917] bg-[#F3EDE2]/70 px-3 py-2 border border-[#141210]/8">
                  <span className="text-[#9C7E52] uppercase tracking-wider">{t("fabricInfo")}:</span> {product.fabric}
                </p>

                <div className="space-y-2">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B6257]">
                    {t("colour")}: <strong className="text-[#141210]">{selectedColour}</strong>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {product.availableColours.slice(0, 10).map((cName) => {
                      const sw = swatches.find((s) => s.name === cName);
                      const isUnavail = unavailableColours.includes(cName);
                      return (
                        <button
                          key={cName}
                          type="button"
                          disabled={isUnavail}
                          title={isUnavail ? `${cName} (Currently Unavailable)` : cName}
                          onClick={() => {
                            if (isUnavail) return;
                            setSelectedColour(cName);
                            const mapped = product.colourImages?.[cName];
                            if (mapped) {
                              const idx = product.images.indexOf(mapped);
                              if (idx >= 0) setQuickViewImgIdx(idx);
                            }
                          }}
                          className={`w-6 h-6 rounded-full border ${
                            isUnavail
                              ? "opacity-30 cursor-not-allowed border-[#141210]/15"
                              : selectedColour === cName
                              ? "border-[#141210] ring-2 ring-[#C2A477] cursor-pointer"
                              : "border-[#141210]/20 cursor-pointer"
                          }`}
                          style={{ background: sw?.gradient || sw?.hex || "#14120F" }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B6257]">{t("size")}</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {product.availableSizes.map((sz) => {
                      const isUnavail = unavailableSizes.includes(sz);
                      return (
                        <button
                          key={sz}
                          type="button"
                          disabled={isUnavail}
                          onClick={() => !isUnavail && setSelectedSize(sz)}
                          className={`py-2 text-[11px] border ${
                            isUnavail
                              ? "bg-stone-100 text-[#6B6257]/40 line-through cursor-not-allowed border-[#141210]/10"
                              : selectedSize === sz
                              ? "bg-[#0F0E0D] text-[#FAF7F2] border-[#0F0E0D] cursor-pointer"
                              : "bg-white text-[#141210] border-[#141210]/15 cursor-pointer"
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  disabled={unavailableSizes.includes(selectedSize) || unavailableColours.includes(selectedColour)}
                  onClick={() => {
                    if (unavailableSizes.includes(selectedSize) || unavailableColours.includes(selectedColour)) return;
                    addToBag(product, { size: selectedSize, colour: selectedColour, quantity: 1 });
                    setAdded(true);
                    setTimeout(() => {
                      setAdded(false);
                      setQuickViewOpen(false);
                    }, 900);
                  }}
                  className="w-full py-3.5 text-xs tracking-[0.18em] uppercase bg-[#0F0E0D] text-[#FAF7F2] hover:bg-[#1C1917] disabled:bg-stone-300 disabled:text-stone-600 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {added ? (
                    <>
                      <Check className="w-4 h-4 text-[#C2A477]" />
                      <span>{t("addedToBag")}</span>
                    </>
                  ) : (
                    <span>{t("addToBag")}</span>
                  )}
                </button>
                <Link
                  to={localizePath(`/product/${product.slug}`)}
                  onClick={() => setQuickViewOpen(false)}
                  className="block w-full py-2.5 text-center text-xs tracking-[0.14em] uppercase border border-[#141210]/20 hover:border-[#141210]"
                >
                  {t("viewFullDetails")}
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
