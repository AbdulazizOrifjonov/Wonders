import Link from "next/link";
import { Art } from "@/components/Art";
import { Dress } from "@/components/Dress";
import { LOOK } from "@/lib/dress";
import { getText } from "@/lib/i18n";
export default async function NotFound() {
  const { t } = await getText();
  return <div className="rise py-16 text-center"><Dress code={LOOK} /><Art name="ask" late className="float mx-auto size-44" /><h1 className="mt-5 text-2xl font-bold">{t.none}</h1><p className="mt-2 mb-6 text-soft">{t.noneHint}</p><Link href="/search" className="btn">{t.search}</Link></div>;
}
