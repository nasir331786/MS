import React, { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { StoreProvider } from "./context/StoreContext";
import { AnnouncementBar } from "./components/AnnouncementBar";
import { SiteHeader } from "./components/SiteHeader";
import { BagDrawer } from "./components/BagDrawer";
import { SiteFooter } from "./components/SiteFooter";
import { ConciergeFloat } from "./components/ConciergeFloat";
import { AtelierPreferencesModal } from "./components/AtelierPreferencesModal";
import { HomePage } from "./pages/HomePage";
import { CollectionPage } from "./pages/CollectionPage";
import { KaftanCollectionPage } from "./pages/KaftanCollectionPage";
import { ProductDetailPage } from "./pages/ProductDetailPage";
import { BagPage, CheckoutPage } from "./pages/BagAndCheckoutPage";
import { BespokePage } from "./pages/BespokePage";
import {
  AccountPage,
  ContactPage,
  EditorialArticlePage,
  OurHousePage,
  PolicyPage,
  TrackOrderPage,
  WorldwideShippingPage,
} from "./pages/InfoAndPolicyPages";
import { CampaignsIndexPage, CampaignDetailPage } from "./pages/CampaignsPage";
import { MaisonPrivePage } from "./pages/MaisonPrivePage";
import { WholesalePage } from "./pages/WholesalePage";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const StorefrontLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#141210] overflow-x-clip">
    <AnnouncementBar />
    <SiteHeader />
    <main className="flex-1">{children}</main>
    <SiteFooter />
    <BagDrawer />
    <AtelierPreferencesModal />
    <ConciergeFloat />
  </div>
);

const StorefrontRoutes: React.FC = () => (
  <Routes>
    <Route path="/" element={<StorefrontLayout><HomePage /></StorefrontLayout>} />
    <Route path="/collection" element={<StorefrontLayout><CollectionPage mode="all" /></StorefrontLayout>} />
    <Route path="/shop" element={<StorefrontLayout><CollectionPage mode="all" /></StorefrontLayout>} />
    <Route path="/new-arrivals" element={<StorefrontLayout><CollectionPage mode="new" /></StorefrontLayout>} />
    <Route path="/collections/:slug" element={<StorefrontLayout><CollectionPage mode="category" /></StorefrontLayout>} />
    <Route path="/kaftans" element={<StorefrontLayout><KaftanCollectionPage mode="all" /></StorefrontLayout>} />
    <Route path="/kaftan-collection" element={<StorefrontLayout><KaftanCollectionPage mode="all" /></StorefrontLayout>} />
    <Route path="/kaftans/:slug" element={<StorefrontLayout><KaftanCollectionPage mode="category" /></StorefrontLayout>} />
    <Route path="/campaigns" element={<StorefrontLayout><CampaignsIndexPage /></StorefrontLayout>} />
    <Route path="/campaigns/:slug" element={<StorefrontLayout><CampaignDetailPage /></StorefrontLayout>} />
    <Route path="/prive" element={<StorefrontLayout><MaisonPrivePage /></StorefrontLayout>} />
    <Route path="/wholesale" element={<StorefrontLayout><WholesalePage /></StorefrontLayout>} />
    <Route path="/product/:slug" element={<StorefrontLayout><ProductDetailPage /></StorefrontLayout>} />
    <Route path="/bespoke" element={<StorefrontLayout><BespokePage /></StorefrontLayout>} />
    <Route path="/our-house" element={<StorefrontLayout><OurHousePage /></StorefrontLayout>} />
    <Route path="/our-story" element={<StorefrontLayout><OurHousePage /></StorefrontLayout>} />
    <Route path="/journal/:slug" element={<StorefrontLayout><EditorialArticlePage /></StorefrontLayout>} />
    <Route path="/contact" element={<StorefrontLayout><ContactPage /></StorefrontLayout>} />
    <Route path="/worldwide-shipping" element={<StorefrontLayout><WorldwideShippingPage /></StorefrontLayout>} />
    <Route path="/shipping-returns" element={<StorefrontLayout><WorldwideShippingPage /></StorefrontLayout>} />
    <Route path="/returns" element={<StorefrontLayout><PolicyPage policyKey="returns_exchanges" /></StorefrontLayout>} />
    <Route path="/privacy" element={<StorefrontLayout><PolicyPage policyKey="privacy" /></StorefrontLayout>} />
    <Route path="/terms" element={<StorefrontLayout><PolicyPage policyKey="terms" /></StorefrontLayout>} />
    <Route path="/payment-information" element={<StorefrontLayout><PolicyPage policyKey="payment_info" /></StorefrontLayout>} />
    <Route path="/size-guide" element={<StorefrontLayout><PolicyPage policyKey="size_guide" /></StorefrontLayout>} />
    <Route path="/product-care" element={<StorefrontLayout><PolicyPage policyKey="product_care" /></StorefrontLayout>} />
    <Route path="/bag" element={<StorefrontLayout><BagPage /></StorefrontLayout>} />
    <Route path="/checkout" element={<StorefrontLayout><CheckoutPage /></StorefrontLayout>} />
    <Route path="/track-order" element={<StorefrontLayout><TrackOrderPage /></StorefrontLayout>} />
    <Route path="/account" element={<StorefrontLayout><AccountPage /></StorefrontLayout>} />
    <Route path="*" element={<StorefrontLayout><HomePage /></StorefrontLayout>} />
  </Routes>
);

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <StoreProvider>
        <Routes>
          <Route path="/admin/*" element={<AdminDashboardPage />} />
          <Route path="/ar/*" element={<StorefrontRoutes />} />
          <Route path="/fr/*" element={<StorefrontRoutes />} />
          <Route path="/es/*" element={<StorefrontRoutes />} />
          <Route path="/it/*" element={<StorefrontRoutes />} />
          <Route path="/de/*" element={<StorefrontRoutes />} />
          <Route path="/*" element={<StorefrontRoutes />} />
        </Routes>
      </StoreProvider>
    </BrowserRouter>
  );
}
