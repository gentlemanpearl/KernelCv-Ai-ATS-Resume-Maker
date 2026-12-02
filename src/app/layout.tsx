import type { Metadata } from "next";
import { GoogleAnalytics, GoogleTagManager } from "@next/third-parties/google";
import "./globals.css";
import { Providers } from "@/components/Providers";

// System font variables for resilient offline and containerized builds
const geistSans = { variable: "--font-geist-sans" };
const geistMono = { variable: "--font-geist-mono" };

export const metadata: Metadata = {
  title: "KernelCV - Core ATS Resume Engine",
  description: "Build ATS-proof, single-column resumes with high-signal AI guidance. Engineered for 99% parse rate across Workday, Greenhouse, and Lever.",
  keywords: "KernelCV, resume builder, single-column resume, ATS optimization, software engineer resume, developer CV",
  authors: [{ name: "KernelCV Team" }],
  openGraph: {
    title: "KernelCV - Core ATS Resume Engine",
    description: "Build ATS-proof, single-column resumes with high-signal AI guidance. Engineered for 99% parse rate across Workday, Greenhouse, and Lever.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gtmId = (process.env.NEXT_PUBLIC_GTM_ID || "").trim();
  const hasValidGtmId = /^GTM-[A-Z0-9]+$/i.test(gtmId) && gtmId.toUpperCase() !== "GTM-XXXXXXX";
  const gaId = (
    process.env.NEXT_PUBLIC_GA_ID ||
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ||
    ""
  ).trim();
  const hasValidGaId = /^G-[A-Z0-9]+$/i.test(gaId) && gaId.toUpperCase() !== "G-XXXXXXXXXX";

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var saved = localStorage.getItem('kernelcv_theme_preference');
                  var isDark = saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches);
                  if (isDark) {
                    document.documentElement.classList.add('dark');
                    document.documentElement.setAttribute('data-theme', 'dark');
                    document.documentElement.style.colorScheme = 'dark';
                  } else {
                    document.documentElement.classList.remove('dark');
                    document.documentElement.setAttribute('data-theme', 'light');
                    document.documentElement.style.colorScheme = 'light';
                  }
                } catch(e) {}
              })();
            `,
          }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <Providers>
          {children}
        </Providers>
      </body>
      {hasValidGtmId ? (
        <GoogleTagManager gtmId={gtmId} />
      ) : hasValidGaId ? (
        <GoogleAnalytics gaId={gaId} />
      ) : null}
    </html>
  );
}
