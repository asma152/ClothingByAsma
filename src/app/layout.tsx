import type { Metadata } from "next";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import { CartProvider } from "@/components/store/CartProvider";
import { FavoritesProvider } from "@/components/store/FavoritesProvider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export function generateMetadata(): Metadata {
  const description = "Hoodies et pièces personnalisées, conçus en Tunisie. Choisis ta coupe, ta couleur et ton style.";
  const brandLine = "Streetwear tunisien, fait pour ton style.";

  return {
    metadataBase: process.env.NEXT_PUBLIC_SITE_URL
      ? new URL(process.env.NEXT_PUBLIC_SITE_URL)
      : undefined,
    title: {
      default: "Clothing by Asma | Ton style, à ta façon",
      template: "%s | Clothing by Asma",
    },
    description,
    applicationName: "Clothing by Asma",
    openGraph: {
      type: "website",
      siteName: "Clothing by Asma",
      title: "Clothing by Asma | Ton style, à ta façon",
      description: brandLine,
      locale: "fr_TN",
    },
    twitter: {
      card: "summary_large_image",
      title: "Clothing by Asma | Ton style, à ta façon",
      description: brandLine,
    },
    robots: { index: true, follow: true },
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr-TN"
      className={[geistSans.variable, geistMono.variable, "h-full antialiased"].join(" ")}
    >
      <body className="min-h-full flex flex-col">
        <CartProvider>
          <FavoritesProvider>{children}</FavoritesProvider>
        </CartProvider>
        <Script
          id="locale-document-language"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html:
              "try{var l=document.cookie.match(/(?:^|;\\s*)cba-locale=(en|fr)(?:;|$)/);document.documentElement.lang=l&&l[1]==='en'?'en':'fr-TN'}catch{}",
          }}
        />
      </body>
    </html>
  );
}
