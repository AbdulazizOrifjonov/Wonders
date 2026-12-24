import Link from "next/link";
import type { ModelName } from "@/lib/models";
import { Art } from "./Art";
import { Icon } from "./Icon";

/** Back arrow, centred title and the 3D object of the section. */
export function PageHead({ title, lead, art, back, backLabel }: { title: string; lead?: string; art?: ModelName; back?: string; backLabel?: string }) {
  return (
    <header className="mb-7">
      <div className="grid grid-cols-[2.75rem_1fr_2.75rem] items-center gap-3">
        {back ? <Link href={back} aria-label={backLabel} className="round bg-card"><Icon name="arrow-left" /></Link> : <span />}
        <h1 className="rise text-center font-display text-xl font-semibold text-balance sm:text-3xl">{title}</h1>
        {art && <Art name={art} fly className="size-14 max-w-none justify-self-end sm:size-24" />}
      </div>
      {lead && <p className="rise mx-auto mt-3 max-w-xl text-center text-soft text-balance" style={{ "--i": 1 } as React.CSSProperties}>{lead}</p>}
    </header>
  );
}
