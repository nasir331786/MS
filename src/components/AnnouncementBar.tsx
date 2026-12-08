import React from "react";
import { Link } from "react-router-dom";
import { Globe } from "lucide-react";
import { LANGUAGE_META } from "../i18n/translations";
import { useStore } from "../context/StoreContext";

export const AnnouncementBar: React.FC = () => {
  const {
    storefront,
    localize,
    localizePath,
    t,
    language,
    currencyCode,
    country,
    recommendedLanguage,
    setLanguage,
    dismissLanguageRecommendation,
    setPreferencesModalOpen,
  } = useStore();

  const announcement = storefront?.announcement;
  const showMain = announcement ? announcement.isCurrentlyActive : true;

  if (!showMain && !recommendedLanguage) return null;

  const mainText = localize(
    announcement?.main_i18n,
    "MAISON SHAMIMA — THE ART OF MODEST COUTURE"
  );
  const supportingText = localize(
    announcement?.supporting_i18n,
    "INSURED INTERNATIONAL DISPATCH · MADE-TO-ORDER ATELIER"
  );
  const recMeta = recommendedLanguage ? LANGUAGE_META.find((l) => l.code === recommendedLanguage) : null;
  const activeLangMeta = LANGUAGE_META.find((l) => l.code === language) || LANGUAGE_META[0];

  return (
    <div className="bg-[#0F0E0D] text-[#C2A477] border-b border-[#C2A477]/20">
      {showMain && (
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-3">
          <p className="text-[10px] sm:text-[11px] tracking-[0.12em] sm:tracking-[0.18em] font-medium text-[#E7D4B5] uppercase truncate min-w-0">
            {mainText}
          </p>
          <div className="flex items-center gap-4 text-[10px] tracking-[0.14em] uppercase text-[#C2A477]/90 shrink-0">
            <span className="hidden xl:inline">{supportingText}</span>
            <Link
              to={localizePath(announcement?.link || "/worldwide-shipping")}
              className="hidden md:inline-flex items-center gap-1 underline underline-offset-4 decoration-[#C2A477]/60 hover:text-[#FAF7F2] transition-colors whitespace-nowrap"
            >
              <Globe className="w-3 h-3" />
              <span>{t("worldwideShippingLink")}</span>
            </Link>
            <button
              type="button"
              onClick={() => setPreferencesModalOpen(true)}
              className="text-[#FAF7F2]/85 hover:text-[#C2A477] transition-colors whitespace-nowrap cursor-pointer"
            >
              {activeLangMeta.shortCode} · {country?.code || "IN"} · {currencyCode}
            </button>
          </div>
        </div>
      )}

      {recommendedLanguage && recMeta && (
        <div className="bg-[#1A1815] border-t border-[#C2A477]/15 px-4 py-1.5 flex items-center justify-center gap-3 text-xs text-[#FAF7F2]/90">
          <span>
            Switch view to <strong>{recMeta.nativeName}</strong>?
          </span>
          <button
            type="button"
            onClick={() => setLanguage(recommendedLanguage, { manual: true })}
            className="text-[#C2A477] underline underline-offset-4 hover:text-[#FAF7F2] cursor-pointer"
          >
            Yes, switch
          </button>
          <button
            type="button"
            onClick={dismissLanguageRecommendation}
            className="text-[#FAF7F2]/60 hover:text-[#FAF7F2] cursor-pointer"
          >
            Keep current
          </button>
        </div>
      )}
    </div>
  );
};
