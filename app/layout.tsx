import type { Metadata } from "next";
import { Onest, Unbounded } from "next/font/google";
import { cookies } from "next/headers";
import Link from "next/link";
import { Nav } from "@/components/Nav";
import { Snow } from "@/components/Snow";
import { Star } from "@/components/Star";
import { TutorLink } from "@/components/TutorLink";
import { getText } from "@/lib/i18n";
import "./globals.css";

const onest = Onest({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-onest" });
const unbounded = Unbounded({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-unbounded" });
export const metadata: Metadata = { title: { default: "Wonders", template: "%s · Wonders" }, description: "English, Uzbek and Russian dictionary" };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { locale, t } = await getText();
  const jar = await cookies();
  const theme = jar.get("theme")?.value === "dark" ? "dark" : "light";
  const size = Math.min(130, Math.max(90, Number(jar.get("size")?.value) || 100));
  return (
    <html lang={locale} data-theme={theme} className={`${onest.variable} ${unbounded.variable}`} style={{ fontSize: `${size}%` }}>
      <body className="min-h-dvh font-sans antialiased">
        {jar.get("snow")?.value !== "off" && <Snow dark={theme === "dark"} />}
        <aside className="pinned fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-card px-1 pb-[env(safe-area-inset-bottom)] lg:inset-y-0 lg:right-auto lg:w-68 lg:flex-col lg:border-t-0 lg:border-r lg:p-5">
          <Link href="/" className="mb-8 hidden items-center gap-3 px-2 pt-2 font-display text-xl font-bold lg:flex"><Star className="size-10 transition-transform duration-700 hover:rotate-90" />Wonders</Link>
          <Nav links={[{ href: "/", label: t.home, icon: "house" }, { href: "/library", label: t.mine, icon: "books" }, { href: "/search", label: t.search, icon: "magnifying-glass" }, { href: "/journey", label: t.journey, icon: "map-trifold" }, { href: "/profile", label: t.profile, icon: "user-circle" }]} />
          <TutorLink title={t.tutor} text={t.tutorAsk} />
        </aside>
        <main className="pb-24 lg:pb-10 lg:pl-68"><div className="mx-auto w-full max-w-[70rem] px-4 pt-5 sm:px-8 sm:pt-8">{children}</div></main>
      </body>
    </html>
  );
}
