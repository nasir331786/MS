import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, ImagePlus, MessageCircle, X } from "lucide-react";
import { LANGUAGE_META } from "../i18n/translations";
import { useStore } from "../context/StoreContext";
import { SeoManager } from "../components/SeoManager";
import { SafeImage } from "../components/SafeImage";

const CONSULTATION_OPTIONS = [
  { value: "bespoke", title: "Bespoke Couture Commission", sub: "Custom silhouette, crystal density & proportions" },
  { value: "prive_appointment", title: "Maison Privé Video Salon", sub: "Private one-to-one stylist fitting session" },
  { value: "swatch_request", title: "Fabric & Crystal Swatches", sub: "Touch Nidha, silk & beadwork samples beforehand" },
  { value: "fit_consultation", title: "Length & Fit Guidance", sub: "Exact shoulder, sleeve & hem calibration" },
];

const FABRIC_OPTIONS = [
  "Premium Nidha Crepe (280gsm)",
  "Lightweight Nidha Crepe (240gsm)",
  "Crepe-de-Chine with Satin Inner",
  "Pure Silk",
  "Duchess Satin",
];

const EMBELLISHMENT_OPTIONS = [
  "Hand-Beaded Crystal Work",
  "Crystal Lace Panels",
  "Pearl & Baroque Capelet Embroidery",
  "Minimalist Tailored Finish",
];

const PRODUCT_CATEGORIES = ["Abaya Couture", "Kaftan Couture", "Bridal Commission"];

export const BespokePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { storefront, country, language, t } = useStore();

  const initialType = searchParams.get("type") || "bespoke";
  const initialDesign = searchParams.get("design") || "";
  const initialColour = searchParams.get("colour") || "";

  const [form, setForm] = useState({
    enquiryType: initialType,
    productCategory: "Abaya Couture",
    customerName: "",
    email: "",
    whatsapp: "",
    country: country?.nameEn || "India",
    preferredLanguage: language,
    desiredDesign: initialDesign,
    preferredColour: initialColour,
    size: "M / 56",
    fabricPreference: FABRIC_OPTIONS[0],
    embellishmentPreference: EMBELLISHMENT_OPTIONS[0],
    measurements: { length: "", bust: "", waist: "", sleeve: "" },
    inspirationImageUrl: "",
    instructions: "",
  });

  const [showCountryGrid, setShowCountryGrid] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refCode, setRefCode] = useState<string | null>(null);

  const whatsappNum = storefront?.contact?.whatsappNumber || "918828154785";

  function handleInspirationUpload(file: File) {
    if (file.size > 4 * 1024 * 1024) {
      setError("Inspiration image must be 4 MB or smaller.");
      return;
    }
    setError(null);
    setUploadingImage(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch("/api/enquiries/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ filename: file.name, dataUrl: String(reader.result || "") }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Image upload failed.");
        setForm((prev) => ({ ...prev, inspirationImageUrl: data.url }));
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setUploadingImage(false);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to submit bespoke enquiry.");
      setRefCode(data.referenceCode);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 py-14 lg:py-20">
      <SeoManager
        title="Bespoke Couture & Maison Privé"
        description="Commission a bespoke MAISON SHAMIMA abaya, request fabric swatches, or book a private video consultation."
      />

      <div className="max-w-3xl space-y-4 mb-14">
        <p className="text-[11px] tracking-[0.22em] uppercase text-[#9C7E52]">BESPOKE ATELIER & MAISON PRIVÉ</p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#141210]">
          {t("bespokeSectionTitle")} & {t("priveTitle")}
        </h1>
        <p className="text-base leading-relaxed text-[#6B6257]">
          Every bespoke creation begins with your proportions, fabric weight preference, shade selection, and desired crystal or embroidery density.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#0F0E0D] text-[#FAF7F2] p-8 space-y-5">
            <p className="text-[11px] tracking-[0.2em] uppercase text-[#C2A477]">CONCIERGE SERVICES</p>
            <h2 className="font-serif text-3xl">Private Consultation Options</h2>
            <ul className="space-y-3 text-sm text-[#FAF7F2]/80">
              <li>01. Private Couture & Bridal Consultation</li>
              <li>02. Custom Colourway & Crystal Density Planning</li>
              <li>03. Exact Sleeve, Shoulder & Length Proportion Tailoring</li>
              <li>04. Fabric Swatch Dispatch (Nidha, Crepe-de-Chine, Duchess Satin)</li>
              <li>05. Private One-to-One Video Appointment</li>
            </ul>
            <div className="pt-3">
              <a
                href={`https://wa.me/${whatsappNum}?text=${encodeURIComponent("Hello MAISON SHAMIMA Privé, I would like to arrange a bespoke abaya consultation.")}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 text-xs tracking-[0.16em] uppercase bg-[#C2A477] text-[#0F0E0D] font-medium hover:bg-[#FAF7F2]"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Direct WhatsApp Consultation</span>
              </a>
            </div>
          </div>

          <div className="border border-[#141210]/10 bg-[#F3EDE2]/60 p-8 space-y-3">
            <h3 className="font-serif text-2xl text-[#141210]">Atelier Shade Archive</h3>
            <p className="text-xs text-[#6B6257] leading-relaxed">
              Select from curated atelier shades below—from Noir and Pearl Ivory to Olive, Burgundy, Lavender, and Antique Gold—or specify a custom tone.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {(storefront?.swatches || []).slice(0, 24).map((sw) => (
                <button
                  key={sw.name}
                  type="button"
                  title={sw.name}
                  onClick={() => setForm((f) => ({ ...f, preferredColour: sw.name }))}
                  className={`w-6 h-6 rounded-full border cursor-pointer ${
                    form.preferredColour === sw.name ? "border-[#141210] ring-2 ring-[#C2A477]" : "border-[#141210]/20"
                  }`}
                  style={{ background: sw.gradient || sw.hex }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#141210]/10 p-6 sm:p-10">
          {refCode ? (
            <div className="py-10 space-y-4">
              <div className="flex items-center gap-2 text-[#9C7E52]">
                <CheckCircle2 className="w-6 h-6" />
                <span className="text-xs tracking-[0.18em] uppercase">Enquiry Registered</span>
              </div>
              <h2 className="font-serif text-3xl text-[#141210]">Reference {refCode}</h2>
              <p className="text-sm text-[#6B6257] leading-relaxed">
                Thank you. Our atelier team has logged your consultation request and will respond via WhatsApp or email in your preferred language.
              </p>
              <button
                type="button"
                onClick={() => setRefCode(null)}
                className="px-6 py-3 text-xs tracking-[0.16em] uppercase border border-[#141210]/25 cursor-pointer"
              >
                Submit Another Enquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <h2 className="font-serif text-2xl text-[#141210]">Bespoke & Privé Enquiry Form</h2>

              {/* Tactile Consultation Cards (Zero Dropdown Lists) */}
              <div className="space-y-2">
                <span className="block text-xs uppercase tracking-[0.12em] text-[#6B6257]">Consultation Type</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CONSULTATION_OPTIONS.map((opt) => {
                    const active = form.enquiryType === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setForm({ ...form, enquiryType: opt.value })}
                        className={`p-3.5 text-start border transition-colors cursor-pointer ${
                          active
                            ? "bg-[#0F0E0D] text-[#FAF7F2] border-[#0F0E0D]"
                            : "bg-[#FAF7F2]/60 text-[#141210] border-[#141210]/15 hover:border-[#C2A477]"
                        }`}
                      >
                        <p className="text-xs font-medium tracking-wide">{opt.title}</p>
                        <p className={`text-[11px] mt-0.5 ${active ? "text-[#C2A477]" : "text-[#6B6257]"}`}>{opt.sub}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#6B6257] mb-1">Customer Name *</label>
                  <input
                    required
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20 outline-none focus:border-[#C2A477]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#6B6257] mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20 outline-none focus:border-[#C2A477]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#6B6257] mb-1">WhatsApp Number *</label>
                  <input
                    required
                    value={form.whatsapp}
                    onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20 outline-none focus:border-[#C2A477]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs uppercase tracking-[0.12em] text-[#6B6257]">{t("destinationCountry")} *</label>
                    <button
                      type="button"
                      onClick={() => setShowCountryGrid((v) => !v)}
                      className="text-[11px] text-[#9C7E52] underline cursor-pointer"
                    >
                      {showCountryGrid ? "Close list" : "Quick pick"}
                    </button>
                  </div>
                  <input
                    required
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20 outline-none focus:border-[#C2A477]"
                  />
                </div>
              </div>

              {showCountryGrid && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-[#FAF7F2] border border-[#141210]/15">
                  {(storefront?.countries || []).map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => {
                        setForm({ ...form, country: c.nameEn });
                        setShowCountryGrid(false);
                      }}
                      className={`px-2.5 py-2 text-xs text-start border cursor-pointer truncate ${
                        form.country === c.nameEn ? "bg-[#0F0E0D] text-[#FAF7F2] border-[#0F0E0D]" : "bg-white border-[#141210]/15"
                      }`}
                    >
                      {c.flag} {c.nameEn}
                    </button>
                  ))}
                </div>
              )}

              {/* Inline Language Preference */}
              <div className="space-y-2">
                <span className="block text-xs uppercase tracking-[0.12em] text-[#6B6257]">Preferred Language</span>
                <div className="flex flex-wrap gap-2">
                  {LANGUAGE_META.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => setForm({ ...form, preferredLanguage: l.code })}
                      className={`px-3 py-1.5 text-xs border transition-colors cursor-pointer ${
                        form.preferredLanguage === l.code
                          ? "bg-[#0F0E0D] text-[#FAF7F2] border-[#0F0E0D]"
                          : "bg-white text-[#141210] border-[#141210]/15 hover:border-[#C2A477]"
                      }`}
                    >
                      {l.nativeName}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs uppercase tracking-[0.12em] text-[#6B6257]">Commission Category</span>
                <div className="flex flex-wrap gap-2">
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setForm({ ...form, productCategory: cat })}
                      className={`px-3.5 py-2 text-xs border transition-colors cursor-pointer ${
                        form.productCategory === cat
                          ? "bg-[#0F0E0D] text-[#FAF7F2] border-[#0F0E0D]"
                          : "bg-white text-[#141210] border-[#141210]/15 hover:border-[#C2A477]"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#6B6257] mb-1">Desired Design</label>
                  <input
                    value={form.desiredDesign}
                    onChange={(e) => setForm({ ...form, desiredDesign: e.target.value })}
                    placeholder="e.g. Yalwa Lace, Firdous Kaftan"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#6B6257] mb-1">Preferred Colour</label>
                  <input
                    value={form.preferredColour}
                    onChange={(e) => setForm({ ...form, preferredColour: e.target.value })}
                    placeholder="e.g. Noir, Pearl Ivory"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#6B6257] mb-1">Size / Length</label>
                  <input
                    value={form.size}
                    onChange={(e) => setForm({ ...form, size: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20"
                  />
                </div>
              </div>

              {/* Optional Custom Measurements */}
              <div className="space-y-2 p-4 bg-[#FAF7F2]/70 border border-[#141210]/10">
                <span className="block text-xs uppercase tracking-[0.12em] text-[#6B6257]">
                  Custom Measurements (Optional — Inches or cm)
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {(
                    [
                      { key: "length", label: "Shoulder to Hem" },
                      { key: "bust", label: "Bust" },
                      { key: "waist", label: "Waist" },
                      { key: "sleeve", label: "Sleeve" },
                    ] as const
                  ).map((m) => (
                    <div key={m.key}>
                      <label className="block text-[10px] uppercase tracking-[0.1em] text-[#6B6257] mb-1">
                        {m.label}
                      </label>
                      <input
                        value={form.measurements[m.key]}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            measurements: { ...form.measurements, [m.key]: e.target.value },
                          })
                        }
                        placeholder="Optional"
                        className="w-full px-3 py-2 text-xs bg-white border border-[#141210]/15 outline-none focus:border-[#C2A477]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Tactile Fabric & Embellishment Options */}
              <div className="space-y-2">
                <span className="block text-xs uppercase tracking-[0.12em] text-[#6B6257]">Fabric Preference</span>
                <div className="flex flex-wrap gap-2">
                  {FABRIC_OPTIONS.map((fab) => (
                    <button
                      key={fab}
                      type="button"
                      onClick={() => setForm({ ...form, fabricPreference: fab })}
                      className={`px-3 py-2 text-xs border transition-colors cursor-pointer ${
                        form.fabricPreference === fab
                          ? "bg-[#0F0E0D] text-[#FAF7F2] border-[#0F0E0D]"
                          : "bg-white text-[#141210] border-[#141210]/15 hover:border-[#C2A477]"
                      }`}
                    >
                      {fab}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs uppercase tracking-[0.12em] text-[#6B6257]">Embellishment Preference</span>
                <div className="flex flex-wrap gap-2">
                  {EMBELLISHMENT_OPTIONS.map((emb) => (
                    <button
                      key={emb}
                      type="button"
                      onClick={() => setForm({ ...form, embellishmentPreference: emb })}
                      className={`px-3 py-2 text-xs border transition-colors cursor-pointer ${
                        form.embellishmentPreference === emb
                          ? "bg-[#0F0E0D] text-[#FAF7F2] border-[#0F0E0D]"
                          : "bg-white text-[#141210] border-[#141210]/15 hover:border-[#C2A477]"
                      }`}
                    >
                      {emb}
                    </button>
                  ))}
                </div>
              </div>

              {/* Design Inspiration Reference Upload */}
              <div className="space-y-2">
                <span className="block text-xs uppercase tracking-[0.12em] text-[#6B6257]">
                  Design Inspiration Image (Optional — PNG/JPG/WEBP, max 4 MB)
                </span>
                {form.inspirationImageUrl ? (
                  <div className="flex items-center gap-4 p-3 border border-[#141210]/15 bg-[#FAF7F2]">
                    <div className="w-16 h-20 bg-[#F3EDE2] overflow-hidden shrink-0">
                      <SafeImage
                        src={form.inspirationImageUrl}
                        alt="Uploaded design inspiration"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-[#141210]">Reference Attached</p>
                      <p className="text-[11px] text-[#6B6257] truncate">{form.inspirationImageUrl}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, inspirationImageUrl: "" })}
                      aria-label="Remove uploaded inspiration image"
                      className="p-2 text-[#6B6257] hover:text-[#141210] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className="flex items-center justify-center gap-2.5 p-4 border border-dashed border-[#141210]/25 bg-[#FAF7F2]/60 text-xs text-[#6B6257] hover:border-[#C2A477] hover:text-[#141210] transition-colors cursor-pointer">
                    <ImagePlus className="w-4 h-4 text-[#9C7E52]" />
                    <span>{uploadingImage ? "Uploading reference image..." : "Upload sketch, colour or beadwork reference"}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={uploadingImage}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleInspirationUpload(f);
                      }}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>

              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#6B6257] mb-1">Additional Instructions</label>
                <textarea
                  rows={4}
                  value={form.instructions}
                  onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                  placeholder="Share occasion dates, exact measurements, sleeve preferences, or video appointment availability…"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#141210]/20"
                />
              </div>

              {error && <p className="text-xs text-red-700">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-4 text-xs tracking-[0.18em] uppercase bg-[#0F0E0D] text-[#FAF7F2] hover:bg-[#1C1917] cursor-pointer"
              >
                {submitting ? "Submitting Enquiry…" : "Submit Consultation Request"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
