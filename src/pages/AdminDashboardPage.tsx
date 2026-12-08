import React, { useCallback, useEffect, useState } from "react";
import { RefreshCw, ShieldCheck } from "lucide-react";
import { useStore } from "../context/StoreContext";
import { SeoManager } from "../components/SeoManager";
import { AdminProductStudioModal } from "../components/AdminProductStudioModal";
import {
  AdminAnalyticsExtension,
  AdminCampaignsPanel,
  AdminGiftCardsPanel,
  AdminPrivePanel,
  AdminWholesalePanel,
} from "../components/AdminExtensions";
import { AdminCsvImportPanel } from "../components/AdminCsvImportPanel";
import type { CollectionCampaign, CountryConfig, CurrencyConfig, GiftCard, PaymentMethodConfig, Product, WholesaleLead } from "../types";

type AdminTab =
  | "overview"
  | "products"
  | "kaftans"
  | "csvimport"
  | "campaigns"
  | "orders"
  | "customers"
  | "wholesale"
  | "giftcards"
  | "enquiries"
  | "international"
  | "website"
  | "marketing"
  | "security";

interface AdminUser {
  email: string;
  role: "super_admin" | "atelier_manager" | "client_concierge";
}

export const AdminDashboardPage: React.FC = () => {
  const { refreshStorefront, storefront } = useStore();
  const [token, setToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [authStatus, setAuthStatus] = useState<{ configured: boolean; hasEnvPassword: boolean } | null>(null);

  const [loginEmail, setLoginEmail] = useState("concierge@maisonshamima.com");
  const [loginPassword, setLoginPassword] = useState("");
  const [authErr, setAuthErr] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [toast, setToast] = useState<string | null>(null);

  // Data states
  const [overview, setOverview] = useState<Record<string, unknown> | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [productFilter, setProductFilter] = useState<"all" | "drafts" | "published">("all");
  const [kaftanCategoryFilter, setKaftanCategoryFilter] = useState<string>("all");
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [orders, setOrders] = useState<Array<Record<string, unknown>>>([]);
  const [customers, setCustomers] = useState<Array<Record<string, unknown>>>([]);
  const [enquiries, setEnquiries] = useState<Array<Record<string, unknown>>>([]);
  const [intl, setIntl] = useState<{ countries: CountryConfig[]; currencies: CurrencyConfig[]; paymentMethods: PaymentMethodConfig[] } | null>(null);
  const [website, setWebsite] = useState<Record<string, unknown> | null>(null);
  const [marketing, setMarketing] = useState<{
    subscribers: Array<Record<string, unknown>>;
    campaigns: Array<Record<string, unknown>>;
    reviews: Array<Record<string, unknown>>;
  } | null>(null);
  const [collectionCampaigns, setCollectionCampaigns] = useState<CollectionCampaign[]>([]);
  const [priveData, setPriveData] = useState<{
    invitations: Array<Record<string, unknown>>;
    rsvps: Array<Record<string, unknown>>;
  }>({ invitations: [], rsvps: [] });
  const [wholesaleLeads, setWholesaleLeads] = useState<WholesaleLead[]>([]);
  const [giftCards, setGiftCards] = useState<GiftCard[]>([]);
  const [staff, setStaff] = useState<Array<Record<string, unknown>>>([]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    fetch("/api/admin/auth/status", { headers: { Accept: "application/json" } })
      .then(async (r) => {
        if (!r.ok || !(r.headers.get("content-type") || "").includes("application/json")) {
          throw new Error(`Admin API unreachable (HTTP ${r.status}).`);
        }
        return r.json();
      })
      .then((data) => {
        setAuthErr(null);
        setAuthStatus(data);
      })
      .catch((err) => {
        setAuthErr((err as Error).message || "Unable to connect to Admin API.");
      });
  }, []);

  const authFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      if (!token) throw new Error("Not authenticated");
      const res = await fetch(url, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...(options.headers || {}),
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.status === 401) {
        setToken(null);
        setAdminUser(null);
        throw new Error("Session expired");
      }
      return res;
    },
    [token]
  );

  const loadAllAdminData = useCallback(async () => {
    if (!token) return;
    try {
      const [ov, pr, or, cu, enq, inl, web, mkt, camp, prv, whl, gc] = await Promise.all([
        authFetch("/api/admin/overview").then((r) => r.json()),
        authFetch("/api/admin/products").then((r) => r.json()),
        authFetch("/api/admin/orders").then((r) => r.json()),
        authFetch("/api/admin/customers").then((r) => r.json()),
        authFetch("/api/admin/enquiries").then((r) => r.json()),
        authFetch("/api/admin/international").then((r) => r.json()),
        authFetch("/api/admin/website").then((r) => r.json()),
        authFetch("/api/admin/marketing").then((r) => r.json()),
        authFetch("/api/admin/collection-campaigns").then((r) => r.json()),
        authFetch("/api/admin/prive-invitations").then((r) => r.json()),
        authFetch("/api/admin/wholesale-leads").then((r) => r.json()),
        authFetch("/api/admin/gift-cards").then((r) => r.json()),
      ]);
      setOverview(ov);
      setProducts(pr);
      setOrders(or);
      setCustomers(cu);
      setEnquiries(enq);
      setIntl(inl);
      setWebsite(web);
      setMarketing(mkt);
      setCollectionCampaigns(Array.isArray(camp) ? camp : []);
      setPriveData(prv && prv.invitations ? prv : { invitations: [], rsvps: [] });
      setWholesaleLeads(Array.isArray(whl) ? whl : []);
      setGiftCards(Array.isArray(gc) ? gc : []);

      if (adminUser?.role === "super_admin") {
        const stRes = await authFetch("/api/admin/staff");
        if (stRes.ok) setStaff(await stRes.json());
      }
    } catch (err) {
      if ((err as Error).message !== "Session expired") {
        notify((err as Error).message || "Failed to load admin atelier data.");
      }
    }
  }, [token, authFetch, adminUser?.role]);

  useEffect(() => {
    if (token) void loadAllAdminData();
  }, [token, loadAllAdminData]);

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthErr(null);
    const endpoint = authStatus?.configured ? "/api/admin/auth/login" : "/api/admin/auth/setup";
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        setAuthErr(`Admin API error (HTTP ${res.status}). Check serverless deployment.`);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setAuthErr(data.error || "Authentication failed.");
        return;
      }
      setToken(data.token);
      setAdminUser(data.admin);
      setLoginPassword("");
      setAuthStatus({ configured: true, hasEnvPassword: Boolean(authStatus?.hasEnvPassword) });
    } catch (err) {
      setAuthErr((err as Error).message || "Network error during authentication.");
    }
  }

  async function handleFileUpload(file: File, onUrl: (url: string) => void): Promise<void> {
    await new Promise<void>((resolve) => {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const res = await authFetch("/api/admin/upload", {
            method: "POST",
            body: JSON.stringify({ filename: file.name, dataUrl: reader.result }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Upload failed");
          onUrl(data.url);
          notify("Media uploaded.");
        } catch (err) {
          notify((err as Error).message);
        } finally {
          resolve();
        }
      };
      reader.readAsDataURL(file);
    });
  }

  async function saveStudioProduct(updated: Partial<Product>, publishNow?: boolean) {
    const isNew = !updated.id;
    const payload = {
      ...updated,
      published: publishNow !== undefined ? publishNow : Boolean(updated.published),
    };
    const url = isNew ? "/api/admin/products" : `/api/admin/products/${updated.id}`;
    const res = await authFetch(url, {
      method: isNew ? "POST" : "PUT",
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      notify(publishNow ? "Approved & published to storefront." : isNew ? "Draft creation saved." : "Draft changes saved.");
      setEditingProduct(null);
      await loadAllAdminData();
      await refreshStorefront();
    } else {
      const d = await res.json();
      notify(d.error || "Save failed.");
    }
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-[#0F0E0D] text-[#FAF7F2] flex items-center justify-center p-6">
        <SeoManager title="Atelier Administration" />
        <div className="w-full max-w-md bg-[#171513] border border-[#C2A477]/25 p-8 space-y-6">
          <div className="space-y-1 text-center">
            <ShieldCheck className="w-7 h-7 text-[#C2A477] mx-auto mb-2" />
            <p className="text-[11px] tracking-[0.22em] uppercase text-[#C2A477]">MAISON SHAMIMA ATELIER</p>
            <h1 className="font-serif text-3xl">
              {authStatus?.configured ? "Administrator Sign In" : "Initial Administrator Setup"}
            </h1>
            {!authStatus?.configured && (
              <p className="text-xs text-[#FAF7F2]/70 pt-1">
                Claim primary administrator credentials (min. 10 characters). Once claimed, this setup route locks permanently.
              </p>
            )}
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#C2A477] mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#0F0E0D] border border-[#FAF7F2]/20 text-[#FAF7F2]"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#C2A477] mb-1">
                {authStatus?.configured ? "Password" : "Set Master Password (10+ chars)"}
              </label>
              <input
                type="password"
                required
                minLength={authStatus?.configured ? 1 : 10}
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#0F0E0D] border border-[#FAF7F2]/20 text-[#FAF7F2]"
              />
            </div>
            {authErr && <p className="text-xs text-red-400">{authErr}</p>}
            <button
              type="submit"
              className="w-full py-3.5 text-xs tracking-[0.18em] uppercase bg-[#C2A477] text-[#0F0E0D] font-semibold hover:bg-[#FAF7F2] cursor-pointer"
            >
              {authStatus?.configured ? "Sign In to Atelier Console" : "Claim & Enter Console"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const abayaProducts = products.filter((p) => p.collectionType !== "kaftan");
  const kaftanProducts = products.filter((p) => p.collectionType === "kaftan");

  const metrics = (overview?.metrics as Record<string, number>) || {};
  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: "overview", label: "Overview & Analytics" },
    { id: "products", label: `Abaya Products (${abayaProducts.length})` },
    { id: "kaftans", label: `Kaftan Products (${kaftanProducts.length})` },
    { id: "csvimport", label: "CSV Import & Media" },
    { id: "campaigns", label: `Campaigns (${collectionCampaigns.length})` },
    { id: "orders", label: `Orders (${orders.length})` },
    { id: "customers", label: `Customers & Privé (${customers.length})` },
    { id: "wholesale", label: `Wholesale B2B (${wholesaleLeads.length})` },
    { id: "giftcards", label: `Gift Cards (${giftCards.length})` },
    { id: "enquiries", label: `Enquiries (${enquiries.length})` },
    { id: "international", label: "Countries, Currencies & Shipping" },
    { id: "website", label: "Website, Policies & Translations" },
    { id: "marketing", label: "Marketing & Reviews" },
    { id: "security", label: "Staff & Audit Logs" },
  ];

  return (
    <div className="min-h-screen bg-[#F5F2EC] text-[#141210]">
      <SeoManager title="Atelier Admin Console" />

      {/* Top Admin Header */}
      <header className="bg-[#0F0E0D] text-[#FAF7F2] px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-[#C2A477]/20">
        <div>
          <p className="font-serif text-xl tracking-[0.2em]">MAISON SHAMIMA · ATELIER CONSOLE</p>
          <p className="text-[11px] text-[#C2A477]">
            Signed in as {adminUser?.email} · Role: {adminUser?.role}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {toast && <span className="text-xs bg-[#C2A477] text-[#0F0E0D] px-3 py-1.5 font-medium">{toast}</span>}
          <button
            type="button"
            onClick={() => void loadAllAdminData()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border border-[#FAF7F2]/20 hover:border-[#C2A477] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setToken(null);
              setAdminUser(null);
            }}
            className="px-4 py-2 text-xs uppercase tracking-[0.14em] bg-[#FAF7F2]/10 hover:bg-[#FAF7F2]/20 cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="bg-white border-b border-[#141210]/10 px-6 overflow-x-auto">
        <div className="flex items-center gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3.5 text-xs tracking-[0.1em] uppercase whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? "border-[#0F0E0D] text-[#0F0E0D] font-semibold"
                  : "border-transparent text-[#6B6257] hover:text-[#141210]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <main className="max-w-[1440px] mx-auto p-6 space-y-8">
        {/* A & I: OVERVIEW & ANALYTICS */}
        {activeTab === "overview" && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 tabular-nums">
              {[
                { label: "Total Revenue (USD)", val: `$${(metrics.totalRevenueUsd || 0).toLocaleString("en-US")}` },
                { label: "Total Orders", val: metrics.totalOrders || 0 },
                { label: "Pending / Active Orders", val: metrics.pendingOrders || 0 },
                { label: "Completed Orders", val: metrics.completedOrders || 0 },
                { label: "Avg. Order Value", val: `$${(metrics.averageOrderValueUsd || 0).toLocaleString("en-US")}` },
                { label: "Customers", val: metrics.customerCount || 0 },
                { label: "Bespoke Enquiries", val: metrics.enquiriesCount || 0 },
                { label: "Newsletter Subscribers", val: metrics.subscribersCount || 0 },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-white border border-[#141210]/10 p-5">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#6B6257]">{kpi.label}</p>
                  <p className="font-serif text-3xl text-[#141210] mt-2">{kpi.val}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="bg-white border border-[#141210]/10 p-6 space-y-3">
                <h2 className="font-serif text-xl">Country-Wise Performance</h2>
                {Object.entries((overview?.countrySales as Record<string, { orders: number; revenueUsd: number }>) || {}).map(([cc, d]) => (
                  <div key={cc} className="flex justify-between text-xs py-1.5 border-b border-[#141210]/5 tabular-nums">
                    <span>{cc}</span>
                    <span>{d.orders} orders · ${d.revenueUsd.toLocaleString()}</span>
                  </div>
                ))}
              </div>
              <div className="bg-white border border-[#141210]/10 p-6 space-y-3">
                <h2 className="font-serif text-xl">Currency Breakdown</h2>
                {Object.entries((overview?.currencyBreakdown as Record<string, { orders: number; revenueUsd: number }>) || {}).map(([cur, d]) => (
                  <div key={cur} className="flex justify-between text-xs py-1.5 border-b border-[#141210]/5 tabular-nums">
                    <span>{cur}</span>
                    <span>{d.orders} orders · ${d.revenueUsd.toLocaleString()}</span>
                  </div>
                ))}
              </div>
              <div className="bg-white border border-[#141210]/10 p-6 space-y-3">
                <h2 className="font-serif text-xl">Best-Performing Pieces</h2>
                {((overview?.bestSellingAbayas as Array<{ slug: string; name: string; units: number; revenueUsd: number }>) || []).map((b) => (
                  <div key={b.slug} className="flex justify-between text-xs py-1.5 border-b border-[#141210]/5 tabular-nums">
                    <span className="truncate max-w-[180px]">{b.name}</span>
                    <span>{b.units} units · ${b.revenueUsd.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>

            {overview && <AdminAnalyticsExtension overview={overview} />}
          </div>
        )}

        {editingProduct && (
          <AdminProductStudioModal
            product={editingProduct}
            swatches={storefront?.swatches || []}
            currencies={intl?.currencies || storefront?.currencies || []}
            authFetch={authFetch}
            onUploadFile={handleFileUpload}
            onSave={saveStudioProduct}
            onClose={() => setEditingProduct(null)}
            notify={notify}
          />
        )}

        {activeTab === "csvimport" && (
          <AdminCsvImportPanel
            authFetch={authFetch}
            onImported={async () => {
              await loadAllAdminData();
              await refreshStorefront();
            }}
            notify={notify}
          />
        )}

        {/* B: ABAYA PRODUCT MERCHANDISING & DRAFT APPROVAL STUDIO */}
        {activeTab === "products" && (
          <div className="space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-4">
              <div>
                <h2 className="font-serif text-2xl">Abaya Products Studio & Draft Queue</h2>
                <p className="text-xs text-[#6B6257] mt-0.5">
                  Manage Abaya garments, upload gallery angles, verify textile/stock specs, approve pricing, and publish live.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setEditingProduct({
                    collectionType: "abaya",
                    name: "",
                    slug: "",
                    refCode: `MS-UP-${Math.floor(200 + Math.random() * 799)}`,
                    category: "handbeaded",
                    priceUsd: 480,
                    suggestedRetailUsd: 480,
                    suggestedWholesaleUsd: 240,
                    wholesalePriceUsd: 240,
                    costUsd: 0,
                    pricingApproved: false,
                    colour: "Pearl Ivory",
                    fabric: "Pending Admin Verification",
                    description: "",
                    highlight: "",
                    embroideryDetails: "",
                    beadingDetails: "",
                    careInstructions: "Specialist luxury dry clean only.",
                    images: [],
                    angleLabels: [],
                    imageAlts: [],
                    availableColours: ["Pearl Ivory", "Noir"],
                    unavailableColours: [],
                    availableSizes: ["XS", "S", "M", "L", "XL", "XXL"],
                    unavailableSizes: ["XXL"],
                    isMadeToOrder: true,
                    stockStatus: "made_to_order",
                    stockQuantity: 0,
                    productionLeadTime: "Pending Admin Verification",
                    weightKg: 1.3,
                    published: false,
                  })
                }
                className="px-5 py-2.5 text-xs uppercase tracking-[0.14em] bg-[#0F0E0D] text-[#FAF7F2] cursor-pointer"
              >
                + New Abaya Draft
              </button>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap gap-2 text-xs">
              {[
                { id: "all" as const, label: `All Abayas (${abayaProducts.length})` },
                {
                  id: "drafts" as const,
                  label: `Drafts Pending Review (${abayaProducts.filter((p) => !p.published).length})`,
                },
                {
                  id: "published" as const,
                  label: `Published Live (${abayaProducts.filter((p) => p.published).length})`,
                },
              ].map((flt) => (
                <button
                  key={flt.id}
                  type="button"
                  onClick={() => setProductFilter(flt.id)}
                  className={`px-4 py-2 border uppercase tracking-[0.12em] cursor-pointer ${
                    productFilter === flt.id
                      ? "bg-[#0F0E0D] text-[#FAF7F2] border-[#0F0E0D]"
                      : "bg-white text-[#141210] border-[#141210]/15 hover:border-[#141210]"
                  }`}
                >
                  {flt.label}
                </button>
              ))}
            </div>

            <div className="bg-white border border-[#141210]/10 overflow-x-auto">
              <table className="w-full text-xs text-start tabular-nums">
                <thead className="bg-[#F3EDE2] uppercase tracking-[0.1em]">
                  <tr>
                    <th className="p-3 text-start">Garment</th>
                    <th className="p-3 text-start">Ref</th>
                    <th className="p-3 text-start">Category</th>
                    <th className="p-3 text-start">Retail / Whsl</th>
                    <th className="p-3 text-start">Cost / Margin</th>
                    <th className="p-3 text-start">Gallery</th>
                    <th className="p-3 text-start">Status</th>
                    <th className="p-3 text-start">Studio Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#141210]/10">
                  {abayaProducts
                    .filter((p) =>
                      productFilter === "drafts"
                        ? !p.published
                        : productFilter === "published"
                        ? p.published
                        : true
                    )
                    .map((p) => {
                      const cost = Number(p.costUsd || 0);
                      const margin =
                        cost > 0 && p.priceUsd > 0
                          ? `${Math.round(((p.priceUsd - cost) / p.priceUsd) * 100)}%`
                          : "Set cost";
                      return (
                        <tr key={p.id} className={!p.published ? "bg-amber-50/35" : ""}>
                          <td className="p-3">
                            <div className="flex items-center gap-3">
                              {p.images?.[0] && (
                                <img
                                  src={p.images[0]}
                                  alt={p.name}
                                  className="w-10 h-14 object-cover bg-[#F3EDE2] shrink-0"
                                />
                              )}
                              <div>
                                <p className="font-medium text-[#141210]">{p.name}</p>
                                <p className="text-[11px] text-[#6B6257]">{p.colour}</p>
                              </div>
                            </div>
                          </td>
                          <td className="p-3 font-mono">{p.refCode}</td>
                          <td className="p-3 capitalize">{p.category.replace(/-/g, " ")}</td>
                          <td className="p-3">
                            <div>${p.priceUsd} USD</div>
                            {p.wholesalePriceUsd || p.suggestedWholesaleUsd ? (
                              <div className="text-[11px] text-[#6B6257]">
                                Whsl: ${p.wholesalePriceUsd ?? p.suggestedWholesaleUsd}
                              </div>
                            ) : null}
                          </td>
                          <td className="p-3">
                            <div>{cost > 0 ? `$${cost}` : "—"}</div>
                            <div className="text-[11px] text-[#6B6257]">{margin}</div>
                          </td>
                          <td className="p-3">{p.images.length} photo(s)</td>
                          <td className="p-3">
                            <span
                              className={`inline-block px-2 py-0.5 text-[10px] uppercase tracking-[0.1em] ${
                                p.published
                                  ? "bg-emerald-100 text-emerald-900"
                                  : "bg-amber-100 text-amber-900"
                              }`}
                            >
                              {p.published ? "Published" : "Draft"}
                            </span>
                          </td>
                          <td className="p-3">
                            <div className="flex flex-wrap gap-3">
                              <button
                                type="button"
                                onClick={() => setEditingProduct(p)}
                                className="underline text-[#9C7E52] font-medium cursor-pointer"
                              >
                                Open Studio
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await authFetch(`/api/admin/products/${p.id}`, {
                                    method: "PUT",
                                    body: JSON.stringify({
                                      published: !p.published,
                                      pricingApproved: !p.published ? true : p.pricingApproved,
                                      factualBadge: !p.published && p.factualBadge?.startsWith("Draft") ? null : p.factualBadge,
                                    }),
                                  });
                                  notify(!p.published ? `Published ${p.refCode} live.` : `Moved ${p.refCode} back to Draft.`);
                                  await loadAllAdminData();
                                  await refreshStorefront();
                                }}
                                className="underline text-[#6B6257] cursor-pointer"
                              >
                                {p.published ? "Move to Draft" : "Approve & Publish"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* B2: KAFTAN PRODUCTS DEDICATED COLLECTION STUDIO */}
        {activeTab === "kaftans" && (
          <div className="space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-4">
              <div>
                <h2 className="font-serif text-2xl">Kaftan Products Studio & Collection</h2>
                <p className="text-xs text-[#6B6257] mt-0.5">
                  Add new kaftans, upload 4–5 studio angles, organise into categories, manage colours, sizes & stock, and publish live to the Kaftan Collection page.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setEditingProduct({
                    collectionType: "kaftan",
                    name: "",
                    slug: "",
                    refCode: `MS-KFT-${String(kaftanProducts.length + 13).padStart(3, "0")}`,
                    category: "hand-beaded-kaftans",
                    priceUsd: 620,
                    suggestedRetailUsd: 620,
                    suggestedWholesaleUsd: 310,
                    wholesalePriceUsd: 310,
                    costUsd: 0,
                    pricingApproved: false,
                    colour: "Dusty Rose Velvet",
                    fabric: "Luxury Couture Blend (Pending Verification)",
                    description: "",
                    highlight: "",
                    embroideryDetails: "",
                    beadingDetails: "",
                    careInstructions: "Specialist luxury dry clean only.",
                    images: [],
                    angleLabels: [],
                    imageAlts: [],
                    availableColours: ["Dusty Rose Velvet", "Pearl Ivory", "Noir"],
                    unavailableColours: [],
                    availableSizes: ["XS", "S", "M", "L", "XL", "XXL"],
                    unavailableSizes: [],
                    isMadeToOrder: true,
                    stockStatus: "made_to_order",
                    stockQuantity: 0,
                    productionLeadTime: "2–3 weeks atelier crafting",
                    weightKg: 1.4,
                    published: false,
                  })
                }
                className="px-5 py-2.5 text-xs uppercase tracking-[0.14em] bg-[#0F0E0D] text-[#FAF7F2] hover:bg-[#1C1917] cursor-pointer"
              >
                + Add New Kaftan
              </button>
            </div>

            {/* Category & Publish Status Filters */}
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2 text-xs">
                {[
                  { id: "all", label: `All Categories (${kaftanProducts.length})` },
                  { id: "hand-beaded-kaftans", label: "Hand-Beaded Kaftans" },
                  { id: "crystal-embellished-kaftans", label: "Crystal Embellished Kaftans" },
                  { id: "luxury-evening-kaftans", label: "Luxury Evening Kaftans" },
                  { id: "bridal-kaftans", label: "Bridal Kaftans" },
                  { id: "minimalist-kaftans", label: "Minimalist Kaftans" },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setKaftanCategoryFilter(cat.id)}
                    className={`px-3.5 py-2 border uppercase tracking-[0.1em] cursor-pointer ${
                      kaftanCategoryFilter === cat.id
                        ? "bg-[#9C7E52] text-[#FAF7F2] border-[#9C7E52]"
                        : "bg-white text-[#141210] border-[#141210]/15 hover:border-[#141210]"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                {[
                  { id: "all" as const, label: `All Kaftans (${kaftanProducts.length})` },
                  {
                    id: "drafts" as const,
                    label: `Unpublished Drafts (${kaftanProducts.filter((p) => !p.published).length})`,
                  },
                  {
                    id: "published" as const,
                    label: `Published Live (${kaftanProducts.filter((p) => p.published).length})`,
                  },
                ].map((flt) => (
                  <button
                    key={flt.id}
                    type="button"
                    onClick={() => setProductFilter(flt.id)}
                    className={`px-4 py-1.5 border uppercase tracking-[0.12em] cursor-pointer ${
                      productFilter === flt.id
                        ? "bg-[#0F0E0D] text-[#FAF7F2] border-[#0F0E0D]"
                        : "bg-white text-[#141210] border-[#141210]/15 hover:border-[#141210]"
                    }`}
                  >
                    {flt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white border border-[#141210]/10 overflow-x-auto">
              <table className="w-full text-xs text-start tabular-nums">
                <thead className="bg-[#F3EDE2] uppercase tracking-[0.1em]">
                  <tr>
                    <th className="p-3 text-start">Kaftan</th>
                    <th className="p-3 text-start">SKU / Ref</th>
                    <th className="p-3 text-start">Category</th>
                    <th className="p-3 text-start">Retail / Whsl</th>
                    <th className="p-3 text-start">Stock</th>
                    <th className="p-3 text-start">Gallery</th>
                    <th className="p-3 text-start">Status</th>
                    <th className="p-3 text-start">Studio Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#141210]/10">
                  {kaftanProducts
                    .filter((p) =>
                      kaftanCategoryFilter === "all" ? true : p.category === kaftanCategoryFilter
                    )
                    .filter((p) =>
                      productFilter === "drafts"
                        ? !p.published
                        : productFilter === "published"
                        ? p.published
                        : true
                    )
                    .map((p) => (
                      <tr key={p.id} className={!p.published ? "bg-amber-50/35" : ""}>
                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            {p.images?.[0] && (
                              <img
                                src={p.images[0]}
                                alt={p.name}
                                className="w-10 h-14 object-cover bg-[#F3EDE2] shrink-0"
                              />
                            )}
                            <div>
                              <p className="font-medium text-[#141210]">{p.name}</p>
                              <p className="text-[11px] text-[#6B6257]">
                                {p.colour} · {p.availableColours.length} shade(s)
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="p-3 font-mono">{p.refCode}</td>
                        <td className="p-3 capitalize">{p.category.replace(/-/g, " ")}</td>
                        <td className="p-3">
                          <div>${p.priceUsd} USD</div>
                          {p.wholesalePriceUsd || p.suggestedWholesaleUsd ? (
                            <div className="text-[11px] text-[#6B6257]">
                              Whsl: ${p.wholesalePriceUsd ?? p.suggestedWholesaleUsd}
                            </div>
                          ) : null}
                        </td>
                        <td className="p-3">
                          {p.stockStatus === "in_stock"
                            ? `In Stock (${p.stockQuantity ?? 1})`
                            : p.stockStatus === "limited_edition"
                            ? "Limited Edition"
                            : "Made to Order"}
                        </td>
                        <td className="p-3">{p.images.length} photo(s)</td>
                        <td className="p-3">
                          <span
                            className={`inline-block px-2 py-0.5 text-[10px] uppercase tracking-[0.1em] ${
                              p.published
                                ? "bg-emerald-100 text-emerald-900"
                                : "bg-amber-100 text-amber-900"
                            }`}
                          >
                            {p.published ? "Published" : "Draft"}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="flex flex-wrap gap-3">
                            <button
                              type="button"
                              onClick={() => setEditingProduct(p)}
                              className="underline text-[#9C7E52] font-medium cursor-pointer"
                            >
                              Open Studio
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await authFetch(`/api/admin/products/${p.id}`, {
                                  method: "PUT",
                                  body: JSON.stringify({
                                    published: !p.published,
                                    pricingApproved: !p.published ? true : p.pricingApproved,
                                    factualBadge: !p.published && p.factualBadge?.startsWith("Draft") ? null : p.factualBadge,
                                  }),
                                });
                                notify(!p.published ? `Published ${p.refCode} live.` : `Unpublished ${p.refCode}.`);
                                await loadAllAdminData();
                                await refreshStorefront();
                              }}
                              className="underline text-[#6B6257] cursor-pointer"
                            >
                              {p.published ? "Unpublish" : "Publish Live"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* B3: COLLECTION CAMPAIGNS */}
        {activeTab === "campaigns" && (
          <AdminCampaignsPanel
            campaigns={collectionCampaigns}
            products={products}
            authFetch={authFetch}
            onUploadFile={handleFileUpload}
            onSaved={async () => {
              await loadAllAdminData();
              await refreshStorefront();
            }}
            notify={notify}
          />
        )}

        {/* C: ORDER MANAGEMENT */}
        {activeTab === "orders" && (
          <div className="space-y-4">
            <h2 className="font-serif text-2xl">Order Management & Fulfilment</h2>
            {orders.length === 0 ? (
              <p className="text-sm text-[#6B6257] bg-white p-6 border border-[#141210]/10">No orders placed yet.</p>
            ) : (
              <div className="space-y-4">
                {orders.map((o) => (
                  <OrderAdminRow
                    key={String(o.id)}
                    order={o}
                    onUpdate={async (patch) => {
                      await authFetch(`/api/admin/orders/${o.id}`, { method: "PATCH", body: JSON.stringify(patch) });
                      notify(`Order ${o.order_number} updated.`);
                      await loadAllAdminData();
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* D: CUSTOMER & PRIVÉ MANAGEMENT */}
        {activeTab === "customers" && (
          <div className="space-y-8">
            <div className="bg-white border border-[#141210]/10 overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="bg-[#F3EDE2] uppercase tracking-[0.1em]">
                  <tr>
                    <th className="p-3 text-start">Client</th>
                    <th className="p-3 text-start">Contact</th>
                    <th className="p-3 text-start">Country</th>
                    <th className="p-3 text-start">Orders / Enq / Wish</th>
                    <th className="p-3 text-start">Privé Tier</th>
                    <th className="p-3 text-start">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#141210]/10">
                  {customers.map((c) => (
                    <tr key={String(c.id)}>
                      <td className="p-3 font-medium">{String(c.name)}</td>
                      <td className="p-3">{String(c.email)} · {String(c.whatsapp)}</td>
                      <td className="p-3">{String(c.country_code)}</td>
                      <td className="p-3 tabular-nums">
                        {String(c.orderCount)} / {String(c.enquiryCount)} / {String(c.wishlistCount || 0)}
                      </td>
                      <td className="p-3">
                        <select
                          value={String(c.priveTier || (c.isPrive ? "prive_approved" : "standard"))}
                          onChange={async (e) => {
                            await authFetch(`/api/admin/customers/${c.id}`, {
                              method: "PATCH",
                              body: JSON.stringify({ priveTier: e.target.value }),
                            });
                            notify(`Updated Privé status for ${String(c.name)}`);
                            await loadAllAdminData();
                          }}
                          className="px-2.5 py-1 border border-[#141210]/20 bg-white"
                        >
                          <option value="standard">Standard</option>
                          <option value="prive_requested">Privé Requested</option>
                          <option value="prive_approved">Privé Approved</option>
                        </select>
                      </td>
                      <td className="p-3">{String(c.notes || "—")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <AdminPrivePanel
              invitations={priveData.invitations}
              rsvps={priveData.rsvps}
              authFetch={authFetch}
              onSaved={async () => {
                await loadAllAdminData();
                await refreshStorefront();
              }}
              notify={notify}
            />
          </div>
        )}

        {/* D2: WHOLESALE B2B PORTAL */}
        {activeTab === "wholesale" && (
          <AdminWholesalePanel
            leads={wholesaleLeads}
            authFetch={authFetch}
            onSaved={loadAllAdminData}
            notify={notify}
          />
        )}

        {/* D3: GIFT CARDS */}
        {activeTab === "giftcards" && (
          <AdminGiftCardsPanel
            giftCards={giftCards}
            authFetch={authFetch}
            onSaved={loadAllAdminData}
            notify={notify}
          />
        )}

        {/* G: ENQUIRY MANAGEMENT */}
        {activeTab === "enquiries" && (
          <div className="space-y-4">
            <h2 className="font-serif text-2xl">Bespoke, Privé & Swatch Enquiries</h2>
            {enquiries.length === 0 ? (
              <p className="text-sm text-[#6B6257] bg-white p-6 border border-[#141210]/10">No enquiries recorded yet.</p>
            ) : (
              enquiries.map((eq) => (
                <div key={String(eq.id)} className="bg-white border border-[#141210]/10 p-5 space-y-2 text-xs">
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="font-medium text-sm">
                      {String(eq.reference_code)} — {String(eq.customer_name)} ({String(eq.country)})
                    </span>
                    <select
                      value={String(eq.status)}
                      onChange={async (e) => {
                        await authFetch(`/api/admin/enquiries/${eq.id}`, {
                          method: "PATCH",
                          body: JSON.stringify({ status: e.target.value }),
                        });
                        notify("Enquiry status updated.");
                        await loadAllAdminData();
                      }}
                      className="px-2.5 py-1 border border-[#141210]/20 bg-white"
                    >
                      {["Received", "Consultation Scheduled", "Design Proposal Sent", "In Atelier", "Completed", "Archived"].map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                  <p className="text-[#6B6257]">
                    Type: {String(eq.enquiry_type)} · Category: {String(eq.product_category || "Abaya Couture")} · Email: {String(eq.email)} · WhatsApp: {String(eq.whatsapp)} · Lang: {String(eq.preferred_language)}
                  </p>
                  <p>
                    Design: {String(eq.desired_design || "—")} · Colour: {String(eq.preferred_colour || "—")} · Size: {String(eq.size || "—")} · Fabric: {String(eq.fabric_preference || "—")}
                  </p>
                  {Boolean(eq.measurements_json) && String(eq.measurements_json) !== "{}" && (
                    <p className="text-[#6B6257]">Measurements: {String(eq.measurements_json)}</p>
                  )}
                  {Boolean(eq.inspiration_image_url) && (
                    <div className="pt-1 flex items-center gap-3">
                      <a
                        href={String(eq.inspiration_image_url)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#9C7E52] underline"
                      >
                        View Uploaded Inspiration Reference
                      </a>
                    </div>
                  )}
                  {Boolean(eq.instructions) && <p className="italic text-[#6B6257]">"{String(eq.instructions)}"</p>}
                </div>
              ))
            )}
          </div>
        )}

        {/* E: INTERNATIONAL SETTINGS */}
        {activeTab === "international" && intl && (
          <div className="space-y-10">
            {/* Currencies & Live Sync */}
            <div className="bg-white border border-[#141210]/10 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-serif text-2xl">Currencies & Exchange Rates</h2>
                <button
                  type="button"
                  onClick={async () => {
                    const r = await authFetch("/api/admin/exchange-rates/refresh", { method: "POST" });
                    const d = await r.json();
                    notify(r.ok ? `Synced ${d.updatedCount} exchange rates.` : d.error);
                    await loadAllAdminData();
                    await refreshStorefront();
                  }}
                  className="px-4 py-2 text-xs uppercase tracking-[0.14em] bg-[#0F0E0D] text-[#FAF7F2] cursor-pointer"
                >
                  Sync Live Exchange Rates
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs tabular-nums">
                  <thead className="bg-[#F3EDE2] uppercase">
                    <tr>
                      <th className="p-2.5 text-start">Code</th>
                      <th className="p-2.5 text-start">Rate (from 1 USD)</th>
                      <th className="p-2.5 text-start">Adj %</th>
                      <th className="p-2.5 text-start">Enabled</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#141210]/10">
                    {intl.currencies.map((cur) => (
                      <tr key={cur.code}>
                        <td className="p-2.5 font-medium">{cur.code} ({cur.symbol.trim()})</td>
                        <td className="p-2.5">{cur.rateFromUsd}</td>
                        <td className="p-2.5">{cur.adjustmentPercent}%</td>
                        <td className="p-2.5">
                          <button
                            type="button"
                            onClick={async () => {
                              await authFetch(`/api/admin/currencies/${cur.code}`, {
                                method: "PUT",
                                body: JSON.stringify({ ...cur, enabled: !(cur as unknown as { enabled: boolean }).enabled }),
                              });
                              await loadAllAdminData();
                              await refreshStorefront();
                            }}
                            className="underline cursor-pointer"
                          >
                            {(cur as unknown as { enabled: boolean }).enabled ? "Enabled" : "Disabled"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Shipping Countries */}
            <div className="bg-white border border-[#141210]/10 p-6 space-y-4">
              <h2 className="font-serif text-2xl">Destination Shipping Rules</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs tabular-nums">
                  <thead className="bg-[#F3EDE2] uppercase">
                    <tr>
                      <th className="p-2.5 text-start">Country</th>
                      <th className="p-2.5 text-start">Currency</th>
                      <th className="p-2.5 text-start">Base Rate (USD)</th>
                      <th className="p-2.5 text-start">Transit Days</th>
                      <th className="p-2.5 text-start">Delivery Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#141210]/10">
                    {intl.countries.map((c) => {
                      const m = c.shippingMethods[0];
                      return (
                        <tr key={c.code}>
                          <td className="p-2.5 font-medium">{c.flag} {c.nameEn}</td>
                          <td className="p-2.5">{c.currencyCode}</td>
                          <td className="p-2.5">
                            <input
                              type="number"
                              defaultValue={m?.baseRateUsd || 30}
                              onBlur={async (e) => {
                                const nextMethods = [...c.shippingMethods];
                                if (nextMethods[0]) nextMethods[0] = { ...nextMethods[0], baseRateUsd: Number(e.target.value) };
                                await authFetch(`/api/admin/countries/${c.code}`, {
                                  method: "PUT",
                                  body: JSON.stringify({ ...c, shippingMethods: nextMethods }),
                                });
                                notify(`Updated ${c.nameEn} rate.`);
                                await refreshStorefront();
                              }}
                              className="w-20 px-2 py-1 border border-[#141210]/20"
                            />
                          </td>
                          <td className="p-2.5">{m ? `${m.transitMinDays}–${m.transitMaxDays}d` : "—"}</td>
                          <td className="p-2.5">
                            <button
                              type="button"
                              onClick={async () => {
                                await authFetch(`/api/admin/countries/${c.code}`, {
                                  method: "PUT",
                                  body: JSON.stringify({ ...c, shippingEnabled: !c.shippingEnabled }),
                                });
                                await loadAllAdminData();
                                await refreshStorefront();
                              }}
                              className="underline cursor-pointer"
                            >
                              {c.shippingEnabled ? "Shipping Enabled" : "Disabled"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Payment Methods */}
            <div className="bg-white border border-[#141210]/10 p-6 space-y-3">
              <h2 className="font-serif text-2xl">Configurable Payment Methods</h2>
              {intl.paymentMethods.map((pm) => (
                <div key={pm.id} className="flex items-center justify-between py-2 border-b border-[#141210]/10 text-xs">
                  <div>
                    <p className="font-medium">{pm.nameI18n.en}</p>
                    <p className="text-[#6B6257]">
                      Mode: {pm.mode} · Env Key Status: {pm.envConfigured ? "Ready" : "Missing Merchant Env Credentials"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await authFetch(`/api/admin/payment-methods/${pm.id}`, {
                        method: "PUT",
                        body: JSON.stringify({ enabled: !(pm as unknown as { enabled: boolean }).enabled }),
                      });
                      await loadAllAdminData();
                      await refreshStorefront();
                    }}
                    className="underline cursor-pointer"
                  >
                    {(pm as unknown as { enabled: boolean }).enabled ? "Enabled" : "Disabled"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* F: WEBSITE MANAGEMENT */}
        {activeTab === "website" && website && (
          <WebsiteManager
            website={website}
            onUploadFile={handleFileUpload}
            onSave={async (key, val) => {
              await authFetch(`/api/admin/website/${key}`, { method: "PUT", body: JSON.stringify(val) });
              notify(`Saved ${key}.`);
              await loadAllAdminData();
              await refreshStorefront();
            }}
          />
        )}

        {/* H: MARKETING & REVIEWS */}
        {activeTab === "marketing" && marketing && (
          <div className="space-y-8">
            <div className="bg-white border border-[#141210]/10 p-6 space-y-3">
              <h2 className="font-serif text-2xl">Newsletter Subscribers ({marketing.subscribers.length})</h2>
              <div className="max-h-48 overflow-y-auto text-xs divide-y divide-[#141210]/10">
                {marketing.subscribers.map((s) => (
                  <div key={String(s.id)} className="py-2 flex justify-between">
                    <span>{String(s.email)}</span>
                    <span className="text-[#6B6257]">{String(s.language)} · {String(s.country_code)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-[#141210]/10 p-6 space-y-4">
              <h2 className="font-serif text-2xl">Discount Campaigns</h2>
              <CampaignCreator
                onCreate={async (camp) => {
                  await authFetch("/api/admin/campaigns", { method: "POST", body: JSON.stringify(camp) });
                  notify("Campaign created.");
                  await loadAllAdminData();
                  await refreshStorefront();
                }}
              />
              {marketing.campaigns.map((cp) => (
                <div key={String(cp.id)} className="flex justify-between items-center text-xs py-2 border-t border-[#141210]/10">
                  <span>{String(cp.name)} · Code: {String(cp.promo_code || "None")} ({String(cp.discount_percent)}%)</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await authFetch(`/api/admin/campaigns/${cp.id}`, {
                        method: "PATCH",
                        body: JSON.stringify({ active: !cp.active }),
                      });
                      await loadAllAdminData();
                      await refreshStorefront();
                    }}
                    className="underline cursor-pointer"
                  >
                    {cp.active ? "Active (Click to Pause)" : "Inactive (Click to Activate)"}
                  </button>
                </div>
              ))}
            </div>

            <div className="bg-white border border-[#141210]/10 p-6 space-y-3">
              <h2 className="font-serif text-2xl">Verified Client Reviews Moderation</h2>
              {marketing.reviews.length === 0 ? (
                <p className="text-xs text-[#6B6257]">No client reviews submitted yet.</p>
              ) : (
                marketing.reviews.map((rv) => (
                  <div key={String(rv.id)} className="flex justify-between items-center text-xs py-2 border-b border-[#141210]/10">
                    <span>{String(rv.client_name)} ({String(rv.verified_order_ref)}) — {String(rv.abaya_name)}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await authFetch(`/api/admin/reviews/${rv.id}`, { method: "PATCH", body: JSON.stringify({ published: !rv.published }) });
                        await loadAllAdminData();
                        await refreshStorefront();
                      }}
                      className="underline cursor-pointer"
                    >
                      {rv.published ? "Published" : "Approve & Publish"}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* J: SECURITY, STAFF & AUDIT LOGS */}
        {activeTab === "security" && (
          <div className="space-y-8">
            {adminUser?.role === "super_admin" && (
              <div className="bg-white border border-[#141210]/10 p-6 space-y-4">
                <h2 className="font-serif text-2xl">Role-Based Staff Accounts</h2>
                <StaffCreator
                  onCreate={async (st) => {
                    const r = await authFetch("/api/admin/staff", { method: "POST", body: JSON.stringify(st) });
                    notify(r.ok ? "Staff account created." : "Failed to create staff account.");
                    await loadAllAdminData();
                  }}
                />
                {staff.map((s) => (
                  <div key={String(s.id)} className="text-xs flex justify-between py-2 border-t border-[#141210]/10">
                    <span>{String(s.name)} ({String(s.email)})</span>
                    <span className="uppercase">{String(s.role)}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="bg-white border border-[#141210]/10 p-6 space-y-3">
              <h2 className="font-serif text-2xl">Security Audit Logs</h2>
              <div className="max-h-80 overflow-y-auto text-xs divide-y divide-[#141210]/10">
                {((overview?.auditLogs as Array<Record<string, unknown>>) || []).map((log) => (
                  <div key={String(log.id)} className="py-2 flex flex-wrap justify-between gap-2">
                    <span><strong>{String(log.action)}</strong> · {String(log.entity_type)} #{String(log.entity_id)} ({String(log.details)})</span>
                    <span className="text-[#6B6257]">{String(log.actor_email)} · {String(log.created_at)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

const OrderAdminRow: React.FC<{
  order: Record<string, unknown>;
  onUpdate: (patch: Record<string, unknown>) => Promise<void>;
}> = ({ order, onUpdate }) => {
  const [orderStatus, setOrderStatus] = useState(String(order.order_status));
  const [paymentStatus, setPaymentStatus] = useState(String(order.payment_status));
  const [productionStatus, setProductionStatus] = useState(String(order.production_status));
  const [qcStatus, setQcStatus] = useState(String(order.quality_check_status));
  const [tracking, setTracking] = useState(String(order.tracking_number || ""));

  return (
    <div className="bg-white border border-[#141210]/10 p-5 space-y-3 text-xs">
      <div className="flex flex-wrap justify-between gap-2">
        <span className="font-serif text-lg">{String(order.order_number)} — {String(order.customer_name)}</span>
        <span className="tabular-nums font-medium">{String(order.display_currency_total)} (${String(order.total_usd)} USD)</span>
      </div>
      <p className="text-[#6B6257]">
        {String(order.customer_email)} · {String(order.customer_phone)} · {String(order.city)}, {String(order.country_code)}
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <select value={orderStatus} onChange={(e) => setOrderStatus(e.target.value)} className="px-2 py-1.5 border border-[#141210]/20 bg-white">
          {["Order Received", "Payment Pending", "Payment Confirmed", "In Production", "Quality Check", "Ready to Ship", "Shipped", "Delivered", "Cancelled"].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <input value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} placeholder="Payment Status" className="px-2 py-1.5 border border-[#141210]/20" />
        <input value={productionStatus} onChange={(e) => setProductionStatus(e.target.value)} placeholder="Production Status" className="px-2 py-1.5 border border-[#141210]/20" />
        <input value={qcStatus} onChange={(e) => setQcStatus(e.target.value)} placeholder="QC Status" className="px-2 py-1.5 border border-[#141210]/20" />
        <input value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="Tracking Number" className="px-2 py-1.5 border border-[#141210]/20" />
      </div>
      <button
        type="button"
        onClick={() => void onUpdate({ orderStatus, paymentStatus, productionStatus, qualityCheckStatus: qcStatus, trackingNumber: tracking })}
        className="px-4 py-2 uppercase tracking-[0.12em] bg-[#0F0E0D] text-[#FAF7F2] cursor-pointer"
      >
        Save Order Changes
      </button>
    </div>
  );
};

const WebsiteManager: React.FC<{
  website: Record<string, unknown>;
  onUploadFile: (file: File, onUrl: (url: string) => void) => Promise<void>;
  onSave: (key: string, val: unknown) => Promise<void>;
}> = ({ website, onUploadFile, onSave }) => {
  const [announcement, setAnnouncement] = useState(website.announcement as Record<string, unknown>);
  const [hero, setHero] = useState<Record<string, unknown>>((website.hero as Record<string, unknown>) || {});
  const [banners, setBanners] = useState<Array<Record<string, string>>>(
    Array.isArray(website.banners) ? (website.banners as Array<Record<string, string>>) : []
  );
  const [contact, setContact] = useState(website.contact as Record<string, string>);
  const [policies, setPolicies] = useState(website.policies as Record<string, { title: string; body: string }>);

  const heroHeadline = (hero.headline_i18n as Record<string, string>) || {};
  const heroSub = (hero.subheadline_i18n as Record<string, string>) || {};
  const heroPrimary = (hero.ctaPrimary_i18n as Record<string, string>) || {};
  const heroSecondary = (hero.ctaSecondary_i18n as Record<string, string>) || {};

  return (
    <div className="space-y-8 text-xs">
      {/* Flagship Hero Banner (Desktop 16:9 + Mobile 9:16 + Copy) */}
      <div className="bg-white border border-[#141210]/10 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-2xl">Flagship Hero Section (Desktop 16:9 &amp; Mobile 9:16)</h2>
            <p className="text-[#6B6257]">
              Upload distinct widescreen desktop and vertical mobile imagery or update the main headline copy.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void onSave("hero", hero)}
            className="px-5 py-2.5 uppercase tracking-[0.14em] bg-[#0F0E0D] text-[#FAF7F2] cursor-pointer"
          >
            Save Hero Banner
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block uppercase tracking-[0.1em] text-[#6B6257]">Desktop Image URL (16:9)</label>
            <div className="flex gap-2">
              <input
                value={String(hero.desktopImage || "")}
                onChange={(e) => setHero({ ...hero, desktopImage: e.target.value })}
                className="flex-1 px-3 py-2 border border-[#141210]/20"
              />
              <label className="px-3 py-2 bg-[#F3EDE2] border border-[#141210]/15 cursor-pointer hover:bg-[#E7DEC9]">
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void onUploadFile(f, (url) => setHero((prev) => ({ ...prev, desktopImage: url })));
                  }}
                />
              </label>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block uppercase tracking-[0.1em] text-[#6B6257]">Mobile Image URL (9:16)</label>
            <div className="flex gap-2">
              <input
                value={String(hero.mobileImage || "")}
                onChange={(e) => setHero({ ...hero, mobileImage: e.target.value })}
                className="flex-1 px-3 py-2 border border-[#141210]/20"
              />
              <label className="px-3 py-2 bg-[#F3EDE2] border border-[#141210]/15 cursor-pointer hover:bg-[#E7DEC9]">
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void onUploadFile(f, (url) => setHero((prev) => ({ ...prev, mobileImage: url })));
                  }}
                />
              </label>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block uppercase tracking-[0.1em] text-[#6B6257]">Headline (EN)</label>
            <input
              value={heroHeadline.en || ""}
              onChange={(e) => setHero({ ...hero, headline_i18n: { ...heroHeadline, en: e.target.value } })}
              className="w-full px-3 py-2 border border-[#141210]/20"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block uppercase tracking-[0.1em] text-[#6B6257]">Subheadline (EN)</label>
            <input
              value={heroSub.en || ""}
              onChange={(e) => setHero({ ...hero, subheadline_i18n: { ...heroSub, en: e.target.value } })}
              className="w-full px-3 py-2 border border-[#141210]/20"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block uppercase tracking-[0.1em] text-[#6B6257]">Primary CTA Label (EN)</label>
            <input
              value={heroPrimary.en || ""}
              onChange={(e) => setHero({ ...hero, ctaPrimary_i18n: { ...heroPrimary, en: e.target.value } })}
              className="w-full px-3 py-2 border border-[#141210]/20"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block uppercase tracking-[0.1em] text-[#6B6257]">Secondary CTA Label (EN)</label>
            <input
              value={heroSecondary.en || ""}
              onChange={(e) => setHero({ ...hero, ctaSecondary_i18n: { ...heroSecondary, en: e.target.value } })}
              className="w-full px-3 py-2 border border-[#141210]/20"
            />
          </div>
        </div>
      </div>

      {/* Campaign Banners A–H */}
      <div className="bg-white border border-[#141210]/10 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-2xl">Editorial Campaign Banners (A–H)</h2>
            <p className="text-[#6B6257]">
              Edit every luxury campaign poster across Homepage, Abaya Collection, Kaftan Collection, New Arrivals, Privé, Bespoke &amp; Bridal.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void onSave("banners", banners)}
            className="px-5 py-2.5 uppercase tracking-[0.14em] bg-[#0F0E0D] text-[#FAF7F2] cursor-pointer"
          >
            Save All Campaign Banners
          </button>
        </div>

        <div className="space-y-5">
          {banners.map((ban, idx) => (
            <div key={ban.key || idx} className="border border-[#141210]/10 p-4 bg-[#FAF7F2]/50 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium uppercase tracking-[0.12em] text-[#9C7E52]">
                  Banner {ban.code || idx + 1} · {ban.key}
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  placeholder="Eyebrow"
                  value={ban.eyebrow || ""}
                  onChange={(e) => {
                    const next = [...banners];
                    next[idx] = { ...ban, eyebrow: e.target.value };
                    setBanners(next);
                  }}
                  className="px-3 py-2 bg-white border border-[#141210]/20"
                />
                <input
                  placeholder="Headline"
                  value={ban.title || ""}
                  onChange={(e) => {
                    const next = [...banners];
                    next[idx] = { ...ban, title: e.target.value };
                    setBanners(next);
                  }}
                  className="px-3 py-2 bg-white border border-[#141210]/20"
                />
                <input
                  placeholder="CTA Label"
                  value={ban.ctaLabel || ""}
                  onChange={(e) => {
                    const next = [...banners];
                    next[idx] = { ...ban, ctaLabel: e.target.value };
                    setBanners(next);
                  }}
                  className="px-3 py-2 bg-white border border-[#141210]/20"
                />
                <input
                  placeholder="Subtitle"
                  value={ban.subtitle || ""}
                  onChange={(e) => {
                    const next = [...banners];
                    next[idx] = { ...ban, subtitle: e.target.value };
                    setBanners(next);
                  }}
                  className="md:col-span-2 px-3 py-2 bg-white border border-[#141210]/20"
                />
                <input
                  placeholder="CTA Route (e.g. /collection)"
                  value={ban.ctaTo || ""}
                  onChange={(e) => {
                    const next = [...banners];
                    next[idx] = { ...ban, ctaTo: e.target.value };
                    setBanners(next);
                  }}
                  className="px-3 py-2 bg-white border border-[#141210]/20"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="flex gap-2">
                  <input
                    placeholder="Desktop Image URL"
                    value={ban.desktopImage || ""}
                    onChange={(e) => {
                      const next = [...banners];
                      next[idx] = { ...ban, desktopImage: e.target.value };
                      setBanners(next);
                    }}
                    className="flex-1 px-3 py-2 bg-white border border-[#141210]/20"
                  />
                  <label className="px-3 py-2 bg-[#F3EDE2] border border-[#141210]/15 cursor-pointer hover:bg-[#E7DEC9]">
                    Upload Desktop
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          void onUploadFile(f, (url) => {
                            setBanners((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, desktopImage: url } : item))
                            );
                          });
                        }
                      }}
                    />
                  </label>
                </div>
                <div className="flex gap-2">
                  <input
                    placeholder="Mobile Image URL"
                    value={ban.mobileImage || ""}
                    onChange={(e) => {
                      const next = [...banners];
                      next[idx] = { ...ban, mobileImage: e.target.value };
                      setBanners(next);
                    }}
                    className="flex-1 px-3 py-2 bg-white border border-[#141210]/20"
                  />
                  <label className="px-3 py-2 bg-[#F3EDE2] border border-[#141210]/15 cursor-pointer hover:bg-[#E7DEC9]">
                    Upload Mobile
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          void onUploadFile(f, (url) => {
                            setBanners((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, mobileImage: url } : item))
                            );
                          });
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#141210]/10 p-6 space-y-4">
        <h2 className="font-serif text-2xl">Announcement Bar &amp; Campaign Dates</h2>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={Boolean(announcement?.visible)} onChange={(e) => setAnnouncement({ ...announcement, visible: e.target.checked })} />
          <span>Show Top Announcement Bar</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            placeholder="Main English Message"
            value={((announcement?.main_i18n as Record<string, string>)?.en) || ""}
            onChange={(e) =>
              setAnnouncement({
                ...announcement,
                main_i18n: { ...(announcement?.main_i18n as Record<string, string>), en: e.target.value },
              })
            }
            className="px-3 py-2 border border-[#141210]/20"
          />
          <input
            placeholder="Link Path"
            value={String(announcement?.link || "/worldwide-shipping")}
            onChange={(e) => setAnnouncement({ ...announcement, link: e.target.value })}
            className="px-3 py-2 border border-[#141210]/20"
          />
          <input type="date" value={String(announcement?.startDate || "")} onChange={(e) => setAnnouncement({ ...announcement, startDate: e.target.value })} className="px-3 py-2 border border-[#141210]/20" />
          <input type="date" value={String(announcement?.endDate || "")} onChange={(e) => setAnnouncement({ ...announcement, endDate: e.target.value })} className="px-3 py-2 border border-[#141210]/20" />
        </div>
        <button type="button" onClick={() => void onSave("announcement", announcement)} className="px-5 py-2 uppercase bg-[#0F0E0D] text-[#FAF7F2] cursor-pointer">
          Save Announcement
        </button>
      </div>

      <div className="bg-white border border-[#141210]/10 p-6 space-y-4">
        <h2 className="font-serif text-2xl">Official House Contact Information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input placeholder="Email" value={contact?.email || ""} onChange={(e) => setContact({ ...contact, email: e.target.value })} className="px-3 py-2 border border-[#141210]/20" />
          <input placeholder="Phone" value={contact?.phone || ""} onChange={(e) => setContact({ ...contact, phone: e.target.value })} className="px-3 py-2 border border-[#141210]/20" />
          <input placeholder="Location" value={contact?.atelierLocation || ""} onChange={(e) => setContact({ ...contact, atelierLocation: e.target.value })} className="px-3 py-2 border border-[#141210]/20" />
        </div>
        <button type="button" onClick={() => void onSave("contact", contact)} className="px-5 py-2 uppercase bg-[#0F0E0D] text-[#FAF7F2] cursor-pointer">
          Save Contact Info
        </button>
      </div>

      <div className="bg-white border border-[#141210]/10 p-6 space-y-4">
        <h2 className="font-serif text-2xl">Editable Policies</h2>
        {Object.entries(policies || {}).map(([key, pol]) => (
          <div key={key} className="space-y-1.5 border-b border-[#141210]/10 pb-3">
            <p className="font-medium uppercase">{pol.title}</p>
            <textarea
              rows={2}
              value={pol.body}
              onChange={(e) => setPolicies({ ...policies, [key]: { ...pol, body: e.target.value } })}
              className="w-full px-3 py-2 border border-[#141210]/20"
            />
          </div>
        ))}
        <button type="button" onClick={() => void onSave("policies", policies)} className="px-5 py-2 uppercase bg-[#0F0E0D] text-[#FAF7F2] cursor-pointer">
          Save All Policies
        </button>
      </div>
    </div>
  );
};

const CampaignCreator: React.FC<{ onCreate: (c: Record<string, unknown>) => Promise<void> }> = ({ onCreate }) => {
  const [name, setName] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [discountPercent, setDiscountPercent] = useState(10);
  return (
    <div className="flex flex-wrap gap-2 text-xs">
      <input placeholder="Campaign Name" value={name} onChange={(e) => setName(e.target.value)} className="px-3 py-2 border border-[#141210]/20" />
      <input placeholder="Promo Code (optional)" value={promoCode} onChange={(e) => setPromoCode(e.target.value)} className="px-3 py-2 border border-[#141210]/20" />
      <input type="number" placeholder="Discount %" value={discountPercent} onChange={(e) => setDiscountPercent(Number(e.target.value))} className="w-24 px-3 py-2 border border-[#141210]/20" />
      <button
        type="button"
        onClick={() => void onCreate({ name, promoCode: promoCode || null, discountPercent, active: true })}
        className="px-4 py-2 uppercase bg-[#0F0E0D] text-[#FAF7F2] cursor-pointer"
      >
        Launch Campaign
      </button>
    </div>
  );
};

const StaffCreator: React.FC<{ onCreate: (s: Record<string, string>) => Promise<void> }> = ({ onCreate }) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("atelier_manager");
  const [password, setPassword] = useState("");
  return (
    <div className="flex flex-wrap gap-2 text-xs">
      <input placeholder="Staff Name" value={name} onChange={(e) => setName(e.target.value)} className="px-3 py-2 border border-[#141210]/20" />
      <input placeholder="Staff Email" value={email} onChange={(e) => setEmail(e.target.value)} className="px-3 py-2 border border-[#141210]/20" />
      <select value={role} onChange={(e) => setRole(e.target.value)} className="px-3 py-2 border border-[#141210]/20 bg-white">
        <option value="atelier_manager">Atelier Manager</option>
        <option value="client_concierge">Client Concierge</option>
        <option value="super_admin">Super Admin</option>
      </select>
      <input type="password" placeholder="Password (10+ chars)" value={password} onChange={(e) => setPassword(e.target.value)} className="px-3 py-2 border border-[#141210]/20" />
      <button
        type="button"
        onClick={() => void onCreate({ name, email, role, password })}
        className="px-4 py-2 uppercase bg-[#0F0E0D] text-[#FAF7F2] cursor-pointer"
      >
        Add Staff
      </button>
    </div>
  );
};
