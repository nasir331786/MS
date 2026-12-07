import React, { useMemo, useState } from "react";
import { CheckCircle2, Eye, Sparkles, Upload, X } from "lucide-react";
import type { CurrencyConfig, FabricSwatch, Product } from "../types";

interface AdminProductStudioModalProps {
  product: Partial<Product>;
  swatches: FabricSwatch[];
  currencies: CurrencyConfig[];
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
  onUploadFile: (file: File, onUrl: (url: string) => void) => Promise<void>;
  onSave: (updated: Partial<Product>, publishNow?: boolean) => Promise<void>;
  onClose: () => void;
  notify: (msg: string) => void;
}

const STANDARD_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "Bespoke Fit"];

const STUDIO_ANGLES: Array<{ key: string; label: string }> = [
  { key: "enhanced_original", label: "Studio Enhanced — Original" },
  { key: "front", label: "Full Front — Studio" },
  { key: "back", label: "Full Back — Studio" },
  { key: "side_3q", label: "Three-Quarter Pose — Studio" },
  { key: "closeup", label: "Embroidery & Crystal Macro" },
  { key: "lifestyle", label: "Atelier Arch — Editorial Lifestyle" },
];

export const AdminProductStudioModal: React.FC<AdminProductStudioModalProps> = ({
  product,
  swatches,
  currencies,
  authFetch,
  onUploadFile,
  onSave,
  onClose,
  notify,
}) => {
  const [draft, setDraft] = useState<Partial<Product>>({
    ...product,
    collectionType: product.collectionType || "abaya",
    images: product.images || [],
    angleLabels: product.angleLabels || [],
    imageAlts: product.imageAlts || [],
    availableColours: product.availableColours || [product.colour || "Pearl Ivory"],
    unavailableColours: product.unavailableColours || [],
    availableSizes: product.availableSizes || ["XS", "S", "M", "L", "XL", "XXL"],
    unavailableSizes: product.unavailableSizes || [],
    reviewFlags: product.reviewFlags || {
      fabricVerified: false,
      measurementsConfirmed: false,
      stockConfirmed: false,
      leadTimeConfirmed: false,
      pricingApproved: Boolean(product.pricingApproved),
      pendingNotes: [],
    },
  });

  const [studioTab, setStudioTab] = useState<"studio" | "pricing" | "variants" | "seo" | "preview">("studio");
  const [auditingCopy, setAuditingCopy] = useState(false);
  const [aiAudit, setAiAudit] = useState<Record<string, unknown> | null>(null);
  const [newColourName, setNewColourName] = useState("");
  const [saving, setSaving] = useState(false);
  const [atelierVideos, setAtelierVideos] = useState<
    Array<{ url: string; posterUrl: string; filename: string; label: string }>
  >([]);

  React.useEffect(() => {
    authFetch("/api/admin/media-library")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.videos) setAtelierVideos(d.videos);
      })
      .catch(() => {});
  }, [authFetch]);

  const retailPrice = Number(draft.priceUsd || 0);
  const wholesalePrice = Number(draft.wholesalePriceUsd ?? draft.suggestedWholesaleUsd ?? 0);
  const costPrice = Number(draft.costUsd || 0);

  const retailProfit = retailPrice - costPrice;
  const retailMarginPct = retailPrice > 0 ? Math.round((retailProfit / retailPrice) * 1000) / 10 : 0;
  const wholesaleProfit = wholesalePrice - costPrice;
  const wholesaleMarginPct = wholesalePrice > 0 ? Math.round((wholesaleProfit / wholesalePrice) * 1000) / 10 : 0;

  const convertedCurrencies = useMemo(() => {
    const targets = ["USD", "INR", "AED", "SAR", "GBP", "EUR", "CAD", "AUD"];
    return targets
      .map((code) => currencies.find((c) => c.code === code))
      .filter((c): c is CurrencyConfig => Boolean(c))
      .map((c) => {
        const rate = Number(c.rateFromUsd) * (1 + Number(c.adjustmentPercent || 0) / 100);
        const raw = retailPrice * rate;
        const val = c.decimals === 0 ? Math.round(raw) : Math.round(raw * 100) / 100;
        return {
          code: c.code,
          formatted: `${c.symbol}${val.toLocaleString("en-US", {
            minimumFractionDigits: c.decimals,
            maximumFractionDigits: c.decimals,
          })}`,
        };
      });
  }, [currencies, retailPrice]);

  async function handleAiAudit() {
    if (!draft.id) {
      notify("Save the product draft first before running merchandising inspection.");
      return;
    }
    setAuditingCopy(true);
    try {
      const res = await authFetch(`/api/admin/products/${draft.id}/audit-copy`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Merchandising audit failed.");
        return;
      }
      setAiAudit(data.audit);
      notify("Couture visual audit complete.");
    } catch (err) {
      notify((err as Error).message || "Audit failed.");
    } finally {
      setAuditingCopy(false);
    }
  }

  function applyAuditSuggestions() {
    if (!aiAudit) return;
    setDraft((prev) => ({
      ...prev,
      name: String(aiAudit.title || prev.name || ""),
      description: String(aiAudit.description || prev.description || ""),
      colour: String(aiAudit.primaryColour || prev.colour || ""),
      highlight: String(aiAudit.highlight || prev.highlight || ""),
      embroideryDetails: String(aiAudit.embroideryDetails || prev.embroideryDetails || ""),
      beadingDetails: String(aiAudit.beadingDetails || prev.beadingDetails || ""),
      seoTitle: String(aiAudit.seoTitle || prev.seoTitle || ""),
      seoDescription: String(aiAudit.seoDescription || prev.seoDescription || ""),
      suggestedRetailUsd: Number(aiAudit.suggestedRetailUsd || prev.suggestedRetailUsd || prev.priceUsd || 0),
      suggestedWholesaleUsd: Number(aiAudit.suggestedWholesaleUsd || prev.suggestedWholesaleUsd || 0),
    }));
    notify("Applied AI suggestions to draft (review & save to persist).");
  }

  function toggleSizeInCatalog(sz: string) {
    const current = draft.availableSizes || [];
    const next = current.includes(sz) ? current.filter((s) => s !== sz) : [...current, sz];
    const nextUnavail = (draft.unavailableSizes || []).filter((s) => next.includes(s));
    setDraft({ ...draft, availableSizes: next, unavailableSizes: nextUnavail });
  }

  function toggleSizeUnavailable(sz: string) {
    const current = draft.unavailableSizes || [];
    const next = current.includes(sz) ? current.filter((s) => s !== sz) : [...current, sz];
    setDraft({ ...draft, unavailableSizes: next });
  }

  function toggleColourAvailable(col: string) {
    const current = draft.unavailableColours || [];
    const next = current.includes(col) ? current.filter((c) => c !== col) : [...current, col];
    setDraft({ ...draft, unavailableColours: next });
  }

  function addColour(colName: string) {
    const trimmed = colName.trim();
    if (!trimmed) return;
    const list = draft.availableColours || [];
    if (!list.includes(trimmed)) {
      setDraft({ ...draft, availableColours: [...list, trimmed] });
    }
    setNewColourName("");
  }

  const flags = draft.reviewFlags || {};
  const flagsComplete =
    Boolean(flags.fabricVerified) &&
    Boolean(flags.measurementsConfirmed) &&
    Boolean(flags.stockConfirmed) &&
    Boolean(flags.leadTimeConfirmed) &&
    Boolean(draft.pricingApproved);

  return (
    <div className="fixed inset-0 z-50 bg-[#0F0E0D]/80 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-[#FAF7F2] border border-[#C2A477]/40 w-full max-w-6xl max-h-[94vh] flex flex-col shadow-2xl">
        {/* Top Modal Bar */}
        <div className="bg-[#0F0E0D] text-[#FAF7F2] px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-[#C2A477]/25">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#C2A477]">
                {draft.refCode || "NEW DRAFT"}
              </span>
              <span className="px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] bg-[#FAF7F2]/10 text-[#FAF7F2] border border-[#FAF7F2]/20">
                {draft.collectionType === "kaftan" ? "Kaftan Collection" : "Abaya Collection"}
              </span>
              <span
                className={`px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] ${
                  draft.published
                    ? "bg-emerald-900/70 text-emerald-200 border border-emerald-500/40"
                    : "bg-amber-900/60 text-amber-200 border border-amber-400/40"
                }`}
              >
                {draft.published ? "Published Live" : "Draft — Not Public"}
              </span>
            </div>
            <h2 className="font-serif text-2xl mt-0.5">{draft.name || "Untitled Couture Creation"}</h2>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setStudioTab("preview")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs uppercase tracking-[0.12em] border border-[#FAF7F2]/25 hover:border-[#C2A477] cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview PDP</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-[#FAF7F2]/70 hover:text-white cursor-pointer"
              aria-label="Close studio"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Sub-Tabs */}
        <div className="bg-white border-b border-[#141210]/10 px-6 flex gap-1 overflow-x-auto">
          {[
            { id: "studio" as const, label: "1. Photo Studio & AI Angles" },
            { id: "pricing" as const, label: "2. Pricing, Cost & Margin" },
            { id: "variants" as const, label: "3. Colour Chart & Sizes" },
            { id: "seo" as const, label: "4. Copy, Verification & SEO" },
            { id: "preview" as const, label: "5. Live Storefront Preview" },
          ].map((tb) => (
            <button
              key={tb.id}
              type="button"
              onClick={() => setStudioTab(tb.id)}
              className={`px-4 py-3 text-xs uppercase tracking-[0.11em] whitespace-nowrap border-b-2 cursor-pointer ${
                studioTab === tb.id
                  ? "border-[#0F0E0D] text-[#0F0E0D] font-semibold"
                  : "border-transparent text-[#6B6257] hover:text-[#141210]"
              }`}
            >
              {tb.label}
            </button>
          ))}
        </div>

        {/* Scrollable Workspace */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
          {/* TAB 1: STUDIO PHOTOGRAPHY & GALLERY */}
          {studioTab === "studio" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Original Uploaded Source Reference */}
                <div className="lg:col-span-4 bg-white border border-[#141210]/10 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-[0.16em] text-[#9C7E52] font-semibold">
                      Original Uploaded Image
                    </span>
                    <span className="text-[10px] text-[#6B6257]">Strict Design Anchor</span>
                  </div>
                  <div className="aspect-[3/4] bg-[#F3EDE2] overflow-hidden">
                    {draft.sourceImage || draft.images?.[0] ? (
                      <img
                        src={draft.sourceImage || draft.images?.[0]}
                        alt="Original uploaded reference"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#6B6257]">
                        No source uploaded yet
                      </div>
                    )}
                  </div>
                  <p className="text-[11px] text-[#6B6257] leading-relaxed">
                    Every enhanced studio image and model angle uses this exact garment reference so embroidery, crystals,
                    cut, and colour never drift.
                  </p>
                </div>

                {/* AI Angle Generator + Gallery Manager */}
                <div className="lg:col-span-8 space-y-5">
                  <div className="bg-white border border-[#141210]/10 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.16em] text-[#9C7E52] font-semibold">
                          Atelier Photography Slots (5 Required Angles)
                        </p>
                        <p className="text-[11px] text-[#6B6257]">
                          Upload or replace Front, Back, 3/4 Side, Macro Embroidery, and Editorial Lifestyle views.
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0F0E0D] text-[#FAF7F2] uppercase tracking-[0.12em] cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Photo</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              void onUploadFile(f, (url) =>
                                setDraft((prev) => ({
                                  ...prev,
                                  sourceImage: prev.sourceImage || url,
                                  images: [...(prev.images || []), url],
                                  angleLabels: [...(prev.angleLabels || []), "Studio Angle"],
                                  imageAlts: [...(prev.imageAlts || []), `${prev.name || "Couture Abaya"} atelier view`],
                                }))
                              );
                            }
                          }}
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {STUDIO_ANGLES.map((a) => (
                        <label
                          key={a.key}
                          className="px-3 py-2 border border-[#C2A477]/60 bg-[#FAF7F2] hover:bg-[#0F0E0D] hover:text-[#FAF7F2] transition-colors flex items-center justify-center gap-1.5 uppercase tracking-[0.08em] text-[10px] cursor-pointer text-center"
                        >
                          <Upload className="w-3 h-3 text-[#9C7E52] shrink-0" />
                          <span>Upload {a.label.split(" — ")[0]}</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) {
                                void onUploadFile(f, (url) =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    images: a.key === "enhanced_original" ? [url, ...(prev.images || [])] : [...(prev.images || []), url],
                                    angleLabels: a.key === "enhanced_original" ? [a.label, ...(prev.angleLabels || [])] : [...(prev.angleLabels || []), a.label],
                                    imageAlts: a.key === "enhanced_original" ? [`${prev.name || "Couture Abaya"} — ${a.label}`, ...(prev.imageAlts || [])] : [...(prev.imageAlts || []), `${prev.name || "Couture Abaya"} — ${a.label}`],
                                  }))
                                );
                              }
                            }}
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Product Gallery Sequence */}
                  <div className="bg-white border border-[#141210]/10 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold uppercase tracking-[0.12em]">
                        Product Gallery Order ({(draft.images || []).length} Angles)
                      </span>
                      <span className="text-[11px] text-[#6B6257]">First image is Primary Cover</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {(draft.images || []).map((img, i) => (
                        <div key={`${img}-${i}`} className="border border-[#141210]/15 p-2.5 bg-[#FAF7F2] flex gap-3">
                          <img src={img} alt={draft.imageAlts?.[i] || ""} className="w-20 h-28 object-cover shrink-0 bg-[#F3EDE2]" />
                          <div className="flex-1 space-y-1.5 min-w-0">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-semibold uppercase text-[#9C7E52]">
                                {i === 0 ? "★ Primary Cover" : `Gallery #${i + 1}`}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={i === 0}
                                  onClick={() => {
                                    const imgs = [...(draft.images || [])];
                                    const lbls = [...(draft.angleLabels || [])];
                                    const alts = [...(draft.imageAlts || [])];
                                    [imgs[i - 1], imgs[i]] = [imgs[i], imgs[i - 1]];
                                    [lbls[i - 1], lbls[i]] = [lbls[i] || "", lbls[i - 1] || ""];
                                    [alts[i - 1], alts[i]] = [alts[i] || "", alts[i - 1] || ""];
                                    setDraft({ ...draft, images: imgs, angleLabels: lbls, imageAlts: alts });
                                  }}
                                  className="px-1.5 py-0.5 border border-[#141210]/20 disabled:opacity-30 cursor-pointer"
                                  title="Move Left"
                                >
                                  ◀
                                </button>
                                <button
                                  type="button"
                                  disabled={i === (draft.images || []).length - 1}
                                  onClick={() => {
                                    const imgs = [...(draft.images || [])];
                                    const lbls = [...(draft.angleLabels || [])];
                                    const alts = [...(draft.imageAlts || [])];
                                    [imgs[i + 1], imgs[i]] = [imgs[i], imgs[i + 1]];
                                    [lbls[i + 1], lbls[i]] = [lbls[i] || "", lbls[i + 1] || ""];
                                    [alts[i + 1], alts[i]] = [alts[i] || "", alts[i + 1] || ""];
                                    setDraft({ ...draft, images: imgs, angleLabels: lbls, imageAlts: alts });
                                  }}
                                  className="px-1.5 py-0.5 border border-[#141210]/20 disabled:opacity-30 cursor-pointer"
                                  title="Move Right"
                                >
                                  ▶
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDraft({
                                      ...draft,
                                      images: (draft.images || []).filter((_, idx) => idx !== i),
                                      angleLabels: (draft.angleLabels || []).filter((_, idx) => idx !== i),
                                      imageAlts: (draft.imageAlts || []).filter((_, idx) => idx !== i),
                                    });
                                  }}
                                  className="px-1.5 py-0.5 border border-red-300 text-red-700 cursor-pointer"
                                  title="Remove photo"
                                >
                                  ×
                                </button>
                              </div>
                            </div>
                            <input
                              placeholder="Angle label (e.g. Full Front — Studio)"
                              value={draft.angleLabels?.[i] || ""}
                              onChange={(e) => {
                                const lbls = [...(draft.angleLabels || [])];
                                lbls[i] = e.target.value;
                                setDraft({ ...draft, angleLabels: lbls });
                              }}
                              className="w-full px-2 py-1 bg-white border border-[#141210]/15 text-[11px]"
                            />
                            <input
                              placeholder="SEO Image Alt text"
                              value={draft.imageAlts?.[i] || ""}
                              onChange={(e) => {
                                const alts = [...(draft.imageAlts || [])];
                                alts[i] = e.target.value;
                                setDraft({ ...draft, imageAlts: alts });
                              }}
                              className="w-full px-2 py-1 bg-white border border-[#141210]/15 text-[11px]"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Product Video Studio Assignment */}
                  <div className="bg-white border border-[#141210]/10 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold uppercase tracking-[0.12em]">
                          Garment Movement Video &amp; Poster
                        </span>
                        <p className="text-[11px] text-[#6B6257]">
                          Attach a verified atelier MP4 video and thumbnail poster (or pick from uploaded atelier films).
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#141210]/20 hover:border-[#141210] uppercase tracking-[0.12em] cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload MP4 Video</span>
                        <input
                          type="file"
                          accept="video/mp4,video/webm"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              void onUploadFile(f, (url) =>
                                setDraft((prev) => ({ ...prev, videoUrl: url }))
                              );
                            }
                          }}
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] uppercase text-[#6B6257] mb-1">Video URL</label>
                        <input
                          value={draft.videoUrl || ""}
                          onChange={(e) => setDraft({ ...draft, videoUrl: e.target.value })}
                          placeholder="/assets/aistudio/...mp4 or https://..."
                          className="w-full px-2.5 py-1.5 bg-white border border-[#141210]/15 text-[11px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase text-[#6B6257] mb-1">Video Poster Thumbnail</label>
                        <input
                          value={draft.videoPoster || ""}
                          onChange={(e) => setDraft({ ...draft, videoPoster: e.target.value })}
                          placeholder="/assets/video-posters/..."
                          className="w-full px-2.5 py-1.5 bg-white border border-[#141210]/15 text-[11px]"
                        />
                      </div>
                    </div>

                    {atelierVideos.length > 0 && (
                      <div>
                        <label className="block text-[10px] uppercase text-[#6B6257] mb-1">
                          Select from Uploaded Atelier Motion Library
                        </label>
                        <select
                          value={draft.videoUrl || ""}
                          onChange={(e) => {
                            const val = e.target.value;
                            const chosen = atelierVideos.find((v) => v.url === val);
                            setDraft({
                              ...draft,
                              videoUrl: val || null,
                              videoPoster: chosen?.posterUrl || draft.videoPoster || null,
                            });
                          }}
                          className="w-full px-2.5 py-1.5 bg-[#FAF7F2] border border-[#141210]/15 text-[11px]"
                        >
                          <option value="">No Product Video Assigned</option>
                          {atelierVideos.map((v) => (
                            <option key={v.url} value={v.url}>
                              {v.label} ({v.filename.slice(0, 32)})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PRICING, COST & PROFIT MARGIN CALCULATOR */}
          {studioTab === "pricing" && (
            <div className="space-y-6">
              <div className="bg-amber-50/80 border border-amber-300 px-4 py-3 text-amber-950 flex items-center justify-between gap-4">
                <span>
                  <strong>Draft Pricing Policy:</strong> Suggested retail & wholesale figures remain internal drafts until
                  explicitly approved by an administrator below.
                </span>
                <label className="flex items-center gap-2 font-semibold cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.pricingApproved)}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        pricingApproved: e.target.checked,
                        reviewFlags: { ...flags, pricingApproved: e.target.checked },
                      })
                    }
                  />
                  <span>Approve Pricing</span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white border border-[#141210]/10 p-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="uppercase tracking-[0.12em] text-[#6B6257]">Approved Retail Price (USD)</span>
                    {draft.suggestedRetailUsd ? (
                      <button
                        type="button"
                        onClick={() => setDraft({ ...draft, priceUsd: Number(draft.suggestedRetailUsd) })}
                        className="text-[11px] text-[#9C7E52] underline cursor-pointer"
                      >
                        Use Draft (${draft.suggestedRetailUsd})
                      </button>
                    ) : null}
                  </div>
                  <input
                    type="number"
                    min={1}
                    value={draft.priceUsd || 0}
                    onChange={(e) => setDraft({ ...draft, priceUsd: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 text-lg font-serif border border-[#141210]/20 tabular-nums"
                  />
                  <p className="text-[11px] text-[#6B6257]">
                    Suggested Draft Retail: <strong>${draft.suggestedRetailUsd ?? draft.priceUsd ?? 0} USD</strong>
                  </p>
                </div>

                <div className="bg-white border border-[#141210]/10 p-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="uppercase tracking-[0.12em] text-[#6B6257]">Wholesale Price (USD)</span>
                    {draft.suggestedWholesaleUsd ? (
                      <button
                        type="button"
                        onClick={() => setDraft({ ...draft, wholesalePriceUsd: Number(draft.suggestedWholesaleUsd) })}
                        className="text-[11px] text-[#9C7E52] underline cursor-pointer"
                      >
                        Use Draft (${draft.suggestedWholesaleUsd})
                      </button>
                    ) : null}
                  </div>
                  <input
                    type="number"
                    min={0}
                    value={draft.wholesalePriceUsd ?? draft.suggestedWholesaleUsd ?? 0}
                    onChange={(e) => setDraft({ ...draft, wholesalePriceUsd: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 text-lg font-serif border border-[#141210]/20 tabular-nums"
                  />
                  <p className="text-[11px] text-[#6B6257]">
                    Suggested Draft Wholesale: <strong>${draft.suggestedWholesaleUsd ?? 0} USD</strong> (Admin-only)
                  </p>
                </div>

                <div className="bg-white border border-[#141210]/10 p-4 space-y-2">
                  <span className="uppercase tracking-[0.12em] text-[#6B6257] block">Unit Production Cost (USD)</span>
                  <input
                    type="number"
                    min={0}
                    placeholder="Enter atelier cost USD"
                    value={draft.costUsd ?? 0}
                    onChange={(e) => setDraft({ ...draft, costUsd: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 text-lg font-serif border border-[#141210]/20 tabular-nums"
                  />
                  <p className="text-[11px] text-[#6B6257]">Used exclusively for internal margin calculations.</p>
                </div>
              </div>

              {/* Margin Calculator Readout */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 tabular-nums">
                <div className="bg-[#0F0E0D] text-[#FAF7F2] p-5 space-y-1">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#C2A477]">Retail Margin Analysis</p>
                  <p className="font-serif text-3xl">
                    {costPrice > 0 ? `${retailMarginPct}%` : "Enter Cost"}
                  </p>
                  <p className="text-[#FAF7F2]/75">
                    Net Retail Profit per Abaya: <strong>${retailProfit.toLocaleString("en-US")} USD</strong>
                    {costPrice === 0 && " (Set cost above to calculate exact margin)"}
                  </p>
                </div>

                <div className="bg-white border border-[#141210]/15 p-5 space-y-1">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#9C7E52]">Wholesale Margin Analysis</p>
                  <p className="font-serif text-3xl text-[#141210]">
                    {costPrice > 0 ? `${wholesaleMarginPct}%` : "Enter Cost"}
                  </p>
                  <p className="text-[#6B6257]">
                    Net Wholesale Profit per Unit: <strong>${wholesaleProfit.toLocaleString("en-US")} USD</strong>
                  </p>
                </div>
              </div>

              {/* Supported Markets Conversion Matrix */}
              <div className="bg-white border border-[#141210]/10 p-5 space-y-3">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#9C7E52] font-semibold">
                  Live Storefront Retail Conversion Across Key Markets
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                  {convertedCurrencies.map((c) => (
                    <div key={c.code} className="p-3 bg-[#FAF7F2] border border-[#141210]/10">
                      <span className="text-[10px] text-[#6B6257] block">{c.code}</span>
                      <span className="text-base font-medium text-[#141210]">{c.formatted}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: COLOUR CHART & SIZE AVAILABILITY */}
          {studioTab === "variants" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Colour Chart & Swatch Linking */}
              <div className="bg-white border border-[#141210]/10 p-5 space-y-4">
                <h3 className="font-serif text-xl">Colour Chart & Variant Availability</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.12em] text-[#6B6257] mb-1">
                      Photographed Primary Colour
                    </label>
                    <input
                      value={draft.colour || ""}
                      onChange={(e) => setDraft({ ...draft, colour: e.target.value })}
                      className="w-full px-3 py-2 border border-[#141210]/20"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.12em] text-[#6B6257] mb-1">
                      Add Colour Option
                    </label>
                    <div className="flex gap-1.5">
                      <select
                        value={newColourName}
                        onChange={(e) => {
                          if (e.target.value) addColour(e.target.value);
                        }}
                        className="flex-1 px-2 py-2 border border-[#141210]/20 bg-white"
                      >
                        <option value="">Choose house swatch...</option>
                        {swatches.map((s) => (
                          <option key={s.name} value={s.name}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  {(draft.availableColours || []).map((col) => {
                    const sw = swatches.find((s) => s.name === col);
                    const isUnavail = (draft.unavailableColours || []).includes(col);
                    return (
                      <div key={col} className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-[#FAF7F2] border border-[#141210]/10">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-5 h-5 rounded-full border border-[#141210]/20 shrink-0"
                            style={{ background: sw?.gradient || sw?.hex || "#14120F" }}
                          />
                          <span className="font-medium">{col}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <select
                            value={draft.colourImages?.[col] || ""}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                colourImages: { ...(draft.colourImages || {}), [col]: e.target.value },
                              })
                            }
                            className="px-2 py-1 border border-[#141210]/15 bg-white text-[11px] max-w-[160px]"
                          >
                            <option value="">Default cover image</option>
                            {(draft.images || []).map((im, idx) => (
                              <option key={`${im}-${idx}`} value={im}>
                                Photo #{idx + 1} ({draft.angleLabels?.[idx] || "Angle"})
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => toggleColourAvailable(col)}
                            className={`px-2 py-1 text-[10px] uppercase cursor-pointer ${
                              isUnavail ? "bg-red-100 text-red-800" : "bg-emerald-100 text-emerald-900"
                            }`}
                          >
                            {isUnavail ? "Unavailable" : "Available"}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                availableColours: (draft.availableColours || []).filter((c) => c !== col),
                              })
                            }
                            className="text-red-700 cursor-pointer"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Size Availability Matrix */}
              <div className="bg-white border border-[#141210]/10 p-5 space-y-4">
                <h3 className="font-serif text-xl">Size Matrix (XS – XXL & Bespoke)</h3>
                <p className="text-[11px] text-[#6B6257]">
                  Include sizes offered for this garment and toggle Unavailable on out-of-stock sizes. Unavailable sizes
                  cannot be purchased on the storefront.
                </p>

                <div className="space-y-2">
                  {Array.from(new Set([...STANDARD_SIZES, ...(draft.availableSizes || [])])).map((sz) => {
                    const included = (draft.availableSizes || []).includes(sz);
                    const unavail = (draft.unavailableSizes || []).includes(sz);
                    return (
                      <div key={sz} className="flex items-center justify-between p-2.5 bg-[#FAF7F2] border border-[#141210]/10">
                        <label className="flex items-center gap-2.5 cursor-pointer font-medium">
                          <input type="checkbox" checked={included} onChange={() => toggleSizeInCatalog(sz)} />
                          <span>{sz}</span>
                        </label>
                        {included ? (
                          <button
                            type="button"
                            onClick={() => toggleSizeUnavailable(sz)}
                            className={`px-2.5 py-1 text-[10px] uppercase cursor-pointer ${
                              unavail ? "bg-amber-100 text-amber-900" : "bg-emerald-100 text-emerald-900"
                            }`}
                          >
                            {unavail ? "Marked Unavailable" : "Purchasable"}
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#6B6257]">Hidden</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: MERCHANDISING COPY, FACT VERIFICATION & SEO */}
          {studioTab === "seo" && (
            <div className="space-y-6">
              <div className="bg-white border border-[#141210]/10 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-xl">Atelier Verification Checklist (No Fabricated Claims)</h3>
                    <p className="text-[11px] text-[#6B6257]">
                      Confirm physical fabric composition, sizing, stock count, and production time with atelier records.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={auditingCopy || !draft.id}
                    onClick={() => void handleAiAudit()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0F0E0D] text-[#FAF7F2] uppercase tracking-[0.12em] disabled:opacity-50 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#C2A477]" />
                    <span>{auditingCopy ? "Inspecting Garment..." : "AI Merchandising Audit"}</span>
                  </button>
                </div>

                {aiAudit && (
                  <div className="p-4 bg-[#FAF7F2] border border-[#C2A477] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="uppercase tracking-[0.14em] text-[#9C7E52] font-semibold">
                        Atelier Visual Audit Suggestions
                      </span>
                      <button
                        type="button"
                        onClick={applyAuditSuggestions}
                        className="px-3 py-1 bg-[#C2A477] text-[#0F0E0D] font-semibold uppercase tracking-[0.1em] cursor-pointer"
                      >
                        Apply Suggestions to Draft
                      </button>
                    </div>
                    <p><strong>Suggested Title:</strong> {String(aiAudit.title || "")}</p>
                    <p><strong>Visual Description:</strong> {String(aiAudit.description || "")}</p>
                    <p><strong>SEO Title:</strong> {String(aiAudit.seoTitle || "")}</p>
                    <p><strong>Suggested Draft Prices:</strong> Retail ${String(aiAudit.suggestedRetailUsd || "")} · Wholesale ${String(aiAudit.suggestedWholesaleUsd || "")}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  {[
                    { key: "fabricVerified" as const, label: "Fabric Verified" },
                    { key: "measurementsConfirmed" as const, label: "Measurements Confirmed" },
                    { key: "stockConfirmed" as const, label: "Stock Status Confirmed" },
                    { key: "leadTimeConfirmed" as const, label: "Lead Time Confirmed" },
                  ].map((chk) => (
                    <label key={chk.key} className="flex items-center gap-2 p-2.5 bg-[#FAF7F2] border border-[#141210]/10 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(flags[chk.key])}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            reviewFlags: { ...flags, [chk.key]: e.target.checked },
                          })
                        }
                      />
                      <span>{chk.label}</span>
                    </label>
                  ))}
                </div>

                {(flags.pendingNotes || []).length > 0 && (
                  <div className="p-3 bg-amber-50/70 border border-amber-200 space-y-1">
                    <p className="font-semibold uppercase text-[10px] tracking-[0.12em] text-amber-900">Pending Review Notes</p>
                    <ul className="list-disc ps-4 space-y-0.5 text-amber-950">
                      {(flags.pendingNotes || []).map((n, i) => (
                        <li key={i}>{n}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="bg-white border border-[#141210]/10 p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase text-[#6B6257] mb-1">Product Title</label>
                    <input value={draft.name || ""} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="w-full px-3 py-2 border border-[#141210]/20" />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase text-[#6B6257] mb-1">SKU / Ref Code</label>
                    <input value={draft.refCode || ""} onChange={(e) => setDraft({ ...draft, refCode: e.target.value })} className="w-full px-3 py-2 border border-[#141210]/20" />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase text-[#6B6257] mb-1">Maison Collection</label>
                    <select
                      value={draft.collectionType || "abaya"}
                      onChange={(e) => {
                        const nextType = e.target.value === "kaftan" ? "kaftan" : "abaya";
                        setDraft({
                          ...draft,
                          collectionType: nextType,
                          category: nextType === "kaftan" ? "hand-beaded-kaftans" : "handbeaded",
                        });
                      }}
                      className="w-full px-3 py-2 border border-[#141210]/20 bg-white"
                    >
                      <option value="abaya">Abaya Collection</option>
                      <option value="kaftan">Kaftan Collection</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase text-[#6B6257] mb-1">Collection Category</label>
                    <select
                      value={
                        draft.category ||
                        (draft.collectionType === "kaftan" ? "hand-beaded-kaftans" : "handbeaded")
                      }
                      onChange={(e) => setDraft({ ...draft, category: e.target.value as Product["category"] })}
                      className="w-full px-3 py-2 border border-[#141210]/20 bg-white"
                    >
                      {draft.collectionType === "kaftan" ? (
                        <>
                          <option value="hand-beaded-kaftans">Hand-Beaded Kaftans</option>
                          <option value="crystal-embellished-kaftans">Crystal Embellished Kaftans</option>
                          <option value="luxury-evening-kaftans">Luxury Evening Kaftans</option>
                          <option value="bridal-kaftans">Bridal Kaftans</option>
                          <option value="minimalist-kaftans">Minimalist Kaftans</option>
                        </>
                      ) : (
                        <>
                          <option value="handbeaded">Hand-Beaded Abayas</option>
                          <option value="crystal-lace">Crystal Lace Abayas</option>
                          <option value="collar-coat">Collar &amp; Coat Abayas</option>
                          <option value="bridal">Bridal Abayas</option>
                          <option value="contemporary-luxury-abayas">Contemporary Luxury Abayas</option>
                        </>
                      )}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase text-[#6B6257] mb-1">Couture Description</label>
                  <textarea rows={3} value={draft.description || ""} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className="w-full px-3 py-2 border border-[#141210]/20" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase text-[#6B6257] mb-1">Fabric & Material (Verified Only)</label>
                    <input value={draft.fabric || ""} onChange={(e) => setDraft({ ...draft, fabric: e.target.value })} className="w-full px-3 py-2 border border-[#141210]/20" />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase text-[#6B6257] mb-1">Embroidery & Embellishment</label>
                    <input value={draft.embroideryDetails || ""} onChange={(e) => setDraft({ ...draft, embroideryDetails: e.target.value })} className="w-full px-3 py-2 border border-[#141210]/20" />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase text-[#6B6257] mb-1">Production Lead Time</label>
                    <input value={draft.productionLeadTime || ""} onChange={(e) => setDraft({ ...draft, productionLeadTime: e.target.value })} className="w-full px-3 py-2 border border-[#141210]/20" />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase text-[#6B6257] mb-1">Fulfilment / Stock Status</label>
                    <select
                      value={draft.stockStatus || "made_to_order"}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          stockStatus: e.target.value as Product["stockStatus"],
                          isMadeToOrder: e.target.value === "made_to_order",
                        })
                      }
                      className="w-full px-3 py-2 border border-[#141210]/20 bg-white"
                    >
                      <option value="made_to_order">Made to Order</option>
                      <option value="in_stock">Ready to Ship (In Stock)</option>
                      <option value="limited_edition">Limited Edition</option>
                      <option value="out_of_stock">Out of Stock</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase text-[#6B6257] mb-1">SEO Page Title</label>
                    <input value={draft.seoTitle || ""} onChange={(e) => setDraft({ ...draft, seoTitle: e.target.value })} className="w-full px-3 py-2 border border-[#141210]/20" />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase text-[#6B6257] mb-1">Care Instructions</label>
                    <input value={draft.careInstructions || ""} onChange={(e) => setDraft({ ...draft, careInstructions: e.target.value })} className="w-full px-3 py-2 border border-[#141210]/20" />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase text-[#6B6257] mb-1">SEO Meta Description</label>
                  <textarea rows={2} value={draft.seoDescription || ""} onChange={(e) => setDraft({ ...draft, seoDescription: e.target.value })} className="w-full px-3 py-2 border border-[#141210]/20" />
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: LIVE STOREFRONT PREVIEW */}
          {studioTab === "preview" && (
            <div className="bg-white border border-[#141210]/10 p-6 grid grid-cols-1 md:grid-cols-12 gap-8">
              <div className="md:col-span-6 space-y-3">
                <div className="aspect-[3/4] bg-[#F3EDE2] overflow-hidden">
                  {draft.images?.[0] && <img src={draft.images[0]} alt={draft.name} className="w-full h-full object-cover" />}
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {(draft.images || []).slice(0, 4).map((im, i) => (
                    <div key={i} className="aspect-[3/4] bg-[#F3EDE2] overflow-hidden">
                      <img src={im} alt="" className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              </div>
              <div className="md:col-span-6 space-y-4">
                <div className="flex justify-between text-[11px] uppercase tracking-[0.14em] text-[#6B6257]">
                  <span>{draft.refCode}</span>
                  <span className="text-[#9C7E52]">{draft.isMadeToOrder ? "Made to Order" : "Ready to Dispatch"}</span>
                </div>
                <h3 className="font-serif text-3xl text-[#141210]">{draft.name}</h3>
                <p className="text-xl font-medium tabular-nums">${retailPrice.toLocaleString("en-US")} USD</p>
                <p className="text-sm text-[#1C1917] leading-relaxed">{draft.description}</p>
                <div className="space-y-1.5">
                  <p className="uppercase text-[11px] text-[#6B6257]">Colour Options</p>
                  <div className="flex flex-wrap gap-2">
                    {(draft.availableColours || []).map((col) => {
                      const sw = swatches.find((s) => s.name === col);
                      const unavail = (draft.unavailableColours || []).includes(col);
                      return (
                        <span key={col} className={`inline-flex items-center gap-1.5 px-2.5 py-1 border text-[11px] ${unavail ? "opacity-45 line-through" : ""}`}>
                          <span className="w-3 h-3 rounded-full border border-black/20" style={{ background: sw?.hex || "#14120F" }} />
                          <span>{col}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <p className="uppercase text-[11px] text-[#6B6257]">Sizes</p>
                  <div className="flex flex-wrap gap-2">
                    {(draft.availableSizes || []).map((sz) => {
                      const unavail = (draft.unavailableSizes || []).includes(sz);
                      return (
                        <span key={sz} className={`px-3 py-1.5 border ${unavail ? "opacity-40 line-through bg-gray-100" : "border-[#141210]/20"}`}>
                          {sz}
                        </span>
                      );
                    })}
                  </div>
                </div>
                <div className="pt-2 border-t border-[#141210]/10 text-xs text-[#6B6257] space-y-1">
                  <p><strong>Fabric:</strong> {draft.fabric}</p>
                  <p><strong>Embroidery:</strong> {draft.embroideryDetails}</p>
                  <p><strong>Lead Time:</strong> {draft.productionLeadTime}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer Actions */}
        <div className="bg-white border-t border-[#141210]/15 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-[#6B6257]">
            <CheckCircle2 className={`w-4 h-4 ${flagsComplete ? "text-emerald-700" : "text-amber-600"}`} />
            <span>
              {flagsComplete
                ? "All specs & pricing verified."
                : "Some verification flags remain unchecked (Fabric / Stock / Lead Time / Pricing)."}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                await onSave(draft, false);
                setSaving(false);
              }}
              className="px-5 py-2.5 text-xs uppercase tracking-[0.14em] border border-[#141210]/25 hover:border-[#141210] cursor-pointer"
            >
              Save Draft Only
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                await onSave(
                  {
                    ...draft,
                    pricingApproved: true,
                    factualBadge: draft.factualBadge?.startsWith("Draft") ? null : draft.factualBadge,
                    published: true,
                  },
                  true
                );
                setSaving(false);
              }}
              className="px-6 py-2.5 text-xs uppercase tracking-[0.14em] bg-[#0F0E0D] text-[#FAF7F2] hover:bg-[#1C1917] cursor-pointer"
            >
              {draft.published ? "Save & Keep Live" : "Approve & Publish to Storefront"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
