import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Minus, Plus, Trash2 } from "lucide-react";
import { useStore } from "../context/StoreContext";
import { SeoManager } from "../components/SeoManager";
import { SafeImage } from "../components/SafeImage";
import type { ShippingMethod } from "../types";

export const BagPage: React.FC = () => {
  const { bag, bagSubtotalUsd, updateBagQty, removeFromBag, formatPrice, country, t, localizePath } = useStore();
  const [shippingOpt, setShippingOpt] = useState<(ShippingMethod & { costUsd: number }) | null>(null);

  useEffect(() => {
    if (!bag.length || !country) {
      setShippingOpt(null);
      return;
    }
    fetch("/api/shipping/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        countryCode: country.code,
        items: bag.map((i) => ({ slug: i.slug, quantity: i.quantity })),
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.options?.[0]) setShippingOpt(d.options[0]);
      })
      .catch(() => {});
  }, [bag, country]);

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 py-14 lg:py-20">
      <SeoManager title={t("bag")} />
      <h1 className="font-serif text-4xl text-[#141210] mb-10">{t("bag")}</h1>

      {bag.length === 0 ? (
        <div className="py-16 border border-[#141210]/10 bg-white text-center space-y-4">
          <p className="text-sm text-[#6B6257]">{t("emptyBag")}</p>
          <Link
            to={localizePath("/collection")}
            className="inline-block px-7 py-3.5 text-xs tracking-[0.18em] uppercase bg-[#0F0E0D] text-[#FAF7F2]"
          >
            {t("exploreCollection")}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-8 divide-y divide-[#141210]/10 border-t border-b border-[#141210]/10">
            {bag.map((item) => (
              <div key={item.key} className="py-6 flex gap-5">
                <div className="w-24 h-32 shrink-0 bg-[#F3EDE2] overflow-hidden">
                  <SafeImage src={item.image} alt={item.name} className="w-full h-full object-cover object-top" />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <Link to={localizePath(`/product/${item.slug}`)} className="font-serif text-xl text-[#141210] hover:text-[#9C7E52]">
                        {item.name}
                      </Link>
                      <p className="text-xs text-[#6B6257] mt-1">
                        {item.refCode} · {t("size")}: {item.size} · {t("colour")}: {item.colour}
                      </p>
                      {item.customNotes && <p className="text-xs text-[#9C7E52] mt-1">{item.customNotes}</p>}
                    </div>
                    <span className="text-base font-medium tabular-nums">{formatPrice(item.priceUsd * item.quantity)}</span>
                  </div>

                  <div className="flex items-center justify-between pt-4">
                    <div className="inline-flex items-center border border-[#141210]/15 bg-white">
                      <button
                        type="button"
                        onClick={() => updateBagQty(item.key, item.quantity - 1)}
                        className="w-9 h-9 inline-flex items-center justify-center hover:bg-[#F3EDE2] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-4 text-xs tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateBagQty(item.key, item.quantity + 1)}
                        className="w-9 h-9 inline-flex items-center justify-center hover:bg-[#F3EDE2] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromBag(item.key)}
                      className="inline-flex items-center gap-1.5 text-xs text-[#6B6257] hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4 bg-[#F3EDE2]/70 border border-[#141210]/10 p-6 sm:p-8 space-y-5 h-fit">
            <h2 className="font-serif text-2xl text-[#141210]">{t("orderSummary")}</h2>
            <div className="space-y-3 text-sm border-b border-[#141210]/10 pb-4">
              <div className="flex justify-between">
                <span className="text-[#6B6257]">{t("subtotal")}</span>
                <span className="tabular-nums font-medium">{formatPrice(bagSubtotalUsd)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B6257]">{t("shippingEstimate")} ({country?.flag} {country?.nameEn})</span>
                <span className="tabular-nums">{shippingOpt ? formatPrice(shippingOpt.costUsd) : "—"}</span>
              </div>
              {shippingOpt && (
                <p className="text-xs text-[#6B6257]">
                  {shippingOpt.carrier} · {shippingOpt.transitMinDays}–{shippingOpt.transitMaxDays} business days
                </p>
              )}
            </div>
            <p className="text-xs leading-relaxed text-[#6B6257]">{country?.customsNote}</p>
            <p className="text-[11px] leading-relaxed text-[#6B6257]">{t("currencyDisclaimer")}</p>
            <Link
              to={localizePath("/checkout")}
              className="block w-full py-4 text-center text-xs tracking-[0.18em] uppercase bg-[#0F0E0D] text-[#FAF7F2] hover:bg-[#1C1917]"
            >
              {t("checkout")}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export const CheckoutPage: React.FC = () => {
  const {
    storefront,
    bag,
    bagSubtotalUsd,
    countryCode,
    country,
    currencyCode,
    currency,
    formatPrice,
    clearBag,
    language,
    t,
    localize,
    localizePath,
    setPreferencesModalOpen,
    trackEvent,
    sessionId,
  } = useStore();

  const [form, setForm] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    countryCode: countryCode || "IN",
    addressLine1: "",
    addressLine2: "",
    city: "",
    stateProvince: "",
    postalCode: "",
    notes: "",
    promoCode: "",
    packagingOption: "standard" as "standard" | "signature_atelier",
    giftMessage: "",
    giftCardCode: "",
    customsAcknowledged: false,
  });

  const [giftCardState, setGiftCardState] = useState<{
    appliedCode: string;
    balanceUsd: number;
    recipientName: string;
  } | null>(null);
  const [giftCardMsg, setGiftCardMsg] = useState<string | null>(null);
  const [shippingData, setShippingData] = useState<{
    options: Array<ShippingMethod & { costUsd: number }>;
    customsNote: string;
    processingDaysNote: string;
  } | null>(null);
  const [selectedShippingId, setSelectedShippingId] = useState("");
  const [selectedPaymentCode, setSelectedPaymentCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    orderNumber: string;
    checkoutMode: string;
    paymentStatus: string;
    orderStatus: string;
    totalUsd: number;
    giftCardDiscountUsd?: number;
    packagingOption?: string;
    displayCurrencyTotal: string;
    shippingMethod: string;
    carrier: string;
    customsNote: string;
  } | null>(null);

  useEffect(() => {
    if (bag.length > 0) {
      trackEvent("checkout_start", { meta: { itemCount: bag.length, subtotalUsd: bagSubtotalUsd } });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setForm((f) => ({ ...f, countryCode }));
  }, [countryCode]);

  useEffect(() => {
    if (!storefront?.paymentMethods?.length) return;
    setSelectedPaymentCode((prev) => prev || storefront.paymentMethods[0].code);
  }, [storefront]);

  useEffect(() => {
    if (!form.countryCode || bag.length === 0) return;
    fetch("/api/shipping/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        countryCode: form.countryCode,
        items: bag.map((i) => ({ slug: i.slug, quantity: i.quantity })),
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setShippingData(d);
          if (d.options?.[0]) setSelectedShippingId(d.options[0].id);
        }
      })
      .catch(() => {});
  }, [form.countryCode, bag]);

  const activeShipping = shippingData?.options.find((o) => o.id === selectedShippingId) || shippingData?.options[0] || null;
  const activeCampaign = storefront?.activeCampaign;
  const discountUsd =
    activeCampaign?.hasPromoCode && form.promoCode.trim()
      ? Math.round((bagSubtotalUsd * activeCampaign.discountPercent) / 100 * 100) / 100
      : 0;
  const preGiftTotalUsd = Math.max(0, bagSubtotalUsd - discountUsd + (activeShipping?.costUsd || 0));
  const giftCardDiscountUsd = giftCardState
    ? Math.min(preGiftTotalUsd, Math.round(giftCardState.balanceUsd * 100) / 100)
    : 0;
  const totalUsd = Math.max(0, Math.round((preGiftTotalUsd - giftCardDiscountUsd) * 100) / 100);

  async function validateGiftCard() {
    setGiftCardMsg(null);
    const code = form.giftCardCode.trim().toUpperCase();
    if (!code) {
      setGiftCardState(null);
      return;
    }
    try {
      const res = await fetch("/api/gift-cards/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok || !data.usable) {
        setGiftCardState(null);
        setGiftCardMsg(data.error || "Gift card is pending activation or has no remaining balance.");
        return;
      }
      setGiftCardState({
        appliedCode: data.code,
        balanceUsd: Number(data.balanceUsd),
        recipientName: data.recipientName,
      });
      setGiftCardMsg(`Gift card ${data.code} verified ($${data.balanceUsd} USD available).`);
    } catch {
      setGiftCardMsg("Unable to verify gift card right now.");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          giftCardCode: giftCardState ? giftCardState.appliedCode : form.giftCardCode.trim(),
          sessionId,
          language,
          currencyCode,
          shippingMethodId: selectedShippingId,
          paymentMethodCode: selectedPaymentCode,
          items: bag.map((i) => ({
            slug: i.slug,
            quantity: i.quantity,
            size: i.size,
            colour: i.colour,
            customNotes: i.customNotes,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to submit order.");
      setConfirmation(data);
      clearBag();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmation) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20">
        <SeoManager title="Order Reference Confirmed" />
        <div className="bg-white border border-[#141210]/15 p-8 sm:p-12 space-y-6">
          <div className="flex items-center gap-3 text-[#9C7E52]">
            <CheckCircle2 className="w-6 h-6" />
            <span className="text-xs tracking-[0.2em] uppercase">
              {confirmation.checkoutMode === "order_request"
                ? "Atelier Order Request Registered"
                : "Order Registered"}
            </span>
          </div>
          <h1 className="font-serif text-4xl text-[#141210]">
            Reference {confirmation.orderNumber}
          </h1>
          <p className="text-sm leading-relaxed text-[#6B6257]">
            {confirmation.checkoutMode === "order_request"
              ? "Your order request has been recorded honestly without charging your card. Our atelier concierge will verify stock/production timeline, confirm final shipping, and issue an official payment invoice."
              : "Your order has been logged and awaits payment confirmation."}
          </p>

          <div className="border-t border-b border-[#141210]/10 py-5 space-y-2 text-sm tabular-nums">
            <div className="flex justify-between">
              <span className="text-[#6B6257]">Order Status</span>
              <span className="font-medium">{confirmation.orderStatus}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6B6257]">Payment Status</span>
              <span className="font-medium">{confirmation.paymentStatus}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6B6257]">Shipping Courier</span>
              <span>{confirmation.carrier}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6B6257]">Presentation</span>
              <span>
                {confirmation.packagingOption === "signature_atelier"
                  ? "Signature Presentation Box"
                  : "Breathable Cotton Garment Bag"}
              </span>
            </div>
            {Boolean(confirmation.giftCardDiscountUsd) && Number(confirmation.giftCardDiscountUsd) > 0 && (
              <div className="flex justify-between text-[#9C7E52]">
                <span>Gift Card Applied</span>
                <span>-${Number(confirmation.giftCardDiscountUsd).toLocaleString("en-US")} USD</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#6B6257]">Displayed Currency Total</span>
              <span className="font-medium">{confirmation.displayCurrencyTotal}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6B6257]">Base Settlement Amount (USD)</span>
              <span>${confirmation.totalUsd.toLocaleString("en-US")} USD</span>
            </div>
          </div>

          <p className="text-xs text-[#6B6257] leading-relaxed">{confirmation.customsNote}</p>

          <div className="flex flex-wrap gap-4 pt-2">
            <Link
              to={localizePath(`/track-order?ref=${confirmation.orderNumber}`)}
              className="px-6 py-3 text-xs tracking-[0.16em] uppercase bg-[#0F0E0D] text-[#FAF7F2]"
            >
              {t("footerTrackOrder")}
            </Link>
            <Link
              to={localizePath("/collection")}
              className="px-6 py-3 text-xs tracking-[0.16em] uppercase border border-[#141210]/20"
            >
              {t("continueShopping")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (bag.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24 text-center space-y-4">
        <SeoManager title="Checkout" />
        <h1 className="font-serif text-3xl">{t("emptyBag")}</h1>
        <Link to={localizePath("/collection")} className="inline-block px-7 py-3.5 text-xs tracking-[0.18em] uppercase bg-[#0F0E0D] text-[#FAF7F2]">
          {t("exploreCollection")}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 py-14 lg:py-20">
      <SeoManager title={t("internationalCheckout")} />
      <h1 className="font-serif text-4xl text-[#141210] mb-10">{t("internationalCheckout")}</h1>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left: Recipient, International Address, Shipping Method, Payment */}
        <div className="lg:col-span-7 space-y-8">
          <div className="bg-white border border-[#141210]/10 p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-2xl text-[#141210]">{t("recipientAddress")}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#6B6257] mb-1">{t("fullName")} *</label>
                <input
                  required
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20 outline-none focus:border-[#C2A477]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#6B6257] mb-1">{t("emailAddress")} *</label>
                <input
                  type="email"
                  required
                  value={form.customerEmail}
                  onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20 outline-none focus:border-[#C2A477]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#6B6257] mb-1">{t("phoneWhatsapp")} *</label>
                <input
                  required
                  value={form.customerPhone}
                  onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20 outline-none focus:border-[#C2A477]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#6B6257] mb-1">{t("destinationCountry")} *</label>
                <button
                  type="button"
                  onClick={() => setPreferencesModalOpen(true)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20 bg-[#FAF7F2]/60 hover:border-[#C2A477] flex items-center justify-between text-start cursor-pointer"
                >
                  <span>
                    {country?.flag} {country?.nameEn || form.countryCode}
                  </span>
                  <span className="text-[11px] uppercase tracking-[0.12em] text-[#9C7E52]">Change</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-[0.12em] text-[#6B6257] mb-1">{t("streetAddress")} *</label>
              <input
                required
                value={form.addressLine1}
                onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20 outline-none focus:border-[#C2A477]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#6B6257] mb-1">{t("city")} *</label>
                <input
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20 outline-none focus:border-[#C2A477]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#6B6257] mb-1">{t("stateProvince")}</label>
                <input
                  value={form.stateProvince}
                  onChange={(e) => setForm({ ...form, stateProvince: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20 outline-none focus:border-[#C2A477]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#6B6257] mb-1">{t("postalCode")}</label>
                <input
                  value={form.postalCode}
                  onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20 outline-none focus:border-[#C2A477]"
                />
              </div>
            </div>
          </div>

          {/* 2. Shipping Method */}
          <div className="bg-white border border-[#141210]/10 p-6 sm:p-8 space-y-4">
            <h2 className="font-serif text-2xl text-[#141210]">{t("courierMethod")}</h2>
            {shippingData?.options.map((opt) => (
              <label
                key={opt.id}
                className={`flex items-start justify-between gap-4 p-4 border cursor-pointer ${
                  selectedShippingId === opt.id ? "border-[#141210] bg-[#FAF7F2]" : "border-[#141210]/15"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="shippingMethod"
                    checked={selectedShippingId === opt.id}
                    onChange={() => setSelectedShippingId(opt.id)}
                    className="mt-1"
                  />
                  <div>
                    <p className="text-sm font-medium text-[#141210]">{opt.name}</p>
                    <p className="text-xs text-[#6B6257]">
                      {opt.carrier} · Transit: {opt.transitMinDays}–{opt.transitMaxDays} business days · Tracked
                    </p>
                  </div>
                </div>
                <span className="text-sm font-medium tabular-nums">{formatPrice(opt.costUsd)}</span>
              </label>
            ))}
            {shippingData?.processingDaysNote && (
              <p className="text-xs text-[#6B6257]">{shippingData.processingDaysNote}</p>
            )}
          </div>

          {/* 3. Payment Method */}
          <div className="bg-white border border-[#141210]/10 p-6 sm:p-8 space-y-4">
            <h2 className="font-serif text-2xl text-[#141210]">{t("paymentMethodTitle")}</h2>
            {(storefront?.paymentMethods || []).map((pm) => (
              <label
                key={pm.id}
                className={`flex items-start gap-3 p-4 border cursor-pointer ${
                  selectedPaymentCode === pm.code ? "border-[#141210] bg-[#FAF7F2]" : "border-[#141210]/15"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={selectedPaymentCode === pm.code}
                  onChange={() => setSelectedPaymentCode(pm.code)}
                  className="mt-1"
                />
                <div>
                  <p className="text-sm font-medium text-[#141210]">{localize(pm.nameI18n)}</p>
                  <p className="text-xs text-[#6B6257] mt-1 leading-relaxed">{localize(pm.descriptionI18n)}</p>
                </div>
              </label>
            ))}

            <div>
              <label className="block text-xs uppercase tracking-[0.12em] text-[#6B6257] mb-1">
                Tailoring or Delivery Instructions (Optional)
              </label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20 outline-none focus:border-[#C2A477]"
              />
            </div>
          </div>

          {/* 4. Maison Presentation Packaging */}
          <div className="bg-white border border-[#141210]/10 p-6 sm:p-8 space-y-4">
            <h2 className="font-serif text-2xl text-[#141210]">Atelier Presentation &amp; Packaging</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`p-4 border cursor-pointer space-y-1 ${
                  form.packagingOption === "standard" ? "border-[#141210] bg-[#FAF7F2]" : "border-[#141210]/15"
                }`}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="packagingOption"
                    checked={form.packagingOption === "standard"}
                    onChange={() => setForm({ ...form, packagingOption: "standard" })}
                  />
                  <span className="text-sm font-medium">Cotton Garment Cover</span>
                </div>
                <p className="text-xs text-[#6B6257]">
                  Complimentary breathable dust bag folded cleanly for transit.
                </p>
              </label>

              <label
                className={`p-4 border cursor-pointer space-y-1 ${
                  form.packagingOption === "signature_atelier" ? "border-[#141210] bg-[#FAF7F2]" : "border-[#141210]/15"
                }`}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="packagingOption"
                    checked={form.packagingOption === "signature_atelier"}
                    onChange={() => setForm({ ...form, packagingOption: "signature_atelier" })}
                  />
                  <span className="text-sm font-medium">Signature Presentation Box</span>
                </div>
                <p className="text-xs text-[#6B6257]">
                  Complimentary champagne-ribbed atelier box with acid-free tissue &amp; ribbon seal.
                </p>
              </label>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-[0.12em] text-[#6B6257] mb-1">
                Personal Gift Dedication Card (Optional)
              </label>
              <input
                value={form.giftMessage}
                onChange={(e) => setForm({ ...form, giftMessage: e.target.value })}
                placeholder="Hand-inscribed message to include inside the presentation parcel"
                maxLength={240}
                className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20 outline-none focus:border-[#C2A477]"
              />
            </div>
          </div>
        </div>

        {/* Right: Order Summary + Customs Disclosure */}
        <div className="lg:col-span-5 bg-[#F3EDE2]/70 border border-[#141210]/10 p-6 sm:p-8 space-y-6 lg:sticky lg:top-28">
          <h2 className="font-serif text-2xl text-[#141210]">{t("orderSummary")}</h2>

          <div className="divide-y divide-[#141210]/10 max-h-64 overflow-y-auto">
            {bag.map((item) => (
              <div key={item.key} className="py-3 flex justify-between gap-4 text-sm">
                <div>
                  <p className="font-medium text-[#141210]">{item.name} × {item.quantity}</p>
                  <p className="text-xs text-[#6B6257]">{item.size} · {item.colour}</p>
                </div>
                <span className="tabular-nums shrink-0">{formatPrice(item.priceUsd * item.quantity)}</span>
              </div>
            ))}
          </div>

          {/* Promo code ONLY shown when an active discount campaign exists */}
          {activeCampaign?.hasPromoCode && (
            <div className="pt-2 border-t border-[#141210]/10">
              <label className="block text-xs uppercase tracking-[0.12em] text-[#6B6257] mb-1">
                Campaign Code ({activeCampaign.name})
              </label>
              <input
                value={form.promoCode}
                onChange={(e) => setForm({ ...form, promoCode: e.target.value })}
                placeholder="Enter active campaign code"
                className="w-full px-3 py-2 text-sm bg-white border border-[#141210]/20"
              />
            </div>
          )}

          {/* Official Digital Gift Card Code */}
          <div className="pt-2 border-t border-[#141210]/10 space-y-2">
            <label className="block text-xs uppercase tracking-[0.12em] text-[#6B6257]">
              Official Maison Gift Card (Optional)
            </label>
            <div className="flex gap-2">
              <input
                value={form.giftCardCode}
                onChange={(e) => {
                  setForm({ ...form, giftCardCode: e.target.value.toUpperCase() });
                  if (!e.target.value.trim()) setGiftCardState(null);
                }}
                placeholder="MSGC-XXXXXX-000"
                className="flex-1 px-3 py-2 text-xs font-mono bg-white border border-[#141210]/20"
              />
              <button
                type="button"
                onClick={() => void validateGiftCard()}
                className="px-4 py-2 text-[11px] uppercase tracking-[0.12em] bg-[#141210] text-[#FAF7F2] cursor-pointer"
              >
                Apply
              </button>
            </div>
            {giftCardMsg && (
              <p className={`text-xs ${giftCardState ? "text-emerald-800" : "text-red-700"}`}>
                {giftCardMsg}
              </p>
            )}
          </div>

          <div className="space-y-2 text-sm border-t border-[#141210]/10 pt-4 tabular-nums">
            <div className="flex justify-between">
              <span className="text-[#6B6257]">{t("subtotal")}</span>
              <span>{formatPrice(bagSubtotalUsd)}</span>
            </div>
            {discountUsd > 0 && (
              <div className="flex justify-between text-[#9C7E52]">
                <span>Campaign Adjustment</span>
                <span>-{formatPrice(discountUsd)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#6B6257]">Shipping</span>
              <span>{activeShipping ? formatPrice(activeShipping.costUsd) : "—"}</span>
            </div>
            {giftCardDiscountUsd > 0 && (
              <div className="flex justify-between text-[#9C7E52]">
                <span>Gift Card Credit ({giftCardState?.appliedCode})</span>
                <span>-{formatPrice(giftCardDiscountUsd)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-semibold pt-2 border-t border-[#141210]/15">
              <span>Estimated Total ({currency?.code})</span>
              <span>{formatPrice(totalUsd)}</span>
            </div>
            <div className="flex justify-between text-xs text-[#6B6257]">
              <span>Atelier Base Currency Total</span>
              <span>${totalUsd.toLocaleString("en-US")} USD</span>
            </div>
          </div>

          <div className="bg-white border border-[#141210]/10 p-4 text-xs text-[#6B6257] space-y-2 leading-relaxed">
            <p className="font-medium text-[#141210]">{t("customsDisclosure")}</p>
            <p>{shippingData?.customsNote}</p>
            <p>{t("currencyDisclaimer")}</p>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#1C1917] cursor-pointer">
            <input
              type="checkbox"
              checked={form.customsAcknowledged}
              onChange={(e) => setForm({ ...form, customsAcknowledged: e.target.checked })}
              className="mt-0.5"
            />
            <span>{t("customsAcknowledgeLabel")}</span>
          </label>

          {error && <p className="text-xs text-red-700 bg-red-50 border border-red-200 p-3">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 text-xs tracking-[0.18em] uppercase bg-[#0F0E0D] text-[#FAF7F2] hover:bg-[#1C1917] disabled:opacity-50 cursor-pointer"
          >
            {submitting ? "Registering Order…" : t("placeOrderRequest")}
          </button>
        </div>
      </form>
    </div>
  );
};
