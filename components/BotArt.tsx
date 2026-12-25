"use client";
import { useBot } from "@/lib/useBot";
import { Art } from "./Art";

/** The picture of the chosen teacher. */
export const BotArt = (look: { className?: string; late?: boolean }) => <Art name={useBot()} {...look} />;
