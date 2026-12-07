import React, { useEffect, useState } from "react";
import { Check, Coins, Globe, MapPin, Search, X } from "lucide-react";
import { LANGUAGE_META } from "../i18n/translations";
import { useStore } from "../context/StoreContext";

export const AtelierPreferencesModal: React.FC = () => {
  const {
    storefront,
    preferencesModalOpen,
    setPreferencesModalOpen,
    language,
    setLanguage,
    countryCode,
    setCountryCode,
    currencyCode,
    setCurrencyCode,
    t,
  } = useStore();

  const [countryFilter, setCountryFilter] = useState("");

  useEffect(() => {
    if (!preferencesModalOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreferencesModalOpen(false);
    };
    document.addEventListener("keydown", onEsc);
    return () => document.removeEventListener("keydown", onEsc);
  }, [preferencesModalOpen, setPreferencesModalOpen]);

  if (!preferencesModalOpen) return null;

  const countries = (storefront?.countries || []).filter((c) => {
    const q = countryFilter.trim().toLowerCase();
    if (!q) return true;
    return c.nameEn.toLowerCase().includes(q) || c.code.toLowerCase().includes(q);
  });

  const currencies = storefront?.currencies || [];

  return (
    <div
      onClick={() => setPreferencesModalOpen(false)}
      className="fixed inset-0 z-50 bg-[#0F0E0D]/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Global Atelier Language, Shipping & Currency"
        className="bg-[#FAF7F2] border border-[#C2A477]/35 max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-atelier-in"
      >
        {/* Obsidian Header */}
        <div className="bg-[#0F0E0D] text-[#FAF7F2] px-6 sm:px-8 py-5 flex items-center justify-between border-b border-[#C2A477]/25">
          <div>
            <p className="text-[10px] tracking-[0.22em] uppercase text-[#C2A477]">MAISON SHAMIMA · شَمِيمَة</p>
            <h2 className="font-serif text-2xl sm:text-3xl text-[#FAF7F2] mt-0.5">
              Global Atelier Preferences
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setPreferencesModalOpen(false)}
            aria-label="Close regional preferences"
            className="w-10 h-10 inline-flex items-center justify-center text-[#FAF7F2]/70 hover:text-[#C2A477] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-8">
          {/* 1. Language Selection */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs tracking-[0.18em] uppercase text-[#9C7E52]">
              <Globe className="w-3.5 h-3.5" />
              <span>{t("languageLabel")}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
              {LANGUAGE_META.map((l) => {
                const active = l.code === language;
                return (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => setLanguage(l.code, { manual: true })}
                    className={`px-3 py-3 text-start border transition-colors cursor-pointer ${
                      active
                        ? "bg-[#0F0E0D] text-[#FAF7F2] border-[#0F0E0D]"
                        : "bg-white text-[#141210] border-[#141210]/15 hover:border-[#C2A477]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-sm font-medium">{l.nativeName}</span>
                      {active && <Check className="w-3.5 h-3.5 text-[#C2A477]" />}
                    </div>
                    <p className={`text-[11px] mt-0.5 ${active ? "text-[#C2A477]" : "text-[#6B6257]"}`}>
                      {l.name}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Currency Selection */}
          <div className="space-y-3 border-t border-[#141210]/10 pt-6">
            <div className="flex items-center gap-2 text-xs tracking-[0.18em] uppercase text-[#9C7E52]">
              <Coins className="w-3.5 h-3.5" />
              <span>{t("currencyLabel")}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
              {currencies.map((cur) => {
                const active = cur.code === currencyCode;
                return (
                  <button
                    key={cur.code}
                    type="button"
                    onClick={() => setCurrencyCode(cur.code)}
                    className={`px-3 py-2.5 text-start border transition-colors cursor-pointer ${
                      active
                        ? "bg-[#0F0E0D] text-[#FAF7F2] border-[#0F0E0D]"
                        : "bg-white text-[#141210] border-[#141210]/15 hover:border-[#C2A477]"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span>{cur.code}</span>
                      <span className="text-[#C2A477]">{cur.symbol.trim()}</span>
                    </div>
                    <p className={`text-[10px] truncate mt-0.5 ${active ? "text-[#FAF7F2]/75" : "text-[#6B6257]"}`}>
                      {cur.nameI18n?.[language] || cur.nameI18n?.en}
                    </p>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[#6B6257]">{t("currencyDisclaimer")}</p>
          </div>

          {/* 3. Ship-To Destination */}
          <div className="space-y-3 border-t border-[#141210]/10 pt-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs tracking-[0.18em] uppercase text-[#9C7E52]">
                <MapPin className="w-3.5 h-3.5" />
                <span>{t("shipToLabel")}</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-[#141210]/15 sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#9C7E52]" />
                <input
                  type="text"
                  value={countryFilter}
                  onChange={(e) => setCountryFilter(e.target.value)}
                  placeholder="Filter shipping destination…"
                  className="w-full text-xs bg-transparent outline-none text-[#141210]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {countries.map((c) => {
                const active = c.code === countryCode;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => {
                      setCountryCode(c.code);
                      setPreferencesModalOpen(false);
                    }}
                    className={`px-3 py-2.5 text-start border transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                      active
                        ? "bg-[#F3EDE2] border-[#141210] text-[#141210] font-medium"
                        : "bg-white border-[#141210]/12 text-[#1C1917] hover:border-[#C2A477]"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate text-xs">
                      <span>{c.flag}</span>
                      <span className="truncate">{c.nameEn}</span>
                    </span>
                    <span className="text-[10px] text-[#9C7E52] shrink-0">{c.currencyCode}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
