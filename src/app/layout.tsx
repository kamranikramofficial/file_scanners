import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "File Inspector AI – Deep Forensic File Analysis",
  description:
    "Offline-first forensic file analysis tool. Detect real file types via magic bytes, check integrity, analyze security risks, and classify content with AI – all in your browser.",
  keywords: ["file inspection", "forensic analysis", "file type detection", "security", "magic bytes"],
  authors: [{ name: "kamranikramofficial.me" }],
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
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
        {children}
      </body>
    </html>
  );
}
