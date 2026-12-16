import type { Metadata } from "next";
import "./globals.css";
import "./retirement.css";

export const metadata: Metadata = {
  title: "Financial Literacy | Planning Assumptions",
  description: "A clear, simple place for your family's financial information.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
