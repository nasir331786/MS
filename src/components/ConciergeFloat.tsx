import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Calendar, MessageCircle, Send, Sparkles, UserCheck, X } from "lucide-react";
import { useStore } from "../context/StoreContext";
import { SafeImage } from "./SafeImage";

interface MatchedProduct {
  slug: string;
  refCode: string;
  collectionType: string;
  name: string;
  priceUsd: number;
  colour: string;
  availableColours: string[];
  availableSizes: string[];
  stockStatus: string;
  productionLeadTime: string;
  image: string;
}

export const ConciergeFloat: React.FC = () => {
  const { pathname } = useLocation();
  const isProductPage = pathname.includes("/product/");
  const { storefront, t, localizePath, countryCode, formatPrice, trackEvent } = useStore();
  const [open, setOpen] = useState(false);

  const [query, setQuery] = useState("");
  const [asking, setAsking] = useState(false);
  const [response, setResponse] = useState<{
    answer: string;
    matchedProducts: MatchedProduct[];
    needsHumanEscalation: boolean;
  } | null>(null);
  const [askError, setAskError] = useState<string | null>(null);

  const [showEscalate, setShowEscalate] = useState(false);
  const [escForm, setEscForm] = useState({ customerName: "", email: "", whatsapp: "", question: "" });
  const [escSentRef, setEscSentRef] = useState<string | null>(null);
  const [escErr, setEscErr] = useState<string | null>(null);

  const whatsappNum = storefront?.contact?.whatsappNumber || "918828154785";
  const whatsappText = encodeURIComponent(
    query.trim()
      ? `Hello MAISON SHAMIMA Concierge, I have a question regarding: "${query.trim()}"`
      : "Hello MAISON SHAMIMA Concierge, I would like personal assistance with sizing, fabric, or a couture selection."
  );

  const quickPrompts = [
    "Bridal ivory",
    "Luxury Kaftans",
    "Hand-beaded noir",
    "Worldwide shipping",
    "Size guide",
  ];

  async function askConcierge(customQuery?: string) {
    const q = (customQuery ?? query).trim();
    if (!q) return;
    if (customQuery) setQuery(customQuery);
    setAsking(true);
    setAskError(null);
    setEscSentRef(null);
    try {
      const res = await fetch("/api/concierge/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q, countryCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to search concierge knowledge.");
      setResponse(data);
      if (data.needsHumanEscalation) {
        setShowEscalate(true);
        setEscForm((prev) => ({ ...prev, question: q }));
      }
    } catch (e) {
      setAskError((e as Error).message);
    } finally {
      setAsking(false);
    }
  }

  async function submitEscalation(e: React.FormEvent) {
    e.preventDefault();
    setEscErr(null);
    try {
      const res = await fetch("/api/concierge/escalate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...escForm,
          country: countryCode,
          question: escForm.question || query || "Personal shopping stylist callback request",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send request.");
      setEscSentRef(data.referenceCode);
      setShowEscalate(false);
    } catch (err) {
      setEscErr((err as Error).message);
    }
  }

  return (
    <div
      className={`fixed end-4 sm:end-5 z-40 flex flex-col items-end gap-3 ${
        isProductPage ? "bottom-18 lg:bottom-5" : "bottom-5"
      }`}
    >
      {open && (
        <div className="w-[min(calc(100vw-2rem),400px)] max-h-[82vh] bg-[#0F0E0D] text-[#FAF7F2] border border-[#C2A477]/40 shadow-2xl flex flex-col animate-atelier-in overflow-hidden">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-[#FAF7F2]/10 p-5 shrink-0">
            <div>
              <p className="text-[10px] tracking-[0.2em] uppercase text-[#C2A477] flex items-center gap-1.5">
                <Sparkles className="w-3 h-3" />
                <span>MAISON SHAMIMA</span>
              </p>
              <h3 className="font-serif text-xl text-[#FAF7F2] mt-0.5">{t("conciergeTitle")}</h3>
              <p className="text-[11px] text-[#FAF7F2]/70 mt-1">
                Verified catalog guidance, sizing, shipping &amp; direct stylist support.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close concierge menu"
              className="p-1 text-[#FAF7F2]/60 hover:text-[#FAF7F2] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable Assistant Body */}
          <div className="p-5 space-y-4 overflow-y-auto flex-1">
            {/* Query Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void askConcierge();
              }}
              className="flex gap-2"
            >
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ask about sizing, shipping, silk, or kaftans…"
                className="flex-1 min-w-0 px-3 py-2 text-xs bg-[#171513] border border-[#C2A477]/35 text-[#FAF7F2] placeholder:text-[#FAF7F2]/40 outline-none focus:border-[#C2A477]"
              />
              <button
                type="submit"
                disabled={asking}
                aria-label="Ask personal shopper"
                className="px-3 py-2 bg-[#C2A477] text-[#0F0E0D] hover:bg-[#FAF7F2] transition-colors cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>

            {/* Quick Suggestion Chips */}
            <div className="flex flex-wrap gap-1.5">
              {quickPrompts.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void askConcierge(chip)}
                  className="px-2.5 py-1 text-[10px] tracking-[0.08em] uppercase border border-[#FAF7F2]/15 text-[#FAF7F2]/80 hover:border-[#C2A477] hover:text-[#C2A477] transition-colors cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>

            {askError && <p className="text-xs text-red-400">{askError}</p>}

            {/* Grounded Catalog & Policy Answer */}
            {response && (
              <div className="bg-[#171513] border border-[#FAF7F2]/10 p-3.5 space-y-3 text-xs">
                <p className="leading-relaxed text-[#FAF7F2]/90 whitespace-pre-line">{response.answer}</p>

                {response.matchedProducts.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-[#FAF7F2]/10">
                    <p className="text-[10px] uppercase tracking-[0.14em] text-[#C2A477]">
                      Verified Pieces
                    </p>
                    {response.matchedProducts.map((mp) => (
                      <Link
                        key={mp.slug}
                        to={localizePath(`/product/${mp.slug}`)}
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-3 p-2 bg-[#0F0E0D] border border-[#FAF7F2]/10 hover:border-[#C2A477]/60 transition-colors"
                      >
                        {mp.image && (
                          <div className="w-10 h-12 shrink-0 bg-[#1C1917] overflow-hidden">
                            <SafeImage src={mp.image} alt={mp.name} className="w-full h-full object-cover object-top" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-serif text-sm text-[#FAF7F2] truncate">{mp.name}</p>
                          <p className="text-[10px] text-[#FAF7F2]/60 truncate">
                            {mp.refCode} · {mp.colour}
                          </p>
                        </div>
                        <span className="text-xs text-[#C2A477] tabular-nums shrink-0">
                          {formatPrice(mp.priceUsd)}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Escalation Confirmation or Inline Human Escalation Form */}
            {escSentRef && (
              <div className="bg-emerald-950/60 border border-emerald-500/40 p-3 text-xs text-emerald-100">
                Request registered ({escSentRef}). Our senior concierge team will reply shortly via WhatsApp or email.
              </div>
            )}

            {showEscalate && !escSentRef && (
              <form onSubmit={submitEscalation} className="bg-[#171513] border border-[#C2A477]/35 p-3.5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#C2A477]">
                    Human Stylist Escalation
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowEscalate(false)}
                    className="text-[10px] text-[#FAF7F2]/50 hover:text-[#FAF7F2] cursor-pointer"
                  >
                    Hide
                  </button>
                </div>
                <input
                  required
                  placeholder="Full Name"
                  value={escForm.customerName}
                  onChange={(e) => setEscForm({ ...escForm, customerName: e.target.value })}
                  className="w-full px-2.5 py-2 bg-[#0F0E0D] border border-[#FAF7F2]/20 text-[#FAF7F2]"
                />
                <input
                  required
                  type="email"
                  placeholder="Email Address"
                  value={escForm.email}
                  onChange={(e) => setEscForm({ ...escForm, email: e.target.value })}
                  className="w-full px-2.5 py-2 bg-[#0F0E0D] border border-[#FAF7F2]/20 text-[#FAF7F2]"
                />
                <input
                  required
                  placeholder="WhatsApp Number (+country code)"
                  value={escForm.whatsapp}
                  onChange={(e) => setEscForm({ ...escForm, whatsapp: e.target.value })}
                  className="w-full px-2.5 py-2 bg-[#0F0E0D] border border-[#FAF7F2]/20 text-[#FAF7F2]"
                />
                <textarea
                  required
                  rows={2}
                  placeholder="Your styling, sizing, or bespoke question"
                  value={escForm.question}
                  onChange={(e) => setEscForm({ ...escForm, question: e.target.value })}
                  className="w-full px-2.5 py-2 bg-[#0F0E0D] border border-[#FAF7F2]/20 text-[#FAF7F2]"
                />
                {escErr && <p className="text-red-400">{escErr}</p>}
                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#C2A477] text-[#0F0E0D] font-medium uppercase tracking-[0.14em] cursor-pointer"
                >
                  Send to Senior Concierge
                </button>
              </form>
            )}

            {/* Direct Concierge Links */}
            <div className="space-y-2 pt-2 border-t border-[#FAF7F2]/10">
              <a
                href={`https://wa.me/${whatsappNum}?text=${whatsappText}`}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackEvent("whatsapp_click", { meta: { source: "concierge_float" } })}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-xs tracking-[0.12em] uppercase bg-[#C2A477] text-[#0F0E0D] font-medium hover:bg-[#FAF7F2] transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>{t("whatsappStylist")}</span>
              </a>

              <div className="grid grid-cols-2 gap-2">
                <Link
                  to={localizePath("/bespoke?type=prive_appointment")}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-center gap-2 px-3 py-2.5 text-[10px] tracking-[0.12em] uppercase border border-[#C2A477]/45 text-[#FAF7F2] hover:border-[#C2A477] hover:text-[#C2A477] transition-colors"
                >
                  <Calendar className="w-3.5 h-3.5 shrink-0 text-[#C2A477]" />
                  <span>Salon Viewing</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setShowEscalate((v) => !v)}
                  className="flex items-center justify-center gap-2 px-3 py-2.5 text-[10px] tracking-[0.12em] uppercase border border-[#FAF7F2]/20 text-[#FAF7F2]/85 hover:border-[#C2A477] hover:text-[#C2A477] transition-colors cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5 shrink-0 text-[#C2A477]" />
                  <span>Human Stylist</span>
                </button>
              </div>
            </div>

            <p className="text-[11px] text-[#FAF7F2]/50">
              {storefront?.contact?.businessHours || "Monday – Saturday, 10:00 – 19:00 IST"}
            </p>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={t("conciergeTitle")}
        className="inline-flex items-center gap-2.5 px-4 py-3 bg-[#0F0E0D] text-[#C2A477] border border-[#C2A477]/45 shadow-xl hover:bg-[#1C1917] hover:text-[#FAF7F2] transition-colors text-[11px] tracking-[0.16em] uppercase cursor-pointer"
      >
        <MessageCircle className="w-4 h-4 shrink-0" />
        <span className="hidden sm:inline">{t("conciergeTitle")}</span>
      </button>
    </div>
  );
};
