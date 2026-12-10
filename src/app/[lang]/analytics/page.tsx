import { resolveLocale } from "@/core/translator";
import { AnalyticsView } from "@/client/presentation/views/analytics";

interface AnalyticsPageProps {
  readonly params: Promise<{ readonly lang: string }>;
}

export default async function AnalyticsPage({ params }: AnalyticsPageProps) {
  const { lang } = await params;
  const locale = resolveLocale(lang);
  return <AnalyticsView locale={locale} />;
}
