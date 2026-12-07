import React, { useState } from "react";
import type { CollectionCampaign, GiftCard, Product, WholesaleLead } from "../types";

export const AdminAnalyticsExtension: React.FC<{
  overview: Record<string, unknown>;
}> = ({ overview }) => {
  const metrics = (overview?.metrics as Record<string, number | null>) || {};
  const collectionPerformance =
    (overview?.collectionPerformance as Array<{
      slug: string;
      title: string;
      skuCount: number;
      views: number;
      unitsSold: number;
      revenueUsd: number;
    }>) || [];
  const topViewed =
    (overview?.topViewedProducts as Array<{ slug: string; name: string; views: number }>) || [];
  const topWishlisted =
    (overview?.wishlistTopProducts as Array<{ slug: string; name: string; saves: number }>) || [];
  const profitability =
    (overview?.profitabilityRows as Array<{
      slug: string;
      refCode: string;
      name: string;
      collectionType: string;
      retailUsd: number;
      wholesaleUsd: number | null;
      costUsd: number | null;
      retailMarginPct: number | null;
      wholesaleMarginPct: number | null;
    }>) || [];
  const recommendations =
    (overview?.recommendations as Array<{ area: string; observation: string; action: string }>) || [];

  return (
    <div className="space-y-8">
      {/* Live Funnel & Luxury Client Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4 tabular-nums">
        {[
          { label: "Tracked Sessions", val: metrics.uniqueSessions ?? 0 },
          { label: "Product Views", val: metrics.productViewsCount ?? 0 },
          { label: "Add-to-Bag Rate", val: `${metrics.addToBagRatePct ?? 0}%` },
          { label: "Checkout Completion", val: `${metrics.checkoutCompletionRatePct ?? 0}%` },
          { label: "Wishlist Saves", val: metrics.wishlistTotalSaved ?? 0 },
          { label: "WhatsApp Stylist Clicks", val: metrics.whatsappClicksCount ?? 0 },
          { label: "Sales Conversion", val: `${metrics.salesConversionRatePct ?? 0}%` },
          { label: "Returning Clients", val: `${metrics.returningCustomerRatePct ?? 0}%` },
          { label: "Wholesale B2B Leads", val: metrics.wholesaleLeadsCount ?? 0 },
          { label: "Active Gift Cards", val: metrics.activeGiftCardsCount ?? 0 },
          {
            label: "Avg. Retail Margin",
            val: metrics.avgRetailMarginPct !== null && metrics.avgRetailMarginPct !== undefined
              ? `${metrics.avgRetailMarginPct}%`
              : "Set Costs",
          },
          { label: "Page Views", val: metrics.pageViewsCount ?? 0 },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white border border-[#141210]/10 p-4">
            <p className="text-[10px] uppercase tracking-[0.12em] text-[#6B6257]">{kpi.label}</p>
            <p className="font-serif text-2xl text-[#141210] mt-1.5">{kpi.val}</p>
          </div>
        ))}
      </div>

      {/* Data-Driven Recommendations */}
      <div className="bg-white border border-[#141210]/10 p-6 space-y-4">
        <h2 className="font-serif text-xl">Atelier Intelligence &amp; Data-Driven Observations</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recommendations.map((rec, i) => (
            <div key={i} className="border border-[#141210]/10 bg-[#FAF7F2]/60 p-4 space-y-1.5">
              <p className="text-[10px] uppercase tracking-[0.14em] text-[#9C7E52] font-medium">
                {rec.area}
              </p>
              <p className="text-xs font-medium text-[#141210]">{rec.observation}</p>
              <p className="text-xs text-[#6B6257]">{rec.action}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Collection Campaign & Interest Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-[#141210]/10 p-6 space-y-3">
          <h2 className="font-serif text-xl">Collection Campaign Performance</h2>
          {collectionPerformance.map((cp) => (
            <div
              key={cp.slug}
              className="flex items-center justify-between text-xs py-1.5 border-b border-[#141210]/5 tabular-nums"
            >
              <span className="truncate max-w-[160px]">{cp.title}</span>
              <span className="text-[#6B6257]">
                {cp.views} views · {cp.unitsSold} sold (${cp.revenueUsd.toLocaleString()})
              </span>
            </div>
          ))}
        </div>

        <div className="bg-white border border-[#141210]/10 p-6 space-y-3">
          <h2 className="font-serif text-xl">Most Viewed Pieces</h2>
          {topViewed.length === 0 ? (
            <p className="text-xs text-[#6B6257]">Product view telemetry will appear here as visitors browse.</p>
          ) : (
            topViewed.map((item) => (
              <div
                key={item.slug}
                className="flex justify-between text-xs py-1.5 border-b border-[#141210]/5 tabular-nums"
              >
                <span className="truncate max-w-[200px]">{item.name}</span>
                <span>{item.views} views</span>
              </div>
            ))
          )}
        </div>

        <div className="bg-white border border-[#141210]/10 p-6 space-y-3">
          <h2 className="font-serif text-xl">Most Wishlisted Pieces</h2>
          {topWishlisted.length === 0 ? (
            <p className="text-xs text-[#6B6257]">Client wishlist saves will accumulate here.</p>
          ) : (
            topWishlisted.map((item) => (
              <div
                key={item.slug}
                className="flex justify-between text-xs py-1.5 border-b border-[#141210]/5 tabular-nums"
              >
                <span className="truncate max-w-[200px]">{item.name}</span>
                <span>{item.saves} saves</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* SKU Profitability & Margin Matrix */}
      <div className="bg-white border border-[#141210]/10 p-6 space-y-4">
        <div>
          <h2 className="font-serif text-xl">Catalog Profitability Matrix (Published SKUs)</h2>
          <p className="text-xs text-[#6B6257] mt-0.5">
            Retail USD vs. Wholesale USD vs. Unit Cost. SKUs without verified unit cost prompt margin input inside the studio editor.
          </p>
        </div>
        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-xs text-start tabular-nums">
            <thead className="bg-[#F3EDE2] uppercase tracking-[0.08em] sticky top-0">
              <tr>
                <th className="p-2.5 text-start">SKU</th>
                <th className="p-2.5 text-start">Piece</th>
                <th className="p-2.5 text-start">Line</th>
                <th className="p-2.5 text-start">Retail USD</th>
                <th className="p-2.5 text-start">Wholesale USD</th>
                <th className="p-2.5 text-start">Cost USD</th>
                <th className="p-2.5 text-start">Retail Margin</th>
                <th className="p-2.5 text-start">Whsl Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141210]/10">
              {profitability.map((row) => (
                <tr key={row.slug}>
                  <td className="p-2.5 font-mono">{row.refCode}</td>
                  <td className="p-2.5 font-medium max-w-[220px] truncate">{row.name}</td>
                  <td className="p-2.5 capitalize">{row.collectionType}</td>
                  <td className="p-2.5">${row.retailUsd}</td>
                  <td className="p-2.5">{row.wholesaleUsd ? `$${row.wholesaleUsd}` : "—"}</td>
                  <td className="p-2.5">{row.costUsd ? `$${row.costUsd}` : "Pending"}</td>
                  <td className="p-2.5 font-medium">
                    {row.retailMarginPct !== null ? `${row.retailMarginPct}%` : "—"}
                  </td>
                  <td className="p-2.5">
                    {row.wholesaleMarginPct !== null ? `${row.wholesaleMarginPct}%` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const AdminCampaignsPanel: React.FC<{
  campaigns: CollectionCampaign[];
  products: Product[];
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
  onUploadFile: (file: File, onUrl: (url: string) => void) => Promise<void>;
  onSaved: () => Promise<void>;
  notify: (msg: string) => void;
}> = ({ campaigns, products, authFetch, onUploadFile, onSaved, notify }) => {
  const [editing, setEditing] = useState<Partial<CollectionCampaign> | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const isNew = !editing.id;
      const url = isNew ? "/api/admin/collection-campaigns" : `/api/admin/collection-campaigns/${editing.id}`;
      const res = await authFetch(url, {
        method: isNew ? "POST" : "PUT",
        body: JSON.stringify(editing),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save campaign");
      notify("Collection campaign saved.");
      setEditing(null);
      await onSaved();
    } catch (err) {
      notify((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  function toggleProductSlug(slug: string) {
    if (!editing) return;
    const current = editing.productSlugs || [];
    const next = current.includes(slug) ? current.filter((s) => s !== slug) : [...current, slug];
    setEditing({ ...editing, productSlugs: next });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl">Editorial Collection Campaigns ({campaigns.length})</h2>
          <p className="text-xs text-[#6B6257] mt-0.5">
            Curate editorial storytelling, campaign photography, Privé preview status, and assigned pieces for each luxury chapter.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              title: "",
              slug: "",
              subtitle: "",
              editorialStory: "",
              inspirationNote: "",
              craftFocus: "",
              heroImage: "",
              secondaryImage: "",
              productSlugs: [],
              isPrivePreview: false,
              earlyAccessDate: "",
              published: true,
              sortOrder: campaigns.length + 1,
            })
          }
          className="px-5 py-2.5 text-xs uppercase tracking-[0.14em] bg-[#0F0E0D] text-[#FAF7F2] cursor-pointer"
        >
          + New Collection Campaign
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="bg-white border border-[#141210]/15 p-6 space-y-5 text-xs">
          <div className="flex items-center justify-between border-b border-[#141210]/10 pb-3">
            <h3 className="font-serif text-2xl">
              {editing.id ? `Edit Campaign: ${editing.title}` : "Create Collection Campaign"}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="underline text-[#6B6257] cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block uppercase tracking-[0.1em] text-[#6B6257] mb-1">Campaign Title *</label>
              <input
                required
                value={editing.title || ""}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full px-3 py-2 border border-[#141210]/20"
              />
            </div>
            <div>
              <label className="block uppercase tracking-[0.1em] text-[#6B6257] mb-1">URL Slug</label>
              <input
                value={editing.slug || ""}
                disabled={Boolean(editing.id)}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                placeholder="signature-collection"
                className="w-full px-3 py-2 border border-[#141210]/20 disabled:bg-gray-100"
              />
            </div>
            <div>
              <label className="block uppercase tracking-[0.1em] text-[#6B6257] mb-1">Craft Focus Tag</label>
              <input
                value={editing.craftFocus || ""}
                onChange={(e) => setEditing({ ...editing, craftFocus: e.target.value })}
                className="w-full px-3 py-2 border border-[#141210]/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block uppercase tracking-[0.1em] text-[#6B6257] mb-1">Subtitle</label>
              <input
                value={editing.subtitle || ""}
                onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                className="w-full px-3 py-2 border border-[#141210]/20"
              />
            </div>
            <div>
              <label className="block uppercase tracking-[0.1em] text-[#6B6257] mb-1">Early Access / Preview Note</label>
              <input
                value={editing.earlyAccessDate || ""}
                onChange={(e) => setEditing({ ...editing, earlyAccessDate: e.target.value })}
                placeholder="e.g. By Private Salon Request"
                className="w-full px-3 py-2 border border-[#141210]/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block uppercase tracking-[0.1em] text-[#6B6257] mb-1">Editorial Story</label>
              <textarea
                rows={3}
                value={editing.editorialStory || ""}
                onChange={(e) => setEditing({ ...editing, editorialStory: e.target.value })}
                className="w-full px-3 py-2 border border-[#141210]/20"
              />
            </div>
            <div>
              <label className="block uppercase tracking-[0.1em] text-[#6B6257] mb-1">Inspiration Note</label>
              <textarea
                rows={3}
                value={editing.inspirationNote || ""}
                onChange={(e) => setEditing({ ...editing, inspirationNote: e.target.value })}
                className="w-full px-3 py-2 border border-[#141210]/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block uppercase tracking-[0.1em] text-[#6B6257]">Hero Image Path / Upload</label>
              <input
                value={editing.heroImage || ""}
                onChange={(e) => setEditing({ ...editing, heroImage: e.target.value })}
                className="w-full px-3 py-2 border border-[#141210]/20"
              />
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void onUploadFile(file, (url) => setEditing((prev) => ({ ...prev, heroImage: url })));
                }}
              />
            </div>
            <div className="space-y-2">
              <label className="block uppercase tracking-[0.1em] text-[#6B6257]">Secondary Image Path / Upload</label>
              <input
                value={editing.secondaryImage || ""}
                onChange={(e) => setEditing({ ...editing, secondaryImage: e.target.value })}
                className="w-full px-3 py-2 border border-[#141210]/20"
              />
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void onUploadFile(file, (url) => setEditing((prev) => ({ ...prev, secondaryImage: url })));
                }}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editing.published)}
                onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
              />
              <span>Published Live on Storefront</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editing.isPrivePreview)}
                onChange={(e) => setEditing({ ...editing, isPrivePreview: e.target.checked })}
              />
              <span>Feature in Maison Privé Preview</span>
            </label>
          </div>

          <div className="space-y-2">
            <p className="uppercase tracking-[0.1em] text-[#6B6257]">
              Assigned Real Garments ({(editing.productSlugs || []).length} selected)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-56 overflow-y-auto border border-[#141210]/10 p-3">
              {products.filter((p) => p.published).map((p) => {
                const checked = (editing.productSlugs || []).includes(p.slug);
                return (
                  <label
                    key={p.slug}
                    className={`flex items-center gap-2 p-2 border cursor-pointer ${
                      checked ? "border-[#9C7E52] bg-[#FAF7F2]" : "border-[#141210]/10"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleProductSlug(p.slug)}
                    />
                    <span className="truncate">
                      {p.refCode} · {p.name}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 uppercase tracking-[0.16em] bg-[#0F0E0D] text-[#FAF7F2] cursor-pointer"
          >
            {saving ? "Saving…" : "Save Campaign"}
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {campaigns.map((camp) => (
          <div key={camp.id} className="bg-white border border-[#141210]/10 p-5 flex gap-4">
            {camp.heroImage && (
              <img
                src={camp.heroImage}
                alt={camp.title}
                className="w-20 h-28 object-cover bg-[#F3EDE2] shrink-0"
              />
            )}
            <div className="flex-1 min-w-0 space-y-1.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-serif text-xl text-[#141210] truncate">{camp.title}</h3>
                <span
                  className={`px-2 py-0.5 text-[10px] uppercase ${
                    camp.published ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"
                  }`}
                >
                  {camp.published ? "Published" : "Hidden"}
                </span>
              </div>
              <p className="text-[#6B6257] truncate">{camp.subtitle}</p>
              <p className="text-[#9C7E52]">
                {camp.productSlugs.length} piece(s) assigned
                {camp.isPrivePreview ? " · Privé Preview" : ""}
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setEditing(camp)}
                  className="underline text-[#141210] hover:text-[#9C7E52] cursor-pointer"
                >
                  Edit Story, Photos &amp; Pieces
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminPrivePanel: React.FC<{
  invitations: Array<Record<string, unknown>>;
  rsvps: Array<Record<string, unknown>>;
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
  onSaved: () => Promise<void>;
  notify: (msg: string) => void;
}> = ({ invitations, rsvps, authFetch, onSaved, notify }) => {
  const [form, setForm] = useState({
    title: "",
    invitationType: "Private Salon Viewing",
    eventDate: "",
    locationOrFormat: "Private Appointment (Mumbai / Virtual)",
    description: "",
  });

  async function createInvitation(e: React.FormEvent) {
    e.preventDefault();
    const res = await authFetch("/api/admin/prive-invitations", {
      method: "POST",
      body: JSON.stringify(form),
    });
    if (res.ok) {
      notify("Privé invitation published.");
      setForm({ title: "", invitationType: "Private Salon Viewing", eventDate: "", locationOrFormat: "Private Appointment (Mumbai / Virtual)", description: "" });
      await onSaved();
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#141210]/10 p-6 space-y-4 text-xs">
        <h2 className="font-serif text-2xl">Maison Privé Salon Invitations</h2>
        <form onSubmit={createInvitation} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            required
            placeholder="Invitation Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="px-3 py-2 border border-[#141210]/20"
          />
          <input
            placeholder="Format / Type"
            value={form.invitationType}
            onChange={(e) => setForm({ ...form, invitationType: e.target.value })}
            className="px-3 py-2 border border-[#141210]/20"
          />
          <input
            placeholder="Date / Schedule"
            value={form.eventDate}
            onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
            className="px-3 py-2 border border-[#141210]/20"
          />
          <input
            placeholder="Location / Virtual"
            value={form.locationOrFormat}
            onChange={(e) => setForm({ ...form, locationOrFormat: e.target.value })}
            className="px-3 py-2 border border-[#141210]/20"
          />
          <textarea
            rows={2}
            placeholder="Invitation description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="sm:col-span-3 px-3 py-2 border border-[#141210]/20"
          />
          <button
            type="submit"
            className="px-4 py-2 uppercase tracking-[0.14em] bg-[#0F0E0D] text-[#FAF7F2] cursor-pointer"
          >
            + Add Invitation
          </button>
        </form>

        <div className="divide-y divide-[#141210]/10">
          {invitations.map((inv) => (
            <div key={String(inv.id)} className="py-3 flex flex-wrap justify-between items-center gap-3">
              <div>
                <p className="font-medium text-sm">{String(inv.title)}</p>
                <p className="text-[#6B6257]">
                  {String(inv.invitation_type)} · {String(inv.event_date)} · {String(inv.location_or_format)}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await authFetch(`/api/admin/prive-invitations/${inv.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({ active: !inv.active }),
                  });
                  await onSaved();
                }}
                className="underline cursor-pointer"
              >
                {inv.active ? "Active (Click to Pause)" : "Paused (Activate)"}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#141210]/10 p-6 space-y-3 text-xs">
        <h3 className="font-serif text-xl">Salon Invitation RSVPs ({rsvps.length})</h3>
        {rsvps.length === 0 ? (
          <p className="text-[#6B6257]">No client RSVPs recorded yet.</p>
        ) : (
          rsvps.map((r) => (
            <div key={String(r.id)} className="flex justify-between py-2 border-b border-[#141210]/10">
              <span>
                {String(r.customer_name)} ({String(r.customer_email)}) · WhatsApp: {String(r.whatsapp || "—")}
              </span>
              <span className="text-[#9C7E52]">{String(r.status)}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const AdminWholesalePanel: React.FC<{
  leads: WholesaleLead[];
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
  onSaved: () => Promise<void>;
  notify: (msg: string) => void;
}> = ({ leads, authFetch, onSaved, notify }) => {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-serif text-2xl">International Wholesale &amp; Boutique B2B ({leads.length})</h2>
        <p className="text-xs text-[#6B6257] mt-0.5">
          Qualify boutique partners and set a secure 8+ character Partner Passcode when approving trade line-sheet access.
        </p>
      </div>
      {leads.length === 0 ? (
        <p className="text-xs text-[#6B6257] bg-white p-6 border border-[#141210]/10">
          No wholesale enquiries submitted yet.
        </p>
      ) : (
        leads.map((lead) => (
          <WholesaleLeadRow key={lead.id} lead={lead} authFetch={authFetch} onSaved={onSaved} notify={notify} />
        ))
      )}
    </div>
  );
};

const WholesaleLeadRow: React.FC<{
  lead: WholesaleLead;
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
  onSaved: () => Promise<void>;
  notify: (msg: string) => void;
}> = ({ lead, authFetch, onSaved, notify }) => {
  const [status, setStatus] = useState(lead.status);
  const [passcode, setPasscode] = useState("");
  const [adminNotes, setAdminNotes] = useState(lead.adminNotes || "");

  async function save() {
    const res = await authFetch(`/api/admin/wholesale-leads/${lead.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        status,
        adminNotes,
        ...(passcode.trim() ? { partnerPasscode: passcode.trim() } : {}),
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      notify(d.error || "Failed to update lead");
      return;
    }
    notify(`Updated B2B partner ${lead.companyName}`);
    setPasscode("");
    await onSaved();
  }

  return (
    <div className="bg-white border border-[#141210]/10 p-5 space-y-3 text-xs">
      <div className="flex flex-wrap justify-between gap-2">
        <div>
          <p className="font-serif text-xl text-[#141210]">
            {lead.companyName} · <span className="text-sm font-sans text-[#6B6257]">{lead.referenceCode}</span>
          </p>
          <p className="text-[#6B6257]">
            {lead.contactName} ({lead.businessType}) · {lead.country} · {lead.email} · {lead.whatsapp}
          </p>
        </div>
        <span className="px-2.5 py-1 h-fit bg-[#F3EDE2] text-[#141210] uppercase tracking-[0.1em]">
          {lead.status}
        </span>
      </div>

      <p>
        <strong>Estimated Qty:</strong> {lead.estimatedQty || "—"} · <strong>Interests:</strong>{" "}
        {(lead.productInterests || []).join(", ") || "General"}
        {lead.privateLabelInterest ? " · Private-Label Requested" : ""}
      </p>
      {lead.notes && <p className="italic text-[#6B6257]">"{lead.notes}"</p>}

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as WholesaleLead["status"])}
          className="px-3 py-2 border border-[#141210]/20 bg-white"
        >
          {["New", "Under Review", "Approved Partner", "Declined", "Archived"].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <input
          type="password"
          placeholder="Set Partner Passcode (8+ chars)"
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
          className="px-3 py-2 border border-[#141210]/20"
        />
        <input
          placeholder="Admin Review Notes"
          value={adminNotes}
          onChange={(e) => setAdminNotes(e.target.value)}
          className="px-3 py-2 border border-[#141210]/20"
        />
        <button
          type="button"
          onClick={() => void save()}
          className="px-4 py-2 uppercase tracking-[0.12em] bg-[#0F0E0D] text-[#FAF7F2] cursor-pointer"
        >
          Save B2B Update
        </button>
      </div>
    </div>
  );
};

export const AdminGiftCardsPanel: React.FC<{
  giftCards: GiftCard[];
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
  onSaved: () => Promise<void>;
  notify: (msg: string) => void;
}> = ({ giftCards, authFetch, onSaved, notify }) => {
  const [form, setForm] = useState({ amountUsd: 500, recipientName: "", recipientEmail: "", message: "" });

  async function issueCard(e: React.FormEvent) {
    e.preventDefault();
    const res = await authFetch("/api/admin/gift-cards", {
      method: "POST",
      body: JSON.stringify(form),
    });
    const d = await res.json();
    if (!res.ok) {
      notify(d.error || "Failed to issue card.");
      return;
    }
    notify(`Issued active Gift Card ${d.code}`);
    setForm({ amountUsd: 500, recipientName: "", recipientEmail: "", message: "" });
    await onSaved();
  }

  return (
    <div className="space-y-6 text-xs">
      <div className="bg-white border border-[#141210]/10 p-6 space-y-4">
        <h2 className="font-serif text-2xl">Issue Active Official Gift Card</h2>
        <form onSubmit={issueCard} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          <input
            type="number"
            min={50}
            required
            placeholder="Value USD"
            value={form.amountUsd}
            onChange={(e) => setForm({ ...form, amountUsd: Number(e.target.value) })}
            className="px-3 py-2 border border-[#141210]/20"
          />
          <input
            required
            placeholder="Recipient Name"
            value={form.recipientName}
            onChange={(e) => setForm({ ...form, recipientName: e.target.value })}
            className="px-3 py-2 border border-[#141210]/20"
          />
          <input
            required
            type="email"
            placeholder="Recipient Email"
            value={form.recipientEmail}
            onChange={(e) => setForm({ ...form, recipientEmail: e.target.value })}
            className="px-3 py-2 border border-[#141210]/20"
          />
          <input
            placeholder="Note (Optional)"
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="px-3 py-2 border border-[#141210]/20"
          />
          <button
            type="submit"
            className="px-4 py-2 uppercase tracking-[0.14em] bg-[#0F0E0D] text-[#FAF7F2] cursor-pointer"
          >
            Issue Active Card
          </button>
        </form>
      </div>

      <div className="bg-white border border-[#141210]/10 overflow-x-auto">
        <table className="w-full text-start tabular-nums">
          <thead className="bg-[#F3EDE2] uppercase tracking-[0.1em]">
            <tr>
              <th className="p-3 text-start">Code</th>
              <th className="p-3 text-start">Recipient</th>
              <th className="p-3 text-start">Balance / Initial</th>
              <th className="p-3 text-start">Purchaser</th>
              <th className="p-3 text-start">Status</th>
              <th className="p-3 text-start">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#141210]/10">
            {giftCards.map((gc) => (
              <tr key={gc.id}>
                <td className="p-3 font-mono font-medium">{gc.code}</td>
                <td className="p-3">
                  {gc.recipientName} ({gc.recipientEmail})
                </td>
                <td className="p-3">
                  ${gc.balanceUsd} / ${gc.initialAmountUsd} USD
                </td>
                <td className="p-3">{gc.purchaserEmail}</td>
                <td className="p-3 uppercase">{gc.status}</td>
                <td className="p-3 flex gap-3">
                  {gc.status !== "active" && (
                    <button
                      type="button"
                      onClick={async () => {
                        await authFetch(`/api/admin/gift-cards/${gc.id}`, {
                          method: "PATCH",
                          body: JSON.stringify({ status: "active" }),
                        });
                        notify(`Activated ${gc.code}`);
                        await onSaved();
                      }}
                      className="underline text-emerald-800 cursor-pointer"
                    >
                      Activate
                    </button>
                  )}
                  {gc.status !== "cancelled" && (
                    <button
                      type="button"
                      onClick={async () => {
                        await authFetch(`/api/admin/gift-cards/${gc.id}`, {
                          method: "PATCH",
                          body: JSON.stringify({ status: "cancelled" }),
                        });
                        notify(`Cancelled ${gc.code}`);
                        await onSaved();
                      }}
                      className="underline text-red-700 cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
