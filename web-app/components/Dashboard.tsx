"use client";
import React, { useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import ExporterPanel from "@/components/ExporterPanel";
import InvestorPanel from "@/components/InvestorPanel";

export default function Dashboard() {
  const { connected, publicKey } = useWallet();
  const [mode, setMode] = useState<"exporter" | "investor">("exporter");

  return (
    <div className="min-h-screen bg-bb-bg flex flex-col">
      {/* Top Bar */}
      <nav className="border-b border-bb-border bg-bb-bg/95 backdrop-blur-sm">
        <div className="max-w-[1400px] mx-auto px-4 h-10 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="text-bb-gold font-bold text-sm tracking-wider">SETUX</span>
            <a href="/landing/index.html" className="text-bb-dim hover:text-bb-white text-[10px] tracking-wider font-bold ml-2">ABOUT ↗</a>
            <div className="flex border border-bb-border ml-4">
              <button onClick={() => setMode("exporter")}
                className={`px-4 py-1 text-[10px] tracking-[0.15em] font-bold transition-all ${mode === "exporter" ? "bg-bb-gold text-bb-bg" : "text-bb-dim hover:text-bb-gold"
                  }`}>
                EXPORTER MODE
              </button>
              <button onClick={() => setMode("investor")}
                className={`px-4 py-1 text-[10px] tracking-[0.15em] font-bold transition-all border-l border-bb-border ${mode === "investor" ? "bg-bb-green text-bb-bg" : "text-bb-dim hover:text-bb-green"
                  }`}>
                INVESTOR MODE
              </button>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-bb-green text-[10px] flex items-center gap-1 tracking-wider">
              <span className="w-1.5 h-1.5 bg-bb-green rounded-full animate-pulse" />
              DEVNET
            </span>
            {connected && publicKey && (
              <span className="text-bb-muted text-[10px] hidden sm:inline">
                {publicKey.toBase58().slice(0, 4)}...{publicKey.toBase58().slice(-4)}
              </span>
            )}
            <WalletMultiButton />
          </div>
        </div>
      </nav>

      {/* Mode Header */}
      <div className="border-b border-bb-border">
        <div className="max-w-[1400px] mx-auto px-4 py-2 flex items-center justify-between">
          <div>
            <h1 className="text-base font-bold text-bb-white font-sans">
              {mode === "exporter" ? (
                <>Trade Receivable <span className="text-bb-gold">Origination</span></>
              ) : (
                <>Liquidity <span className="text-bb-green">Marketplace</span></>
              )}
            </h1>
            <p className="text-bb-dim text-[10px] tracking-wider">
              {mode === "exporter"
                ? "Upload trade documents → QVAC AI verification → Mint Token-2022 on Solana"
                : "Browse verified invoices → Fund trade receivables → Earn 15% APY"}
            </p>
          </div>
          <div className="hidden sm:flex gap-4 text-[10px]">
            {[["$17,000", "PIPELINE"], ["15.0%", "APY"], ["NET 90", "TERMS"]].map(([v, l]) => (
              <div key={l} className="text-center">
                <div className="text-bb-green font-bold text-sm">{v}</div>
                <div className="text-bb-dim tracking-[0.15em]">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1">
        <div className="max-w-[1400px] mx-auto px-4 py-4">
          {mode === "exporter" ? <ExporterPanel /> : <InvestorPanel />}
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-bb-border mt-auto">
        <div className="max-w-[1400px] mx-auto px-4 py-2 flex justify-between items-center text-[10px]">
          <div className="flex gap-6 text-bb-dim tracking-wider">
            <span className="text-bb-cyan">PYTH NPR/USD: <span className="text-bb-green font-bold">0.00745</span></span>
          </div>
          <div className="flex items-center gap-3">
            {connected && publicKey && (
              <span className="text-bb-muted">
                WALLET: <span className="text-bb-cyan">{publicKey.toBase58().slice(0, 8)}...</span>
              </span>
            )}
            <span className="text-bb-green flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-bb-green rounded-full animate-pulse" /> LIVE
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
