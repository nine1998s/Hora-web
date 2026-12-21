import type { Metadata, Viewport } from "next";
import { Charm, Cormorant_Garamond, IBM_Plex_Sans_Thai, Noto_Sans_Thai, Sarabun } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { BRAND, getSiteUrl } from "@/lib/config";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const ibmThai = IBM_Plex_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-thai",
  display: "swap",
});

const notoThai = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-noto-thai",
  display: "swap",
});

const charm = Charm({
  subsets: ["thai", "latin"],
  weight: ["700"],
  variable: "--font-charm",
  display: "swap",
});

const sarabun = Sarabun({
  subsets: ["thai", "latin"],
  weight: ["400", "700"],
  variable: "--font-sarabun",
  display: "swap",
});

const siteUrl = getSiteUrl();

export const viewport: Viewport = {
  themeColor: "#10182C",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${BRAND.nameEn} (${BRAND.nameTh}) — สตูดิโอโหราศาสตร์ไทยร่วมสมัย`,
    template: `%s | ${BRAND.nameEn} (${BRAND.nameTh})`,
  },
  description:
    "ARMKANGHORA (โหรทายหนู) บริการให้คำปรึกษาโหราศาสตร์ไทย ดวงยามโหรทายหนู วิเคราะห์พื้นดวงลัคนาราศี ดวงจรรายปี และบทความความรู้โหราศาสตร์เพื่อการเข้าใจตนเองอย่างมีจริยธรรม",
  keywords: [
    "ARMKANGHORA",
    "โหรทายหนู",
    "โหราศาสตร์ไทย",
    "ดูดวงไทย",
    "ดวงยาม",
    "ลัคนาราศี",
    "ฤกษ์ยามมงคล",
    "Thai astrology",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "th_TH",
    url: siteUrl,
    siteName: `${BRAND.nameEn} (${BRAND.nameTh})`,
    title: `${BRAND.nameEn} (${BRAND.nameTh}) — สตูดิโอโหราศาสตร์ไทยร่วมสมัย`,
    description:
      "อ่านจังหวะแห่งดวงดาว เพื่อเข้าใจตัวตนอย่างลึกซึ้ง โดย ARMKANGHORA (โหรทายหนู)",
    images: [
      {
        url: "/images/hero/celestial-sphere.jpg",
        width: 1408,
        height: 768,
        alt: "ARMKANGHORA โหรทายหนู — สตูดิโอโหราศาสตร์ไทยร่วมสมัย",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND.nameEn} (${BRAND.nameTh})`,
    description: "สตูดิโอโหราศาสตร์ไทยร่วมสมัย ดวงยามโหรทายหนู และคำปรึกษาเฉพาะบุคคล",
    images: ["/images/hero/celestial-sphere.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="th"
      className={`${cormorant.variable} ${ibmThai.variable} ${notoThai.variable} ${charm.variable} ${sarabun.variable}`}
    >
      <body className="min-h-dvh bg-navy text-cream antialiased selection:bg-gold/30 selection:text-cream">
        <a
          href="#main-content"
          className="visually-hidden fixed top-3 left-3 z-[100] rounded-md bg-gold px-4 py-2 text-sm font-semibold text-navy shadow-lg"
        >
          ข้ามไปยังเนื้อหาหลัก
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
