import type { Metadata } from "next";
import ClientLayout from "@/app/clientlayout";
import { Analytics } from "@vercel/analytics/next";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { ToastProvider } from "@/components/ui/Toast";
import { StoreProvider } from "@/store/StoreProvider";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Lora, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

// Editorial serif for titles and headers, crisp sans for UI and body copy
const lora = Lora({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-lora",
});
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "Book Shelf",
  description: "Track, review, and discover books with Book Shelf.",
  icons: {
    icon: [
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
      { url: "/icon.png", type: "image/png", sizes: "32x32" },
    ],
    apple: [{ url: "/apple-icon.png", type: "image/png", sizes: "180x180" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${lora.variable} ${jakarta.variable} min-h-dvh`}
    >
      <head>
       <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cairo+Play:wght@200..1000&family=Montserrat+Alternates:ital,wght@0,100;0,200;0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,100;1,200;1,300;1,400;1,500;1,600;1,700;1,800;1,900&family=Montserrat:ital,wght@0,100..900;1,100..900&family=Rubik+Storm&family=Science+Gothic:wght@100..900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="flex min-h-dvh flex-col font-sans">
        <StoreProvider>
          <ThemeProvider>
            <ToastProvider>
              <ClientLayout>{children}</ClientLayout>
            </ToastProvider>
          </ThemeProvider>
        </StoreProvider>
        {process.env.NEXT_PUBLIC_VERCEL_ENV ? <Analytics /> : null}
        {process.env.NEXT_PUBLIC_VERCEL_ENV ? <SpeedInsights /> : null}
      </body>
    </html>
  );
}
