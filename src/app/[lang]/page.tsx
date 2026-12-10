import { resolveLocale } from "@/core/translator";
import { DetectorView } from "@/client/presentation/views/detector";

interface DetectorPageProps {
  readonly params: Promise<{ readonly lang: string }>;
}

export default async function DetectorPage({ params }: DetectorPageProps) {
  const { lang } = await params;
  const locale = resolveLocale(lang);
  return <DetectorView locale={locale} />;
}
