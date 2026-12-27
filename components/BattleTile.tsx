import Link from "next/link";
import type { Ui } from "@/lib/ui";
import { Art } from "./Art";
import { Icon } from "./Icon";

/** The way into a battle, on the front page and in "My words". */
export function BattleTile({ t, className = "" }: { t: Pick<Ui, "battle" | "battleCard" | "heroBattleGo" | "isNew">; className?: string }) {
  return (
    <Link href="/battle" className={`shine tap rise relative flex items-center gap-3 overflow-hidden rounded-3xl bg-linear-to-r from-navy to-fill p-5 text-white sm:px-8 ${className}`}>
      <span className="min-w-0 flex-1"><b className="flex flex-wrap-reverse items-center justify-start gap-x-2 gap-y-1.5 text-2xl font-bold"><span className="whitespace-nowrap">{t.battle}</span><span className="rounded-full bg-bad px-2.5 py-0.5 text-xs font-bold dark:text-navy">{t.isNew}</span></b><span className="mt-1 block text-white/85">{t.battleCard}</span>
        <span className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 font-semibold text-deep">{t.heroBattleGo}<Icon name="arrow-right" className="size-5" /></span></span>
      <Art name="battle" className="float -my-4 -mr-2 size-28 sm:mr-0 sm:size-40" /></Link>
  );
}
