"use client";
import React, { useState, useCallback, useEffect } from "react";
import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import { PublicKey, Transaction, SystemProgram, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { getInvoices, updateInvoice, Invoice } from "@/lib/store";

const ADMIN = new PublicKey("HR1uNLfkkFQpvKVu7ucv3coZHeY3Jpmc3Ctbk5fpT8TD");
const HOOK = "29wzUg3XppexnQxv9ptk7bGDeTaxrfB1cY1ft8LF1o5o";

export default function InvestorPanel() {
  const { publicKey, sendTransaction, connected } = useWallet();
  const { connection } = useConnection();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [fundingId, setFundingId] = useState<string | null>(null);
  const [fundStatus, setFundStatus] = useState<"idle"|"signing"|"confirming"|"done"|"error">("idle");
  const [kyc, setKyc] = useState(false);

  const refresh = () => setInvoices(getInvoices());
  useEffect(() => { refresh(); const t = setInterval(refresh, 2000); return () => clearInterval(t); }, []);

  const fund = useCallback(async (invoiceId: string) => {
    if (!publicKey || !sendTransaction) return;
    setFundingId(invoiceId); setFundStatus("signing");
    try {
      const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash("confirmed");
      const tx = new Transaction().add(
        SystemProgram.transfer({ fromPubkey: publicKey, toPubkey: ADMIN, lamports: 0.01 * LAMPORTS_PER_SOL })
      );
      tx.recentBlockhash = blockhash; tx.feePayer = publicKey;
      setFundStatus("confirming");
      const sig = await sendTransaction(tx, connection);
      await connection.confirmTransaction({ signature: sig, blockhash, lastValidBlockHeight }, "confirmed");
      // Update invoice in shared store
      updateInvoice(invoiceId, { status: "funded", fundTx: sig, fundedBy: publicKey.toBase58() });
      refresh();
      setFundStatus("done");
    } catch (e: any) {
      console.error("Fund error:", e);
      setFundStatus("error");
      setTimeout(() => { setFundStatus("idle"); setFundingId(null); }, 4000);
    }
  }, [publicKey, sendTransaction, connection]);

  const active = invoices.filter(i => i.status === "active");
  const funded = invoices.filter(i => i.status === "funded");
  const totalVol = invoices.reduce((s, i) => s + i.amount, 0);

  const statusBadge = (s: string) => {
    if (s === "active") return "bg-bb-green/20 text-bb-green";
    if (s === "funded") return "bg-bb-cyan/20 text-bb-cyan";
    if (s === "processing") return "bg-bb-gold/20 text-bb-gold";
    return "bg-bb-dim/20 text-bb-dim";
  };

  return (
    <div className="space-y-4">
      {/* Summary + KYC */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-bb-panel border border-bb-border p-3">
          <div className="text-bb-gold text-[10px] tracking-[0.2em] font-bold mb-2">MARKET OVERVIEW</div>
          <div className="grid grid-cols-4 gap-2 text-center">
            <div><div className="text-bb-green font-bold">{invoices.length}</div><div className="text-bb-dim text-[9px]">TOTAL</div></div>
            <div><div className="text-bb-green font-bold">{active.length}</div><div className="text-bb-dim text-[9px]">ACTIVE</div></div>
            <div><div className="text-bb-cyan font-bold">{funded.length}</div><div className="text-bb-dim text-[9px]">FUNDED</div></div>
            <div><div className="text-bb-green font-bold">${(totalVol/1000).toFixed(1)}K</div><div className="text-bb-dim text-[9px]">VOLUME</div></div>
          </div>
        </div>
        <div className="bg-bb-panel border border-bb-border p-3">
          <div className="text-bb-gold text-[10px] tracking-[0.2em] font-bold mb-2">KYC VERIFICATION</div>
          {!connected ? (
            <div className="text-bb-dim text-xs">Connect wallet first</div>
          ) : kyc ? (
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-bb-green/20 text-bb-green text-[10px] font-bold">✓ VERIFIED</span>
              </div>
              <div className="text-bb-cyan text-[9px] font-mono truncate">{publicKey?.toBase58()}</div>
              <div className="text-bb-dim text-[9px]">Transfer Hook: {HOOK.slice(0, 12)}...</div>
            </div>
          ) : (
            <button onClick={() => setKyc(true)}
              className="w-full py-2 border border-bb-gold/40 text-bb-gold text-xs tracking-wider font-bold hover:bg-bb-gold/10">
              🔐 VERIFY IDENTITY
            </button>
          )}
        </div>
      </div>

      {/* Marketplace Table */}
      <div className="bg-bb-panel border border-bb-border">
        <div className="px-3 py-2 border-b border-bb-border flex justify-between items-center">
          <span className="text-bb-gold text-[10px] tracking-[0.2em] font-bold">LIQUIDITY MARKETPLACE</span>
          <button onClick={refresh} className="text-bb-dim text-[9px] hover:text-bb-green">↻ REFRESH</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead>
              <tr className="border-b border-bb-border text-bb-dim text-[9px] tracking-[0.15em]">
                <th className="text-left py-2 px-3">INVOICE</th>
                <th className="text-left py-2 px-3">EXPORTER</th>
                <th className="text-left py-2 px-3">BUYER</th>
                <th className="text-right py-2 px-3">AMOUNT</th>
                <th className="text-center py-2 px-3">APY</th>
                <th className="text-center py-2 px-3">STATUS</th>
                <th className="text-center py-2 px-3">ACTION</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map(inv => {
                const isThisFunding = fundingId === inv.id;
                return (
                  <tr key={inv.id} className={`border-b border-bb-border/30 ${inv.status === "active" ? "bg-bb-surface" : inv.status === "funded" ? "" : "opacity-40"}`}>
                    <td className="py-2.5 px-3 font-bold text-bb-white">{inv.id}</td>
                    <td className="py-2.5 px-3 text-bb-muted text-[10px]">{inv.exporter}</td>
                    <td className="py-2.5 px-3 text-bb-muted text-[10px]">{inv.buyer}</td>
                    <td className="py-2.5 px-3 text-right text-bb-white font-bold">${inv.amount.toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-center text-bb-green font-bold">{inv.apy}%</td>
                    <td className="py-2.5 px-3 text-center">
                      <span className={`px-2 py-0.5 text-[9px] font-bold tracking-wider uppercase ${statusBadge(inv.status)}`}>
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {inv.status === "active" ? (
                        !connected ? (
                          <span className="text-bb-dim text-[9px]">CONNECT</span>
                        ) : isThisFunding && fundStatus === "done" ? (
                          <a href={`https://explorer.solana.com/tx/${inv.fundTx}?cluster=devnet`} target="_blank" rel="noopener"
                            className="text-bb-cyan text-[9px] hover:underline">TX ↗</a>
                        ) : (
                          <button onClick={() => fund(inv.id)}
                            disabled={fundStatus !== "idle" && isThisFunding}
                            className={`px-3 py-1 text-[10px] font-bold tracking-wider ${
                              !isThisFunding || fundStatus === "idle" ? "bg-bb-green text-bb-bg hover:bg-bb-green/80"
                              : fundStatus === "error" ? "bg-bb-red/20 text-bb-red"
                              : "bg-bb-green/20 text-bb-green animate-pulse"
                            }`}>
                            {!isThisFunding || fundStatus === "idle" ? "⚡ FUND" : 
                             fundStatus === "signing" ? "SIGN..." :
                             fundStatus === "confirming" ? "⏳..." : "FAIL"}
                          </button>
                        )
                      ) : inv.status === "funded" && inv.fundTx ? (
                        inv.fundTx.includes("demo") ? (
                          <span className="text-bb-dim text-[9px]">—</span>
                        ) : (
                          <a href={`https://explorer.solana.com/tx/${inv.fundTx}?cluster=devnet`} target="_blank" rel="noopener"
                            className="text-bb-cyan text-[9px] hover:underline">TX ↗</a>
                        )
                      ) : (
                        <span className="text-bb-dim text-[9px]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {invoices.length === 0 && (
                <tr><td colSpan={7} className="py-6 text-center text-bb-dim text-xs">No invoices in marketplace yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* My Funded Positions */}
      {funded.filter(f => f.fundedBy === publicKey?.toBase58()).length > 0 && (
        <div className="bg-bb-panel border border-bb-border p-3">
          <div className="text-bb-gold text-[10px] tracking-[0.2em] font-bold mb-2">MY POSITIONS</div>
          {funded.filter(f => f.fundedBy === publicKey?.toBase58()).map(inv => (
            <div key={inv.id} className="flex justify-between items-center py-1.5 border-b border-bb-border/30 text-[11px]">
              <span className="text-bb-white font-bold">{inv.id}</span>
              <span className="text-bb-white">${inv.amount.toLocaleString()}</span>
              <span className="text-bb-green">{inv.apy}% APY</span>
              <a href={`https://explorer.solana.com/tx/${inv.fundTx}?cluster=devnet`} target="_blank" rel="noopener"
                className="text-bb-cyan text-[9px] hover:underline">VIEW TX ↗</a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
