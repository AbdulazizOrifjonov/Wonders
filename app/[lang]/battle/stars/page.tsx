import { StarShop } from "@/components/StarShop";
import { getText } from "@/lib/i18n";
export default async function StarsPage() { const { t } = await getText(); return <StarShop t={t} back={t.back} />; }
