import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Your Life in Weeks",
  description:
    "See your entire life visualized as a grid of weeks. How many have you lived?",
  openGraph: {
    title: "Your Life in Weeks",
    description: "Every week of your life, visualized.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Your Life in Weeks",
    description: "Every week of your life, visualized.",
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
