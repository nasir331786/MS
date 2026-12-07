import React from "react";
import { Link } from "react-router-dom";
import { Globe } from "lucide-react";
import { LANGUAGE_META } from "../i18n/translations";
import { useStore } from "../context/StoreContext";

export const SiteFooter: React.FC = () => {
  const {
    storefront,
    t,
    localizePath,
    language,
    setLanguage,
    country,
    currencyCode,
    setPreferencesModalOpen,
  } = useStore();
  const contact = storefront?.contact;

  return (
    <footer className="bg-[#0F0E0D] text-[#FAF7F2] border-t border-[#C2A477]/20">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
        <div className="space-y-4">
          <div>
            <p className="font-serif text-2xl tracking-[0.22em] text-[#FAF7F2]">MAISON SHAMIMA</p>
            <p className="text-sm text-[#C2A477] mt-1">شَمِيمَة</p>
          </div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#C2A477]">
            {t("tagline")}
          </p>
          <p className="text-xs leading-relaxed text-[#FAF7F2]/70 max-w-xs">
            {contact?.atelierLocation || "Mumbai Atelier, India · Serving Clients Worldwide"}
          </p>
          <div className="pt-2 space-y-1 text-xs text-[#FAF7F2]/80">
            <p>
              <a href={`mailto:${contact?.email || "concierge@maisonshamima.com"}`} className="hover:text-[#C2A477]">
                {contact?.email || "concierge@maisonshamima.com"}
              </a>
            </p>
            <p dir="ltr" className="inline-block">
              <a href={`tel:${contact?.phone || "+918828154785"}`} className="hover:text-[#C2A477]">
                {contact?.phone || "+91 88281 54785"}
              </a>
            </p>
            <div className="flex items-center gap-4 pt-2 text-[#C2A477]">
              {contact?.instagramUrl && (
                <a href={contact.instagramUrl} target="_blank" rel="noreferrer" className="hover:text-[#FAF7F2]">
                  Instagram
                </a>
              )}
              {contact?.tiktokUrl && (
                <a href={contact.tiktokUrl} target="_blank" rel="noreferrer" className="hover:text-[#FAF7F2]">
                  TikTok
                </a>
              )}
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-xs tracking-[0.18em] uppercase text-[#C2A477] mb-4">{t("footerHouse")}</h3>
          <ul className="space-y-2.5 text-sm text-[#FAF7F2]/80">
            <li><Link to={localizePath("/collection")} className="hover:text-[#C2A477]">{t("navCollection")}</Link></li>
            <li><Link to={localizePath("/kaftans")} className="hover:text-[#C2A477]">{t("navKaftanCollection")}</Link></li>
            <li><Link to={localizePath("/campaigns")} className="hover:text-[#C2A477]">Collection Campaigns</Link></li>
            <li><Link to={localizePath("/prive")} className="hover:text-[#C2A477] text-[#C2A477]">Maison Privé</Link></li>
            <li><Link to={localizePath("/bespoke")} className="hover:text-[#C2A477]">{t("navBespoke")}</Link></li>
            <li><Link to={localizePath("/our-story")} className="hover:text-[#C2A477]">{t("footerAbout")}</Link></li>
            <li><Link to={localizePath("/contact")} className="hover:text-[#C2A477]">{t("footerContact")}</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs tracking-[0.18em] uppercase text-[#C2A477] mb-4">{t("footerClientCare")}</h3>
          <ul className="space-y-2.5 text-sm text-[#FAF7F2]/80">
            <li><Link to={localizePath("/worldwide-shipping")} className="hover:text-[#C2A477]">{t("footerShipping")}</Link></li>
            <li><Link to={localizePath("/returns")} className="hover:text-[#C2A477]">{t("footerReturns")}</Link></li>
            <li><Link to={localizePath("/size-guide")} className="hover:text-[#C2A477]">{t("footerSizeGuide")}</Link></li>
            <li><Link to={localizePath("/product-care")} className="hover:text-[#C2A477]">{t("footerCare")}</Link></li>
            <li><Link to={localizePath("/track-order")} className="hover:text-[#C2A477]">{t("footerTrackOrder")}</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs tracking-[0.18em] uppercase text-[#C2A477] mb-4">{t("footerPolicies")}</h3>
          <ul className="space-y-2.5 text-sm text-[#FAF7F2]/80">
            <li><Link to={localizePath("/wholesale")} className="hover:text-[#C2A477] text-[#C2A477]">International Wholesale (B2B)</Link></li>
            <li><Link to={localizePath("/payment-information")} className="hover:text-[#C2A477]">{t("footerPayment")}</Link></li>
            <li><Link to={localizePath("/privacy")} className="hover:text-[#C2A477]">{t("footerPrivacy")}</Link></li>
            <li><Link to={localizePath("/terms")} className="hover:text-[#C2A477]">{t("footerTerms")}</Link></li>
            <li><Link to={localizePath("/account")} className="hover:text-[#C2A477]">{t("account")}</Link></li>
          </ul>
        </div>
      </div>

      {/* Inline Global Language & Boutique Region Strip (Zero Dropdown Clutter) */}
      <div className="border-t border-[#FAF7F2]/10 bg-[#141210]/60">
        <div className="max-w-[1440px] mx-auto px-6 sm:px-10 py-4 flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center justify-center gap-4 text-[#FAF7F2]/75">
            {LANGUAGE_META.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setLanguage(l.code, { manual: true })}
                className={`transition-colors cursor-pointer ${
                  l.code === language ? "text-[#C2A477] font-medium underline underline-offset-4" : "hover:text-[#FAF7F2]"
                }`}
              >
                {l.nativeName}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setPreferencesModalOpen(true)}
            className="inline-flex items-center gap-2 text-[#C2A477] hover:text-[#FAF7F2] transition-colors cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>
              {t("shipToLabel")}: {country?.flag} {country?.nameEn || "International"} · {currencyCode}
            </span>
          </button>
        </div>
      </div>

      <div className="border-t border-[#FAF7F2]/10">
        <div className="max-w-[1440px] mx-auto px-6 sm:px-10 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#FAF7F2]/60">
          <p>© {new Date().getFullYear()} MAISON SHAMIMA (شَمِيمَة). All rights reserved.</p>
          <p className="tracking-[0.14em] uppercase text-[#C2A477]/90">{t("tagline")}</p>
        </div>
      </div>
    </footer>
  );
};
