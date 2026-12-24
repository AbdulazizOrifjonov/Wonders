import type { Metadata } from "next";
import { Premium } from "@/components/Premium";
import { getText } from "@/lib/i18n";
export const metadata: Metadata = { title: "Premium" };
export default async function PremiumPage() { const { t } = await getText(); return <Premium t={t} back={t.back} close={t.close} />; }
