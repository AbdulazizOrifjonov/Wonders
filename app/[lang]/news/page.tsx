import type { Metadata } from "next";
import { NewsList } from "@/components/News";
import { PageHead } from "@/components/PageHead";
import { getText } from "@/lib/i18n";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getText()).t.news }; }
export default async function NewsPage() { const { t, locale } = await getText(); return <><PageHead title={t.news} lead={t.newsLead} art="talk" back="/home" backLabel={t.back} /><NewsList t={t} locale={locale} /></>; }
