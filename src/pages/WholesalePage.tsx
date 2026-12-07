import React, { useEffect, useState } from "react";
import { Building2, Check, Download, Globe, Lock, LogOut } from "lucide-react";
import { useStore } from "../context/StoreContext";
import { SafeImage } from "../components/SafeImage";

interface WholesaleCatalogItem {
  id: number;
  slug: string;
  refCode: string;
  collectionType: string;
  category: string;
  name: string;
  colour: string;
  fabric: string;
  embroideryDetails: string;
  productionLeadTime: string;
  availableColours: string[];
  availableSizes: string[];
  images: string[];
  retailReferenceUsd: number;
  wholesalePriceUsd: number;
  moqNote: string;
}

const INTEREST_OPTIONS = [
  "Hand-Beaded Abayas",
  "Crystal & Lace Abayas",
  "Collar & Coat Abayas",
  "Bridal Couture Abayas",
  "Luxury Kaftan Collection",
  "Private-Label Capsule Development",
];

export const WholesalePage: React.FC = () => {
  const {
    storefront,
    wholesaleToken,
    setWholesaleToken,
    wholesalePartnerName,
    setWholesalePartnerName,
    trackEvent,
  } = useStore();

  const [form, setForm] = useState({
    companyName: "",
    contactName: "",
    email: "",
    whatsapp: "",
    country: "",
    businessType: "Luxury Boutique",
    websiteOrIg: "",
    productInterests: ["Luxury Kaftan Collection", "Hand-Beaded Abayas"],
    estimatedQty: "15-30 pieces per season",
    requestCatalogue: true,
    privateLabelInterest: false,
    notes: "",
  });
  const [enquiryState, setEnquiryState] = useState<{ ok?: string; err?: string; busy?: boolean }>({});

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [loginErr, setLoginErr] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);

  const [catalog, setCatalog] = useState<WholesaleCatalogItem[]>([]);
  const [catalogTypeFilter, setCatalogTypeFilter] = useState<"all" | "abaya" | "kaftan">("all");

  useEffect(() => {
    if (!wholesaleToken) {
      setCatalog([]);
      return;
    }
    fetch("/api/wholesale/catalog", {
      headers: { Authorization: `Bearer ${wholesaleToken}` },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Session expired."))))
      .then((d: { products: WholesaleCatalogItem[] }) => setCatalog(d.products || []))
      .catch(() => {
        setWholesaleToken(null);
        setWholesalePartnerName(null);
      });
  }, [wholesaleToken, setWholesaleToken, setWholesalePartnerName]);

  function toggleInterest(label: string) {
    setForm((prev) => ({
      ...prev,
      productInterests: prev.productInterests.includes(label)
        ? prev.productInterests.filter((x) => x !== label)
        : [...prev.productInterests, label],
    }));
  }

  async function submitEnquiry(e: React.FormEvent) {
    e.preventDefault();
    setEnquiryState({ busy: true });
    try {
      const res = await fetch("/api/wholesale/enquire", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { referenceCode?: string; error?: string };
      if (!res.ok) throw new Error(data.error || "Unable to submit B2B enquiry.");
      trackEvent("wholesale_lead", { meta: { country: form.country } });
      setEnquiryState({
        ok: `Wholesale enquiry registered (${data.referenceCode}). Our international trade director will review your boutique profile and dispatch digital lookbook credentials if approved.`,
      });
    } catch (err) {
      setEnquiryState({ err: (err as Error).message });
    }
  }

  async function loginPartner(e: React.FormEvent) {
    e.preventDefault();
    setLoginBusy(true);
    setLoginErr("");
    try {
      const res = await fetch("/api/wholesale/partner/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPass }),
      });
      const data = (await res.json()) as { token?: string; partner?: { companyName: string }; error?: string };
      if (!res.ok || !data.token) throw new Error(data.error || "Invalid partner credentials.");
      setWholesaleToken(data.token);
      setWholesalePartnerName(data.partner?.companyName || loginEmail);
    } catch (err) {
      setLoginErr((err as Error).message);
    } finally {
      setLoginBusy(false);
    }
  }

  function downloadLineSheetCsv() {
    const filtered = catalog.filter((i) => catalogTypeFilter === "all" || i.collectionType === catalogTypeFilter);
    const headers = ["SKU", "Type", "Category", "Title", "Colour", "Fabric", "Wholesale USD", "Suggested Retail USD", "MOQ", "Lead Time", "Sizes"];
    const lines = [
      headers.join(","),
      ...filtered.map((item) =>
        [
          item.refCode,
          item.collectionType,
          item.category,
          `"${item.name.replace(/"/g, '""')}"`,
          `"${item.colour.replace(/"/g, '""')}"`,
          `"${item.fabric.replace(/"/g, '""')}"`,
          item.wholesalePriceUsd,
          item.retailReferenceUsd,
          `"${item.moqNote}"`,
          `"${item.productionLeadTime}"`,
          `"${item.availableSizes.join(" / ")}"`,
        ].join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `MAISON-SHAMIMA-WHOLESALE-LINESHEET.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const shownCatalog = catalog.filter((i) => catalogTypeFilter === "all" || i.collectionType === catalogTypeFilter);

  return (
    <div className="bg-[#FAF7F2] min-h-screen">
      {/* Header Banner */}
      <section className="bg-[#0F0E0D] text-[#FAF7F2] py-16 sm:py-24 px-6 border-b border-[#C2A477]/20">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-[11px] tracking-[0.26em] uppercase text-[#C2A477] inline-flex items-center gap-2">
              <Building2 className="w-3.5 h-3.5" /> INTERNATIONAL WHOLESALE &amp; B2B PORTAL
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-light tracking-tight">
              Stockist Partnerships, Boutique Allocations &amp; Private Label
            </h1>
            <p className="text-sm text-[#FAF7F2]/80 max-w-2xl leading-relaxed">
              MAISON SHAMIMA partners selectively with established modesty boutiques, luxury department buyers, and regional distributors worldwide. Wholesale pricing sheets and production schedules are released strictly to approved trade accounts.
            </p>
          </div>
          <div className="lg:col-span-5 bg-[#181614] border border-[#C2A477]/25 p-6 space-y-3 text-xs">
            <p className="uppercase tracking-[0.2em] text-[#C2A477]">Trade Desk Highlights</p>
            <ul className="space-y-2 text-[#FAF7F2]/85">
              <li className="flex items-start gap-2">
                <Globe className="w-3.5 h-3.5 text-[#C2A477] mt-0.5 shrink-0" />
                <span>Worldwide priority dispatch via insured commercial air courier (DHL / FedEx).</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#C2A477] mt-0.5 shrink-0" />
                <span>26 signature Abayas and 12 Evening Kaftan silhouettes with colour &amp; length allocation.</span>
              </li>
              <li className="flex items-start gap-2">
                <Lock className="w-3.5 h-3.5 text-[#C2A477] mt-0.5 shrink-0" />
                <span>Confidential wholesale line sheet accessible below once your business account is approved.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 py-14 space-y-16">
        {/* Partner Line-Sheet Portal (Authenticated B2B View) */}
        <section className="bg-white border border-[#141210]/12 p-7 sm:p-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#141210]/10 pb-5">
            <div>
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#9C7E52]">
                Approved Stockist Portal
              </p>
              <h2 className="font-serif text-3xl text-[#141210] mt-1">
                {wholesaleToken ? `Trade Line Sheet · ${wholesalePartnerName}` : "Approved Partner Sign-In"}
              </h2>
            </div>
            {wholesaleToken && (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={downloadLineSheetCsv}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0F0E0D] text-[#FAF7F2] text-xs tracking-[0.16em] uppercase cursor-pointer hover:bg-[#9C7E52]"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV Line Sheet</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWholesaleToken(null);
                    setWholesalePartnerName(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#141210]/20 text-xs uppercase tracking-[0.14em] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>

          {!wholesaleToken ? (
            <form onSubmit={loginPartner} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              <div className="md:col-span-5">
                <label className="block text-[11px] uppercase tracking-[0.16em] text-[#6B6257] mb-1.5">
                  Approved Buyer Email
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="buyer@boutique.com"
                  className="w-full px-3.5 py-2.5 border border-[#141210]/15 text-sm"
                />
              </div>
              <div className="md:col-span-4">
                <label className="block text-[11px] uppercase tracking-[0.16em] text-[#6B6257] mb-1.5">
                  Trade Portal Passcode
                </label>
                <input
                  type="password"
                  required
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 border border-[#141210]/15 text-sm"
                />
              </div>
              <div className="md:col-span-3">
                <button
                  type="submit"
                  disabled={loginBusy}
                  className="w-full py-2.5 bg-[#0F0E0D] text-[#FAF7F2] text-xs tracking-[0.18em] uppercase hover:bg-[#9C7E52] transition-colors cursor-pointer"
                >
                  {loginBusy ? "Verifying..." : "Unlock Trade Prices"}
                </button>
              </div>
              {loginErr && <p className="md:col-span-12 text-xs text-[#8C2F2F]">{loginErr}</p>}
            </form>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-2 text-xs">
                  {(["all", "abaya", "kaftan"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setCatalogTypeFilter(f)}
                      className={`px-4 py-2 border uppercase tracking-[0.16em] cursor-pointer ${
                        catalogTypeFilter === f
                          ? "bg-[#0F0E0D] text-[#FAF7F2] border-[#0F0E0D]"
                          : "border-[#141210]/15 text-[#141210]"
                      }`}
                    >
                      {f === "all" ? `All Styles (${catalog.length})` : f === "abaya" ? "Abayas" : "Kaftans"}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-[#6B6257]">
                  All B2B unit rates are denominated in USD per piece ex-atelier.
                </p>
              </div>

              <div className="overflow-x-auto border border-[#141210]/10">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F3EDE2] uppercase tracking-[0.14em] text-[#6B6257]">
                    <tr>
                      <th className="p-3">Piece</th>
                      <th className="p-3">SKU</th>
                      <th className="p-3">Collection</th>
                      <th className="p-3">Wholesale USD</th>
                      <th className="p-3">Retail RRP</th>
                      <th className="p-3">MOQ &amp; Lead Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#141210]/10">
                    {shownCatalog.map((item) => (
                      <tr key={item.slug} className="hover:bg-[#FAF7F2]">
                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-14 bg-[#F3EDE2] shrink-0 overflow-hidden">
                              <SafeImage src={item.images[0]} alt={item.name} className="w-full h-full object-cover object-top" />
                            </div>
                            <div>
                              <p className="font-medium text-[#141210]">{item.name}</p>
                              <p className="text-[11px] text-[#6B6257]">{item.colour} · {item.fabric}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-3 font-mono text-[11px]">{item.refCode}</td>
                        <td className="p-3 uppercase tracking-wider">{item.collectionType}</td>
                        <td className="p-3 font-medium tabular-nums text-[#141210]">
                          ${item.wholesalePriceUsd.toLocaleString("en-US")} USD
                        </td>
                        <td className="p-3 tabular-nums text-[#6B6257]">
                          ${item.retailReferenceUsd.toLocaleString("en-US")} USD
                        </td>
                        <td className="p-3 text-[#6B6257]">
                          <p>{item.moqNote}</p>
                          <p className="text-[11px]">{item.productionLeadTime}</p>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        {/* Boutique & Distributor Wholesale Enquiry Form */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-[11px] tracking-[0.2em] uppercase text-[#9C7E52]">New Trade Application</p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#141210]">
              Become an Official Stockist
            </h2>
            <p className="text-sm text-[#6B6257] leading-relaxed">
              Submit your boutique credentials, flagship location, and seasonal quantity outlook. Upon verification by the MAISON SHAMIMA trade desk, we provide your bespoke trade passcode and digital catalogue access.
            </p>
            <div className="bg-white border border-[#141210]/10 p-5 space-y-2 text-xs text-[#1C1917]/80">
              <p className="uppercase tracking-[0.16em] text-[#9C7E52] font-medium">Direct Wholesale Desk</p>
              <p>Email: {storefront?.contact?.email || "concierge@maisonshamima.com"}</p>
              <p>WhatsApp: {storefront?.contact?.whatsappNumber || "+91 88281 54785"}</p>
            </div>
          </div>

          <form onSubmit={submitEnquiry} className="lg:col-span-7 bg-white border border-[#141210]/12 p-7 sm:p-9 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                required
                placeholder="Company / Boutique Name *"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className="px-3.5 py-2.5 border border-[#141210]/15 text-sm"
              />
              <input
                required
                placeholder="Primary Buyer / Contact Name *"
                value={form.contactName}
                onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                className="px-3.5 py-2.5 border border-[#141210]/15 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                required
                type="email"
                placeholder="Business Email *"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="px-3.5 py-2.5 border border-[#141210]/15 text-sm"
              />
              <input
                required
                placeholder="WhatsApp (+Country Code) *"
                value={form.whatsapp}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                className="px-3.5 py-2.5 border border-[#141210]/15 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <input
                required
                placeholder="Country / City *"
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                className="px-3.5 py-2.5 border border-[#141210]/15 text-sm"
              />
              <select
                value={form.businessType}
                onChange={(e) => setForm({ ...form, businessType: e.target.value })}
                className="px-3.5 py-2.5 border border-[#141210]/15 text-sm bg-white"
              >
                <option>Luxury Boutique</option>
                <option>Department Store Buyer</option>
                <option>Regional Distributor</option>
                <option>Bridal Showroom</option>
                <option>Luxury Online Multi-Brand</option>
              </select>
              <input
                placeholder="Website or Instagram URL"
                value={form.websiteOrIg}
                onChange={(e) => setForm({ ...form, websiteOrIg: e.target.value })}
                className="px-3.5 py-2.5 border border-[#141210]/15 text-sm"
              />
            </div>

            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#6B6257] mb-2">
                Collection Interests
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {INTEREST_OPTIONS.map((opt) => (
                  <label key={opt} className="flex items-center gap-2.5 p-2.5 border border-[#141210]/10 cursor-pointer hover:bg-[#FAF7F2]">
                    <input
                      type="checkbox"
                      checked={form.productInterests.includes(opt)}
                      onChange={() => toggleInterest(opt)}
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <select
                value={form.estimatedQty}
                onChange={(e) => setForm({ ...form, estimatedQty: e.target.value })}
                className="px-3.5 py-2.5 border border-[#141210]/15 text-sm bg-white"
              >
                <option>5-14 pieces (Trial Capsule)</option>
                <option>15-30 pieces per season</option>
                <option>31-75 pieces per season</option>
                <option>75+ pieces / Distribution</option>
              </select>
              <div className="flex flex-col justify-center gap-2 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.requestCatalogue}
                    onChange={(e) => setForm({ ...form, requestCatalogue: e.target.checked })}
                  />
                  <span>Request Full Digital Catalogue &amp; Line Sheet</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.privateLabelInterest}
                    onChange={(e) => setForm({ ...form, privateLabelInterest: e.target.checked })}
                  />
                  <span>Interested in Private-Label / Co-Branded Capsule</span>
                </label>
              </div>
            </div>

            <textarea
              rows={3}
              placeholder="Share target launch timeline, preferred currency, or store details..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-[#141210]/15 text-sm"
            />

            {enquiryState.ok && (
              <div className="p-3 bg-[#F3EDE2] text-xs text-[#2E5939] flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>{enquiryState.ok}</span>
              </div>
            )}
            {enquiryState.err && <p className="text-xs text-[#8C2F2F]">{enquiryState.err}</p>}

            <button
              type="submit"
              disabled={enquiryState.busy}
              className="w-full py-3.5 bg-[#0F0E0D] text-[#FAF7F2] text-xs tracking-[0.22em] uppercase hover:bg-[#9C7E52] transition-colors cursor-pointer"
            >
              {enquiryState.busy ? "Submitting Trade Enquiry..." : "Submit Wholesale Application"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
