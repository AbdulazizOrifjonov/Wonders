import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { WordArticle } from "@/components/WordArticle";
import { pageOf } from "@/lib/dictionary";
import { getText } from "@/lib/i18n";
import { wordPage, wordTexts } from "@/lib/names";
import { LANGS } from "@/lib/text";

type Props = { params: Promise<{ slug: string; of?: string[] }> };
const read = async (params: Props["params"]) => { try { return decodeURIComponent((await params).slug); } catch { notFound(); } };
/** Nobody can make a million pages ahead of time: each is made when it is first asked for, and then kept. */
export const dynamic = "force-static";
export const generateStaticParams = () => [];
export async function generateMetadata({ params }: Props): Promise<Metadata> { return { title: await read(params) }; }

export default async function Word({ params }: Props) {
  const word = await read(params), asked = (await params).of, of = LANGS.find((l) => l === asked?.[0]), page = asked && (!of || asked.length > 1) ? null : pageOf(word, of);
  if (!page) notFound();
  if ("go" in page) redirect(wordPage(page.go));
  const { t, locale } = await getText();
  return <WordArticle word={word} of={of} page={page} t={wordTexts(t)} locale={locale} />;
}
