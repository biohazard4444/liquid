import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Hero } from "@/components/sections/Hero";
import { Services } from "@/components/sections/Services";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { ContactCTA } from "@/components/sections/ContactCTA";

export const metadata: Metadata = {
  alternates: { canonical: "https://liquid-clean.ru" },
};

export default function HomePage() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <HowItWorks />
        <Services />
        <ContactCTA />
      </main>
      <Footer />
    </>
  );
}
