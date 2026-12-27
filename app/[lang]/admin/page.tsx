import type { Metadata } from "next";
import { Admin } from "@/components/Admin";
import { adminText } from "@/content/admin";
import { getText } from "@/lib/i18n";
export const metadata: Metadata = { title: "Admin panel", robots: { index: false, follow: false } };
/** The page itself knows nothing: everything on it comes from app/api/admin, which first asks who wants to know. */
export default async function AdminPage() { const { t, locale } = await getText(); return <Admin a={adminText(locale)} t={t} locale={locale} />; }
