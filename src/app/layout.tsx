import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { AuthProvider } from "@/components/auth-provider";
import { CartProvider } from "@/components/cart-provider";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { ShopInsightsConsent } from "@/components/shop-insights-consent";
import { BackToTop } from "@/components/ui/back-to-top";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Fynnestlady Skincare",
  description: "Your Skin. Your Needs. Your Fynnest Glow.",
  icons: {
    icon: "/logo.jpeg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <AuthProvider>
      <html lang="en-GH" className={outfit.variable}>
        <body
          className={`${outfit.className} flex min-h-[100vh] flex-col bg-white font-sans text-[#111111] antialiased`}
        >
          <a className="skip-link" href="#main-content">
            Skip to main content
          </a>
          <CartProvider>
            <Suspense
              fallback={
                <div
                  className="h-20 bg-black"
                  aria-hidden="true"
                />
              }
            >
              <Header />
            </Suspense>
            <main id="main-content" tabIndex={-1} className="flex-1 bg-white">
              {children}
            </main>
            <Footer />
            <ShopInsightsConsent />
            <BackToTop />
          </CartProvider>
        </body>
      </html>
    </AuthProvider>
  );
}
