import { BattlePeople } from "@/components/BattlePeople";
import { getText } from "@/lib/i18n";
export default async function PeoplePage() { const { t } = await getText(); return <BattlePeople t={t} back={t.back} />; }
