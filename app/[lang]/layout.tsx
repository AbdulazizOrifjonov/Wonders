import type { Metadata, Viewport } from "next";
import { Onest } from "next/font/google";
import Link from "next/link";
import { Away } from "@/components/Away";
import { Calls } from "@/components/Calls";
import { Fresh } from "@/components/Fresh";
import { Nav } from "@/components/Nav";
import { Snow } from "@/components/Snow";
import { Between } from "@/components/Between";
import { Star } from "@/components/Star";
import { TutorLink } from "@/components/TutorLink";
import { WordHost } from "@/components/WordHost";
import { getText } from "@/lib/i18n";
import { INTRO } from "@/lib/intro";
import { LANGS } from "@/lib/text";
import { wordTexts } from "@/lib/names";
import "../globals.css";

// Only the Latin letters are sent ahead. The others (Russian, rare signs) are in the style sheet too, and the browser fetches them when a page needs them.
const onest = Onest({ subsets: ["latin"], variable: "--font-onest" });
export const metadata: Metadata = { title: { default: "Wonders", template: "%s · Wonders" }, description: "English, Uzbek and Russian dictionary",
  icons: { icon: [{ url: "/app/icon-48.png?v=3", sizes: "48x48" }, { url: "/app/icon-192.png?v=3", sizes: "192x192" }], apple: "/app/apple-180.png?v=3" }, appleWebApp: { capable: true, title: "Wonders", statusBarStyle: "black-translucent" } };
/** The page reaches behind the notch and the rounded corners; --up and --down in globals.css keep the content clear of them. */
export const viewport: Viewport = { viewportFit: "cover" }; // the colour of the bar above the page: lib/look.ts
/** Every page is made ahead of time in each language, so it lies ready near the visitor and the menu loads it before it is pressed. */
export const generateStaticParams = () => LANGS.map((lang) => ({ lang }));
/** Reads the cookies of lib/look.ts and dresses the page. */
const LOOK = `(w=>{const c=n=>(document.cookie.match("(?:^|; )"+n+"=([^;]*)")||[])[1],d=document.documentElement;w.look=()=>{const k=c("theme")==="dark",s=Math.min(130,Math.max(90,+c("size")||100));d.dataset.theme=k?"dark":"light";d.style.fontSize=s+"%";let m=document.querySelector("meta[name=theme-color]");if(!m){m=document.createElement("meta");m.name="theme-color";document.head.append(m)}m.content=k?"#14306f":"#a4c3fb";return{dark:k,size:s,snow:c("snow")!=="off"}};w.look()})(window);`;
/** Runs before the page wakes up: the look of the page, then the offer to install, which may come earlier than the page is ready (components/Install.tsx). */
const APP = `${LOOK}addEventListener("beforeinstallprompt",e=>{e.preventDefault();window.installAsk=e;dispatchEvent(new Event("installask"))});addEventListener("appinstalled",()=>{window.installAsk=null;try{localStorage.setItem("install","done")}catch{}dispatchEvent(new Event("installask"))});${process.env.NODE_ENV === "production" ? `if("serviceWorker"in navigator)addEventListener("load",()=>{const s=navigator.serviceWorker,ask=()=>s.ready.then(r=>r.active&&r.active.postMessage("fresh"));s.register("/sw.js").then(ask,()=>{});document.addEventListener("visibilitychange",()=>{document.hidden||ask()})})` : ""}`;

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { locale, t } = await getText();
  return (
    <html lang={locale} className={onest.variable} suppressHydrationWarning /* lib/look.ts sets the theme and the size of the text */>
      <body className="min-h-dvh font-sans antialiased">
        <div id="intro" aria-hidden hidden suppressHydrationWarning dangerouslySetInnerHTML={{ __html: "" }} />
        <script dangerouslySetInnerHTML={{ __html: APP + INTRO }} />
        <Snow />
        <aside className="pinned fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-card px-[max(.25rem,var(--side))] pb-[var(--down)] lg:inset-y-0 lg:right-auto lg:w-68 lg:flex-col lg:border-t-0 lg:border-r lg:p-5">
          <Link href="/home" className="mb-8 hidden items-center gap-3 px-2 pt-2 text-xl font-bold lg:flex"><Star className="size-10 transition-transform duration-700 hover:rotate-90" />Wonders</Link>
          <Nav tip={t.pocketAsk} links={[{ href: "/home", label: t.home, icon: "house" }, { href: "/library", label: t.mine, icon: "books" }, { href: "/search", label: t.search, icon: "magnifying-glass" }, { href: "/battle", label: t.battle, icon: "swords" }, { href: "/journey", label: t.journey, icon: "map-trifold", wide: true }, { href: "/profile", label: t.profile, icon: "user-circle" }]} />
          <TutorLink title={t.tutor} text={t.tutorAsk} />
        </aside>
        <main className="pt-[var(--up)] pb-[calc(6rem+var(--down))] lg:pb-10 lg:pl-68"><div className="mx-auto w-full max-w-[70rem] px-[max(1rem,var(--side))] pt-5 sm:px-[max(2rem,var(--side))] sm:pt-8"><Away pocket={t.awayPocket} plain={t.awayPlain} /><Between><WordHost t={wordTexts(t)} locale={locale}>{children}</WordHost></Between></div></main>
        <Calls t={{ battle: t.battle, callsYou: t.callsYou, joinGo: t.joinGo, refuse: t.refuse, wordsCount: t.wordsCount, mixed: t.mixed, goBack: t.goBack, goBackGo: t.goBackGo }} />
        <Fresh text={t.freshReady} go={t.freshGo} />
      </body>
    </html>
  );
}
