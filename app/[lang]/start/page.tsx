import type { Metadata } from "next";
import { Start } from "@/components/Start";
import { getText } from "@/lib/i18n";
export async function generateMetadata(): Promise<Metadata> { const { t } = await getText(); return { title: t.planTitle }; }
export default async function StartPage() { const { t } = await getText(); return <Start t={t} backLabel={t.back} />; }
