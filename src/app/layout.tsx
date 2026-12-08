import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Itim } from "next/font/google";
import { getServerSession } from "next-auth";
import type { ReactNode } from "react";
import { ChatAssistant } from "@/components/chat/ChatAssistant";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { Navbar } from "@/components/layout/Navbar";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { ProgressProvider } from "@/components/providers/ProgressProvider";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { PageTransition } from "@/components/ui/PageTransition";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/constants";
import { authOptions } from "@/server/auth/options";
import "./globals.css";

const bodyFont = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

const displayFont = Itim({
  subsets: ["latin", "vietnamese"],
  weight: ["400"],
  variable: "--font-display",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#F59E0B",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: { default: `${SITE_NAME} — ${SITE_TAGLINE}`, template: `%s | ${SITE_NAME}` },
  description:
    "Nền tảng học tiếng Anh chuẩn CEFR A1 đến B2 với dữ liệu CEFR-J, phát âm IPA từ CMUdict, Flashcard, SRS, Ngữ pháp và Đấu trí từ vựng.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: SITE_NAME,
  },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const session = await getServerSession(authOptions);

  return (
    <html lang="vi" className={`${bodyFont.variable} ${displayFont.variable}`} suppressHydrationWarning>
      <body className="graph-paper flex min-h-screen flex-col">
        <AuthProvider session={session}>
          <ThemeProvider>
            <ProgressProvider>
              <Navbar />
              <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 sm:pt-8 lg:pb-10">
                <PageTransition>{children}</PageTransition>
              </main>
              <Footer />
              <MobileBottomNav />
              <ChatAssistant />
            </ProgressProvider>
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
