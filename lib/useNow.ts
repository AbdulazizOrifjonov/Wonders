import { useSyncExternalStore } from "react";

/** The page is made on one day and opened on another. Its first drawing must be the same as the one that was sent, so it shows this fixed
    noon, which is the same day of the week in every country, and right after that the visitor's own time. */
const SENT = new Date(2026, 0, 5, 12).getTime(), never = () => () => {};
export const useNow = (): number => useSyncExternalStore(never, () => Math.floor(Date.now() / 60_000) * 60_000, () => SENT);
