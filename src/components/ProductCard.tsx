import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Eye, Film, Heart, X } from "lucide-react";
import type { Product } from "../types";
import { useStore } from "../context/StoreContext";
import { SafeImage } from "./SafeImage";

export const ProductCard: React.FC<{ product: Product; variant?: "abaya" | "kaftan" }> = ({
  product,
  variant,
}) => {
  const { formatPrice, localize, localizePath, t, addToBag, storefront, isWishlisted, toggleWishlist } = useStore();
  const [hovered, setHovered] = useState(false);
  const [quickViewOpen, setQuickViewOpen] = useState(false);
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

  useEffect(() => {
    if (!quickViewOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setQuickViewOpen(false);
    };
    document.addEventListener("keydown", onEsc);
    return () => document.removeEventListener("keydown", onEsc);
  }, [quickViewOpen]);

  const primaryImg = product.images[0] || "";
  const secondaryImg = product.images[1] || primaryImg;
  const displayImg = hovered ? secondaryImg : primaryImg;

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
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="group transition-transform duration-200 hover:-translate-y-0.5 flex flex-col justify-between"
      >
        <div>
          <div className="aspect-[3/4] w-full bg-[#F3EDE2] overflow-hidden relative">
            <Link to={localizePath(`/product/${product.slug}`)} className="block w-full h-full">
              <SafeImage
                src={displayImg}
                alt={product.imageAlts?.[0] || `${localizedName} — ${product.colour} ${categoryLabel}`}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
            </Link>

            {product.videoUrl && (
              <span
                title="Includes Atelier Motion Film"
                className="absolute top-3 start-3 px-2 py-1 bg-[#0F0E0D]/75 text-[#FAF7F2] text-[9px] uppercase tracking-[0.14em] inline-flex items-center gap-1"
              >
                <Film className="w-3 h-3 text-[#C2A477]" />
                <span>Film</span>
              </span>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                toggleWishlist(product.slug, selectedColour);
              }}
              aria-label={savedInWishlist ? `Remove ${localizedName} from wishlist` : `Save ${localizedName} to wishlist`}
              className="absolute top-3 end-3 w-9 h-9 bg-white/88 backdrop-blur-xs border border-[#141210]/10 flex items-center justify-center text-[#141210] hover:text-[#9C7E52] transition-colors cursor-pointer"
            >
              <Heart className={`w-4 h-4 ${savedInWishlist ? "fill-[#9C7E52] text-[#9C7E52]" : ""}`} />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setQuickViewOpen(true);
              }}
              aria-label={`${t("quickView")} ${localizedName}`}
              className="opacity-95 md:opacity-0 md:group-hover:opacity-100 focus:opacity-100 transition-opacity duration-200 absolute bottom-3 inset-x-3 py-2.5 bg-[#0F0E0D]/90 backdrop-blur-sm text-[#FAF7F2] border border-[#C2A477]/45 text-[10px] tracking-[0.18em] uppercase flex items-center justify-center gap-2 hover:bg-[#0F0E0D] cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-[#C2A477]" />
              <span>{t("quickView")}</span>
            </button>
          </div>

          <Link to={localizePath(`/product/${product.slug}`)} className="block pt-4 text-center space-y-1.5 px-1">
            <p className="text-[10px] tracking-[0.18em] uppercase text-[#9C7E52] truncate">
              {categoryLabel}
              {product.factualBadge ? ` · ${product.factualBadge}` : ""}
            </p>

            <h3 className="font-serif text-xl leading-snug text-[#141210] group-hover:text-[#9C7E52] transition-colors truncate">
              {localizedName}
            </h3>

            {isKaftanCard && localizedDesc && (
              <p className="text-xs leading-relaxed text-[#6B6257] line-clamp-2 pt-0.5">
                {localizedDesc}
              </p>
            )}

            <p className="text-sm font-medium tabular-nums text-[#141210] pt-0.5">
              {formatPrice(product.priceUsd)}
            </p>

            {/* Centered Live Shade Palette Preview */}
            <div className="flex items-center justify-center gap-1.5 pt-1 min-w-0">
              {visibleShades.map((colName) => {
                const sw = swatches.find((s) => s.name === colName);
                return (
                  <span
                    key={colName}
                    title={colName}
                    className="w-3 h-3 rounded-full border border-[#141210]/20 shrink-0"
                    style={{ background: sw?.gradient || sw?.hex || "#14120F" }}
                  />
                );
              })}
              {extraShadeCount > 0 && (
                <span className="text-[11px] text-[#6B6257] ps-0.5 tabular-nums">+{extraShadeCount}</span>
              )}
            </div>

            {isKaftanCard && product.availableColours.length > 0 && (
              <p className="text-[11px] text-[#6B6257] truncate">
                {product.availableColours.join(" · ")}
              </p>
            )}
          </Link>
        </div>

        {isKaftanCard && (
          <div className="pt-3 px-1">
            <Link
              to={localizePath(`/product/${product.slug}`)}
              className="block w-full py-2.5 text-center text-[11px] tracking-[0.18em] uppercase border border-[#141210]/25 text-[#141210] hover:bg-[#0F0E0D] hover:text-[#FAF7F2] hover:border-[#0F0E0D] transition-colors"
            >
              {t("viewProduct")}
            </Link>
          </div>
        )}
      </div>

      {/* VIP Quick View Modal */}
      {quickViewOpen && (
        <div
          onClick={() => setQuickViewOpen(false)}
          className="fixed inset-0 z-50 bg-[#0F0E0D]/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FAF7F2] border border-[#C2A477]/30 max-w-3xl w-full max-h-[90vh] overflow-y-auto grid grid-cols-1 md:grid-cols-2 shadow-2xl animate-atelier-in"
          >
            <div className="aspect-[3/4] bg-[#F3EDE2]">
              <SafeImage src={product.images[0]} alt={localizedName} className="w-full h-full object-cover" />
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
                    className="p-1.5 text-[#6B6257] hover:text-[#141210] cursor-pointer"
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

                <p className="text-xs leading-relaxed text-[#6B6257]">
                  {localize(product.descriptionI18n, product.description)}
                </p>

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
                          title={isUnavail ? `${cName} (Unavailable)` : cName}
                          onClick={() => !isUnavail && setSelectedColour(cName)}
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
