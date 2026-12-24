"use client";
import { usePathname } from "next/navigation";
import { LANGS } from "./text";

const FOLDER = new RegExp(`^/(?:${LANGS.join("|")})(?=/|$)`);
/** The address of the page as the visitor sees it. While a page is made ahead of time its address begins with the folder of the language (app/[lang]). */
export const usePlace = () => usePathname().replace(FOLDER, "") || "/";
