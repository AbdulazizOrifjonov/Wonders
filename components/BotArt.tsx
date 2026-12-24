"use client";
import { useBot } from "@/lib/useBot";
import { Art } from "./Art";

/** The picture of the teacher: the robot whose voice is chosen. */
export const BotArt = (look: { className?: string; late?: boolean }) => <Art name={useBot()} {...look} />;
