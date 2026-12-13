import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isSupportedLocale } from "@/core/constants/page-routes";
import { LabelingView } from "@/client/presentation/views/labeling";

export const metadata: Metadata = {
  title: "YOLO Dataset Labeling | Thermal Crowd Detector",
  description: "Review and edit YOLO bounding box annotations for thermal image datasets.",
};

interface LabelingPageProps {
  readonly params: Promise<{ readonly lang: string }>;
}

export default async function LabelingPage({ params }: LabelingPageProps) {
  const { lang } = await params;
  if (!isSupportedLocale(lang)) notFound();
  return <LabelingView locale={lang} />;
}
