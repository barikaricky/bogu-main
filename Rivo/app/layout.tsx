import type { Metadata } from "next";
import AppLoader from "./components/app-loader";
import "./globals.css";

export const metadata: Metadata = {
  title: "RIVO — Be Seen. Grow Smarter.",
  description:
    "Get your business in front of customers searching now and automate the growth that follows with RIVO.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;700&family=DM+Sans:wght@400;500;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <AppLoader>{children}</AppLoader>
      </body>
    </html>
  );
}
