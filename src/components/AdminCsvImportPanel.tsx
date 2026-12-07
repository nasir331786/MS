import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  DatabaseBackup,
  FileSpreadsheet,
  Link2,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";

interface ColumnMapping {
  orderId?: string;
  sourceUrl?: string;
  name?: string;
  description?: string;
  price?: string;
  currency?: string;
  category?: string;
  collectionType?: string;
  colours?: string;
  sizes?: string;
  fabric?: string;
  embellishment?: string;
  image?: string;
  video?: string;
  sku?: string;
  stockStatus?: string;
  stockQuantity?: string;
}

interface PreviewRow {
  rowIndex: number;
  orderId: string;
  sourceUrl: string;
  sku: string;
  slug: string;
  name: string;
  collectionType: "abaya" | "kaftan";
  category: string;
  priceUsd: number;
  originalPriceText: string;
  currency: string;
  colour: string;
  availableSizes: string[];
  imageUrls: string[];
  videoUrl: string | null;
  action: "create" | "update" | "skip" | "flagged" | "error";
  flaggedForReview: boolean;
  reviewReason: string;
  errors: string[];
  duplicateOf?: { id: number; slug: string; refCode: string; name: string; matchedBy: string } | null;
  pendingNotes: string[];
}

interface PreviewReport {
  filename: string;
  headers: string[];
  mapping: ColumnMapping;
  totalRows: number;
  counts: {
    valid: number;
    created: number;
    updated: number;
    skipped: number;
    flagged: number;
    errors: number;
  };
  issues: {
    missingPriceRows: number[];
    missingImageRows: number[];
    unclearCategoryRows: number[];
    duplicateOrderIds: string[];
    invalidUrls: Array<{ rowIndex: number; url: string; reason: string }>;
  };
  rows: PreviewRow[];
}

interface ImportBatchRecord {
  id: number;
  filename: string;
  totalRows: number;
  validRows: number;
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  flaggedCount: number;
  failedCount: number;
  backupFilename: string;
  errors: Array<{ rowIndex: number; orderId: string; name: string; error: string }>;
  status: string;
  createdBy: string;
  createdAt: string;
}

interface RedirectRecord {
  id: number;
  from_path: string;
  to_path: string;
  status_code: number;
  created_at: string;
}

export const AdminCsvImportPanel: React.FC<{
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
  onImported: () => Promise<void>;
  notify: (msg: string) => void;
}> = ({ authFetch, onImported, notify }) => {
  const [rawCsv, setRawCsv] = useState("");
  const [filename, setFilename] = useState("");
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [preview, setPreview] = useState<PreviewReport | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const [duplicateStrategy, setDuplicateStrategy] = useState<"update" | "skip">("update");
  const [publishValidRows, setPublishValidRows] = useState(true);
  const [downloadImages, setDownloadImages] = useState(true);
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [commitResult, setCommitResult] = useState<Record<string, unknown> | null>(null);

  const [mediaValidation, setMediaValidation] = useState<
    Record<string, { ok: boolean; status: number; reason: string }>
  >({});
  const [validatingMedia, setValidatingMedia] = useState(false);

  const [history, setHistory] = useState<ImportBatchRecord[]>([]);
  const [redirects, setRedirects] = useState<RedirectRecord[]>([]);
  const [newRedirect, setNewRedirect] = useState({ fromPath: "", toPath: "", statusCode: 301 });

  const loadMeta = useCallback(async () => {
    try {
      const [histRes, redRes] = await Promise.all([
        authFetch("/api/admin/import/history"),
        authFetch("/api/admin/redirects"),
      ]);
      if (histRes.ok) setHistory(await histRes.json());
      if (redRes.ok) setRedirects(await redRes.json());
    } catch {
      // Auth handled upstream
    }
  }, [authFetch]);

  useEffect(() => {
    void loadMeta();
  }, [loadMeta]);

  async function runPreview(csvText: string, fileTitle: string, customMap?: ColumnMapping) {
    setLoadingPreview(true);
    setCommitResult(null);
    setConfirmChecked(false);
    try {
      const res = await authFetch("/api/admin/import/preview", {
        method: "POST",
        body: JSON.stringify({ rawCsv: csvText, filename: fileTitle, columnMapping: customMap }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to parse CSV");
      setPreview(data);
      setMapping(data.mapping || {});
    } catch (err) {
      notify((err as Error).message);
    } finally {
      setLoadingPreview(false);
    }
  }

  async function handleLoadServerCsv() {
    setLoadingPreview(true);
    try {
      const res = await authFetch("/api/admin/import/server-csv");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No server CSV found");
      setRawCsv(data.rawCsv);
      setFilename(data.filename);
      await runPreview(data.rawCsv, data.filename);
    } catch (err) {
      notify((err as Error).message);
      setLoadingPreview(false);
    }
  }

  function handleFileChange(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      setRawCsv(text);
      setFilename(file.name);
      void runPreview(text, file.name);
    };
    reader.readAsText(file);
  }

  async function handleValidateMedia() {
    if (!preview) return;
    const urls = Array.from(
      new Set(preview.rows.flatMap((r) => [...r.imageUrls, ...(r.videoUrl ? [r.videoUrl] : [])]))
    );
    if (urls.length === 0) return;
    setValidatingMedia(true);
    try {
      const res = await authFetch("/api/admin/import/validate-media", {
        method: "POST",
        body: JSON.stringify({ urls }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Media validation failed");
      const next: Record<string, { ok: boolean; status: number; reason: string }> = {};
      for (const item of data.results || []) {
        next[item.url] = item;
      }
      setMediaValidation(next);
      notify(`Checked ${Object.keys(next).length} media URL(s).`);
    } catch (err) {
      notify((err as Error).message);
    } finally {
      setValidatingMedia(false);
    }
  }

  async function handleCommit() {
    if (!rawCsv || !confirmChecked) return;
    setCommitting(true);
    try {
      const res = await authFetch("/api/admin/import/commit", {
        method: "POST",
        body: JSON.stringify({
          rawCsv,
          filename: filename || "catalogue.csv",
          columnMapping: mapping,
          duplicateStrategy,
          publishValidRows,
          downloadImages,
          confirmed: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Import failed");
      setCommitResult(data);
      notify(`Import complete: ${data.createdCount} created, ${data.updatedCount} updated.`);
      await loadMeta();
      await onImported();
    } catch (err) {
      notify((err as Error).message);
    } finally {
      setCommitting(false);
    }
  }

  async function handleManualBackup() {
    const res = await authFetch("/api/admin/import/backup", { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      notify(`Backup saved: ${data.filename}`);
    } else {
      notify(data.error || "Backup failed");
    }
  }

  async function handleCreateRedirect(e: React.FormEvent) {
    e.preventDefault();
    const res = await authFetch("/api/admin/redirects", {
      method: "POST",
      body: JSON.stringify(newRedirect),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Failed to save redirect");
      return;
    }
    setNewRedirect({ fromPath: "", toPath: "", statusCode: 301 });
    notify("301 URL redirect saved.");
    await loadMeta();
  }

  const mapFields: Array<{ key: keyof ColumnMapping; label: string }> = [
    { key: "name", label: "Product Name" },
    { key: "description", label: "Title / Description" },
    { key: "price", label: "Price Column" },
    { key: "currency", label: "Currency Column" },
    { key: "image", label: "Image URL(s)" },
    { key: "video", label: "Video URL" },
    { key: "category", label: "Category" },
    { key: "collectionType", label: "Abaya / Kaftan" },
    { key: "colours", label: "Colours" },
    { key: "sizes", label: "Size Columns" },
    { key: "fabric", label: "Fabric" },
    { key: "sku", label: "SKU / Code" },
    { key: "orderId", label: "Row / Order ID" },
    { key: "sourceUrl", label: "Source URL" },
  ];

  return (
    <div className="space-y-8 text-xs">
      {/* Header & Source Selector */}
      <div className="bg-white border border-[#141210]/10 p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#9C7E52]">
              Catalogue Ingestion & Media Integrity
            </p>
            <h2 className="font-serif text-2xl text-[#141210] mt-1">
              CSV Product Import, Media Validator & Backup Studio
            </h2>
            <p className="text-xs text-[#6B6257] mt-1 max-w-2xl">
              Preview every CSV row before committing changes. Existing 26 Abayas, 12 original Kaftans, orders, and
              customer records are never overwritten unless matched as an intentional duplicate update. Every import
              automatically creates a SQLite backup first.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleManualBackup()}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#141210]/20 hover:border-[#141210] uppercase tracking-[0.12em] cursor-pointer"
          >
            <DatabaseBackup className="w-4 h-4 text-[#9C7E52]" />
            <span>Create SQLite Backup Now</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <label className="inline-flex items-center gap-2 px-5 py-3 bg-[#0F0E0D] text-[#FAF7F2] uppercase tracking-[0.14em] cursor-pointer hover:bg-[#1C1917]">
            <Upload className="w-4 h-4 text-[#C2A477]" />
            <span>Upload CSV File</span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileChange(file);
              }}
            />
          </label>

          <button
            type="button"
            onClick={() => void handleLoadServerCsv()}
            disabled={loadingPreview}
            className="inline-flex items-center gap-2 px-5 py-3 border border-[#C2A477] text-[#141210] hover:bg-[#F3EDE2] uppercase tracking-[0.14em] cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#9C7E52]" />
            <span>
              {loadingPreview ? "Parsing CSV..." : "Load Uploaded CSV (khaledmarwan-com-2026-12-07.csv)"}
            </span>
          </button>

          {filename && (
            <span className="text-[#6B6257]">
              Loaded: <strong className="text-[#141210]">{filename}</strong>
            </span>
          )}
        </div>
      </div>

      {/* Preview Workspace */}
      {preview && (
        <div className="space-y-6">
          {/* Summary Counts */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 tabular-nums">
            {[
              { label: "Total Rows", val: preview.totalRows, tone: "text-[#141210]" },
              { label: "Newly Created", val: preview.counts.created, tone: "text-emerald-800" },
              { label: "Updates / Duplicates", val: preview.counts.updated, tone: "text-amber-800" },
              { label: "Skipped", val: preview.counts.skipped, tone: "text-[#6B6257]" },
              { label: "Flagged for Review", val: preview.counts.flagged, tone: "text-amber-700" },
              { label: "Errors", val: preview.counts.errors, tone: "text-red-700" },
            ].map((stat) => (
              <div key={stat.label} className="bg-white border border-[#141210]/10 p-4">
                <p className="text-[10px] uppercase tracking-[0.12em] text-[#6B6257]">{stat.label}</p>
                <p className={`font-serif text-2xl mt-1 ${stat.tone}`}>{stat.val}</p>
              </div>
            ))}
          </div>

          {/* Interactive Column Mapping */}
          <div className="bg-white border border-[#141210]/10 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-lg">Detected CSV Column Mapping</h3>
                <p className="text-[11px] text-[#6B6257]">
                  Headers detected: {preview.headers.join(", ")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void runPreview(rawCsv, filename, mapping)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#141210]/20 hover:border-[#141210] uppercase tracking-[0.12em] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Re-Apply Column Mapping</span>
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {mapFields.map((fld) => (
                <div key={fld.key}>
                  <label className="block text-[10px] uppercase text-[#6B6257] mb-1">{fld.label}</label>
                  <select
                    value={mapping[fld.key] || ""}
                    onChange={(e) => setMapping({ ...mapping, [fld.key]: e.target.value || undefined })}
                    className="w-full px-2 py-1.5 bg-[#FAF7F2] border border-[#141210]/15 text-[11px]"
                  >
                    <option value="">(None / Auto)</option>
                    {preview.headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                    {fld.key === "sizes" && mapping.sizes && !preview.headers.includes(mapping.sizes) && (
                      <option value={mapping.sizes}>{mapping.sizes}</option>
                    )}
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* Confirmation & Import Settings */}
          <div className="bg-white border border-[#141210]/10 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <span className="uppercase tracking-[0.1em] text-[#6B6257]">Duplicates:</span>
                  <select
                    value={duplicateStrategy}
                    onChange={(e) => setDuplicateStrategy(e.target.value as "update" | "skip")}
                    className="px-2.5 py-1.5 border border-[#141210]/20 bg-white"
                  >
                    <option value="update">Update matched records safely</option>
                    <option value="skip">Skip existing matches</option>
                  </select>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={publishValidRows}
                    onChange={(e) => setPublishValidRows(e.target.checked)}
                  />
                  <span>Publish complete classified rows live (flagged rows stay in Draft Review)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={downloadImages}
                    onChange={(e) => setDownloadImages(e.target.checked)}
                  />
                  <span>Download &amp; store images locally (/assets/imported/)</span>
                </label>
              </div>

              <button
                type="button"
                onClick={() => void handleValidateMedia()}
                disabled={validatingMedia}
                className="px-4 py-2 border border-[#141210]/25 hover:border-[#141210] uppercase tracking-[0.12em] cursor-pointer"
              >
                {validatingMedia ? "Checking URLs..." : "Check All Image & Video URLs"}
              </button>
            </div>

            <div className="pt-3 border-t border-[#141210]/10 flex flex-wrap items-center justify-between gap-4">
              <label className="flex items-center gap-2.5 text-[#141210] cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmChecked}
                  onChange={(e) => setConfirmChecked(e.target.checked)}
                />
                <span>
                  <ShieldCheck className="w-4 h-4 inline text-[#9C7E52] me-1" />
                  I have reviewed the preview summary above and authorise creating a SQLite backup &amp; committing{" "}
                  <strong>{preview.counts.valid}</strong> valid row(s).
                </span>
              </label>

              <button
                type="button"
                disabled={!confirmChecked || committing || preview.counts.valid === 0}
                onClick={() => void handleCommit()}
                className="px-6 py-3 bg-[#0F0E0D] text-[#FAF7F2] uppercase tracking-[0.16em] disabled:opacity-40 cursor-pointer"
              >
                {committing ? "Downloading Media & Importing..." : "Execute Transactional CSV Import"}
              </button>
            </div>

            {commitResult && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-1">
                <p className="font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    Import Batch #{String(commitResult.batchId)} Complete — Backup saved:{" "}
                    {String(commitResult.backupFilename)}
                  </span>
                </p>
                <p>
                  Created: <strong>{String(commitResult.createdCount)}</strong> · Updated:{" "}
                  <strong>{String(commitResult.updatedCount)}</strong> · Skipped:{" "}
                  <strong>{String(commitResult.skippedCount)}</strong> · Flagged:{" "}
                  <strong>{String(commitResult.flaggedCount)}</strong> · Failed:{" "}
                  <strong>{String(commitResult.failedCount)}</strong>
                </p>
              </div>
            )}
          </div>

          {/* Row-by-Row Preview Table */}
          <div className="bg-white border border-[#141210]/10 overflow-x-auto max-h-[520px] overflow-y-auto">
            <table className="w-full text-start tabular-nums">
              <thead className="bg-[#F3EDE2] uppercase tracking-[0.08em] sticky top-0 z-10">
                <tr>
                  <th className="p-2.5 text-start">#</th>
                  <th className="p-2.5 text-start">SKU</th>
                  <th className="p-2.5 text-start">Product</th>
                  <th className="p-2.5 text-start">Collection &amp; Category</th>
                  <th className="p-2.5 text-start">Colour &amp; Sizes</th>
                  <th className="p-2.5 text-start">Price</th>
                  <th className="p-2.5 text-start">Media</th>
                  <th className="p-2.5 text-start">Status / Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141210]/10">
                {preview.rows.map((r) => {
                  const firstImg = r.imageUrls[0];
                  const mediaStatus = firstImg ? mediaValidation[firstImg] : undefined;
                  return (
                    <tr
                      key={r.rowIndex}
                      className={
                        r.action === "error"
                          ? "bg-red-50/60"
                          : r.action === "flagged"
                          ? "bg-amber-50/60"
                          : ""
                      }
                    >
                      <td className="p-2.5">{r.rowIndex}</td>
                      <td className="p-2.5 font-mono text-[11px]">{r.sku}</td>
                      <td className="p-2.5 max-w-[220px]">
                        <p className="font-medium text-[#141210] truncate">{r.name}</p>
                        <p className="text-[10px] text-[#6B6257] truncate">{r.orderId}</p>
                      </td>
                      <td className="p-2.5 capitalize">
                        <span className="font-semibold">{r.collectionType}</span> · {r.category.replace(/-/g, " ")}
                      </td>
                      <td className="p-2.5">
                        <p>{r.colour}</p>
                        <p className="text-[10px] text-[#6B6257]">{r.availableSizes.join(", ")}</p>
                      </td>
                      <td className="p-2.5">${r.priceUsd.toLocaleString()} {r.currency}</td>
                      <td className="p-2.5">
                        <div className="flex items-center gap-2">
                          {firstImg && (
                            <img
                              src={firstImg}
                              alt={r.name}
                              className="w-8 h-10 object-cover bg-[#F3EDE2] shrink-0"
                            />
                          )}
                          <div className="text-[10px]">
                            <span>{r.imageUrls.length} img</span>
                            {r.videoUrl && <span className="block text-[#9C7E52]">+ Verified Video</span>}
                            {mediaStatus && (
                              <span className={mediaStatus.ok ? "block text-emerald-700" : "block text-red-700"}>
                                {mediaStatus.reason}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-2.5">
                        <span
                          className={`inline-block px-2 py-0.5 text-[10px] uppercase tracking-[0.08em] ${
                            r.action === "error"
                              ? "bg-red-100 text-red-900"
                              : r.action === "update"
                              ? "bg-blue-100 text-blue-900"
                              : r.action === "flagged"
                              ? "bg-amber-100 text-amber-900"
                              : "bg-emerald-100 text-emerald-900"
                          }`}
                        >
                          {r.action}
                        </span>
                        {r.duplicateOf && (
                          <p className="text-[10px] text-blue-900 mt-0.5">
                            Matched {r.duplicateOf.refCode} ({r.duplicateOf.matchedBy})
                          </p>
                        )}
                        {r.reviewReason && (
                          <p className="text-[10px] text-amber-900 mt-0.5">{r.reviewReason}</p>
                        )}
                        {r.errors.length > 0 && (
                          <p className="text-[10px] text-red-800 mt-0.5">
                            <AlertTriangle className="w-3 h-3 inline me-1" />
                            {r.errors.join("; ")}
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Import History */}
      <div className="bg-white border border-[#141210]/10 p-6 space-y-4">
        <h3 className="font-serif text-xl">CSV Import History & Backups</h3>
        {history.length === 0 ? (
          <p className="text-[#6B6257]">No import batches logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start tabular-nums">
              <thead className="bg-[#F3EDE2] uppercase tracking-[0.08em]">
                <tr>
                  <th className="p-2.5 text-start">Batch</th>
                  <th className="p-2.5 text-start">File</th>
                  <th className="p-2.5 text-start">Counts</th>
                  <th className="p-2.5 text-start">Backup File</th>
                  <th className="p-2.5 text-start">Status / Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141210]/10">
                {history.map((b) => (
                  <tr key={b.id}>
                    <td className="p-2.5 font-mono">#{b.id}</td>
                    <td className="p-2.5">{b.filename}</td>
                    <td className="p-2.5">
                      Created {b.createdCount} · Updated {b.updatedCount} · Skipped {b.skippedCount} · Flagged{" "}
                      {b.flaggedCount} · Failed {b.failedCount}
                    </td>
                    <td className="p-2.5 font-mono text-[10px]">{b.backupFilename || "—"}</td>
                    <td className="p-2.5">
                      <span className="uppercase text-[10px] font-medium">{b.status}</span> · {b.createdAt}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 301 URL Redirects Manager */}
      <div className="bg-white border border-[#141210]/10 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Link2 className="w-4 h-4 text-[#9C7E52]" />
          <h3 className="font-serif text-xl">SEO URL Redirects (301 / 302)</h3>
        </div>
        <form onSubmit={handleCreateRedirect} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            required
            placeholder="From path (e.g. /product/old-slug)"
            value={newRedirect.fromPath}
            onChange={(e) => setNewRedirect({ ...newRedirect, fromPath: e.target.value })}
            className="px-3 py-2 border border-[#141210]/20"
          />
          <input
            required
            placeholder="To path (e.g. /product/yasmina-pink-bow-kaftan)"
            value={newRedirect.toPath}
            onChange={(e) => setNewRedirect({ ...newRedirect, toPath: e.target.value })}
            className="px-3 py-2 border border-[#141210]/20"
          />
          <select
            value={newRedirect.statusCode}
            onChange={(e) => setNewRedirect({ ...newRedirect, statusCode: Number(e.target.value) })}
            className="px-3 py-2 border border-[#141210]/20 bg-white"
          >
            <option value={301}>301 Permanent Redirect</option>
            <option value={302}>302 Temporary Redirect</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2 bg-[#0F0E0D] text-[#FAF7F2] uppercase tracking-[0.14em] cursor-pointer"
          >
            Add Redirect
          </button>
        </form>

        {redirects.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-start">
              <thead className="bg-[#F3EDE2] uppercase tracking-[0.08em]">
                <tr>
                  <th className="p-2.5 text-start">From Path</th>
                  <th className="p-2.5 text-start">To Path</th>
                  <th className="p-2.5 text-start">Code</th>
                  <th className="p-2.5 text-start">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141210]/10">
                {redirects.map((rd) => (
                  <tr key={rd.id}>
                    <td className="p-2.5 font-mono">{rd.from_path}</td>
                    <td className="p-2.5 font-mono">{rd.to_path}</td>
                    <td className="p-2.5">{rd.status_code}</td>
                    <td className="p-2.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await authFetch(`/api/admin/redirects/${rd.id}`, { method: "DELETE" });
                          await loadMeta();
                        }}
                        className="text-red-700 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
