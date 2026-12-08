import React, { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ChevronDown, MessageCircle } from "lucide-react";
import { useStore } from "../context/StoreContext";
import { SeoManager } from "../components/SeoManager";
import { SafeImage } from "../components/SafeImage";

export const OurHousePage: React.FC = () => {
  const { storefront, localize, localizePath, t } = useStore();
  const about = storefront?.policies?.about;

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 py-14 lg:py-20 space-y-20">
      <SeoManager title={about?.title || "Our Story — MAISON SHAMIMA"} description={about?.body?.slice(0, 155)} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-[11px] tracking-[0.22em] uppercase text-[#9C7E52]">OUR HOUSE · شَمِيمَة</p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#141210]">
            {about?.title || "About MAISON SHAMIMA"}
          </h1>
          <p className="text-xs tracking-[0.18em] uppercase text-[#9C7E52]">{t("tagline")}</p>
          <p className="text-base leading-relaxed text-[#1C1917]">{about?.body}</p>
          <p className="text-sm leading-relaxed text-[#6B6257]">
            Operating from our Mumbai atelier and serving private clients and partner boutiques worldwide, every abaya and kaftan is individually inspected for crystal balance, seam symmetry, and fabric drape prior to international dispatch.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to={localizePath("/campaigns/art-of-hand-beading")}
              className="px-6 py-3 text-xs tracking-[0.16em] uppercase bg-[#0F0E0D] text-[#FAF7F2] hover:bg-[#1C1917]"
            >
              The Art of Hand-Beading
            </Link>
            <Link
              to={localizePath("/prive")}
              className="px-6 py-3 text-xs tracking-[0.16em] uppercase border border-[#141210]/25 hover:border-[#9C7E52]"
            >
              Maison Privé
            </Link>
          </div>
        </div>
        <div className="lg:col-span-6 aspect-[4/3] bg-[#F3EDE2] overflow-hidden">
          <SafeImage
            src="/assets/products/thana-pure-silk-swarovski-abaya.png"
            alt="MAISON SHAMIMA Pure Silk Couture Abaya"
            className="w-full h-full object-cover object-top"
          />
        </div>
      </div>

      {/* Craftsmanship Chapters */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-[#141210]/10 pt-14">
        {[
          {
            num: "01",
            title: "Architectural Silhouette & Drape",
            body: "Each pattern is draped vertically on the form so bishop sleeves, layered kimono panels, and floor-sweeping kaftans fall cleanly without clinging.",
            link: "/collection",
            linkLabel: "Explore Abaya Couture",
          },
          {
            num: "02",
            title: "Audited Couture Textiles",
            body: "Every batch of 240–300 GSM Korean Nidha, Pure Mulberry Silk, Silk Plissé, and French Chiffon Lace is weight-verified before cutting.",
            link: "/kaftans",
            linkLabel: "Explore Kaftan Edit",
          },
          {
            num: "03",
            title: "50–120 Hours of Tambour Beadwork",
            body: "Artisans anchor seed pearls, glass bugle beads, and hand-stitched crystals knot-by-knot onto tulle foundations so embellishments endure.",
            link: "/wholesale",
            linkLabel: "Boutique Partnerships",
          },
        ].map((ch) => (
          <div key={ch.num} className="bg-white border border-[#141210]/10 p-7 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#9C7E52]">Chapter {ch.num}</p>
              <h2 className="font-serif text-2xl text-[#141210]">{ch.title}</h2>
              <p className="text-sm text-[#6B6257] leading-relaxed">{ch.body}</p>
            </div>
            <Link
              to={localizePath(ch.link)}
              className="text-xs tracking-[0.16em] uppercase text-[#141210] underline underline-offset-4 hover:text-[#9C7E52]"
            >
              {ch.linkLabel}
            </Link>
          </div>
        ))}
      </section>

      {/* Editorial Stories */}
      <section className="pt-12 border-t border-[#141210]/10">
        <h2 className="font-serif text-3xl text-[#141210] mb-8">{t("ourHouseTitle")}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {(storefront?.articles || []).map((art) => (
            <Link
              key={art.slug}
              to={localizePath(`/journal/${art.slug}`)}
              className="group border border-[#141210]/10 bg-white overflow-hidden block"
            >
              <div className="aspect-[4/3] bg-[#F3EDE2] overflow-hidden">
                <SafeImage src={art.image} alt={localize(art.title)} className="w-full h-full object-cover" />
              </div>
              <div className="p-6 space-y-2">
                <p className="text-[11px] tracking-[0.16em] uppercase text-[#9C7E52]">{localize(art.category)}</p>
                <h3 className="font-serif text-2xl text-[#141210] group-hover:text-[#9C7E52]">{localize(art.title)}</h3>
                <p className="text-xs text-[#6B6257] leading-relaxed">{localize(art.excerpt)}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};

export const EditorialArticlePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { storefront, localize, localizePath } = useStore();
  const article = (storefront?.articles || []).find((a) => a.slug === slug);

  if (!article) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center">
        <h1 className="font-serif text-3xl">Article Not Found</h1>
        <Link to={localizePath("/our-house")} className="inline-block mt-4 underline text-xs uppercase">
          Return to Our House
        </Link>
      </div>
    );
  }

  return (
    <article className="max-w-3xl mx-auto px-6 py-16 space-y-8">
      <SeoManager title={localize(article.title)} description={localize(article.excerpt)} image={article.image} />
      <p className="text-[11px] tracking-[0.2em] uppercase text-[#9C7E52]">{localize(article.category)}</p>
      <h1 className="font-serif text-4xl sm:text-5xl text-[#141210]">{localize(article.title)}</h1>
      <div className="aspect-[4/3] bg-[#F3EDE2] overflow-hidden">
        <SafeImage src={article.image} alt={localize(article.title)} className="w-full h-full object-cover" />
      </div>
      <div className="space-y-5 text-base leading-relaxed text-[#1C1917]">
        {article.body.map((para, i) => (
          <p key={i}>{localize(para)}</p>
        ))}
      </div>
    </article>
  );
};

export const WorldwideShippingPage: React.FC = () => {
  const { storefront, formatPrice, country } = useStore();
  const policy = storefront?.policies?.worldwide_shipping;

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 py-14 lg:py-20 space-y-14">
      <SeoManager title="Worldwide Shipping" description={policy?.body?.slice(0, 155)} />
      <div className="max-w-3xl space-y-4">
        <p className="text-[11px] tracking-[0.22em] uppercase text-[#9C7E52]">INTERNATIONAL LOGISTICS</p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#141210]">{policy?.title || "Worldwide Shipping"}</h1>
        <p className="text-base leading-relaxed text-[#1C1917]">{policy?.body}</p>
      </div>

      {/* Live Enabled Destination Matrix */}
      <div className="space-y-4">
        <h2 className="font-serif text-2xl text-[#141210]">
          Enabled Shipping Destinations & Courier Estimates
        </h2>
        <div className="overflow-x-auto border border-[#141210]/10 bg-white">
          <table className="w-full text-xs text-start border-collapse tabular-nums">
            <thead className="bg-[#F3EDE2] text-[#141210] uppercase tracking-[0.12em]">
              <tr>
                <th className="p-4 text-start">Destination</th>
                <th className="p-4 text-start">Courier Method</th>
                <th className="p-4 text-start">Base Rate (1st Piece)</th>
                <th className="p-4 text-start">Transit Estimate</th>
                <th className="p-4 text-start">Customs & Duties</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141210]/10">
              {(storefront?.countries || []).map((c) => {
                const m = c.shippingMethods[0];
                return (
                  <tr key={c.code} className={c.code === country?.code ? "bg-[#FAF7F2]" : ""}>
                    <td className="p-4 font-medium text-[#141210] whitespace-nowrap">
                      {c.flag} {c.nameEn}
                    </td>
                    <td className="p-4 text-[#6B6257]">{m?.carrier || "Insured Courier"}</td>
                    <td className="p-4 font-medium">{m ? formatPrice(m.baseRateUsd) : "—"}</td>
                    <td className="p-4 whitespace-nowrap">
                      {m ? `${m.transitMinDays}–${m.transitMaxDays} business days` : "On request"}
                    </td>
                    <td className="p-4 text-[#6B6257] max-w-sm">{c.customsNote}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-[#141210]/10 pt-10 text-sm">
        <div className="space-y-2">
          <h3 className="font-serif text-xl text-[#141210]">Processing & Production Times</h3>
          <p className="text-xs leading-relaxed text-[#6B6257]">
            Ready-to-dispatch pieces leave our atelier within 3–5 business days. Made-to-order couture requires 7–14 business days, and Bridal Abayas require 3–4 weeks prior to courier handover.
          </p>
        </div>
        <div className="space-y-2">
          <h3 className="font-serif text-xl text-[#141210]">Tracking & Customs Clearance</h3>
          <p className="text-xs leading-relaxed text-[#6B6257]">
            Every shipment includes full air waybill tracking. International parcels ship Delivered Duties Unpaid (DDU); customs delays or local clearance holds remain subject to destination authorities.
          </p>
        </div>
        <div className="space-y-2">
          <h3 className="font-serif text-xl text-[#141210]">Failed Deliveries & Support</h3>
          <p className="text-xs leading-relaxed text-[#6B6257]">
            Couriers attempt delivery up to three times. Re-dispatch fees for unclaimed or refused parcels due to unpaid customs duties are borne by the recipient. Contact {storefront?.contact?.email} for assistance.
          </p>
        </div>
      </div>
    </div>
  );
};

export const PolicyPage: React.FC<{ policyKey: string }> = ({ policyKey }) => {
  const { storefront } = useStore();
  const pol = storefront?.policies?.[policyKey];

  return (
    <div className="max-w-3xl mx-auto px-6 py-16 space-y-6">
      <SeoManager title={pol?.title || "Client Information"} description={pol?.body?.slice(0, 155)} />
      <p className="text-[11px] tracking-[0.2em] uppercase text-[#9C7E52]">MAISON SHAMIMA</p>
      <h1 className="font-serif text-4xl text-[#141210]">{pol?.title || policyKey}</h1>
      <div className="border-t border-[#141210]/10 pt-6 text-base leading-relaxed text-[#1C1917] whitespace-pre-line">
        {pol?.body}
      </div>
    </div>
  );
};

const ATELIER_FAQS = [
  {
    question: "How long does made-to-order and bespoke couture production take?",
    answer:
      "Ready-to-dispatch pieces leave our Mumbai atelier within 3–5 business days. Made-to-order couture requires 7–14 business days, while Bridal Abayas and heavily hand-beaded commissions require 3–4 weeks prior to courier dispatch.",
  },
  {
    question: "Can I request custom sleeve, bust, or floor length tailoring?",
    answer:
      "Yes. You may enter length, sleeve, or styling notes directly on any product page or submit exact shoulder-to-hem, bust, waist, and sleeve measurements through our Bespoke Consultation form.",
  },
  {
    question: "Are international customs duties included at checkout?",
    answer:
      "All international shipments depart insured from our Mumbai atelier via DHL Express, Aramex, or FedEx under Delivered Duties Unpaid (DDU) terms. Any destination import duties or VAT are settled directly with the courier upon clearance.",
  },
  {
    question: "How should hand-beaded crystals and pure silk pieces be cared for?",
    answer:
      "We recommend specialist dry cleaning only, storing beaded abayas and kaftans on padded hangers inside a breathable garment bag, and lightly steaming inside-out away from direct heat on crystal clusters.",
  },
  {
    question: "How can I book a private Maison Privé video salon consultation?",
    answer:
      "Visit the Maison Privé or Bespoke page to schedule a one-to-one video fitting with our senior stylist, or message our Mumbai concierge directly on WhatsApp.",
  },
];

export const ContactPage: React.FC = () => {
  const { storefront, language } = useStore();
  const contact = storefront?.contact;
  const [form, setForm] = useState({ customerName: "", email: "", whatsapp: "", country: "India", instructions: "" });
  const [sentRef, setSentRef] = useState<string | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        enquiryType: "general_contact",
        preferredLanguage: language,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setSentRef(data.referenceCode);
    }
  }

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 py-14 lg:py-20 space-y-20">
      <SeoManager
        title="Contact MAISON SHAMIMA"
        description="Contact our Mumbai couture atelier for bespoke commissions, sizing guidance, worldwide shipping, and private Maison Privé appointments."
        faqItems={ATELIER_FAQS}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-6">
          <p className="text-[11px] tracking-[0.22em] uppercase text-[#9C7E52]">CLIENT CONCIERGE</p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#141210]">Contact Our Atelier</h1>
          <p className="text-sm leading-relaxed text-[#6B6257]">
            For bespoke commissions, sizing guidance, international delivery enquiries, or private client appointments.
          </p>

          <div className="space-y-3 text-sm border-t border-[#141210]/10 pt-6">
            <p><strong>Atelier Location:</strong> {contact?.atelierLocation}</p>
            <p><strong>Email:</strong> {contact?.email}</p>
            <p><strong>Telephone / WhatsApp:</strong> <span dir="ltr">{contact?.phone}</span></p>
            <p><strong>Hours:</strong> {contact?.businessHours}</p>
          </div>

          <a
            href={`https://wa.me/${contact?.whatsappNumber || "918828154785"}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 text-xs tracking-[0.16em] uppercase bg-[#0F0E0D] text-[#FAF7F2]"
          >
            <MessageCircle className="w-4 h-4 text-[#C2A477]" />
            <span>Message on WhatsApp</span>
          </a>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#141210]/10 p-8">
          {sentRef ? (
            <div className="py-8 space-y-3">
              <h2 className="font-serif text-2xl">Message Received ({sentRef})</h2>
              <p className="text-sm text-[#6B6257]">Our concierge team will respond shortly.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="font-serif text-2xl text-[#141210]">Send a Message</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input required placeholder="Full Name" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className="px-3.5 py-2.5 text-sm border border-[#141210]/20" />
                <input required type="email" placeholder="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-3.5 py-2.5 text-sm border border-[#141210]/20" />
                <input required placeholder="WhatsApp / Phone" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} className="px-3.5 py-2.5 text-sm border border-[#141210]/20" />
                <input required placeholder="Country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="px-3.5 py-2.5 text-sm border border-[#141210]/20" />
              </div>
              <textarea required rows={5} placeholder="How may our atelier assist you?" value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20" />
              <button type="submit" className="px-7 py-3.5 text-xs tracking-[0.18em] uppercase bg-[#0F0E0D] text-[#FAF7F2] cursor-pointer">
                Send Message
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Concierge FAQ Section */}
      <section className="border-t border-[#141210]/10 pt-14 space-y-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-[11px] tracking-[0.22em] uppercase text-[#9C7E52]">CLIENT GUIDANCE</p>
          <h2 className="font-serif text-3xl text-[#141210]">Frequently Asked Questions</h2>
        </div>
        <div className="divide-y divide-[#141210]/10 border-t border-b border-[#141210]/10 bg-white">
          {ATELIER_FAQS.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div key={item.question}>
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-6 py-5 text-start flex items-center justify-between gap-4 cursor-pointer hover:bg-[#FAF7F2]/60 transition-colors"
                >
                  <span className="font-serif text-lg sm:text-xl text-[#141210]">{item.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-[#9C7E52] transition-transform ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm text-[#6B6257] leading-relaxed">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export const TrackOrderPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(searchParams.get("ref") || "");
  const [email, setEmail] = useState("");
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function handleTrack(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setResult(null);
    const res = await fetch(`/api/orders/track?orderNumber=${encodeURIComponent(orderNumber)}&email=${encodeURIComponent(email)}`);
    const data = await res.json();
    if (!res.ok) setErr(data.error || "Order not found.");
    else setResult(data);
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-16 space-y-8">
      <SeoManager title="Track Your Order" />
      <h1 className="font-serif text-4xl text-[#141210]">Track Your Couture Order</h1>
      <form onSubmit={handleTrack} className="bg-white border border-[#141210]/10 p-6 space-y-4">
        <input required placeholder="Order Reference (e.g. MS-2026-10001)" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20" />
        <input required type="email" placeholder="Order Email Address" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20" />
        <button type="submit" className="px-7 py-3 text-xs tracking-[0.18em] uppercase bg-[#0F0E0D] text-[#FAF7F2] cursor-pointer">
          Check Order Status
        </button>
        {err && <p className="text-xs text-red-700">{err}</p>}
      </form>

      {result && (
        <div className="bg-white border border-[#141210]/15 p-6 space-y-4 text-sm">
          <div className="flex justify-between">
            <span className="text-[#6B6257]">Order Reference</span>
            <span className="font-medium">{String(result.orderNumber)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6B6257]">Order Status</span>
            <span className="font-medium text-[#9C7E52]">{String(result.orderStatus)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6B6257]">Production</span>
            <span>{String(result.productionStatus)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6B6257]">Quality Check</span>
            <span>{String(result.qualityCheckStatus)}</span>
          </div>
          {Boolean(result.trackingNumber) && (
            <div className="flex justify-between">
              <span className="text-[#6B6257]">Courier Tracking Number</span>
              <span className="font-mono">{String(result.trackingNumber)} ({String(result.carrier)})</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const AccountPage: React.FC = () => {
  const {
    storefront,
    customerToken,
    setCustomerToken,
    countryCode,
    wishlist,
    formatPrice,
    localizePath,
  } = useStore();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "" });
  const [err, setErr] = useState<string | null>(null);
  const [prefSavedMsg, setPrefSavedMsg] = useState<string | null>(null);
  const [accountData, setAccountData] = useState<{
    profile?: {
      name: string;
      email: string;
      isPrive: boolean;
      priveTier?: string;
      earlyAccessOptIn?: boolean;
      preferences?: {
        preferredSize?: string;
        preferredLength?: string;
        preferredColourFamily?: string;
        preferredFabric?: string;
        preferredCollection?: "abaya" | "kaftan" | "both";
        stylingNotes?: string;
      };
    };
    orders?: Array<{
      order_number: string;
      order_status: string;
      display_currency_total: string;
      packaging_option?: string;
      created_at: string;
    }>;
    enquiries?: Array<{ reference_code: string; enquiry_type: string; status: string; created_at: string }>;
    rsvps?: Array<{ invitationId: number; status: string; createdAt: string }>;
  } | null>(null);

  const [prefsForm, setPrefsForm] = useState({
    preferredSize: "M",
    preferredLength: "56 inches",
    preferredColourFamily: "",
    preferredFabric: "",
    preferredCollection: "both" as "abaya" | "kaftan" | "both",
    stylingNotes: "",
    earlyAccessOptIn: true,
  });

  async function loadProfile(token: string) {
    const res = await fetch("/api/account/me", { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) {
      const data = await res.json();
      setAccountData(data);
      const p = data.profile?.preferences || {};
      setPrefsForm({
        preferredSize: p.preferredSize || "M",
        preferredLength: p.preferredLength || "56 inches",
        preferredColourFamily: p.preferredColourFamily || "",
        preferredFabric: p.preferredFabric || "",
        preferredCollection: p.preferredCollection || "both",
        stylingNotes: p.stylingNotes || "",
        earlyAccessOptIn: Boolean(data.profile?.earlyAccessOptIn),
      });
    }
  }

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const endpoint = mode === "login" ? "/api/account/login" : "/api/account/register";
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, countryCode }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Authentication failed.");
      return;
    }
    setCustomerToken(data.token);
    await loadProfile(data.token);
  }

  async function handleSavePreferences(e: React.FormEvent) {
    e.preventDefault();
    if (!customerToken) return;
    setPrefSavedMsg(null);
    const res = await fetch("/api/account/preferences", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify(prefsForm),
    });
    if (res.ok) {
      setPrefSavedMsg("Styling preferences updated.");
      await loadProfile(customerToken);
    }
  }

  const wishlistProducts = (storefront?.products || []).filter((p) => wishlist.includes(p.slug));
  const recommendedProducts = (storefront?.products || [])
    .filter((p) => {
      if (prefsForm.preferredCollection !== "both" && p.collectionType !== prefsForm.preferredCollection) {
        return false;
      }
      if (
        prefsForm.preferredColourFamily.trim() &&
        !`${p.colour} ${p.availableColours.join(" ")}`.toLowerCase().includes(prefsForm.preferredColourFamily.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    })
    .slice(0, 4);

  const priveTierLabel =
    accountData?.profile?.priveTier === "prive_approved"
      ? "Maison Privé Approved"
      : accountData?.profile?.priveTier === "prive_requested"
      ? "Privé Application Under Review"
      : "Standard Client Profile";

  return (
    <div className="max-w-5xl mx-auto px-6 py-16 space-y-10">
      <SeoManager title="Client Account" />
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#141210]/10 pb-5">
        <div>
          <p className="text-[11px] tracking-[0.2em] uppercase text-[#9C7E52]">CLIENT ATELIER PROFILE</p>
          <h1 className="font-serif text-4xl text-[#141210] mt-1">Client Account</h1>
        </div>
        <Link
          to={localizePath("/prive")}
          className="px-5 py-2.5 text-xs uppercase tracking-[0.14em] border border-[#141210]/20 hover:border-[#9C7E52]"
        >
          Visit Maison Privé
        </Link>
      </div>

      {!customerToken || !accountData ? (
        <form onSubmit={handleAuth} className="max-w-xl bg-white border border-[#141210]/10 p-8 space-y-4">
          <div className="flex gap-4 border-b border-[#141210]/10 pb-3 text-xs uppercase tracking-[0.14em]">
            <button type="button" onClick={() => setMode("login")} className={`cursor-pointer ${mode === "login" ? "font-semibold text-[#141210]" : "text-[#6B6257]"}`}>
              Sign In
            </button>
            <button type="button" onClick={() => setMode("register")} className={`cursor-pointer ${mode === "register" ? "font-semibold text-[#141210]" : "text-[#6B6257]"}`}>
              Create Client Profile
            </button>
          </div>
          {mode === "register" && (
            <>
              <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20" />
              <input placeholder="Phone / WhatsApp" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20" />
            </>
          )}
          <input required type="email" placeholder="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20" />
          <input required type="password" placeholder="Password (min. 8 characters)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20" />
          {err && <p className="text-xs text-red-700">{err}</p>}
          <button type="submit" className="px-7 py-3 text-xs tracking-[0.18em] uppercase bg-[#0F0E0D] text-[#FAF7F2] cursor-pointer">
            {mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>
      ) : (
        <div className="space-y-8">
          <div className="bg-white border border-[#141210]/10 p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="font-serif text-2xl">{accountData.profile?.name}</p>
              <p className="text-xs text-[#6B6257]">{accountData.profile?.email}</p>
              <p className="text-[11px] tracking-[0.14em] uppercase text-[#9C7E52] pt-1">
                {priveTierLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setCustomerToken(null);
                setAccountData(null);
              }}
              className="text-xs uppercase tracking-[0.14em] border border-[#141210]/20 px-4 py-2 cursor-pointer"
            >
              Sign Out
            </button>
          </div>

          {/* Saved Couture Preferences */}
          <form onSubmit={handleSavePreferences} className="bg-white border border-[#141210]/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl">Saved Styling &amp; Sizing Preferences</h2>
              {prefSavedMsg && <span className="text-xs text-emerald-800">{prefSavedMsg}</span>}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block uppercase tracking-[0.1em] text-[#6B6257] mb-1">Preferred Size</label>
                <select
                  value={prefsForm.preferredSize}
                  onChange={(e) => setPrefsForm({ ...prefsForm, preferredSize: e.target.value })}
                  className="w-full px-3 py-2 border border-[#141210]/20 bg-white"
                >
                  {["XS", "S", "M", "L", "XL", "XXL", "Bespoke"].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block uppercase tracking-[0.1em] text-[#6B6257] mb-1">Preferred Length</label>
                <input
                  value={prefsForm.preferredLength}
                  onChange={(e) => setPrefsForm({ ...prefsForm, preferredLength: e.target.value })}
                  placeholder="e.g. 56 inches"
                  className="w-full px-3 py-2 border border-[#141210]/20"
                />
              </div>
              <div>
                <label className="block uppercase tracking-[0.1em] text-[#6B6257] mb-1">Collection Focus</label>
                <select
                  value={prefsForm.preferredCollection}
                  onChange={(e) =>
                    setPrefsForm({
                      ...prefsForm,
                      preferredCollection: e.target.value as "abaya" | "kaftan" | "both",
                    })
                  }
                  className="w-full px-3 py-2 border border-[#141210]/20 bg-white"
                >
                  <option value="both">Abayas &amp; Kaftans</option>
                  <option value="abaya">Abaya Collection</option>
                  <option value="kaftan">Kaftan Collection</option>
                </select>
              </div>
              <div>
                <label className="block uppercase tracking-[0.1em] text-[#6B6257] mb-1">Favourite Colour Family</label>
                <input
                  value={prefsForm.preferredColourFamily}
                  onChange={(e) => setPrefsForm({ ...prefsForm, preferredColourFamily: e.target.value })}
                  placeholder="e.g. Ivory, Noir, Emerald, Blush"
                  className="w-full px-3 py-2 border border-[#141210]/20"
                />
              </div>
              <div>
                <label className="block uppercase tracking-[0.1em] text-[#6B6257] mb-1">Preferred Textile</label>
                <input
                  value={prefsForm.preferredFabric}
                  onChange={(e) => setPrefsForm({ ...prefsForm, preferredFabric: e.target.value })}
                  placeholder="e.g. Pure Silk, Korean Nidha"
                  className="w-full px-3 py-2 border border-[#141210]/20"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prefsForm.earlyAccessOptIn}
                    onChange={(e) => setPrefsForm({ ...prefsForm, earlyAccessOptIn: e.target.checked })}
                  />
                  <span>Receive Privé Preview Invitations</span>
                </label>
              </div>
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.1em] text-[#6B6257] mb-1">Tailoring Notes</label>
              <textarea
                rows={2}
                value={prefsForm.stylingNotes}
                onChange={(e) => setPrefsForm({ ...prefsForm, stylingNotes: e.target.value })}
                placeholder="Sleeve drape, modest neckline adjustment, event dates…"
                className="w-full px-3 py-2 text-xs border border-[#141210]/20"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-2.5 text-xs uppercase tracking-[0.16em] bg-[#0F0E0D] text-[#FAF7F2] cursor-pointer"
            >
              Save Styling Profile
            </button>
          </form>

          {/* Personalized Picks Based on Preferences */}
          {recommendedProducts.length > 0 && (
            <div className="bg-white border border-[#141210]/10 p-6 space-y-4">
              <h2 className="font-serif text-2xl">Curated For Your Profile</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {recommendedProducts.map((p) => (
                  <Link key={p.slug} to={localizePath(`/product/${p.slug}`)} className="group space-y-2 block">
                    <div className="aspect-[3/4] bg-[#F3EDE2] overflow-hidden">
                      <SafeImage src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                    </div>
                    <p className="font-serif text-base text-[#141210] group-hover:text-[#9C7E52] truncate">{p.name}</p>
                    <p className="text-xs text-[#6B6257] tabular-nums">{formatPrice(p.priceUsd)}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Synchronized Wishlist */}
          <div className="bg-white border border-[#141210]/10 p-6 space-y-4">
            <h2 className="font-serif text-2xl">Saved Wishlist ({wishlistProducts.length})</h2>
            {wishlistProducts.length === 0 ? (
              <p className="text-xs text-[#6B6257]">No pieces saved yet. Tap the heart icon on any piece to save it here.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {wishlistProducts.map((p) => (
                  <Link key={p.slug} to={localizePath(`/product/${p.slug}`)} className="group space-y-2 block">
                    <div className="aspect-[3/4] bg-[#F3EDE2] overflow-hidden">
                      <SafeImage src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                    </div>
                    <p className="font-serif text-base text-[#141210] group-hover:text-[#9C7E52] truncate">{p.name}</p>
                    <p className="text-xs text-[#6B6257] tabular-nums">{formatPrice(p.priceUsd)}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-[#141210]/10 p-6 space-y-3">
              <h2 className="font-serif text-2xl">Order History</h2>
              {(accountData.orders || []).length === 0 ? (
                <p className="text-xs text-[#6B6257]">No orders recorded yet.</p>
              ) : (
                accountData.orders?.map((o) => (
                  <div key={o.order_number} className="flex justify-between text-xs py-2 border-b border-[#141210]/10">
                    <div>
                      <p className="font-medium">{o.order_number}</p>
                      <p className="text-[#6B6257]">{o.order_status}</p>
                    </div>
                    <span className="tabular-nums">{o.display_currency_total}</span>
                  </div>
                ))
              )}
            </div>

            <div className="bg-white border border-[#141210]/10 p-6 space-y-3">
              <h2 className="font-serif text-2xl">Bespoke &amp; Salon Enquiries</h2>
              {(accountData.enquiries || []).length === 0 ? (
                <p className="text-xs text-[#6B6257]">No enquiries submitted yet.</p>
              ) : (
                accountData.enquiries?.map((eq) => (
                  <div key={eq.reference_code} className="flex justify-between text-xs py-2 border-b border-[#141210]/10">
                    <span>{eq.reference_code} · {eq.enquiry_type}</span>
                    <span className="text-[#9C7E52]">{eq.status}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
