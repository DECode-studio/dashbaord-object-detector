import { notFound } from "next/navigation";
import { isSupportedLocale } from "@/core/constants/page-routes";

interface LangLayoutProps {
  readonly children: React.ReactNode;
  readonly params: Promise<{ readonly lang: string }>;
}

export default async function LangLayout({
  children,
  params,
}: LangLayoutProps) {
  const { lang } = await params;
  if (!isSupportedLocale(lang)) {
    notFound();
  }
  return <>{children}</>;
}
