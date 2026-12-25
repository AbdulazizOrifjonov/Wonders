// Counts what one visitor and all of them together have used today, so that nobody uses up the owner's share.
export function daily(perPerson: number, perDay: number) {
  const used = new Map<string, number>(); let today = "";
  return (who: string): boolean => {
    const day = new Date().toISOString().slice(0, 10); if (day !== today) { today = day; used.clear(); }
    const mine = used.get(who) ?? 0, all = used.get("*") ?? 0; if (mine >= perPerson || all >= perDay) return false;
    used.set(who, mine + 1).set("*", all + 1); return true;
  };
}
/** A request that another site makes from the visitor's browser. */
export const foreign = (r: Request) => { const from = r.headers.get("origin"); try { return !!from && new URL(from).host !== r.headers.get("host"); } catch { return true; } };
export const visitor = (r: Request) => r.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
