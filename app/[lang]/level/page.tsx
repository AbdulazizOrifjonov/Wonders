import type { Metadata } from "next";
import { LevelTest } from "@/components/LevelTest";
import { rules } from "@/content/grammar";
import { TASKS } from "@/content/level-test";
import { getText } from "@/lib/i18n";
import { nameOf } from "@/lib/lesson";
export async function generateMetadata(): Promise<Metadata> { const { t } = await getText(); return { title: t.levelTitle }; }
export default async function LevelPage() {
  const { t, locale } = await getText(), used = new Set(Object.values(TASKS).flat().map((x) => x.rule));
  return <LevelTest t={t} back={t.back} rules={Object.fromEntries(rules.filter((r) => used.has(r.id)).map((r) => [r.id, nameOf(r, locale)]))} />;
}
