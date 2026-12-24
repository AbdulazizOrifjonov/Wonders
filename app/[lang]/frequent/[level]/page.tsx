import { Frequent } from "@/components/Frequent";
import { LEVELS } from "@/lib/practice";
export const dynamicParams = false;
export const generateStaticParams = () => LEVELS.map((level) => ({ level }));
export default async function FrequentLevel({ params }: { params: Promise<{ level: string }> }) { return <Frequent level={(await params).level} />; }
