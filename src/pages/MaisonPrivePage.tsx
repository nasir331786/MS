import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Check, Gift, Heart, Sparkles } from "lucide-react";
import { useStore } from "../context/StoreContext";
import { SafeImage } from "../components/SafeImage";
import { ProductCard } from "../components/ProductCard";

export const MaisonPrivePage: React.FC = () => {
  const {
    storefront,
    localize,
    localizePath,
    wishlist,
    formatPrice,
    currencyCode,
    customerToken,
  } = useStore();

  const priveCampaigns = useMemo(
    () => (storefront?.collectionCampaigns || []).filter((c) => c.isPrivePreview),
    [storefront]
  );

  const wishlistProducts = useMemo(() => {
    if (!storefront) return [];
    const bySlug = new Map(storefront.products.map((p) => [p.slug, p]));
    return wishlist.map((s) => bySlug.get(s)).filter((p): p is NonNullable<typeof p> => Boolean(p));
  }, [storefront, wishlist]);

  const previewPieces = useMemo(() => {
    if (!storefront || priveCampaigns.length === 0) return [];
    const slugs = new Set(priveCampaigns.flatMap((c) => c.productSlugs));
    return storefront.products.filter((p) => slugs.has(p.slug));
  }, [storefront, priveCampaigns]);

  // Private Client Registration State
  const [priveForm, setPriveForm] = useState({
    name: "",
    email: "",
    whatsapp: "",
    country: "IN",
    interest: "Private Collection Preview & Styling",
    preferredSize: "M",
    preferredLength: "56 in",
    notes: "",
  });
  const [priveStatus, setPriveStatus] = useState<{ ok?: string; err?: string; busy?: boolean }>({});

  // Invitation RSVP State
  const [selectedInviteId, setSelectedInviteId] = useState<number | null>(null);
  const [rsvpForm, setRsvpForm] = useState({ name: "", email: "", whatsapp: "", notes: "" });
  const [rsvpStatus, setRsvpStatus] = useState<{ ok?: string; err?: string; busy?: boolean }>({});

  // Gift Card Purchase & Balance State
  const [gcPurchase, setGcPurchase] = useState({
    amountUsd: 250,
    recipientName: "",
    recipientEmail: "",
    purchaserName: "",
    purchaserEmail: "",
    message: "",
  });
  const [gcOrderMsg, setGcOrderMsg] = useState<{ code?: string; ref?: string; err?: string; busy?: boolean }>({});
  const [gcCheckCode, setGcCheckCode] = useState("");
  const [gcCheckResult, setGcCheckResult] = useState<{ balanceUsd?: number; status?: string; err?: string } | null>(null);

  async function submitPriveApplication(e: React.FormEvent) {
    e.preventDefault();
    setPriveStatus({ busy: true });
    try {
      const res = await fetch("/api/prive/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(priveForm),
      });
      const data = (await res.json()) as { referenceCode?: string; error?: string };
      if (!res.ok) throw new Error(data.error || "Unable to submit Privé request.");
      setPriveStatus({ ok: `Privé request registered (${data.referenceCode}). Our private client desk reviews registrations prior to salon scheduling.` });
      setPriveForm({ ...priveForm, notes: "" });
    } catch (err) {
      setPriveStatus({ err: (err as Error).message });
    }
  }

  async function submitRsvp(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedInviteId) return;
    setRsvpStatus({ busy: true });
    try {
      const res = await fetch("/api/prive/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invitationId: selectedInviteId, ...rsvpForm }),
      });
      const data = (await res.json()) as { invitationTitle?: string; error?: string };
      if (!res.ok) throw new Error(data.error || "Unable to register RSVP.");
      setRsvpStatus({ ok: `RSVP logged for ${data.invitationTitle}. Atelier concierge will confirm your time slot.` });
    } catch (err) {
      setRsvpStatus({ err: (err as Error).message });
    }
  }

  async function submitGiftCardPurchase(e: React.FormEvent) {
    e.preventDefault();
    setGcOrderMsg({ busy: true });
    try {
      const res = await fetch("/api/gift-cards/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...gcPurchase, currencyCode }),
      });
      const data = (await res.json()) as { code?: string; orderReference?: string; error?: string };
      if (!res.ok) throw new Error(data.error || "Could not create gift card request.");
      setGcOrderMsg({ code: data.code, ref: data.orderReference });
    } catch (err) {
      setGcOrderMsg({ err: (err as Error).message });
    }
  }

  async function checkGiftCardBalance(e: React.FormEvent) {
    e.preventDefault();
    setGcCheckResult(null);
    try {
      const res = await fetch("/api/gift-cards/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: gcCheckCode }),
      });
      const data = (await res.json()) as { balanceUsd?: number; status?: string; error?: string };
      if (!res.ok) throw new Error(data.error || "Code not found.");
      setGcCheckResult({ balanceUsd: data.balanceUsd, status: data.status });
    } catch (err) {
      setGcCheckResult({ err: (err as Error).message });
    }
  }

  return (
    <div className="bg-[#FAF7F2] min-h-screen">
      {/* Dark Couture Privé Banner */}
      <section className="relative bg-[#0F0E0D] text-[#FAF7F2] py-20 sm:py-28 px-6 border-b border-[#C2A477]/20 overflow-hidden">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-[11px] tracking-[0.28em] uppercase text-[#C2A477]">
              MAISON PRIVÉ · PRIVATE CLIENT SALON
            </p>
            <h1 className="font-serif text-4xl sm:text-6xl font-light tracking-tight leading-[1.08]">
              Private Consultations, Early Access &amp; Curated Wardrobe Care
            </h1>
            <p className="text-sm sm:text-base text-[#FAF7F2]/80 max-w-2xl leading-relaxed">
              Reserve one-to-one styling appointments, explore Limited Edition previews configured by the house, maintain your personal wishlist, and send official MAISON SHAMIMA digital gift cards.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <a
                href="#prive-register"
                className="px-7 py-3.5 bg-[#C2A477] text-[#0F0E0D] text-xs tracking-[0.2em] uppercase font-medium hover:bg-[#FAF7F2] transition-colors"
              >
                Request Privé Access
              </a>
              <Link
                to={localizePath(customerToken ? "/account" : "/account")}
                className="px-7 py-3.5 border border-[#FAF7F2]/25 text-[#FAF7F2] text-xs tracking-[0.2em] uppercase hover:border-[#C2A477]"
              >
                {customerToken ? "Manage Saved Preferences" : "Client Portal Sign In"}
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5 aspect-[4/3] bg-[#1C1917] overflow-hidden border border-[#C2A477]/25">
            <SafeImage
              src="/src/assets/images/maison_salon_showcase_1796404219340.jpg"
              alt="Maison Shamima Private Client Salon"
              className="w-full h-full object-cover object-top"
            />
          </div>
        </div>
      </section>

      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 py-14 space-y-20">
        {/* 1. Saved Client Wishlist */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#141210]/10 pb-4">
            <div>
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#9C7E52] inline-flex items-center gap-2">
                <Heart className="w-3.5 h-3.5" /> Your Saved Atelier Selection
              </p>
              <h2 className="font-serif text-3xl text-[#141210] mt-1">
                Private Wishlist ({wishlistProducts.length})
              </h2>
            </div>
            <Link to={localizePath("/account")} className="text-xs tracking-[0.18em] uppercase text-[#9C7E52] hover:underline">
              {customerToken ? "Synced to Client Profile" : "Sign in to sync across devices →"}
            </Link>
          </div>
          {wishlistProducts.length === 0 ? (
            <div className="bg-white border border-[#141210]/10 p-8 text-center space-y-3">
              <p className="text-sm text-[#6B6257]">
                Save pieces while browsing the Abaya or Kaftan collections using the heart icon on any garment card.
              </p>
              <div className="flex justify-center gap-4">
                <Link to={localizePath("/collection")} className="px-5 py-2.5 bg-[#0F0E0D] text-[#FAF7F2] text-xs uppercase tracking-[0.18em]">
                  Explore Abayas
                </Link>
                <Link to={localizePath("/kaftans")} className="px-5 py-2.5 border border-[#141210]/20 text-[#141210] text-xs uppercase tracking-[0.18em]">
                  Explore Kaftans
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-12 lg:gap-x-10 lg:gap-y-14">
              {wishlistProducts.map((p) => (
                <ProductCard key={p.slug} product={p} variant={p.collectionType} />
              ))}
            </div>
          )}
        </section>

        {/* 2. Private Collection Previews */}
        {previewPieces.length > 0 && (
          <section className="space-y-6">
            <div className="border-b border-[#141210]/10 pb-4">
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#9C7E52] inline-flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5" /> {priveCampaigns[0]?.earlyAccessDate || "Private Preview"}
              </p>
              <h2 className="font-serif text-3xl text-[#141210] mt-1">
                {localize(priveCampaigns[0]?.titleI18n, priveCampaigns[0]?.title)}
              </h2>
              <p className="text-sm text-[#6B6257] mt-1 max-w-2xl">
                {localize(priveCampaigns[0]?.subtitleI18n, priveCampaigns[0]?.subtitle)}
              </p>
            </div>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-12 lg:gap-x-10 lg:gap-y-14">
              {previewPieces.slice(0, 6).map((p) => (
                <ProductCard key={p.slug} product={p} variant={p.collectionType} />
              ))}
            </div>
          </section>
        )}

        {/* 3. Salon Appointments & Invitations */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-6 space-y-5">
            <div>
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#9C7E52]">Private Appointments</p>
              <h2 className="font-serif text-3xl text-[#141210] mt-1">
                Active Salon Previews &amp; Invitations
              </h2>
            </div>
            <div className="space-y-4">
              {(storefront?.priveInvitations || []).map((inv) => (
                <div key={inv.id} className="bg-white border border-[#141210]/12 p-6 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[10px] tracking-[0.2em] uppercase text-[#9C7E52]">
                        {inv.invitationType}
                      </p>
                      <h3 className="font-serif text-xl text-[#141210] mt-1">{inv.title}</h3>
                    </div>
                    <Calendar className="w-4 h-4 text-[#9C7E52] shrink-0 mt-1" />
                  </div>
                  <p className="text-xs text-[#6B6257] leading-relaxed">{inv.description}</p>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#141210]/10 text-xs">
                    <span className="text-[#1C1917]/75">
                      {inv.eventDate} · {inv.locationOrFormat}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedInviteId(inv.id);
                        setRsvpStatus({});
                      }}
                      className="px-4 py-2 bg-[#0F0E0D] text-[#FAF7F2] text-[11px] tracking-[0.16em] uppercase cursor-pointer hover:bg-[#9C7E52]"
                    >
                      Request RSVP
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {selectedInviteId && (
              <form onSubmit={submitRsvp} className="bg-[#F3EDE2] border border-[#C2A477]/40 p-6 space-y-3">
                <p className="text-xs uppercase tracking-[0.18em] text-[#141210] font-medium">
                  Confirm Salon Appointment Request
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="Full Name *"
                    value={rsvpForm.name}
                    onChange={(e) => setRsvpForm({ ...rsvpForm, name: e.target.value })}
                    className="px-3 py-2.5 bg-white border border-[#141210]/15 text-sm"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Email Address *"
                    value={rsvpForm.email}
                    onChange={(e) => setRsvpForm({ ...rsvpForm, email: e.target.value })}
                    className="px-3 py-2.5 bg-white border border-[#141210]/15 text-sm"
                  />
                </div>
                <input
                  placeholder="WhatsApp Number (+Code)"
                  value={rsvpForm.whatsapp}
                  onChange={(e) => setRsvpForm({ ...rsvpForm, whatsapp: e.target.value })}
                  className="w-full px-3 py-2.5 bg-white border border-[#141210]/15 text-sm"
                />
                <input
                  placeholder="Preferred time zone or silhouettes of interest"
                  value={rsvpForm.notes}
                  onChange={(e) => setRsvpForm({ ...rsvpForm, notes: e.target.value })}
                  className="w-full px-3 py-2.5 bg-white border border-[#141210]/15 text-sm"
                />
                {rsvpStatus.ok && <p className="text-xs text-[#2E5939]">{rsvpStatus.ok}</p>}
                {rsvpStatus.err && <p className="text-xs text-[#8C2F2F]">{rsvpStatus.err}</p>}
                <button
                  type="submit"
                  disabled={rsvpStatus.busy}
                  className="px-6 py-3 bg-[#0F0E0D] text-[#FAF7F2] text-xs tracking-[0.18em] uppercase cursor-pointer"
                >
                  {rsvpStatus.busy ? "Submitting..." : "Submit Appointment Request"}
                </button>
              </form>
            )}
          </div>

          {/* 4. Privé Registration & Personal Styling Request Form */}
          <div id="prive-register" className="lg:col-span-6 bg-white border border-[#141210]/12 p-7 sm:p-9 space-y-5">
            <div>
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#9C7E52]">VIP &amp; Early Access Registration</p>
              <h2 className="font-serif text-3xl text-[#141210] mt-1">
                Maison Privé Application &amp; Styling Desk
              </h2>
              <p className="text-xs text-[#6B6257] mt-1">
                Approved Privé profiles receive early preview notifications when new Limited Editions open and priority booking for bespoke fittings.
              </p>
            </div>
            <form onSubmit={submitPriveApplication} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  required
                  placeholder="Full Name *"
                  value={priveForm.name}
                  onChange={(e) => setPriveForm({ ...priveForm, name: e.target.value })}
                  className="px-3.5 py-2.5 border border-[#141210]/15 text-sm"
                />
                <input
                  required
                  type="email"
                  placeholder="Email Address *"
                  value={priveForm.email}
                  onChange={(e) => setPriveForm({ ...priveForm, email: e.target.value })}
                  className="px-3.5 py-2.5 border border-[#141210]/15 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  required
                  placeholder="WhatsApp (+Country Code) *"
                  value={priveForm.whatsapp}
                  onChange={(e) => setPriveForm({ ...priveForm, whatsapp: e.target.value })}
                  className="px-3.5 py-2.5 border border-[#141210]/15 text-sm"
                />
                <select
                  value={priveForm.country}
                  onChange={(e) => setPriveForm({ ...priveForm, country: e.target.value })}
                  className="px-3.5 py-2.5 border border-[#141210]/15 text-sm bg-white"
                >
                  {(storefront?.countries || []).map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <select
                  value={priveForm.interest}
                  onChange={(e) => setPriveForm({ ...priveForm, interest: e.target.value })}
                  className="px-3.5 py-2.5 border border-[#141210]/15 text-sm bg-white"
                >
                  <option>Private Collection Preview &amp; Styling</option>
                  <option>Bespoke Bridal Consultation</option>
                  <option>Early Access &amp; Limited Editions</option>
                  <option>Personal Wardrobe Curation</option>
                </select>
                <select
                  value={priveForm.preferredSize}
                  onChange={(e) => setPriveForm({ ...priveForm, preferredSize: e.target.value })}
                  className="px-3.5 py-2.5 border border-[#141210]/15 text-sm bg-white"
                >
                  {["XS", "S", "M", "L", "XL", "XXL", "Bespoke"].map((sz) => (
                    <option key={sz} value={sz}>
                      Size: {sz}
                    </option>
                  ))}
                </select>
                <input
                  placeholder="Preferred Length (e.g. 56 in)"
                  value={priveForm.preferredLength}
                  onChange={(e) => setPriveForm({ ...priveForm, preferredLength: e.target.value })}
                  className="px-3.5 py-2.5 border border-[#141210]/15 text-sm"
                />
              </div>
              <textarea
                rows={3}
                placeholder="Share occasion dates, preferred fabrics, colour palettes, or custom styling notes..."
                value={priveForm.notes}
                onChange={(e) => setPriveForm({ ...priveForm, notes: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-[#141210]/15 text-sm"
              />
              {priveStatus.ok && (
                <div className="p-3 bg-[#F3EDE2] text-xs text-[#2E5939] flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{priveStatus.ok}</span>
                </div>
              )}
              {priveStatus.err && <p className="text-xs text-[#8C2F2F]">{priveStatus.err}</p>}
              <button
                type="submit"
                disabled={priveStatus.busy}
                className="w-full py-3.5 bg-[#0F0E0D] text-[#FAF7F2] text-xs tracking-[0.22em] uppercase hover:bg-[#9C7E52] transition-colors cursor-pointer"
              >
                {priveStatus.busy ? "Registering..." : "Submit Privé Registration"}
              </button>
            </form>
          </div>
        </section>

        {/* 5. Official Maison Gift Cards */}
        <section className="bg-[#0F0E0D] text-[#FAF7F2] p-8 sm:p-12 border border-[#C2A477]/25 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 text-[11px] tracking-[0.22em] uppercase text-[#C2A477]">
              <Gift className="w-4 h-4" /> Official Digital Gift Cards
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-light">
              Gift a Couture Experience
            </h2>
            <p className="text-xs sm:text-sm text-[#FAF7F2]/75 leading-relaxed">
              Request an official MAISON SHAMIMA digital gift card redeemable across our Abaya, Kaftan, and Bespoke collections. Once settled through our concierge payment link, the recipient code is activated immediately for checkout redemption.
            </p>

            {/* Balance Lookup */}
            <form onSubmit={checkGiftCardBalance} className="pt-4 border-t border-[#FAF7F2]/15 space-y-3">
              <p className="text-[11px] tracking-[0.18em] uppercase text-[#C2A477]">
                Check Gift Card Balance
              </p>
              <div className="flex gap-2">
                <input
                  value={gcCheckCode}
                  onChange={(e) => setGcCheckCode(e.target.value)}
                  placeholder="Enter code (e.g. MSGC-...)"
                  className="flex-1 px-3.5 py-2.5 bg-[#1C1917] border border-[#FAF7F2]/20 text-sm text-[#FAF7F2]"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#C2A477] text-[#0F0E0D] text-xs tracking-[0.16em] uppercase font-medium cursor-pointer"
                >
                  Check
                </button>
              </div>
              {gcCheckResult && !gcCheckResult.err && (
                <p className="text-xs text-[#C2A477]">
                  Status: <strong className="uppercase">{gcCheckResult.status}</strong> · Available Balance:{" "}
                  <strong className="tabular-nums">{formatPrice(gcCheckResult.balanceUsd || 0)}</strong>
                </p>
              )}
              {gcCheckResult?.err && <p className="text-xs text-[#E57373]">{gcCheckResult.err}</p>}
            </form>
          </div>

          <form onSubmit={submitGiftCardPurchase} className="lg:col-span-6 space-y-3 bg-[#181614] p-6 border border-[#FAF7F2]/10">
            <p className="text-xs tracking-[0.18em] uppercase text-[#C2A477] mb-2">
              Order a Maison Gift Card
            </p>
            <div className="grid grid-cols-4 gap-2">
              {[150, 250, 500, 1000].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setGcPurchase({ ...gcPurchase, amountUsd: val })}
                  className={`py-2.5 text-xs border tabular-nums cursor-pointer ${
                    gcPurchase.amountUsd === val
                      ? "bg-[#C2A477] text-[#0F0E0D] border-[#C2A477] font-medium"
                      : "border-[#FAF7F2]/20 text-[#FAF7F2]"
                  }`}
                >
                  {formatPrice(val)}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <input
                required
                placeholder="Recipient Name *"
                value={gcPurchase.recipientName}
                onChange={(e) => setGcPurchase({ ...gcPurchase, recipientName: e.target.value })}
                className="px-3 py-2.5 bg-[#0F0E0D] border border-[#FAF7F2]/20 text-sm text-[#FAF7F2]"
              />
              <input
                required
                type="email"
                placeholder="Recipient Email *"
                value={gcPurchase.recipientEmail}
                onChange={(e) => setGcPurchase({ ...gcPurchase, recipientEmail: e.target.value })}
                className="px-3 py-2.5 bg-[#0F0E0D] border border-[#FAF7F2]/20 text-sm text-[#FAF7F2]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                placeholder="Your Name *"
                value={gcPurchase.purchaserName}
                onChange={(e) => setGcPurchase({ ...gcPurchase, purchaserName: e.target.value })}
                className="px-3 py-2.5 bg-[#0F0E0D] border border-[#FAF7F2]/20 text-sm text-[#FAF7F2]"
              />
              <input
                required
                type="email"
                placeholder="Your Email *"
                value={gcPurchase.purchaserEmail}
                onChange={(e) => setGcPurchase({ ...gcPurchase, purchaserEmail: e.target.value })}
                className="px-3 py-2.5 bg-[#0F0E0D] border border-[#FAF7F2]/20 text-sm text-[#FAF7F2]"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Personal dedication note for the recipient..."
              value={gcPurchase.message}
              onChange={(e) => setGcPurchase({ ...gcPurchase, message: e.target.value })}
              className="w-full px-3 py-2.5 bg-[#0F0E0D] border border-[#FAF7F2]/20 text-sm text-[#FAF7F2]"
            />
            {gcOrderMsg.code && (
              <div className="p-3 bg-[#0F0E0D] border border-[#C2A477]/40 text-xs text-[#C2A477] space-y-1">
                <p>Gift Card Request Registered ({gcOrderMsg.ref})</p>
                <p>Code Issued (Pending Settlement): <strong className="text-[#FAF7F2]">{gcOrderMsg.code}</strong></p>
              </div>
            )}
            {gcOrderMsg.err && <p className="text-xs text-[#E57373]">{gcOrderMsg.err}</p>}
            <button
              type="submit"
              disabled={gcOrderMsg.busy}
              className="w-full py-3 bg-[#C2A477] text-[#0F0E0D] text-xs tracking-[0.2em] uppercase font-medium hover:bg-[#FAF7F2] transition-colors cursor-pointer"
            >
              {gcOrderMsg.busy ? "Registering..." : "Request Gift Card Invoice"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
