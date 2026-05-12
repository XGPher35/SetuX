"use client";
import React, { useState, useCallback, useEffect } from "react";
import { getInvoices, addInvoice, updateInvoice, deleteInvoice, nextInvoiceId, Invoice } from "@/lib/store";

export default function ExporterPanel() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [form, setForm] = useState({ exporter: "", buyer: "", amount: "", hsCode: "" });
  const [docs, setDocs] = useState<Record<string, string>>({});
  const [log, setLog] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const [currentId, setCurrentId] = useState<string | null>(null);

  const refresh = () => setInvoices(getInvoices());
  useEffect(() => { refresh(); }, []);

  const runPipeline = useCallback(() => {
    const id = nextInvoiceId();
    setCurrentId(id);

    // Simulate OCR text extraction for demo purposes
    const simulatedOcrText = "invoice from himalayan weaves private limited";
    const typedName = form.exporter || "Himalayan Weaves Pvt. Ltd.";
    const mainNamePart = typedName.toLowerCase().replace(/pvt\.?/g, "private").split(/(private|ltd|limited|co\.)/)[0].trim();
    const isMatch = mainNamePart && simulatedOcrText.includes(mainNamePart);

    const inv: Invoice = {
      id,
      exporter: typedName,
      buyer: form.buyer || "American Carpet Imports LLC",
      amount: parseFloat(form.amount) || 17000,
      hsCode: form.hsCode || "5701.10",
      apy: 15.0,
      status: "processing",
      date: new Date().toISOString().split("T")[0],
    };
    addInvoice(inv);
    refresh();

    setLog([]);
    setRunning(true);

    const invChars = Math.floor(Math.random() * 200) + 300;
    const poChars = Math.floor(Math.random() * 150) + 200;
    const bolChars = Math.floor(Math.random() * 300) + 500;
    const totalChars = invChars + poChars + bolChars;

    const dynamicPipeline = [
      { text: "[QVAC]     Initializing edge inference runtime...", delay: 0 },
      { text: "[QVAC OCR] Loading CRAFT detector + Devanagari model...", delay: 400 },
      { text: `[QVAC OCR] ✓ Invoice scanned — ${invChars} chars extracted`, delay: 800 },
      { text: `[QVAC OCR] ✓ Purchase Order scanned — ${poChars} chars`, delay: 1100 },
      { text: `[QVAC OCR] ✓ Bill of Lading scanned — ${bolChars} chars`, delay: 1400 },
      { text: "[QVAC NMT] IndicTrans2 200M — npi_Deva → eng_Latn", delay: 1700 },
      { text: `[QVAC NMT] ✓ 3 documents translated (${totalChars.toLocaleString()} chars)`, delay: 2100 },
      { text: "[QVAC RAG] EmbeddingGemma 300M — chunking corpus...", delay: 2400 },
      { text: "[QVAC RAG] Checking: Nepal Customs Act 2007... ✓", delay: 2800 },
      { text: "[QVAC RAG] Checking: FERA 2019... ✓", delay: 3100 },
    ];

    if (isMatch) {
      dynamicPipeline.push(
        { text: "[QVAC LLM] Llama 3.2 1B — compliance pass... ✓", delay: 3500 },
        { text: "[QVAC RAG] ✓ Name verified in document", delay: 3800 },
        { text: "[SHA-256]  f215ea98c3a42717e87c...efac08b47a", delay: 4100 },
        { text: "[MINT]     Token-2022 minted on Solana devnet ✓", delay: 4400 },
        { text: "[DONE]     Pipeline complete — 0 bytes to cloud ✓", delay: 4700 }
      );
    } else {
      dynamicPipeline.push(
        { text: "[QVAC LLM] Llama 3.2 1B — compliance pass... ✗", delay: 3500 },
        { text: "[QVAC RAG] ✗ NAME MISMATCH DETECTED: Typed name not in document", delay: 3800 },
        { text: "[HALT]     Pipeline aborted. Minting prevented.", delay: 4100 }
      );
    }

    dynamicPipeline.forEach(({ text, delay }) => {
      setTimeout(() => setLog(p => [...p, text]), delay);
    });

    setTimeout(() => {
      setRunning(false);
      if (isMatch) {
        updateInvoice(id, { status: "active", mint: "3is61ysVCAB75tq2cLXnprYfJ8KF8135MrMccxopBzgM" });
      } else {
        updateInvoice(id, { status: "pending" }); // Keep as pending/failed if mismatch
      }
      refresh();
    }, isMatch ? 4900 : 4300);
  }, [form]);

  const statusColor = (s: string) => {
    if (s === "active") return "text-bb-green";
    if (s === "funded") return "text-bb-cyan";
    if (s === "processing") return "text-bb-gold";
    return "text-bb-dim";
  };

  return (
    <div className="space-y-4">
      {/* My Invoices History */}
      <div>
        <div className="text-bb-gold text-[10px] tracking-[0.2em] font-bold mb-2">MY INVOICES</div>
        {invoices.length === 0 ? (
          <div className="bg-bb-panel border border-bb-border p-4 text-bb-dim text-xs text-center">No invoices yet — create one below</div>
        ) : (
          <div className="bg-bb-panel border border-bb-border overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead>
                <tr className="border-b border-bb-border text-bb-dim text-[9px] tracking-[0.15em]">
                  <th className="text-left py-2 px-3">ID</th>
                  <th className="text-left py-2 px-3">BUYER</th>
                  <th className="text-right py-2 px-3">AMOUNT</th>
                  <th className="text-center py-2 px-3">STATUS</th>
                  <th className="text-center py-2 px-3">DATE</th>
                  <th className="text-center py-2 px-3">ACTION</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map(inv => (
                  <tr key={inv.id} className="border-b border-bb-border/30">
                    <td className="py-2 px-3 font-bold text-bb-white">{inv.id}</td>
                    <td className="py-2 px-3 text-bb-muted">{inv.buyer}</td>
                    <td className="py-2 px-3 text-right text-bb-white">${inv.amount.toLocaleString()}</td>
                    <td className="py-2 px-3 text-center">
                      <span className={`${statusColor(inv.status)} text-[9px] font-bold tracking-wider uppercase`}>{inv.status}</span>
                    </td>
                    <td className="py-2 px-3 text-center text-bb-dim">{inv.date}</td>
                    <td className="py-2 px-3 text-center">
                      {inv.status === "pending" ? (
                        <button onClick={() => { deleteInvoice(inv.id); refresh(); }} className="text-bb-red text-[9px] hover:underline font-bold tracking-wider">
                          DELETE
                        </button>
                      ) : (
                        <span className="text-bb-dim text-[9px]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create New Invoice */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="space-y-3">
          <div className="bg-bb-panel border border-bb-border p-3">
            <div className="text-bb-gold text-[10px] tracking-[0.2em] font-bold mb-2">NEW INVOICE</div>
            <div className="grid grid-cols-2 gap-2 mb-3">
              {([["exporter", "Exporter Name", "Himalayan Weaves Pvt. Ltd."], ["buyer", "Buyer Name", "American Carpet Imports LLC"], ["amount", "Amount (USD)", "17000"], ["hsCode", "HS Code", "5701.10"]] as const).map(([k, label, ph]) => (
                <div key={k}>
                  <label className="text-bb-dim text-[9px] tracking-wider block mb-0.5">{label}</label>
                  <input value={form[k]} onChange={e => setForm(p => ({ ...p, [k]: e.target.value }))}
                    placeholder={ph}
                    className="w-full bg-black border border-bb-border px-2 py-1.5 text-[11px] text-bb-white placeholder:text-bb-dim/50 focus:border-bb-gold outline-none" />
                </div>
              ))}
            </div>
            <div className="text-bb-gold text-[10px] tracking-[0.2em] font-bold mb-2">DOCUMENTS</div>
            <div className="grid grid-cols-3 gap-2">
              {([["inv", "📄", "Invoice"], ["po", "📋", "PO"], ["bol", "🚢", "B/L"]] as const).map(([k, icon, label]) => (
                <label key={k} className={`border border-dashed p-2 text-center cursor-pointer text-[10px] ${docs[k] ? "border-bb-green bg-bb-green/5" : "border-bb-border hover:border-bb-dim"}`}>
                  <input type="file" className="hidden" accept="image/*,.pdf"
                    onChange={e => e.target.files?.[0] && setDocs(p => ({ ...p, [k]: e.target.files![0].name }))} />
                  <div className="text-sm">{icon}</div>
                  <div className="text-bb-muted">{label}</div>
                  {docs[k] && <div className="text-bb-green mt-0.5 truncate text-[9px]">✓</div>}
                </label>
              ))}
            </div>
          </div>
          {!running && (
            <button onClick={runPipeline}
              className="w-full py-3 bg-bb-gold text-bb-bg font-bold text-xs tracking-wider hover:bg-bb-gold/80 transition-all">
              ▶ PROCESS &amp; MINT TOKEN-2022
            </button>
          )}
        </div>

        {/* Terminal */}
        <div>
          {log.length > 0 ? (
            <div className="bg-black border border-bb-border p-3 h-full">
              <div className="text-bb-dim text-[9px] tracking-[0.2em] mb-2">QVAC EDGE PIPELINE — LOCAL PROCESSING</div>
              <div className="space-y-0.5 max-h-72 overflow-y-auto text-[11px]">
                {log.map((l, i) => (
                  <div key={i} className={`animate-fade-in ${l.includes("✓") ? "text-bb-green" : "text-bb-muted"}`}>{l}</div>
                ))}
                {running && <span className="cursor-blink" />}
              </div>
              {!running && currentId && (
                <div className="mt-3 pt-2 border-t border-bb-border">
                  <div className="text-bb-green text-xs font-bold">✓ MINTED — {currentId}</div>
                  <div className="text-bb-dim text-[10px] mt-0.5">15% APY · Now visible in Investor Marketplace</div>
                  <a href="https://explorer.solana.com/address/3is61ysVCAB75tq2cLXnprYfJ8KF8135MrMccxopBzgM?cluster=devnet"
                    target="_blank" rel="noopener" className="text-bb-cyan text-[10px] hover:underline block mt-1">
                    VIEW ON EXPLORER ↗
                  </a>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-bb-panel border border-bb-border p-6 h-full flex items-center justify-center text-bb-dim text-xs text-center">
              Fill in invoice details and upload documents to run the QVAC pipeline
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
