import type { Metadata } from "next";
import "./globals.css";
import WalletProvider from "@/components/WalletProvider";

export const metadata: Metadata = {
  title: "SetuX — Sovereign Trade Verification Protocol",
  description:
    "Institutional-grade trade finance verification. QVAC edge AI × Solana Token-2022 × Anchor Transfer Hooks.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-bb-bg text-bb-white font-mono antialiased">
        <WalletProvider>{children}</WalletProvider>
      </body>
    </html>
  );
}
