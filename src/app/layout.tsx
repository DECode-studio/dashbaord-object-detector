import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Thermal Crowd Detector — UAV YOLO26n Analytics Dashboard",
  description:
    "Real-time UAV thermal person detection, ByteTrack tracking, ROI counting, and SQLite accuracy analytics dashboard.",
};

interface RootLayoutProps {
  readonly children: React.ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="id" className="dark">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
