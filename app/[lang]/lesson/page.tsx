import { StepLesson } from "@/components/StepLesson";
import { getText } from "@/lib/i18n";
export default async function LessonPage() { const { t, locale } = await getText(); return <StepLesson t={t} back={t.back} locale={locale} />; }
