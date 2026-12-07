import React, { useState } from "react";
import { Link } from "react-router-dom";
import type { CampaignBanner } from "../types";
import { useStore } from "../context/StoreContext";

interface CampaignPosterBannerProps {
  banner?: CampaignBanner;
  fallback: Omit<CampaignBanner, "key" | "code">;
  heightClass?: string;
  align?: "start" | "center";
  priority?: boolean;
  as?: "h1" | "h2";
}

export const CampaignPosterBanner: React.FC<CampaignPosterBannerProps> = ({
  banner,
  fallback,
  heightClass = "min-h-[380px] sm:min-h-[440px] lg:min-h-[520px]",
  align = "start",
  priority = false,
  as = "h2",
}) => {
  const { localizePath } = useStore();
  const [imgFailed, setImgFailed] = useState(false);
  const HeadingTag = as;

  const eyebrow = banner?.eyebrow || fallback.eyebrow;
  const title = banner?.title || fallback.title;
  const subtitle = banner?.subtitle || fallback.subtitle;
  const ctaLabel = banner?.ctaLabel || fallback.ctaLabel;
  const ctaTo = banner?.ctaTo || fallback.ctaTo;
  const desktopImage = banner?.desktopImage || fallback.desktopImage;
  const mobileImage = banner?.mobileImage || fallback.mobileImage || desktopImage;
  const alt = banner?.alt || fallback.alt || title;

  return (
    <section
      className={`relative w-full overflow-hidden bg-[#0F0E0D] text-[#FAF7F2] flex items-end ${heightClass}`}
    >
      {!imgFailed ? (
        <picture className="absolute inset-0 w-full h-full block">
          <source media="(max-width: 767px)" srcSet={mobileImage} />
          <img
            src={desktopImage}
            alt={alt}
            loading={priority ? "eager" : "lazy"}
            decoding={priority ? "sync" : "async"}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-top md:object-center"
          />
        </picture>
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#1C1917] via-[#0F0E0D] to-[#241E18]" />
      )}

      {/* Measured contrast scrim for 4.5:1+ legibility on desktop and mobile */}
      <div
        className={`absolute inset-0 ${
          align === "center"
            ? "bg-gradient-to-t from-[#0F0E0D]/88 via-[#0F0E0D]/42 to-[#0F0E0D]/25"
            : "bg-gradient-to-t from-[#0F0E0D]/90 via-[#0F0E0D]/45 to-[#0F0E0D]/20 md:bg-gradient-to-r md:from-[#0F0E0D]/85 md:via-[#0F0E0D]/45 md:to-transparent"
        }`}
      />

      <div
        className={`relative z-10 w-full max-w-[1440px] mx-auto px-6 sm:px-10 py-12 sm:py-16 lg:py-20 ${
          align === "center" ? "text-center flex flex-col items-center" : "text-start"
        }`}
      >
        <div className={`space-y-3 ${align === "center" ? "max-w-2xl" : "max-w-xl"}`}>
          <p className="text-[11px] tracking-[0.26em] uppercase text-[#C2A477]">{eyebrow}</p>
          <HeadingTag className="font-serif text-3xl sm:text-5xl lg:text-[54px] font-light leading-[1.06] tracking-[0.02em] text-white">
            {title}
          </HeadingTag>
          <p className="text-sm sm:text-base text-[#FAF7F2]/85 font-light leading-relaxed">
            {subtitle}
          </p>
          {ctaLabel && ctaTo && (
            <div className="pt-2">
              <Link
                to={localizePath(ctaTo)}
                className="inline-block px-8 py-3 text-xs tracking-[0.2em] uppercase bg-[#FAF7F2] text-[#0F0E0D] font-medium hover:bg-[#C2A477] transition-colors whitespace-nowrap"
              >
                {ctaLabel}
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
