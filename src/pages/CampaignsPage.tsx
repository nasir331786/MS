import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import { useStore } from "../context/StoreContext";
import { SafeImage } from "../components/SafeImage";
import { ProductCard } from "../components/ProductCard";

export const CampaignsIndexPage: React.FC = () => {
  const { storefront, loading, error, refreshStorefront, localize, localizePath } = useStore();
  const campaigns = storefront?.collectionCampaigns || [];
  const products = storefront?.products || [];

  return (
    <div className="bg-[#FAF7F2] min-h-screen">
      <section className="bg-[#0F0E0D] text-[#FAF7F2] py-16 sm:py-24 px-6 border-b border-[#C2A477]/20">
        <div className="max-w-[1440px] mx-auto text-center space-y-4">
          <p className="text-[11px] tracking-[0.28em] uppercase text-[#C2A477]">
            MAISON SHAMIMA · EDITORIAL ARCHIVE
          </p>
          <h1 className="font-serif text-4xl sm:text-6xl font-light tracking-tight">
            Curated Collection Campaigns
          </h1>
          <p className="text-sm sm:text-base text-[#FAF7F2]/75 max-w-2xl mx-auto leading-relaxed">
            Seven thematic couture edits spanning our signature abayas, faceted crystal silhouettes, ceremonial bridal creations, and silk kaftans—each piece authentically drawn from our active atelier catalog.
          </p>
        </div>
      </section>

      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 py-14 sm:py-20 space-y-14">
        {loading && !storefront ? (
          <div className="h-[360px] bg-[#F3EDE2] animate-pulse" />
        ) : error || !storefront ? (
          <div className="py-16 px-6 text-center space-y-4 bg-white border border-[#141210]/10 max-w-xl mx-auto">
            <p className="font-serif text-2xl text-[#141210]">Unable to Load Campaigns</p>
            <p className="text-xs sm:text-sm text-[#6B6257]">{error || "The Maison Shamima catalogue could not be reached right now."}</p>
            <button
              type="button"
              onClick={() => void refreshStorefront()}
              className="px-7 py-3 text-xs tracking-[0.18em] uppercase bg-[#0F0E0D] text-[#FAF7F2] cursor-pointer"
            >
              Retry Loading Campaigns
            </button>
          </div>
        ) : campaigns.map((camp, idx) => {
          const matchedProducts = products.filter((p) => camp.productSlugs.includes(p.slug));
          const isEven = idx % 2 === 1;
          return (
            <article
              key={camp.slug}
              className="grid grid-cols-1 lg:grid-cols-12 border border-[#141210]/12 bg-white overflow-hidden"
            >
              <div className={`lg:col-span-6 relative aspect-[4/3] lg:aspect-auto lg:min-h-[420px] bg-[#0F0E0D] overflow-hidden ${isEven ? "lg:order-2" : ""}`}>
                <SafeImage
                  src={camp.heroImage || matchedProducts[0]?.images[0] || "/src/assets/images/maison_model_banner_1796404218737.jpg"}
                  alt={localize(camp.titleI18n, camp.title)}
                  className="w-full h-full object-cover object-top"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F0E0D]/70 via-transparent to-transparent" />
                {camp.isPrivePreview && (
                  <div className="absolute top-5 start-5 bg-[#0F0E0D]/90 text-[#C2A477] border border-[#C2A477]/40 px-3 py-1.5 text-[10px] tracking-[0.22em] uppercase inline-flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3" />
                    <span>{camp.earlyAccessDate || "Maison Privé Preview"}</span>
                  </div>
                )}
              </div>

              <div className={`lg:col-span-6 p-8 sm:p-12 flex flex-col justify-between space-y-6 ${isEven ? "lg:order-1" : ""}`}>
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-[11px] tracking-[0.22em] uppercase text-[#9C7E52]">
                    <span>Chapter 0{idx + 1}</span>
                    <span className="tabular-nums">{matchedProducts.length} Couture Creations</span>
                  </div>
                  <h2 className="font-serif text-3xl sm:text-4xl text-[#141210]">
                    {localize(camp.titleI18n, camp.title)}
                  </h2>
                  <p className="text-sm text-[#6B6257] leading-relaxed">
                    {localize(camp.subtitleI18n, camp.subtitle)}
                  </p>
                  <p className="text-xs leading-relaxed text-[#1C1917]/80 border-t border-[#141210]/10 pt-4">
                    {camp.editorialStory}
                  </p>
                </div>

                <div className="space-y-5 pt-2">
                  {matchedProducts.length > 0 && (
                    <div className="grid grid-cols-4 gap-2">
                      {matchedProducts.slice(0, 4).map((p) => (
                        <Link
                          key={p.slug}
                          to={localizePath(`/product/${p.slug}`)}
                          className="block aspect-[3/4] bg-[#F3EDE2] overflow-hidden border border-[#141210]/10 hover:border-[#9C7E52] transition-colors"
                          title={p.name}
                        >
                          <SafeImage
                            src={p.images[0]}
                            alt={p.name}
                            className="w-full h-full object-cover object-top"
                          />
                        </Link>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-4">
                    <Link
                      to={localizePath(`/campaigns/${camp.slug}`)}
                      className="inline-flex items-center gap-3 px-6 py-3.5 bg-[#0F0E0D] text-[#FAF7F2] text-xs tracking-[0.2em] uppercase hover:bg-[#9C7E52] transition-colors"
                    >
                      <span>Enter Campaign</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    {camp.isPrivePreview && (
                      <Link
                        to={localizePath("/prive")}
                        className="inline-flex items-center gap-2 px-5 py-3.5 border border-[#141210]/20 text-xs tracking-[0.18em] uppercase text-[#141210] hover:border-[#9C7E52]"
                      >
                        Request Private Preview
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
};

export const CampaignDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { storefront, loading, error, refreshStorefront, localize, localizePath, trackEvent } = useStore();
  const [typeFilter, setTypeFilter] = useState<"all" | "abaya" | "kaftan">("all");

  const campaign = useMemo(
    () => storefront?.collectionCampaigns.find((c) => c.slug === slug) || null,
    [storefront, slug]
  );

  useEffect(() => {
    if (slug) {
      trackEvent("collection_view", { collectionSlug: slug });
    }
  }, [slug, trackEvent]);

  const campaignProducts = useMemo(() => {
    if (!storefront || !campaign) return [];
    const bySlug = new Map(storefront.products.map((p) => [p.slug, p]));
    return campaign.productSlugs
      .map((s) => bySlug.get(s))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
  }, [storefront, campaign]);

  const filtered = useMemo(() => {
    if (typeFilter === "all") return campaignProducts;
    return campaignProducts.filter((p) => p.collectionType === typeFilter);
  }, [campaignProducts, typeFilter]);

  const hasAbayas = campaignProducts.some((p) => p.collectionType === "abaya");
  const hasKaftans = campaignProducts.some((p) => p.collectionType === "kaftan");

  if (loading && !storefront) {
    return (
      <div className="min-h-[60vh] max-w-[1440px] mx-auto px-6 py-16">
        <div className="h-[380px] bg-[#F3EDE2] animate-pulse" />
      </div>
    );
  }

  if (error || !storefront) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-6 text-center space-y-4">
        <p className="font-serif text-3xl text-[#141210]">Unable to Load Campaign</p>
        <p className="text-sm text-[#6B6257] max-w-md">{error || "The Maison Shamima catalogue could not be reached right now."}</p>
        <button
          type="button"
          onClick={() => void refreshStorefront()}
          className="px-6 py-3 bg-[#0F0E0D] text-[#FAF7F2] text-xs tracking-[0.2em] uppercase cursor-pointer"
        >
          Retry Loading Campaign
        </button>
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-6 text-center space-y-4">
        <p className="font-serif text-3xl text-[#141210]">Campaign Not Found</p>
        <Link
          to={localizePath("/campaigns")}
          className="px-6 py-3 bg-[#0F0E0D] text-[#FAF7F2] text-xs tracking-[0.2em] uppercase"
        >
          View All Campaigns
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#FAF7F2] min-h-screen">
      {/* Editorial Full-Bleed Campaign Hero */}
      <section className="relative min-h-[420px] sm:min-h-[480px] lg:h-[min(68vh,660px)] bg-[#0F0E0D] text-[#FAF7F2] overflow-hidden flex items-end">
        <picture className="absolute inset-0 w-full h-full block">
          <source
            media="(max-width: 1023px)"
            srcSet={campaignProducts[0]?.images[0] || campaign.heroImage || "/src/assets/images/maison_model_banner_1796404218737.jpg"}
          />
          <img
            src={campaign.heroImage || campaignProducts[0]?.images[0] || "/src/assets/images/maison_model_banner_1796404218737.jpg"}
            alt={localize(campaign.titleI18n, campaign.title)}
            className="w-full h-full object-cover object-top lg:object-[center_18%]"
          />
        </picture>
        <div className="absolute inset-0 bg-gradient-to-t from-[#0F0E0D] via-[#0F0E0D]/40 to-[#0F0E0D]/20" />
        <div className="relative z-10 w-full max-w-[1440px] mx-auto px-6 sm:px-10 pb-12 sm:pb-16 space-y-4">
          <div className="flex flex-wrap items-center gap-4 text-[11px] tracking-[0.24em] uppercase text-[#C2A477]">
            <Link to={localizePath("/campaigns")} className="hover:underline">
              Collection Campaigns
            </Link>
            <span>/</span>
            <span>{localize(campaign.titleI18n, campaign.title)}</span>
          </div>
          <h1 className="font-serif text-4xl sm:text-6xl font-light tracking-tight max-w-3xl">
            {localize(campaign.titleI18n, campaign.title)}
          </h1>
          <p className="text-sm sm:text-base text-[#FAF7F2]/85 max-w-2xl leading-relaxed">
            {localize(campaign.subtitleI18n, campaign.subtitle)}
          </p>
        </div>
      </section>

      {/* Campaign Story & Craft Chapter */}
      <section className="max-w-[1440px] mx-auto px-6 sm:px-10 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center border-b border-[#141210]/10">
        <div className="lg:col-span-7 space-y-5">
          <p className="text-[11px] tracking-[0.22em] uppercase text-[#9C7E52]">
            Editorial Narrative
          </p>
          <p className="font-serif text-2xl sm:text-3xl text-[#141210] leading-snug">
            {campaign.editorialStory}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-[#141210]/10 text-xs">
            <div>
              <p className="uppercase tracking-[0.16em] text-[#9C7E52] mb-1">House Inspiration</p>
              <p className="text-[#1C1917]/80 leading-relaxed">{campaign.inspirationNote}</p>
            </div>
            <div>
              <p className="uppercase tracking-[0.16em] text-[#9C7E52] mb-1">Artisanal Discipline</p>
              <p className="text-[#1C1917]/80 leading-relaxed">{campaign.craftFocus}</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 aspect-[4/3] bg-[#F3EDE2] overflow-hidden border border-[#141210]/10">
          <SafeImage
            src={campaign.secondaryImage || campaign.heroImage}
            alt={`${campaign.title} detail`}
            className="w-full h-full object-cover object-top"
          />
        </div>
      </section>

      {/* Assigned Curated Pieces Grid */}
      <section className="max-w-[1440px] mx-auto px-6 sm:px-10 py-14 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#141210]/10 pb-5">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl text-[#141210]">
              Featured in This Edit
            </h2>
            <p className="text-xs text-[#6B6257] mt-1 tabular-nums">
              {filtered.length} authentic atelier creation{filtered.length === 1 ? "" : "s"}
            </p>
          </div>

          {hasAbayas && hasKaftans && (
            <div className="flex items-center gap-2 text-xs">
              {(["all", "abaya", "kaftan"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTypeFilter(mode)}
                  className={`px-4 py-2 border uppercase tracking-[0.16em] cursor-pointer transition-colors ${
                    typeFilter === mode
                      ? "bg-[#0F0E0D] text-[#FAF7F2] border-[#0F0E0D]"
                      : "bg-white text-[#141210] border-[#141210]/15 hover:border-[#9C7E52]"
                  }`}
                >
                  {mode === "all" ? "All Silhouettes" : mode === "abaya" ? "Abayas" : "Kaftans"}
                </button>
              ))}
            </div>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 text-center bg-white border border-[#141210]/10 p-8">
            <p className="text-sm text-[#6B6257]">
              Pieces in this collection can be curated directly through the Admin Control Centre.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-12 lg:gap-x-10 lg:gap-y-14">
            {filtered.map((p) => (
              <ProductCard key={p.slug} product={p} variant={p.collectionType} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
