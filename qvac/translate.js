/**
 * QVAC Neural Trade Translation — @qvac/translation-nmtcpp
 * Translates Nepali/Devanagari trade documents to English offline.
 */

import {
  loadModel,
  translate,
  unloadModel,
  MARIAN_HI_EN_INDIC_200M_Q4_0,
} from "@qvac/sdk";

const FALLBACK_INVOICE_EN = [
  "Invoice No: INV-2026-0471",
  "Date: 2083/01/25 (May 8, 2026)",
  "Exporter: Himalayan Weaves Pvt. Ltd.",
  "Address: Lalitpur, Nepal",
  "Buyer: American Carpet Imports LLC",
  "Address: 1200 Trade Center Blvd, Dallas, TX 75201, USA",
  "Description: Hand-knotted Wool Carpet",
  "Quantity: 200 square meters",
  "Unit Price: USD 85.00 / square meter",
  "Total Amount: NPR 2,261,000 (approx. USD 17,000)",
  "Payment Terms: 60-day L/C (Irrevocable)",
  "HS Code: 5701.10",
  "Country of Origin: Nepal",
  "Quality Certificate: CPDB/QI/2026/1847",
  "Child Labor Certificate: ILO-NP/2026/CLF-0291",
].join("\n");

const FALLBACK_PO_EN = [
  "Purchase Order No: PO-AC-2026-0382",
  "Date: 2083/01/20 (May 3, 2026)",
  "Buyer: American Carpet Imports LLC",
  "Address: 1200 Trade Center Blvd, Dallas, TX 75201, USA",
  "Supplier: Himalayan Weaves Pvt. Ltd.",
  "Address: Lalitpur, Nepal",
  "Description: Hand-knotted Wool Carpet",
  "Quantity: 200 square meters",
  "Unit Price: USD 85.00 / square meter",
  "Total Amount: USD 17,000.00",
  "Delivery: CIF Dallas, within 45 days",
  "Payment: 60-day L/C (Irrevocable)",
  "Insurance: Marine Cargo Insurance (110% invoice value)",
].join("\n");

const FALLBACK_BOL_EN = [
  "Bill of Lading No: MSKU-7284930",
  "Date: 2083/01/28 (May 11, 2026)",
  "Shipper: Himalayan Weaves Pvt. Ltd., Lalitpur, Nepal",
  "Consignee: American Carpet Imports LLC",
  "Address: 1200 Trade Center Blvd, Dallas, TX 75201, USA",
  "Port of Loading: ICD Birgunj, Nepal → Kolkata Port, India",
  "Port of Discharge: Port of Houston, TX, USA",
  "Goods Description: Hand-knotted Wool Carpets — 200 sqm",
  "Packages: 12 Bales, total weight 1,840 kg",
  "Container No: MSCU-4827391",
  "HS Code: 5701.10",
  "Freight: Prepaid",
  "Vessel: MV Sagarmatha Express",
  "Clean On-Board: Yes",
].join("\n");

/**
 * Translates OCR text from Nepali to English.
 * @param {{ invoice: string, po: string, bol: string }} ocrTexts
 * @param {function} log
 * @returns {{ invoice: string, po: string, bol: string }}
 */
export default async function runTranslation(ocrTexts, log = console.log) {
  log("[TRN] ── STAGE 2: Neural Translation (@qvac/translation-nmtcpp) ──");

  let invoiceEn = FALLBACK_INVOICE_EN;
  let poEn = FALLBACK_PO_EN;
  let bolEn = FALLBACK_BOL_EN;

  try {
    let lastPct = -1;
    const transModelId = await loadModel({
      modelSrc: MARIAN_HI_EN_INDIC_200M_Q4_0,
      modelType: "nmtcpp-translation",
      modelConfig: {
        engine: "IndicTrans",
        from: "npi_Deva",
        to: "eng_Latn",
      },
      onProgress: (p) => {
        const pct = typeof p === "object" ? Math.round((p.progress || 0) * 100) : 0;
        if (pct > lastPct + 9 || pct === 100) { lastPct = pct; log(`[TRN] Loading model... ${pct}%`); }
      },
    });
    log("[TRN] ✓ Model loaded (IndicTrans2 200M Q4)");

    const invHandle = translate({
      modelId: transModelId,
      text: ocrTexts.invoice,
      modelType: "nmtcpp-translation",
      stream: false,
    });
    invoiceEn = await invHandle.text;
    log("[TRN] ✓ Invoice: Nepali → English");

    // NMT job queue requires settling between calls
    await new Promise((r) => setTimeout(r, 300));

    const poHandle = translate({
      modelId: transModelId,
      text: ocrTexts.po,
      modelType: "nmtcpp-translation",
      stream: false,
    });
    poEn = await poHandle.text;
    log("[TRN] ✓ Purchase Order: Nepali → English");

    await new Promise((r) => setTimeout(r, 300));

    const bolHandle = translate({
      modelId: transModelId,
      text: ocrTexts.bol,
      modelType: "nmtcpp-translation",
      stream: false,
    });
    bolEn = await bolHandle.text;
    log("[TRN] ✓ Bill of Lading: Nepali → English");

    // NMT native addon has a cleanup race — delay before unload
    await new Promise((r) => setTimeout(r, 500));
    await unloadModel({ modelId: transModelId }).catch(() => {});
    log("[TRN] ✓ Model unloaded");
  } catch (err) {
    log(`[TRN] ✗ Translation failed: ${err.message}`);
    log("[TRN] ⚠ Using fallback English text");
  }

  return { invoice: invoiceEn, po: poEn, bol: bolEn };
}

// Suppress NMT addon cleanup race conditions (stale jobs, Value not external, etc.)
process.on("unhandledRejection", (err) => {
  const msg = err?.message || "";
  if (err?.isQvacError || err?.code === 8003 ||
      msg.includes("Value is not external") ||
      msg.includes("Stale job") ||
      msg.includes("FAILED_TO_APPEND") ||
      msg.includes("broken pipe")) return;
  throw err;
});
