import React, { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { LANGUAGE_META } from "../i18n/translations";
import { buildLocalizedPath, stripLangPrefix, useStore } from "../context/StoreContext";

interface SeoProps {
  title?: string;
  description?: string;
  image?: string;
  productJsonLd?: Record<string, unknown>;
  breadcrumbs?: Array<{ name: string; path: string }>;
  faqItems?: Array<{ question: string; answer: string }>;
}

export const SeoManager: React.FC<SeoProps> = ({
  title,
  description,
  image,
  productJsonLd,
  breadcrumbs,
  faqItems,
}) => {
  const location = useLocation();
  const { language, storefront } = useStore();

  useEffect(() => {
    const defaultTitle =
      language === "ar"
        ? "ميزون شميمة — فنّ الأزياء المحتشمة الراقية"
        : "MAISON SHAMIMA — The Art of Modest Couture";
    const finalTitle = title ? `${title} | MAISON SHAMIMA` : defaultTitle;
    const finalDesc =
      description ||
      (language === "ar"
        ? "دار أزياء عالمية متخصصة في العبايات الفاخرة المطرزة يدوياً، عبايات الدانتيل الكريستالي، عبايات العروس والتفصيل الخاص."
        : "International luxury abaya couture house specialising in hand-beaded abayas, crystal lace abayas, collar & coat abayas, bridal abayas, and bespoke couture.");

    document.title = finalTitle;

    const setMeta = (selector: string, attr: "name" | "property", key: string, content: string) => {
      let el = document.head.querySelector(selector) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.content = content;
    };

    setMeta('meta[name="description"]', "name", "description", finalDesc);
    setMeta('meta[property="og:title"]', "property", "og:title", finalTitle);
    setMeta('meta[property="og:description"]', "property", "og:description", finalDesc);
    setMeta('meta[name="twitter:title"]', "name", "twitter:title", finalTitle);
    setMeta('meta[name="twitter:description"]', "name", "twitter:description", finalDesc);

    const origin = window.location.origin;
    const { cleanPath } = stripLangPrefix(location.pathname);
    const canonicalHref = `${origin}${buildLocalizedPath(cleanPath, language)}`;
    setMeta('meta[property="og:url"]', "property", "og:url", canonicalHref);

    const resolvedImg = image || "/src/assets/images/hero_main_desktop_1796655988385.jpg";
    const absImg = resolvedImg.startsWith("http") ? resolvedImg : `${origin}${resolvedImg}`;
    setMeta('meta[property="og:image"]', "property", "og:image", absImg);
    setMeta('meta[name="twitter:image"]', "name", "twitter:image", absImg);

    // Canonical link
    let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalHref;

    // Alternate hreflang links
    document.head.querySelectorAll('link[rel="alternate"][data-ms-hreflang="1"]').forEach((n) => n.remove());
    for (const meta of LANGUAGE_META) {
      const link = document.createElement("link");
      link.rel = "alternate";
      link.hreflang = meta.hreflang;
      link.href = `${origin}${buildLocalizedPath(cleanPath, meta.code)}`;
      link.setAttribute("data-ms-hreflang", "1");
      document.head.appendChild(link);
    }
    const xDefault = document.createElement("link");
    xDefault.rel = "alternate";
    xDefault.hreflang = "x-default";
    xDefault.href = `${origin}${buildLocalizedPath(cleanPath, "en")}`;
    xDefault.setAttribute("data-ms-hreflang", "1");
    document.head.appendChild(xDefault);

    // Structured data JSON-LD (Organization, WebSite, BreadcrumbList, Product)
    document.head.querySelectorAll('script[data-ms-jsonld="1"]').forEach((n) => n.remove());

    const schemas: Record<string, unknown>[] = [
      {
        "@context": "https://schema.org",
        "@type": "Organization",
        name: "MAISON SHAMIMA",
        alternateName: "شَمِيمَة",
        slogan: "THE ART OF MODEST COUTURE.",
        url: origin,
        email: storefront?.contact?.email || "concierge@maisonshamima.com",
        telephone: storefront?.contact?.phone || "+91 88281 54785",
        sameAs: [
          storefront?.contact?.instagramUrl || "https://instagram.com/maisonshamima",
          storefront?.contact?.tiktokUrl || "https://tiktok.com/@maisonshamima",
        ],
      },
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "MAISON SHAMIMA",
        url: origin,
        inLanguage: language,
      },
    ];

    if (breadcrumbs && breadcrumbs.length > 0) {
      schemas.push({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbs.map((b, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: b.name,
          item: `${origin}${buildLocalizedPath(b.path, language)}`,
        })),
      });
    }

    if (productJsonLd) {
      schemas.push({
        "@context": "https://schema.org",
        ...productJsonLd,
      });
    }

    if (faqItems && faqItems.length > 0) {
      schemas.push({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqItems.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      });
    }

    for (const schema of schemas) {
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.setAttribute("data-ms-jsonld", "1");
      script.textContent = JSON.stringify(schema);
      document.head.appendChild(script);
    }
  }, [title, description, image, productJsonLd, breadcrumbs, faqItems, location.pathname, language, storefront]);

  return null;
};
