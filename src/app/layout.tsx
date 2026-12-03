import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SBSI: Sustainability Budget Screening Instrument",
  description:
    "Screens local authority development projects for sustainability exposure early.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
