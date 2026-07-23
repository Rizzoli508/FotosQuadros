import { useEffect, useState } from "react";
import Header from "./components/Header";
import Hero from "./components/Hero";
import HowItWorks from "./components/HowItWorks";
import Examples from "./components/Examples";
import FamilyMoments from "./components/FamilyMoments";
import WhyUs from "./components/WhyUs";
import FAQ from "./components/FAQ";
import Footer from "./components/Footer";
import Funnel from "./components/Funnel";
import UploadMorePhotos from "./components/UploadMorePhotos";

export default function App() {
  const [hash, setHash] = useState(window.location.hash);

  useEffect(() => {
    const onHash = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  if (hash.startsWith("#enviar-fotos")) {
    const orderId = new URLSearchParams(hash.split("?")[1] || "").get("orderId");
    if (orderId) return <UploadMorePhotos orderId={orderId} />;
  }

  if (hash.startsWith("#criar")) {
    const promoCode = new URLSearchParams(hash.split("?")[1] || "").get("promo");
    return (
      <Funnel
        promoCode={promoCode}
        onExit={() => {
          window.location.hash = "";
        }}
      />
    );
  }

  if (hash === "#final") {
    return (
      <Funnel
        initialStep="checkout"
        onExit={() => {
          window.location.hash = "";
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-cream">
      <Header />
      <Hero />
      <HowItWorks />
      <Examples />
      <FamilyMoments />
      <WhyUs />
      <FAQ />
      <Footer />
    </div>
  );
}
