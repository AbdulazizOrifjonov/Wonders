"use client";
import { useLayoutEffect } from "react";
import { dress } from "@/lib/look";
export function Dress({ code }: { code: string }) { useLayoutEffect(() => dress(code), [code]); return null; }
