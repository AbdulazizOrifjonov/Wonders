import type { Metadata } from "next";
import { PageHead } from "@/components/PageHead";
import { Support, type Part } from "@/components/Support";
import { help, parts, type Help } from "@/content/support";
import { getText } from "@/lib/i18n";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getText()).t.help }; }
const ICON: Record<Help["part"], string> = { start: "lightbulb", premium: "sparkle", voice: "microphone", data: "user-circle" };
export default async function SupportPage() {
  const { t, locale } = await getText(), i = { uz: 0, ru: 1, en: 2 }[locale];
  const list: Part[] = (Object.keys(parts) as Help["part"][]).map((id) => ({ id, title: parts[id][i], icon: ICON[id], items: help.filter((h) => h.part === id).map((h) => ({ id: h.id, ask: h.ask[i], answer: h.answer[i], href: h.href?.startsWith("/support") ? undefined : h.href, go: h.go?.[i] })) }));
  return <><PageHead title={t.help} lead={t.helpLead} art="ask" back="/profile" backLabel={t.back} /><Support parts={list} t={t} /></>;
}
