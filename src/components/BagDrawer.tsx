import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Minus, Plus, Trash2, X } from "lucide-react";
import { useStore } from "../context/StoreContext";
import { SafeImage } from "./SafeImage";

export const BagDrawer: React.FC = () => {
  const {
    bag,
    bagSubtotalUsd,
    bagDrawerOpen,
    setBagDrawerOpen,
    updateBagQty,
    removeFromBag,
    formatPrice,
    country,
    t,
    localizePath,
  } = useStore();

  const [shippingEstimateUsd, setShippingEstimateUsd] = useState<number | null>(null);

  useEffect(() => {
    if (!bagDrawerOpen || bag.length === 0 || !country) {
      setShippingEstimateUsd(null);
      return;
    }
    let cancelled = false;
    fetch("/api/shipping/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        countryCode: country.code,
        items: bag.map((i) => ({ slug: i.slug, quantity: i.quantity })),
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data?.options?.[0]) {
          setShippingEstimateUsd(Number(data.options[0].costUsd));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [bagDrawerOpen, bag, country]);

  if (!bagDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-[#0F0E0D]/60" onClick={() => setBagDrawerOpen(false)} />
      <aside
        aria-label={t("bag")}
        className="relative w-full max-w-md bg-[#FAF7F2] h-full flex flex-col justify-between shadow-2xl border-s border-[#141210]/10"
      >
        <div className="px-6 py-5 border-b border-[#141210]/10 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-xl tracking-[0.08em] text-[#141210]">{t("bag")}</h2>
            <p className="text-xs text-[#6B6257] mt-0.5">
              {country?.flag} {country?.nameEn} · {country?.shippingMethods?.[0]?.carrier || "Insured Courier"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBagDrawerOpen(false)}
            aria-label="Close bag"
            className="w-10 h-10 inline-flex items-center justify-center text-[#6B6257] hover:text-[#141210] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-[#141210]/10">
          {bag.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <p className="text-sm text-[#6B6257]">{t("emptyBag")}</p>
              <Link
                to={localizePath("/collection")}
                onClick={() => setBagDrawerOpen(false)}
                className="inline-block px-6 py-3 text-xs tracking-[0.16em] uppercase bg-[#0F0E0D] text-[#FAF7F2] hover:bg-[#1C1917]"
              >
                {t("exploreCollection")}
              </Link>
            </div>
          ) : (
            bag.map((item) => (
              <div key={item.key} className="py-4 flex gap-4">
                <div className="w-20 h-24 shrink-0 bg-[#F3EDE2] overflow-hidden">
                  <SafeImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={localizePath(`/product/${item.slug}`)}
                      onClick={() => setBagDrawerOpen(false)}
                      className="text-sm font-medium text-[#141210] hover:text-[#9C7E52] truncate"
                    >
                      {item.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFromBag(item.key)}
                      aria-label={`Remove ${item.name}`}
                      className="text-[#6B6257] hover:text-red-700 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[#6B6257] mt-1">
                    {t("size")}: {item.size} · {t("colour")}: {item.colour}
                  </p>
                  {item.customNotes && (
                    <p className="text-[11px] text-[#9C7E52] mt-1 truncate">{item.customNotes}</p>
                  )}
                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center border border-[#141210]/15 bg-white">
                      <button
                        type="button"
                        onClick={() => updateBagQty(item.key, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="w-8 h-8 inline-flex items-center justify-center hover:bg-[#F3EDE2] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-3 text-xs tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateBagQty(item.key, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="w-8 h-8 inline-flex items-center justify-center hover:bg-[#F3EDE2] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-sm font-medium tabular-nums text-[#141210]">
                      {formatPrice(item.priceUsd * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {bag.length > 0 && (
          <div className="p-6 border-t border-[#141210]/10 bg-[#F3EDE2]/60 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#6B6257]">{t("subtotal")}</span>
              <span className="font-medium tabular-nums text-[#141210]">{formatPrice(bagSubtotalUsd)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#6B6257]">{t("shippingEstimate")} ({country?.code})</span>
              <span className="tabular-nums text-[#141210]">
                {shippingEstimateUsd !== null ? formatPrice(shippingEstimateUsd) : "Calculated at checkout"}
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-[#6B6257]">
              {country?.customsNote}
            </p>
            <div className="pt-2 flex flex-col gap-2">
              <Link
                to={localizePath("/checkout")}
                onClick={() => setBagDrawerOpen(false)}
                className="w-full py-3.5 text-center text-xs tracking-[0.18em] uppercase bg-[#0F0E0D] text-[#FAF7F2] hover:bg-[#1C1917] transition-colors"
              >
                {t("checkout")}
              </Link>
              <Link
                to={localizePath("/bag")}
                onClick={() => setBagDrawerOpen(false)}
                className="w-full py-2.5 text-center text-xs tracking-[0.14em] uppercase border border-[#141210]/20 text-[#141210] hover:border-[#141210] transition-colors"
              >
                View Full Bag
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
