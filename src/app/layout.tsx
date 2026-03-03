import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FairShare - Split expenses smartly",
  description: "Track shared expenses, split bills with AI-powered insights, and settle debts with friends, roommates, and groups.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
